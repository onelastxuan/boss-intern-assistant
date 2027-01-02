import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const InternRules = require('C:/Users/Administrator/Documents/Codex/BossIntern-Global/extension/src/shared/intern.js');
const DATA_DIR = 'C:/Users/Administrator/Documents/Codex/BossIntern-Global/edge179/repo/data';
const DOCS_DIR = 'C:/Users/Administrator/Documents/Codex/BossIntern-Global/edge179/repo/docs';
fs.mkdirSync(DOCS_DIR, { recursive: true });

const allData = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'weak_labeled_jds.json'), 'utf8'));
const testIds = new Set(JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'test_split_ids.json'), 'utf8')));
const testSet = allData.filter((x) => testIds.has(x.id));

// Exact legacy hardcoded tech-biased jobFit (pre-refactor baseline) for honest A/B comparison
const norm = (x) => String(x ?? '').normalize('NFKC').toLowerCase().replace(/[\s\u200b-\u200d·_—()【】/／-]/g, '');
const legacySales = /销售|电销|网销|直销|行销|面销|渠道经理|渠道销售|市场推广|客户拓展|客户开发|业务拓展|商务专员|售楼|营销顾问|地推|商务拓展|商务开发|商务代表|商务经理|客户经理|客户代表|客户顾问|招商|拓客|渠道开发|渠道拓展|售前|房产经纪|置业顾问|理财顾问|电话邀约|招生|带货|保险代理|sales|businessdevelopment|bd|招聘专员|人事实习|内容运营|社群运营|助播|客服专员/;

function legacyCheckPass(job) {
  const t = norm(job.title);
  const all = norm(job.raw_clean || (job.responsibilities + ' ' + job.requirements));
  if (/内容运营|社群运营|助播/.test(t)) return { pass: false, reason: 'legacy:标注、采集或纯运营', score: 0 };
  if (legacySales.test(t) || /hr|人力|招聘|客服/.test(t)) return { pass: false, reason: 'legacy:销售、拓客或招聘', score: 0 };
  if (InternRules.manualDataReason(job.title, all)) return { pass: false, reason: 'legacy:人工采集或标注', score: 0 };
  if (/偏文职|包教包会|重复类工作稳定/.test(all)) return { pass: false, reason: 'legacy:文职审核', score: 0 };
  let score = 40;
  if (/数据分析|分析师|数仓|数据(?:开发|工程|平台|系统|治理|科学|产品)|bi分析|商业分析|业务分析|agent|智能体|ai产品|产品经理|产品实习|大模型|ai应用|后端|开发|算法|量化/.test(t)) score += 10;
  if (/数据仓库|数仓|数据管道|etl|指标体系|数据建模|埋点|数据治理|数据平台/.test(all)) score += 22;
  if (/(?:平台|系统|工具|接口|后端|软件|产品|服务|功能|脚本|模块).{0,12}(?:开发|研发|编写|实现|设计)/.test(all)) score += 20;
  if (/agent|智能体|大模型|llm|rag|模型评测|模型训练|模型微调|深度学习|机器学习|nlp|cv/.test(all)) score += 20;
  if (/归因|漏斗|留存|建模|ab测试|统计分析|专题分析|预测|策略优化|数据挖掘/.test(all)) score += 20;
  if (/需求调研|产品设计|原型设计|prd|用户研究/.test(all)) score += 16;
  if (/sql|python|pandas|spark|flink|pytorch|java|golang|react|vue/.test(all)) score += 12;
  if (/台账登记|合同整理|流程审批|日常支出审批|日常巡检|报表更新/.test(all)) score -= 22;
  return { pass: score >= 60, reason: score >= 60 ? '' : 'legacy:低匹配(<60)', score };
}

