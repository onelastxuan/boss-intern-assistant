import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const internPath = path.resolve('C:/Users/Administrator/Documents/Codex/BossIntern-Global/extension/src/shared/intern.js');
const InternRules = require(internPath);

// 36-case cross-industry cold-start benchmark (NO API key, NO uploaded resume)
// Verifies pure local L1+L2 regex/scoring works out-of-the-box for fresh users across all hot tracks.
const GOOD_CASES = [
  // Tech / AI / Data
  { track: 'AI Agent', q: '大模型', kw: ['大模型', 'Agent', '智能体'], title: 'AI Agent应用开发实习生', co: '月之暗面', jd: '负责多智能体工作流与RAG知识库研发，使用Python与LangGraph搭建Agent工具链。' },
  { track: 'Data Agent', q: '数据分析', kw: ['数据分析', '数仓', '数据开发'], title: '数据分析实习生', co: '字节跳动', jd: '负责核心业务指标体系搭建、漏斗分析与异常归因，使用SQL和Python产出专题分析报告。' },
  { track: '算法', q: '算法', kw: ['算法', '大模型', '具身'], title: '具身智能算法实习生', co: '银河通用', text: '4天/周 4个月 硕士 未融资', jd: '参与VLA多模态具身模型训练与仿真评测，基于PyTorch与Isaac Gym进行策略优化。' },
  { track: '后端', q: '后端开发', kw: ['后端', 'Java', 'Golang'], title: 'Java后端开发实习生', co: '美团', jd: '参与高并发订单核心服务后端开发与接口设计，排查线上性能瓶颈，熟悉Java和Spring。' },
  { track: '前端', q: '前端', kw: ['前端', 'React', 'Vue'], title: '前端开发实习生', co: '小红书', jd: '负责Web端核心页面与组件库开发维护，使用React与TypeScript提升页面交互体验。' },
  { track: '测开', q: '测试', kw: ['测试', '测试开发', '自动化测试'], title: '测试开发实习生', co: '腾讯', jd: '负责核心业务自动化测试框架编写、测试用例设计与接口性能测试，熟悉Python。' },
  { track: 'AI产品', q: 'AI产品经理', kw: ['AI产品', '产品经理'], title: 'AI产品经理实习生', co: '智谱AI', jd: '参与大模型对话产品需求调研、PRD文档撰写、原型设计与版本迭代推进。' },
  { track: 'FDE', q: '解决方案', kw: ['解决方案', 'FDE', '架构师'], title: 'AI解决方案实习生', co: '商汤科技', jd: '协助政企客户梳理大模型落地需求，编写技术方案与POC演示，推动AI项目交付。' },
  { track: 'AI评测', q: '评测', kw: ['评测', '模型评估'], title: '大模型评测实习生', co: 'MiniMax', jd: '构建大模型能力Benchmark评测集，分析模型Badcase并输出质量评估报告指导后训练。' },
  { track: '硬件IC', q: '硬件', kw: ['硬件', '芯片', '嵌入式', 'IC'], title: '数字IC验证实习生', co: '海思', jd: '参与芯片RTL模块级验证环境搭建、测试用例编写与覆盖率收敛，熟悉Verilog/SystemVerilog。' },
  { track: '嵌入式', q: '嵌入式', kw: ['嵌入式', '固件', '单片机'], title: '嵌入式软件实习生', co: '大疆', jd: '负责飞控与传感器底层驱动固件开发与调试，熟悉C/C++、RTOS及SPI/I2C通信协议。' },
  { track: '机械', q: '机械设计', kw: ['机械', '结构设计', '自动化'], title: '结构设计实习生', co: '宇树科技', meta: '机械设备', jd: '参与机器人关节结构件3D建模、有限元仿真分析与样机装配测试，熟练使用SolidWorks和CAD。' },
  // Business / Ops / Marketing / Finance / Design / Legal / HR / Bio / Supply Chain
  { track: '商分', q: '商业分析', kw: ['商业分析', '经营分析'], title: '商业分析实习生', co: '拼多多', jd: '跟踪核心品类GMV与用户留存指标，通过SQL提取数据完成经营分析并输出策略优化建议。' },
  { track: '量化', q: '量化', kw: ['量化', '策略研究'], title: '量化研究实习生', co: '九坤投资', text: '4天/周 4个月 硕士 未融资', jd: '协助开展高频量价因子挖掘、统计套利模型搭建与策略回测分析，熟悉Python/C++。' },
  { track: '新媒体', q: '新媒体', kw: ['新媒体', '小红书运营', '内容运营'], title: '小红书新媒体运营实习生', co: '完美日记', jd: '负责品牌小红书账号日常内容策划、爆文选题、KOL达人合作跟进及投放ROI复盘。' },
  { track: '电商运营', q: '运营', kw: ['运营', '电商运营', '活动运营'], title: '电商活动运营实习生', co: '淘天集团', jd: '协助大促会场活动策划、商家运营与选品排期，跟进点击率与转化率数据复盘。' },
  { track: '跨境出海', q: '跨境电商', kw: ['跨境电商', 'TikTok', '海外运营', '出海'], title: 'TikTok海外运营实习生', co: 'Anker', meta: '批发/零售', jd: '负责海外社媒内容运营、跨境电商选品推广与海外红人建联，提升独立站GMV转化。' },
  { track: '市场品牌', q: '市场策划', kw: ['市场策划', '品牌运营', '市场'], title: '品牌市场策划实习生', co: '欧莱雅', jd: '协助新品上市整合营销方案策划、媒介投放跟进、竞品市场调研及线下活动执行。' },
  { track: '用研', q: '市场', kw: ['用户研究', '市场调研', '消费者洞察'], title: '用户研究实习生', co: '米哈游', jd: '协助开展玩家深访、问卷设计与定量数据分析，输出消费者洞察报告支持产品决策。' },
  { track: '财务BP', q: '财务BP', kw: ['财务BP', '财务分析'], title: '财务BP实习生', co: '字节跳动', jd: '支持业务线月度经营分析、预算编制跟踪与成本分析，协助业财融合专项测算。' },
  { track: '审计财务', q: '财务', kw: ['财务', '审计', '会计'], title: '审计实习生', co: '普华永道', jd: '参与年度财务报表审计底稿编制、科目核对、抽凭测试及客户财税合规核查。' },
  { track: '投行行研', q: '行业研究', kw: ['行业研究', '行研', '投行'], title: 'TMT行业研究实习生', co: '中金公司', jd: '协助撰写AI算力行业深度研报，搭建上市公司财务预测与DCF估值模型，整理Wind数据。' },
  { track: '战略咨询', q: '战略', kw: ['战略', '咨询', 'PTA'], title: '战略咨询PTA实习生', co: '罗兰贝格', jd: '协助项目组开展专家访谈纪要整理、竞品商业模式研究、市场规模测算与战略规划PPT制作。' },
  { track: '供应链', q: '供应链', kw: ['供应链', '采购', '履约'], title: '供应链计划实习生', co: '京东物流', meta: '物流', jd: '参与全国仓网库存预测、S&OP排产协同与履约时效优化，降低滞销库存成本。' },
  { track: '设计UI', q: '视觉设计', kw: ['视觉设计', 'UI设计', '交互设计'], title: 'UI交互设计实习生', co: '哔哩哔哩', jd: '参与App核心模块界面设计、交互原型制作与设计规范组件库维护，熟练使用Figma。' },
  { track: '生物医药', q: '生物', kw: ['生物', '医药', '临床'], title: '临床研究实习生', co: '恒瑞医药', jd: '协助临床试验方案资料整理、医学文献检索与药物警戒数据核查，了解GCP规范。' },
  { track: '法务合规', q: '法务', kw: ['法务', '合规', '知识产权'], title: '法务合规实习生', co: '蚂蚁集团', jd: '协助日常业务合同审查、法律法规研究、数据合规评估与知识产权保护支持。' },
  { track: '人力资源', q: '人力资源', kw: ['人力资源', '招聘', 'HRBP'], title: '技术招聘实习生(HR)', co: '网易', jd: '协助技术岗人才寻访、简历初筛、面试协调安排及雇主品牌校园宣传活动支持。' },
];

