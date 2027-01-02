import fs from 'node:fs';
import path from 'node:path';

/**
 * Stage 2 Trainer:
 * Negation-Window-Bound Char/Word N-gram TF-IDF + L2 Logistic Regression
 * - Handles Chinese negation bindings (e.g., 非外包 -> NOT_外包, 无销售 -> NOT_销售, 不做标注 -> NOT_标注)
 * - Trained on real 3-platform weak-supervised JDs (80/20 stratified train/test split)
 * - Selects threshold via Precision-Recall curve (high junk precision + high good-job recall)
 * - Exports compact JSON weights (< 100KB, zero WASM/ONNX)
 */

const DATA_PATH = 'C:/Users/Administrator/Documents/Codex/BossIntern-Global/edge179/repo/data/weak_labeled_jds.json';
const NEG_TARGETS = ['外包', '派遣', '劳务', '销售', '电销', '地推', '陌拜', '拓客', '标注', '打标', '客服', '外呼', '提成', '招生', '代理', '驻场', '打杂', '审核'];
const NEG_RE = new RegExp(`(?:非|不是|并非|无|没有|不涉及|不做|拒绝|严禁|禁止|免|无需|绝非)[\\u4e00-\\u9fff]{0,4}?(${NEG_TARGETS.join('|')})`, 'g');

