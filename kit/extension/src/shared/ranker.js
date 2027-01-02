'use strict';
/**
 * On-Device Pure-JS Ranking Engine v2.0 (<1ms, zero WASM/ONNX, zero network):
 * 1) Negation-Window-Bound Char/Word N-gram TF-IDF + LogisticRegression Junk Classifier
 * 2) Cross-Domain Section-Weighted BM25 (title 3.0x / responsibilities 2.0x / requirements 1.2x / intro 0.5x)
 *    + 30 Recruiting Synonym Clusters Query Expansion
 * 3) Hot-swappable pure-JSON model weights via setModel() for MV3-compliant data updates
 */
const RankerEngine = (() => {
  let overrideModel = null;
  const DEFAULT_NEG_TARGETS = ['外包', '派遣', '劳务', '销售', '电销', '地推', '陌拜', '拓客', '标注', '打标', '客服', '外呼', '提成', '招生', '代理', '驻场', '打杂', '审核'];

  const getModel = () => {
    if (overrideModel) return overrideModel;
    if (typeof BI_RANKER_MODEL !== 'undefined') return BI_RANKER_MODEL;
    if (typeof require === 'function') {
      try { return require('./ranker-model.js'); } catch {}
    }
    return null;
  };

  function setModel(modelObj) {
    if (!modelObj || typeof modelObj !== 'object' || typeof modelObj.bias !== 'number' || !modelObj.idf || !modelObj.w) return false;
    overrideModel = modelObj;
    return true;
  }

  const normalize = (s) =>
    String(s || '')
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[\uE000-\uF8FF\u200b-\u200d\ufeff]/g, '')
      .replace(/[^a-z0-9\u4e00-\u9fff+#_]+/g, ' ')
      .trim();

  const compact = (s) =>
    String(s || '')
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[\uE000-\uF8FF\u200b-\u200d\ufeff\s·_—()【】/／-]+/g, '');

  const sigmoid = (z) => 1 / (1 + Math.exp(-Math.max(-20, Math.min(20, z))));

  // Structured JD section splitter (company_intro / responsibilities / requirements)
  function splitJdSections(rawDesc = '') {
    const txt = String(rawDesc || '')
      .normalize('NFKC')
      .replace(/[\uE000-\uF8FF\u200b-\u200d\ufeff]/g, '')
      .split(/去app与boss|工作地址|工作地点|职位发布者/i)[0]
      .trim();
    const reqRe = /(?:任职要求|任职资格|岗位要求|职位要求|技能要求|工作要求|基本要求|我们需要你|我们希望你|加分项)[:：]?/;
    const respRe = /(?:岗位职责|职位职责|工作职责|工作内容|你要做什么|核心职责|职位描述|职责描述)[:：]?/;
    const introRe = /(?:公司简介|团队介绍|业务介绍|部门介绍|关于我们)[:：]?/;

    const reqIdx = txt.search(reqRe);
    const beforeReq = reqIdx >= 0 ? txt.slice(0, reqIdx).trim() : txt;
    const requirements = reqIdx >= 0 ? txt.slice(reqIdx).replace(reqRe, '').trim() : '';

    let company_intro = '';
    let responsibilities = '';
    const respIdx = beforeReq.search(respRe);
    if (respIdx >= 0) {
      company_intro = beforeReq.slice(0, respIdx).replace(introRe, '').trim();
      responsibilities = beforeReq.slice(respIdx).replace(respRe, '').trim();
    } else {
      const introIdx = beforeReq.search(introRe);
      if (introIdx === 0 && beforeReq.length > 180) {
        company_intro = beforeReq.slice(0, 140).replace(introRe, '').trim();
        responsibilities = beforeReq.slice(140).trim();
      } else {
        responsibilities = beforeReq;
      }
    }
    return { company_intro, responsibilities, requirements, clean: txt };
  }

  // 1) Negation-Window-Bound N-gram extractor (shared contract with offline trainer)
  function extractNegBoundNgrams(text, negTargets = DEFAULT_NEG_TARGETS) {
    const counts = new Map();
    const add = (tok, w = 1) => counts.set(tok, (counts.get(tok) || 0) + w);
    let raw = String(text || '').normalize('NFKC').toLowerCase().replace(/[\uE000-\uF8FF\u200b-\u200d\ufeff]/g, '');
    const negRe = new RegExp(`(?:非|不是|并非|无|没有|不涉及|不做|拒绝|严禁|禁止|免|无需|绝非)[\\u4e00-\\u9fff]{0,4}?(${negTargets.join('|')})`, 'g');
    const negHits = [];
    raw = raw.replace(negRe, (_, target) => {
      add('neg:NOT_' + target, 2);
      negHits.push('NOT_' + target);
      return ' ';
    });
    const clean = normalize(raw);
    for (const m of clean.matchAll(/[a-z][a-z0-9+#]{1,16}/g)) add('w:' + m[0]);
    for (const seg of clean.matchAll(/[\u4e00-\u9fff]{2,}/g)) {
      const zh = seg[0];
      for (let i = 0; i <= zh.length - 2; i++) add('c2:' + zh.slice(i, i + 2));
      for (let i = 0; i <= zh.length - 3; i++) add('c3:' + zh.slice(i, i + 3));
    }
    return { counts, negHits };
  }

  function junkScore(title, jd = '') {
    const model = getModel();
    if (!model || !jd || String(jd).trim().length < 15) {
      return { prob: 0, isJunk: false, isHardJunk: false, topSignals: [], negHits: [] };
    }
    const sec = splitJdSections(jd);
    const fullText = `${title || ''} ${title || ''} ${sec.responsibilities} ${sec.requirements}`;
    const { counts: tf, negHits } = extractNegBoundNgrams(fullText, model.negTargets || DEFAULT_NEG_TARGETS);
    let normSq = 0;
    const vals = [];
    for (const [tok, cnt] of tf.entries()) {
      const idf = model.idf[tok];
      if (idf === undefined) continue;
      const v = (1 + Math.log(cnt)) * idf;
      vals.push([tok, v]);
      normSq += v * v;
    }
    if (!vals.length) return { prob: 0, isJunk: false, isHardJunk: false, topSignals: [], negHits };
    const inv = 1 / Math.sqrt(normSq);
    let z = model.bias || 0;
    const contribs = [];
    for (const [tok, v] of vals) {
      const c = (model.w[tok] || 0) * v * inv;
      z += c;
      if (c > 0.08) contribs.push([tok.replace(/^[wc][23]?:/, ''), c]);
    }
    const prob = sigmoid(z);
    contribs.sort((a, b) => b[1] - a[1]);
    const th = model.threshold || 0.68;
    const hardTh = model.hardThreshold || Math.min(0.92, th + 0.14);
    return {
      prob: Number(prob.toFixed(3)),
      isJunk: prob >= th,
      isHardJunk: prob >= hardTh,
      topSignals: contribs.slice(0, 3).map((x) => x[0]),
      negHits: [...new Set(negHits)]
    };
  }

  // 2) Recruiting Domain Synonym Clusters (<4KB)
  const SYNONYM_CLUSTERS = [
    ['商业分析', '经营分析', '业务分析', '商分', '经分', 'ba', 'businessanalyst', '策略分析'],
    ['数据分析', '数据科学', '数分', '指标体系', '漏斗分析', '归因分析', 'bi分析', '商业智能'],
    ['数据开发', '数仓', '数据仓库', 'etl', '数据工程', '数据管道', 'dataengineer', '数据治理', '大数据开发'],
    ['大模型', 'llm', '大语言模型', 'foundationmodel', 'genai', '生成式ai', 'aigc'],
    ['agent', '智能体', 'aiagent', '多智能体', 'workflow', '工作流', 'langgraph', 'langchain', 'mcp', 'rag'],
    ['算法', '机器学习', '深度学习', '强化学习', '推荐算法', '搜广推', 'nlp', '自然语言处理', '计算机视觉', '多模态', '具身智能', 'vla'],
    ['评测', '评估', 'benchmark', 'eval', '模型质量', 'badcase', '后训练', '对齐', 'rlhf', 'sft'],
    ['解决方案', 'fde', '前线部署', '售前解决方案', '架构师', 'poc', '项目交付', '技术方案'],
    ['后端', '服务端', '后台开发', 'java', 'golang', 'python开发', '微服务', '分布式', 'spring'],
    ['前端', 'web开发', 'react', 'vue', 'typescript', 'javascript', '小程序', '组件库'],
    ['测试开发', '测开', '自动化测试', '性能测试', '测试用例', 'qa', '质量保障'],
    ['产品经理', 'ai产品', '策略产品', '数据产品', '产品策划', 'prd', '原型设计', '需求调研', '产品设计'],
    ['新媒体', '小红书', '抖音', '短视频', '内容运营', '社媒', '自媒体', 'kol', '达人', '爆文', '选题策划'],
    ['电商运营', '活动运营', '用户运营', '增长运营', '商家运营', '私域', 'gmv', '转化率', '选品'],
    ['跨境电商', '出海', '海外运营', '亚马逊', 'tiktok', '独立站', 'shopify', '海外红人'],
    ['市场策划', '品牌运营', '整合营销', '品牌传播', '公关', '媒介投放', '市场调研', '竞品分析'],
    ['用户研究', '用研', '消费者洞察', '市场调研', 'uxr', '深访', '问卷设计', '定性研究', '定量研究'],
    ['财务bp', '商业财务', 'fp&a', '业财融合', '财务分析', '预算编制', '成本分析', '经营分析'],
    ['财务', '会计', '审计', '税务', '财税', '财务报表', '底稿', '财务核算'],
    ['行业研究', '行研', '投行', 'ibd', '研报', '估值', 'dcf', '投研', 'pe', 'vc', 'wind'],
    ['战略', '战略咨询', '管理咨询', 'pta', '商业模式', '战略规划', '专家访谈'],
    ['量化', '量化研究', '量化开发', '因子挖掘', '策略回测', 'quant', '金工', '金融工程', '统计套利'],
    ['供应链', '采购', '履约', '库存预测', 's&op', '排产', '仓储', '物流', '寻源'],
    ['视觉设计', 'ui设计', 'ux设计', '交互设计', '平面设计', 'figma', 'sketch', '动效', '组件库'],
    ['硬件', '芯片', 'ic设计', 'ic验证', 'fpga', 'pcb', 'verilog', 'rtl', '半导体'],
    ['嵌入式', '固件', '单片机', '驱动开发', 'rtos', 'spi', 'i2c', 'mcu'],
    ['机械设计', '结构设计', '3d建模', '有限元', 'solidworks', 'cad', 'plc', '自动化'],
    ['生物', '医药', '临床研究', '临床试验', '药理', '药物警戒', 'gcp', '医学文献'],
    ['法务', '合规', '合同审查', '知识产权', '法律研究', '数据合规', '律师'],
    ['人力资源', 'hr', 'hrbp', '招聘', '人才寻访', '简历初筛', '雇主品牌', '组织发展']
  ];

  const synIndex = new Map();
  for (const cluster of SYNONYM_CLUSTERS) {
    const normCluster = cluster.map(compact);
    for (const term of normCluster) {
      if (!synIndex.has(term)) synIndex.set(term, new Set());
      for (const peer of normCluster) {
        if (peer !== term) synIndex.get(term).add(peer);
      }
    }
  }

  function countOccurrences(haystack, needle, isAscii) {
    if (!needle || !haystack) return 0;
    if (isAscii) {
      const esc = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const m = haystack.match(new RegExp('(?:^|[^a-z0-9])' + esc + '(?:$|[^a-z0-9])', 'gi'));
      return m ? m.length : 0;
    }
    let idx = 0, cnt = 0;
    while ((idx = haystack.indexOf(needle, idx)) !== -1) {
      cnt++;
      idx += needle.length;
      if (cnt >= 8) break;
    }
    return cnt;
  }

  /**
   * Section-Weighted BM25 + Synonym Query Expansion:
   * Weights: title=3.0, responsibilities=2.0, requirements=1.2, company_intro=0.5
   */
  function bm25Match(userTerms, rawTitle, rawJd = '') {
    const list = (Array.isArray(userTerms) ? userTerms : String(userTerms || '').split(/[,，、;\n]+/))
      .map((s) => String(s || '').trim())
      .filter((s) => compact(s).length >= 2);
    if (!list.length || !rawJd) return { bonus: 0, bm25: 0, directHits: [], synHits: [] };

    const sec = splitJdSections(rawJd);
    const fields = [
      { raw: String(rawTitle || '').normalize('NFKC'), c: compact(rawTitle), w: 3.0 },
      { raw: sec.responsibilities, c: compact(sec.responsibilities), w: 2.0 },
      { raw: sec.requirements, c: compact(sec.requirements), w: 1.2 },
      { raw: sec.company_intro, c: compact(sec.company_intro), w: 0.5 }
    ];
    const dl = Math.max(40, compact(sec.clean).length);
    const avgdl = 200;
    const k1 = 1.5;
    const b = 0.75;
    const normDenom = k1 * (1 - b + (b * dl) / avgdl);

    const fieldTf = (needleRaw, needleC, isAscii) => {
      let total = 0;
      for (const f of fields) {
        if (!f.c) continue;
        const cnt = countOccurrences(isAscii ? f.raw : f.c, isAscii ? needleRaw : needleC, isAscii);
        if (cnt > 0) total += cnt * f.w;
      }
      return total;
    };

    const seenDirect = new Set();
    const seenSyn = new Set();
    const directHits = [];
    const synHits = [];
    let bm25 = 0;

    for (const raw of list) {
      const nt = compact(raw);
      if (seenDirect.has(nt)) continue;
      seenDirect.add(nt);
      const isAscii = /^[a-z0-9.+#/-]+$/i.test(raw);
      const tf = fieldTf(raw, nt, isAscii);
      if (tf > 0) {
        const idf = nt.length >= 4 ? 1.8 : 1.35;
        bm25 += idf * ((tf * (k1 + 1)) / (tf + normDenom));
        directHits.push(raw);
      } else {
        const peers = synIndex.get(nt);
        if (peers) {
          for (const peer of peers) {
            if (seenDirect.has(peer) || seenSyn.has(peer)) continue;
            const pAscii = /^[a-z0-9.+#/-]+$/i.test(peer);
            const ptf = fieldTf(peer, peer, pAscii);
            if (ptf > 0) {
              seenSyn.add(peer);
              const idf = 1.15;
              bm25 += 0.75 * idf * ((ptf * (k1 + 1)) / (ptf + normDenom));
              synHits.push(raw + '≈' + peer);
              break;
            }
          }
        }
      }
    }

    // Map BM25 relevance into [0, 42] continuous-stepped score contribution (L2 core relevance)
    const bonus = bm25 >= 7.5 ? 42 : bm25 >= 5.0 ? 34 : bm25 >= 3.0 ? 26 : bm25 >= 1.6 ? 18 : bm25 >= 0.7 ? 10 : 0;
    return { bonus, bm25: Number(bm25.toFixed(2)), directHits: directHits.slice(0, 5), synHits: synHits.slice(0, 3) };
  }

  return { setModel, splitJdSections, extractNegBoundNgrams, junkScore, bm25Match };
})();
if (typeof module !== 'undefined') module.exports = RankerEngine;