const BAD_CASES = [
  { track: '电销', q: '运营', kw: ['运营'], title: '电话销售实习生', co: '某商贸', jd: '负责电话外呼开发潜在客户，完成每月销售业绩指标，底薪加提成。' },
  { track: '陌拜', q: '市场', kw: ['市场'], title: '市场地推专员实习', co: '某科技', jd: '负责线下陌生拜访拓展商户，地推拉新获客，按单结算提成。' },
  { track: '外包', q: '后端开发', kw: ['后端', 'Java'], title: 'Java外包驻场实习生', co: '某劳务派遣', jd: '劳务派遣外包岗位，驻场客户现场进行基础维护。' },
  { track: '纯标注', q: '数据分析', kw: ['数据', 'AI'], title: 'AI数据标注员实习生', co: '某数据工厂', jd: '无需编程，按规范对图片进行手工拉框打标，计件按件计酬。' },
  { track: '遥操作数采', q: '算法', kw: ['算法', '机器人'], title: '机器人采集操作实习生', co: '某数采公司', jd: '每天操作遥操作设备操控机器狗进行数据采集，无需代码。' },
  { track: '纯打杂', q: '数据分析', kw: ['数据分析'], title: '数据助理实习生', co: '某公司', jd: '负责每日台账登记、流程审批、报表更新与日常巡检，协助上级日常工作和素材整理。' },
  { track: '房产经纪', q: '市场', kw: ['市场'], title: '置业顾问实习生', co: '某房产', jd: '负责带看房源、房产经纪促成成交。' },
  { track: '培训招生', q: '运营', kw: ['运营'], title: '课程顾问招生实习生', co: '某教培', jd: '负责电话邀约家长试听课程，完成招生业绩指标。' },
  { track: '非实习', q: '后端开发', kw: ['后端'], title: 'Java高级工程师(3-5年)', co: '某科技', text: '3-5年 本科', jd: '负责核心系统架构设计与后端研发，要求3年以上经验。' },
  { track: '文职审核', q: '数据分析', kw: ['数据'], title: '基地数据审核专员实习', co: '某外包', jd: '负责基地数据审核与核查，只需基本的电脑操作，偏文职包教包会。' },
];