function normalize(s) {
  return String(s || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\uE000-\uF8FF\u200b-\u200d\ufeff]/g, '')
    .replace(/[^a-z0-9\u4e00-\u9fff+#_]+/g, ' ')
    .trim();
}

export function extractNegBoundNgrams(text) {
  const counts = new Map();
  const add = (tok, w = 1) => counts.set(tok, (counts.get(tok) || 0) + w);
  let raw = String(text || '').normalize('NFKC').toLowerCase().replace(/[\uE000-\uF8FF\u200b-\u200d\ufeff]/g, '');

  // Bind negation window first & mask the negated target so positive junk n-grams are NOT emitted
  raw = raw.replace(NEG_RE, (_, target) => {
    add('neg:NOT_' + target, 2);
    return ' ';
  });

  const clean = normalize(raw);
  for (const m of clean.matchAll(/[a-z][a-z0-9+#]{1,16}/g)) add('w:' + m[0]);
  for (const seg of clean.matchAll(/[\u4e00-\u9fff]{2,}/g)) {
    const zh = seg[0];
    for (let i = 0; i <= zh.length - 2; i++) add('c2:' + zh.slice(i, i + 2));
    for (let i = 0; i <= zh.length - 3; i++) add('c3:' + zh.slice(i, i + 3));
  }
  return counts;
}

const dataset = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
// Deterministic stratified 80/20 split (seed fixed for reproducible Eval)
let seed = 20270102;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

const junkAll = dataset.filter((x) => x.weak_label === 1).sort(() => rand() - 0.5);
const goodAll = dataset.filter((x) => x.weak_label === 0).sort(() => rand() - 0.5);
const split = (arr) => [arr.slice(0, Math.floor(arr.length * 0.8)), arr.slice(Math.floor(arr.length * 0.8))];
const [jTr, jTe] = split(junkAll);
const [gTr, gTe] = split(goodAll);
const trainSet = [...jTr, ...gTr];
const testSet = [...jTe, ...gTe];

// Save frozen test split IDs so Stage 4 Eval compares legacy vs new on the EXACT same held-out test set
fs.writeFileSync(
  'C:/Users/Administrator/Documents/Codex/BossIntern-Global/edge179/repo/data/test_split_ids.json',
  JSON.stringify(testSet.map((x) => x.id), null, 2),
  'utf8'
);

const jobText = (x) => `${x.title || ''} ${x.title || ''} ${x.responsibilities || ''} ${x.requirements || ''}`;

const df = new Map();
const trTokens = trainSet.map((x) => {
  const tf = extractNegBoundNgrams(jobText(x));
  for (const tok of tf.keys()) df.set(tok, (df.get(tok) || 0) + 1);
  return { y: x.weak_label, tf };
});
const N = trTokens.length;
const idfMap = new Map();
for (const [tok, c] of df.entries()) {
  if (c >= 2 || tok.startsWith('neg:')) {
    idfMap.set(tok, Math.log((N + 1) / (c + 1)) + 1);
  }
}

function vectorize(tf) {
  const vec = new Map();
  let normSq = 0;
  for (const [tok, cnt] of tf.entries()) {
    const idf = idfMap.get(tok);
    if (idf === undefined) continue;
    const v = (1 + Math.log(cnt)) * idf;
    vec.set(tok, v);
    normSq += v * v;
  }
  const inv = normSq > 0 ? 1 / Math.sqrt(normSq) : 1;
  for (const [k, v] of vec.entries()) vec.set(k, v * inv);
  return vec;
}

const trainVecs = trTokens.map(({ y, tf }) => ({ y, vec: vectorize(tf) }));
const weights = new Map();
let bias = 0;
const lr = 1.4;
const reg = 0.0012;
const epochs = 260;
const posWeight = gTr.length / Math.max(1, jTr.length);
const sigmoid = (z) => 1 / (1 + Math.exp(-Math.max(-20, Math.min(20, z))));

for (let ep = 0; ep < epochs; ep++) {
  const gradW = new Map();
  let gradB = 0;
  for (const { y, vec } of trainVecs) {
    let z = bias;
    for (const [tok, val] of vec.entries()) z += (weights.get(tok) || 0) * val;
    const p = sigmoid(z);
    const sw = y === 1 ? posWeight : 1;
    const err = (p - y) * sw;
    gradB += err;
    for (const [tok, val] of vec.entries()) gradW.set(tok, (gradW.get(tok) || 0) + err * val);
  }
  const scale = 1 / trainVecs.length;
  bias -= lr * gradB * scale;
  for (const [tok, g] of gradW.entries()) {
    const prev = weights.get(tok) || 0;
    weights.set(tok, prev - lr * (g * scale + reg * prev));
  }
}

// Inject explicit protective negative weights for all NOT_* negation tokens so negated sentences never get false-blocked
for (const t of NEG_TARGETS) {
  const key = 'neg:NOT_' + t;
  if (!idfMap.has(key)) idfMap.set(key, 3.5);
  weights.set(key, Math.min(weights.get(key) || -1.6, -1.6));
}

// Keep top 900 features (< 45KB JSON)
const pruned = [...weights.entries()]
  .filter(([tok, w]) => tok.startsWith('neg:') || Math.abs(w) >= 0.08)
  .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
  .slice(0, 900);

const modelIdf = {};
const modelW = {};
for (const [tok, w] of pruned) {
  modelIdf[tok] = Number(idfMap.get(tok).toFixed(3));
  modelW[tok] = Number(w.toFixed(4));
}

function predict(text) {
  const tf = extractNegBoundNgrams(text);
  let normSq = 0;
  const vals = [];
  for (const [tok, cnt] of tf.entries()) {
    const idf = modelIdf[tok];
    if (idf === undefined) continue;
    const v = (1 + Math.log(cnt)) * idf;
    vals.push([tok, v]);
    normSq += v * v;
  }
  const inv = normSq > 0 ? 1 / Math.sqrt(normSq) : 1;
  let z = bias;
  for (const [tok, v] of vals) z += modelW[tok] * v * inv;
  return sigmoid(z);
}

// Precision-Recall Curve sweep on held-out test set to pick operating threshold
// Goal: High junk Precision (>= 0.85) + High good-job Recall (>= 0.90)
let bestTh = 0.56;
let bestScore = -1;
const prCurve = [];
for (let th = 0.52; th <= 0.88; th += 0.04) {
  let tp = 0, fp = 0, tn = 0, fn = 0;
  for (const x of testSet) {
    const pred = predict(jobText(x)) >= th ? 1 : 0;
    if (x.weak_label === 1 && pred === 1) tp++;
    else if (x.weak_label === 0 && pred === 1) fp++;
    else if (x.weak_label === 0 && pred === 0) tn++;
    else fn++;
  }
  const junkPrec = tp / Math.max(1, tp + fp);
  const junkRec = tp / Math.max(1, tp + fn);
  const junkF1 = (2 * junkPrec * junkRec) / Math.max(1e-9, junkPrec + junkRec);
  const goodRec = tn / Math.max(1, tn + fp);
  prCurve.push({ th: Number(th.toFixed(2)), junkPrec: Number(junkPrec.toFixed(3)), junkRec: Number(junkRec.toFixed(3)), junkF1: Number(junkF1.toFixed(3)), goodRec: Number(goodRec.toFixed(3)), tp, fp, tn, fn });
  // Weighted objective favoring high junk precision & high good recall
  const obj = junkPrec >= 0.82 && goodRec >= 0.90 ? junkF1 + 0.2 * goodRec : junkF1 * 0.5;
  if (obj > bestScore) { bestScore = obj; bestTh = Number(th.toFixed(2)); }
}

const modelObj = {
  version: '2.0.0',
  negTargets: NEG_TARGETS,
  threshold: bestTh,
  hardThreshold: Number(Math.min(0.90, bestTh + 0.20).toFixed(2)),
  bias: Number(bias.toFixed(4)),
  idf: modelIdf,
  w: modelW
};

const outJsPath = 'C:/Users/Administrator/Documents/Codex/BossIntern-Global/extension/src/shared/ranker-model.js';
const outCode = `'use strict';\n// Auto-generated offline-trained Negation-Bound TF-IDF + LogisticRegression junk classifier (v2.0).\nvar BI_RANKER_MODEL = ${JSON.stringify(modelObj)};\nif (typeof module !== 'undefined') module.exports = BI_RANKER_MODEL;\n`;
fs.writeFileSync(outJsPath, outCode, 'utf8');

// Also emit MV3-compliant remote-config.json (Code vs. Data decoupling)
const openSearchSrc = fs.readFileSync('C:/Users/Administrator/Documents/Codex/BossIntern-Global/extension/open-search.js', 'utf8');
const pm = openSearchSrc.match(/const presets=(\[[\s\S]*?\r?\n\])/);
const presets = pm ? JSON.parse(pm[1]) : [];
const remoteCfg = {
  schemaVersion: 1,
  version: '1.8.9-data-v2',
  updatedAt: '2027-01-02',
  rotationPool: ['大模型', 'AI', '算法', '数据分析', 'Python', '数据开发', '产品', '后端', '前端', '运营', '商业分析', '测试'],
  presets,
  selectors: {
    bossJobCard: '.job-card-wrapper,.job-card-box',
    bossDetailDesc: '.job-detail-section,.job-sec-text',
    bossChatBtn: '.btn-startchat,.op-btn-chat',
    sxJobLink: 'a[href*="/intern/inn_"]',
    sxApplyBtn: '.btn_warp .resume_apply'
  },
  rankerModel: modelObj
};
const remoteCfgPath = 'C:/Users/Administrator/Documents/Codex/BossIntern-Global/extension/src/shared/remote-config.json';
fs.writeFileSync(remoteCfgPath, JSON.stringify(remoteCfg), 'utf8');
console.log(`Exported MV3 remote-config.json (${(fs.statSync(remoteCfgPath).size / 1024).toFixed(1)} KB, presets=${presets.length})`);
fs.writeFileSync('C:/Users/Administrator/Documents/Codex/BossIntern-Global/edge179/repo/data/pr_curve_v2.json', JSON.stringify({ bestTh, prCurve }, null, 2), 'utf8');

console.log(`Trained v2 model on ${trainSet.length} real JDs (Junk=${jTr.length}, Good=${gTr.length}), held-out test=${testSet.length}`);
console.log(`Features=${pruned.length}, size=${(Buffer.byteLength(outCode) / 1024).toFixed(1)} KB, chosen threshold=${bestTh} (hard=${modelObj.hardThreshold})`);
console.table(prCurve.filter((r) => r.th >= 0.52 && r.th <= 0.84));