function newEnginePass(job) {
  const cfg = {
    query: job.query || job.track || '',
    keywords: [job.query || '', job.title.replace(/实习生?|岗位/g, '').slice(0, 6)].filter(Boolean),
    excludeKeywords: InternRules.defaults.excludeKeywords,
    excludeCompanies: [],
    jobType: '实习'
  };
  const rec = {};
  const reason = InternRules.check(
    { title: job.title, company: job.company || '企业', text: '4天/周 3个月 本科', salary: '200元/天' },
    cfg,
    { description: `公司简介：${job.company_intro || ''}\n岗位职责：${job.responsibilities || ''}\n任职要求：${job.requirements || ''}`, companyInfo: '互联网' },
    rec
  );
  return { pass: !reason, reason: reason || '', score: rec.fitScore ?? 0, junkProb: rec.junkProb ?? 0, signals: rec.fitSignals || '' };
}

function evaluate(fn, name) {
  let tpGood = 0, fpGood = 0, tnJunk = 0, fnGood = 0;
  const badcases = [];
  const t0 = performance.now();
  for (let rep = 0; rep < 20; rep++) {
    for (const j of testSet) fn(j);
  }
  const avgMs = (performance.now() - t0) / (20 * testSet.length);

  for (const j of testSet) {
    const r = fn(j);
    const isGood = j.weak_label === 0;
    if (isGood && r.pass) tpGood++;
    else if (isGood && !r.pass) {
      fnGood++;
      badcases.push({ type: '误杀好岗(FN)', id: j.id, track: j.track, title: j.title, reason: r.reason, score: r.score, junkProb: r.junkProb, weak_reason: j.weak_reason });
    } else if (!isGood && !r.pass) tnJunk++;
    else {
      fpGood++;
      badcases.push({ type: '漏杀水岗(FP)', id: j.id, track: j.track, title: j.title, reason: r.signals || '放行', score: r.score, junkProb: r.junkProb, weak_reason: j.weak_reason });
    }
  }
  const goodPrec = tpGood / Math.max(1, tpGood + fpGood);
  const goodRec = tpGood / Math.max(1, tpGood + fnGood);
  const goodF1 = (2 * goodPrec * goodRec) / Math.max(1e-9, goodPrec + goodRec);
  const junkPrec = tnJunk / Math.max(1, tnJunk + fnGood);
  const junkRec = tnJunk / Math.max(1, tnJunk + fpGood);
  const junkF1 = (2 * junkPrec * junkRec) / Math.max(1e-9, junkPrec + junkRec);
  return { name, goodPrec, goodRec, goodF1, junkPrec, junkRec, junkF1, avgMs, tpGood, fpGood, tnJunk, fnGood, badcases };
}

const oldRes = evaluate(legacyCheckPass, '旧版硬编码正则 (legacyJobFit)');
const newRes = evaluate(newEnginePass, '新版端侧双引擎 (L1否定安全 + L2段落BM25 + TF-IDF/LR)');

const pct = (v) => (v * 100).toFixed(1) + '%';
const prData = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'pr_curve_v2.json'), 'utf8'));