let goodPass = 0;
const goodMiss = [];
for (const c of GOOD_CASES) {
  const rec = {};
  const cfg = { query: c.q, keywords: c.kw, excludeKeywords: InternRules.defaults.excludeKeywords, excludeCompanies: [], jobType: '实习' };
  const reason = InternRules.check(
    { title: c.title, company: c.co, text: c.text || '4天/周 3个月 本科', salary: '200-300元/天' },
    cfg,
    { description: '职位描述：' + c.jd, companyInfo: c.meta || '互联网' },
    rec
  );
  if (!reason) goodPass++;
  else goodMiss.push({ track: c.track, title: c.title, reason, score: rec.fitScore, signals: rec.fitSignals });
}

let badBlock = 0;
const badLeak = [];
for (const c of BAD_CASES) {
  const rec = {};
  const cfg = { query: c.q, keywords: c.kw, excludeKeywords: InternRules.defaults.excludeKeywords, excludeCompanies: [], jobType: '实习' };
  const reason = InternRules.check(
    { title: c.title, company: c.co, text: c.text || '5天/周 3个月 本科', salary: '150元/天' },
    cfg,
    { description: '职位描述：' + c.jd, companyInfo: c.meta || '互联网' },
    rec
  );
  if (reason) badBlock++;
  else badLeak.push({ track: c.track, title: c.title, score: rec.fitScore, signals: rec.fitSignals });
}

console.log(`=== L1+L2 Cold-Start Benchmark (No API, No Resume) ===`);
console.log(`Good Recall : ${goodPass}/${GOOD_CASES.length} (${((goodPass / GOOD_CASES.length) * 100).toFixed(1)}%)`);
console.log(`Bad Block   : ${badBlock}/${BAD_CASES.length} (${((badBlock / BAD_CASES.length) * 100).toFixed(1)}%)`);
if (goodMiss.length) console.log('MISSED GOOD:', JSON.stringify(goodMiss, null, 2));
if (badLeak.length) console.log('LEAKED BAD :', JSON.stringify(badLeak, null, 2));
if (goodPass < GOOD_CASES.length || badBlock < BAD_CASES.length) process.exit(1);