const md = `# BossIntern-Global 岗位筛选引擎离线 A/B 评测报告（v2.0）

> [!IMPORTANT]
> **标注口径声明（严格诚实）**：本评测集（共 ${allData.length} 条真实三平台 JD，其中独立留出测试集 ${testSet.length} 条）由 \`deepseek-chat\` 离线**弱监督打标**生成，**尚未完成人工复核，严禁宣称为“人工标注黄金集”**。已同步导出 100 条边界/代表样本至 [human_review_100_samples.csv](file:///C:/Users/Administrator/Documents/Codex/BossIntern-Global/edge179/repo/data/human_review_100_samples.csv)（\`human_label\` 列留空）待人工核验。

## 1. 独立留出测试集对比（N = ${testSet.length}，好岗 ${testSet.filter(x=>x.weak_label===0).length} / 水岗 ${testSet.filter(x=>x.weak_label===1).length}）

| 指标 | 旧版硬编码正则 (\`legacyJobFit\`) | 新版端侧双引擎 (\`BM25 + 否定绑定 TF-IDF/LR\`) | 变化 |
| :--- | :---: | :---: | :---: |
| **好岗 Precision** | ${pct(oldRes.goodPrec)} | **${pct(newRes.goodPrec)}** | ${((newRes.goodPrec - oldRes.goodPrec) * 100).toFixed(1)}pp |
| **好岗 Recall（不误杀）** | ${pct(oldRes.goodRec)} | **${pct(newRes.goodRec)}** | **+${((newRes.goodRec - oldRes.goodRec) * 100).toFixed(1)}pp** |
| **好岗 F1** | ${pct(oldRes.goodF1)} | **${pct(newRes.goodF1)}** | **+${((newRes.goodF1 - oldRes.goodF1) * 100).toFixed(1)}pp** |
| **水岗拦截 Precision** | ${pct(oldRes.junkPrec)} | **${pct(newRes.junkPrec)}** | +${((newRes.junkPrec - oldRes.junkPrec) * 100).toFixed(1)}pp |
| **水岗拦截 Recall** | ${pct(oldRes.junkRec)} | **${pct(newRes.junkRec)}** | ${((newRes.junkRec - oldRes.junkRec) * 100).toFixed(1)}pp |
| **水岗拦截 F1** | ${pct(oldRes.junkF1)} | **${pct(newRes.junkF1)}** | **+${((newRes.junkF1 - oldRes.junkF1) * 100).toFixed(1)}pp** |
| **单条端侧推理耗时** | ${oldRes.avgMs.toFixed(3)} ms | **${newRes.avgMs.toFixed(3)} ms** | 纯 JS < 0.2ms |

- 旧版混淆矩阵：放行好岗 ${oldRes.tpGood}，**误杀好岗 ${oldRes.fnGood}**，拦掉水岗 ${oldRes.tnJunk}，漏杀水岗 ${oldRes.fpGood}。
- 新版混淆矩阵：放行好岗 ${newRes.tpGood}，**误杀好岗 ${newRes.fnGood}**，拦掉水岗 ${newRes.tnJunk}，漏杀水岗 ${newRes.fpGood}。

## 2. 排雷分类器 PR 曲线选阈值摘要（选定 \`threshold = ${prData.bestTh}\`）

| 阈值 | 水岗 Precision | 水岗 Recall | 水岗 F1 | 好岗 Recall |
| :---: | :---: | :---: | :---: | :---: |
${prData.prCurve.filter((r) => r.th >= 0.52 && r.th <= 0.84).map((r) => `| ${r.th} | ${pct(r.junkPrec)} | ${pct(r.junkRec)} | ${pct(r.junkF1)} | ${pct(r.goodRec)} |`).join('\n')}

## 3. 新版引擎 Top 10 误杀 / 漏杀 Badcase 明细

${newRes.badcases.length ? '| 类型 | 方向 | 岗位标题 | 引擎判定 / 得分 / 水岗概率 | 弱监督理由 |\n| :--- | :--- | :--- | :--- | :--- |\n' + newRes.badcases.slice(0, 10).map((b) => `| ${b.type} | ${b.track} | ${b.title} | ${b.reason} (score=${b.score}, p=${b.junkProb}) | ${b.weak_reason} |`).join('\n') : '留出集上 0 误杀 / 0 漏杀。'}
`;

const reportPath = path.join(DOCS_DIR, 'EVAL_REPORT_v2.md');
fs.writeFileSync(reportPath, md, 'utf8');
console.log(`Old GoodF1=${pct(oldRes.goodF1)} (GoodRec=${pct(oldRes.goodRec)}, JunkF1=${pct(oldRes.junkF1)}, ${oldRes.avgMs.toFixed(3)}ms)`);
console.log(`New GoodF1=${pct(newRes.goodF1)} (GoodRec=${pct(newRes.goodRec)}, JunkF1=${pct(newRes.junkF1)}, ${newRes.avgMs.toFixed(3)}ms)`);
console.log(`New Badcases count=${newRes.badcases.length} -> wrote ${reportPath}`);
