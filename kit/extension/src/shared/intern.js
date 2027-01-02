'use strict';
const InternRules = (() => {
  const industries = Object.freeze({'互联网':'100020','人工智能':'100028','大数据':'100005'});
  const techBlacklist=['Java','C++','C#','.NET','Rust','PHP','Ruby','Scala','Kotlin','Swift','iOS','Android','安卓','鸿蒙','Flutter','前端','Vue','React','Angular','嵌入式','单片机','FPGA','芯片','硬件','驱动','Unity','Unreal','客户端开发','运维','DBA'];
  const goUnban=['Golang','Go开发','Go工程师','Go后端','Go语言'];
  const defaults = {
    keywords: '数据分析,数据开发,数据工程,数据挖掘,数据科学,数据平台,数据仓库,数仓,数据治理,数据质量,数据智能,数据产品,商业分析,业务分析,策略分析,风控策略,供应链分析,BI开发,BI分析,商业智能,ChatBI,智能问数,Text2SQL,TextToSQL,NL2SQL,Agent,智能体,大模型应用,大模型开发,大模型研发,大模型工程,大模型平台,LLM应用,AI应用,AI研发,AI开发,AI工程,AI平台,AI工具,AI工作流,RAG开发,RAG应用,知识库研发,信息检索,检索增强,搜索算法,机器学习,模型评测,模型评估,模型测评,AI评测,AI评估,AI产品,产品实习生AI,产品经理实习生AI,智能产品经理,策略产品,算法产品,大模型产品,AI策略,产品经理,Python开发,Python工程师,后端开发,后端研发,服务端开发,服务端研发,全栈开发,软件开发,测试开发,FDE,前沿部署,前置部署,驻场开发'.split(','),
    excludeKeywords: ['外包','派遣','猎头','劳务','电话客服','培训招生','直播带货','人力资源','课程顾问',...techBlacklist],
    excludeCompanies: [], maxApplications: 60
  };
  const previous=defaults.keywords;
  const extra='大模型算法,自然语言处理,NLP算法,推荐算法,算法工程,AI算法,数据运营分析,数据策略,数据中台,数据建模,业务数据,数据BI,BI工程,数据可视化,数分实习,商分实习,策略实习,产品分析,产品实习生,应用开发,后端实习,前端开发,前端实习,AI测试,AI测评,评测研发,智能问答,知识图谱,检索算法,机器学习平台,提示词工程,大语言模型,生成式AI,LLM开发,向量检索,模型评价'.split(',');
  defaults.keywords=[...new Set([...previous,...extra])];
  const v7=[...defaults.keywords];
  const research=['Agent Memory','智能体记忆','多智能体','长程记忆','记忆系统','大模型','LLM','多模态','强化学习','深度学习','模型训练','模型推理','推理优化','模型微调','模型对齐','具身智能','世界模型','计算机视觉','AI研究','AI Research','机器学习','RAG','向量数据库','上下文工程'];
  const v755=[...new Set([...v7,...research])];
  defaults.keywords='AI,Agent,智能,模型,算法,数据,分析,策略,产品,研发,开发,工程,架构,评测,评估,测评,测试,检索,搜索,推荐,机器学习,深度学习,强化学习,多模态,自然语言,视觉,知识库,知识图谱,记忆,推理,前端,后端,服务端,全栈,数仓,数分,商分,风控,部署,提示词,向量,机器人,LLM,RAG,NLP,BI,SQL,Python,FDE,Memory'.split(',');
  const reportAliases='数据实习,大数据架构,数据合规,中台开发,平台研发,移动端开发,研发实习,SRE,C++,Go工程师,Solutions Architect,AI优化师,强化学习,端到端模型,决策规划,流量策略,战略实习,行研实习,模型语言学,可观测平台,软件研发,数据基础设施,数据架构,平台开发,大数据研发,AI平台研发,业务策略,策略研发,大模型评测'.split(',');
  defaults.keywords=[...new Set([...defaults.keywords,...reportAliases])];
  const normalize = x => String(x??'').normalize('NFKC').toLowerCase().replace(/[\s\u200b-\u200d·_—()【】/／-]/g,'');
  const sales = /销售|电销|网销|直销|行销|面销|渠道经理|渠道销售|市场推广|客户拓展|客户开发|业务拓展|商务专员|售楼|营销顾问|地推|商务拓展|商务开发|商务代表|商务经理|客户经理|客户代表|客户顾问|招商|拓客|渠道开发|渠道拓展|售前|房产经纪|置业顾问|理财顾问|电话邀约|招生|带货|保险代理|sales|businessdevelopment|bd|招聘专员|人事实习|内容运营|社群运营|助播|客服专员/;
  const duties = /销售(额指标|指标|目标|任务|提成|业绩|线索跟进)|开发(潜在|新|目标)客户|客户开发|拓展.{0,5}客户|陌拜|电话外呼|外呼获客|推销|拉新获客|签单|底薪.{0,6}提成|完成.{0,5}业绩指标|促成成交|电话销售|负责.{0,8}销售工作|推广销售|邀约客户|挖掘客户|电话营销|负责获客|电话开发|拓展商户|陌生拜访|客户拓展|商务拓客|电销|地推|商务拓展|意向客户跟进|跟进意向客户/;
  function internReason(title,text){
    const card=String(text||'').normalize('NFKC').replace(/\s/g,'');
    const all=title+card;
    if(/全职(?!实习)|非实习|不招实习|兼职|社招|[1-9]\d*年(?:以上|经验)|\d+[-~–—至]\d+年/.test(all))return '全职或经验要求不符';
    const schedule=/[1-7]天\/周/.test(card)&&/[1-9]\d*个月/.test(card);
    return /实习/.test(all)||schedule?'':'未确认实习';
  }
  function fullReason(job,detail){
    const text=(job.title+' '+job.text+' '+(job.salary||'')).normalize('NFKC')
    if(/兼职|临时工|part[- ]?time|实习|實習|\bintern(?:ship)?\b|[1-7]天\/周|元\/天/i.test(text.replace(/不招实习生?|非实习/g,''))||/实习岗位|仅限在校|实习期间|实习时长/.test(detail?.description||''))return '不符合全职要求'
    return /全职|社招|校招|正式岗|应届生|非实习|[0-9]+年(?:以上|以内|经验)|\d+\s*[-~至]\s*\d+年|\d+(\.\d+)?\s*[-~至]\s*\d+(\.\d+)?\s*[kK]|full[ -]?time/i.test(text)?'':'未确认全职'
  }
  function dailySalary(value){
    // BOSS salary font uses U+E031 for zero, U+E032 for one, etc.
    const text=String(value??'').normalize('NFKC')
      .replace(/[\ue031-\ue03a]/g,c=>String(c.charCodeAt(0)-0xe031))
      .replace(/[\u200b-\u200d\ufeff]/g,'').replace(/[−–—~至]/g,'-');
    return text.match(/(?<![\d.,\ue000-\uf8ff-])(?:\d[\d,]*(?:\.\d+)?\s*-\s*)?\d[\d,]*(?:\.\d+)?\s*元\s*\/\s*[天日]/)?.[0].replace(/[\s,]/g,'')||'';
  }
  // Title triage runs on the card. Duties are evaluated again before contacting anyone.
  function manualDataReason(rawTitle,description=''){
    const clean=x=>normalize(x).replace(/[釆採]/g,'采').replace(/實習/g,'实习');
    const t=clean(rawTitle),d=clean(description);
    const engineering=/(?:采集|标注|数采|采数|录入)(?:与处理|及处理)?(?:系统|平台|工具|框架|软件|算法|管道|链路|服务|sdk|开发|研发|自动化)|(?:爬虫|自动化|分布式|埋点|后端|系统|平台|工具)(?:数据)?采集/;
    const titleRisk=/数据采集|采集员|采集专员|采集实习|采集工程师|数采实习|数采员|采数员|采集操作|采集与标注|数据收集|数据录入|录入员|数据审核员|数据质检员|数据标注|视频标注|图像标注|文本标注|语音标注|标注员|纯标注|打标员|遥操作员|机器人操作员|众包标注/;
    const technical=/开发.{0,12}(?:采集|标注)(?:工具|系统|平台|服务|软件)|(?:采集|标注)(?:工具|系统|平台|软件).{0,8}(?:开发|研发|设计)|开发.{0,6}爬虫|编写.{0,6}(?:脚本|代码)|数据管道|分布式采集|多传感器.{0,20}(?:标定|同步)|特征工程|埋点设计/;
    if(titleRisk.test(t)&&!engineering.test(t)&&!(description&&technical.test(d)))return '人工采集、标注或录入';
    if(!d)return '';
    const manual=/遥操作设备.{0,12}(?:机器狗|机械臂|机器人)|(?:遥控|操控|操作).{0,10}机器狗.{0,50}采集|手动录入|逐帧.{0,22}(?:标|回看)|(?:操作|操控|引导).{0,18}(?:机器人|机械臂|采集设备).{0,30}(?:抓取|采集|摆放|演示|模拟)|(?:真机遥操作|遥操作设备|遥操作机器人).{0,15}采集|(?:无需编程|无需代码|零基础即可|无需技术).{0,18}(?:采集|标注)|(?:手工|人工|手动|按要求|按照规范|按规范|根据标准|按标准).{0,20}(?:数据录入|标注|打标|拉框|采集数据)|(?:数据录入|标注|采集).{0,10}(?:计件|按件计酬)|(?:采集回来的数据|标注结果).{0,8}(?:复核质检|人工审核)|数据录入信息收集|(?:每日|每天).{0,22}(?:浏览|复制|整理).{0,50}(?:录入|填入|摘录)/;
    if(manual.test(d)&&!technical.test(d))return '职责以人工采集、标注或录入为主';
    return '';
  }
  // Offline ranking, one contribution per signal family. No employer-name bonuses.
  function jobFit(rawTitle,description=''){
    const t=normalize(rawTitle);
    const all=normalize(description).replace(/[釆採]/g,'采').split(/去app与boss|工作地址|职位发布者/)[0];
    const body=all.replace(/(?:接受无|无需|要求有?|有无)?(?:数据开发|数据分析|数仓开发|数据平台开发|数据挖掘)经验/g,'').replace(/^.{0,160}?(?:岗位职责|职位职责|工作职责|工作内容|你要做什么|核心职责|职位描述)[:：]?/,'');
    const d=body.split(/任职要求|任职资格|岗位要求|职位要求|技能要求|工作要求[:：]|加分项|我们希望你/)[0]||body;
    const reject=reason=>({score:0,tier:'排除',signals:reason,reason});
    if(/环境检测实验室|化学分析员|化学检验|生物分析实习|实验室分析|研发实习化学|样品检测/.test(t)||/实验室研发工作.{0,10}化学|负责生物分析样品管理|完成样品检测工作|负责.{0,6}理化检测/.test(d))return reject('实验室检测或化学研发');
    if(/量化(?:研究|策略|交易|开发|投研|实习)|算法(?:实习|工程师|研究|研发|开发|岗)|规控模型算法/.test(t)&&!/算法产品|算法评测|算法测试/.test(t))return reject('暂不投算法或量化岗');
    const manual=manualDataReason(rawTitle,description);
    if(manual)return reject(manual);
    if(/(?:基地数据审核|数据审核实习|数据审核专员|图片审核员|视频审核员|内容审核员)/.test(t)&&!/系统|平台|工具|开发/.test(t))return reject('人工审核或质检');
    if(!all)return {score:null,tier:'待看详情',signals:'',reason:''};
    if(/偏文职|包教包会|重复类工作稳定|负责基地数据审核|(?:数据审核|核查).{0,20}基本的电脑操作/.test(d))return reject('人工审核或文职');
    if(/日常读帖|(?:公众号|社媒账号).{0,45}(?:排版编辑|文案撰写|素材归档)|招投标业务合同整理/.test(d))return reject('文案、素材或合同整理');
    if(/传话人.{0,5}执行者|报表更新.{0,25}日常巡检/.test(all))return {score:30,tier:'低匹配',signals:'报表巡检与需求转交',reason:'低匹配或偏事务'};
    if(/(?:量化策略研发|独立开发量化策略|负责.{0,6}因子挖掘|负责.{0,6}量化策略回测|负责.{0,6}规控算法研发)/.test(d))return reject('暂不投算法或量化岗');
    let score=40;
    const signs=[];
    const add=(yes,n,label)=>{if(yes){score+=n;signs.push(label+(n>0?'+':'')+n)}};
    add(/数据分析|分析师|数仓|数据(?:开发|工程|平台|系统|治理|科学|产品)|bi分析|商业分析|业务分析|分析咨询|策略分析|风控分析|agent|智能体|ai产品|产品经理|产品实习|大模型|ai应用|后端|开发|可视化|商分|数据挖掘/.test(t),10,'目标方向');
    add(/数据仓库|数仓|数据管道|etl|指标体系|数据建模|数据模型|埋点|特征构建|数据链路|数据架构|数据分层|数据治理|数据平台|数据标准管理|多传感器|实时计算|自动化|可视化|看板.{0,8}(?:开发|搭建|设计)|(?:开发|搭建|设计).{0,8}看板|数据集.{0,8}(?:建设|构建|处理)|构建.{0,15}数据集/.test(d),22,'数据工程');
    add(/(?:平台|系统|工具|接口|后端|软件|产品|服务|功能|脚本|模块|流程).{0,12}(?:开发|研发|编写|实现|设计)|(?:开发|研发|编写|设计).{0,10}(?:平台|工具|系统|脚本|接口|服务|模块)|数据开发|爬虫|api开发|技术方案/.test(d),20,'工程实现');
    add(/agent|智能体|大模型|llm|知识库建设|rag\b|模型评测|模型评估|预训练|模型迭代|模型训练|模型微调|模型推理|多模态数据|智能化场景|生成模型|提示词/.test(d),20,'AI应用');
    add(/归因|归因分析|异动|漏斗|下钻|留存|建模|实验设计|ab测试|ab实验|统计分析|专题分析|指标建设|预测|模型搭建|量化分析|因果推断|用户行为|特征工程|分析.{0,7}(?:驱动|决策|策略|洞察|原因)|挖掘问题原因|指标异常|经营指标.{0,45}策略制定|交易行为进行分析|分析解决方案|策略优化|风险分析|数据挖掘/.test(d),20,'分析方法');
    add(/需求(?:调研|分析|挖掘|文档)|产品(?:设计|迭代|方案|规划|原型)|原型设计|产品需求|用户研究|用户调研|产品优化|功能设计|prd|业务流程优化/.test(d),16,'产品设计');
    add(/sql|python|pandas|spark|flink|powerbi|tableau|hive|clickhouse|kafka/.test(d),12,'技术工具');
    add(/台账登记|合同整理|流程审批|信息收集.{0,8}整理.{0,5}归档|数据填报审核|日常支出审批|传话人|日常审核与校验|查价.{0,4}比价|竞品比价|日常巡检|数据维护等工作|报表更新|品牌审核标准/.test(d),-22,'事务执行');
    add(/周报.{0,6}月报.{0,10}(?:更新|整理)|上级.{0,8}(?:日常工作|各项数据需求)|基础数据清洗.{0,10}上级|日常读帖|素材整理|图片处理|报表填充|数据填充/.test(d),-18,'报表或素材整理');
    if(!signs.length)signs.push('职责证据不足');
    if(!d||/^(?:接受无|无需|要求有?)?.{0,12}经验$/.test(all)){score=Math.min(score,50);signs.push('职责信息不完整')}
    score=Math.max(0,Math.min(100,score));
    const tier=score>=80?'优先':score>=60?'匹配':score>=35?'待复核':'低匹配';
    return {score,tier,signals:signs.join('、'),reason:score>=60?'':score>=35?'职责待复核':'低匹配或偏事务'};
  }
  function check(job,cfg,detail,record){
    const title=normalize(job.title),company=normalize(job.company);
    if(!title||!company)return '职位或公司缺失';

    const fit=jobFit(job.title,detail?.description);
    if(record)Object.assign(record,{fitScore:fit.score,fitTier:fit.tier,fitSignals:fit.signals});
    if(fit.reason)return fit.reason;
    if(/内容运营|社群运营|助播/.test(title))return '标注、采集或纯运营';
    if(sales.test(title)||duties.test(title)||/hr|人力|招聘|客服/.test(title))return '销售、拓客或招聘';
    if(cfg.jobType!=="全职"&&/兼职|社招|全职岗位|非实习|不招实习|限27届|劳务派遣|外包岗位/.test(title))return '岗位性质或届别不符';
    if(cfg.jobType!=="全职"&&(cfg.dailyMin||cfg.dailyMax)){
      const pay=dailySalary(job.salary).match(/^(\d+(?:\.\d+)?)(?:[-~至–—](\d+(?:\.\d+)?))?元\/[天日]$/);
      if(!pay)return '无法确认日薪';
      const low=Number(pay[1]),high=Number(pay[2]||pay[1]);
      if(high<low||!low)return '无法确认日薪';
      if(high<(cfg.dailyMin||0)||cfg.dailyMax&&low>cfg.dailyMax)return '日薪不符合 '+job.salary;
    }
    const isQuantOrBank=/证券|银行|基金|量化|私募|幻方|九坤|明汯|灵均|衍复|诚奇|佳期|启林|宽德|中金|中信|华泰|国泰君安/.test(company+' '+(detail?.companyInfo||''));
    if(!isQuantOrBank&&(/未融资/.test(job.text||'')||/未融资/.test(detail?.companyInfo||'')))return '公司未融资';
    const reason=cfg.jobType==="全职"?fullReason(job,detail):internReason(title,job.text);
    if(reason)return reason;

    const hit=(list,str)=>list?.find(w=>normalize(w)&&str.includes(normalize(w)));
    const rawTitle=String(job.title??'').normalize('NFKC').trim();
    const hitExclude=list=>list?.find(w=>{
      const raw=String(w??'').normalize('NFKC').trim();
      if(!raw)return false;
      if(/^[a-z0-9.+#-]+$/i.test(raw)){
        const esc=raw.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
        return new RegExp('(?:^|[^a-z])'+esc+'(?:$|[^a-z])','i').test(rawTitle);
      }
      return normalize(raw)&&title.includes(normalize(raw));
    });
    const bad=hit(cfg.excludeCompanies,company)||hitExclude(cfg.excludeKeywords);
    if(bad)return '排除词 '+bad;
    const compact=title.replace(/(?:日常|暑期|寒假|暑假|春季|秋季)?实习生?|工程师|方向|岗位/g,'');
    const preferredAI=/^(商汤科技|商汤|sensetime|商汤科技sensetime)$/.test(company)&&hit([...research,'Agent','智能体'],title);
    const matches=cfg.keywords?.some(w=>{
      const k=normalize(w);
      if(!k)return false;
      if(['ai','bi','rag'].includes(k))return new RegExp('(?:^|[^a-z])'+k+'(?:$|[^a-z])','i').test(String(job.title).normalize('NFKC'))||/chatbi|aigc|aiagent|openai|genai/i.test(job.title)&&title.includes(k);
      return title.includes(k)||compact.includes(k);
    });
    if(!matches && !(cfg.previewOnly===true && cfg.keywords?.length===0))return '职位名未命中';
    if(!detail)return '';
    if(!detail.description?.trim())return '缺少职位描述';
    const meta=String(detail.companyInfo||'').normalize('NFKC');
    if(/(?:^|\s)(房地产|机械设备|教育培训|餐饮|物流|批发\/零售)(?=$|\s)/.test(meta))return '非目标行业';
    return '';
  }
  const classic={industry:'100020',scale:'304,305,306',stage:'802,803,804,805,806,807,808'};
  function siteFilters(params){
    const result={};
    for(const key of ['industry','scale','stage','salary','degree','experience','position','jobLabels','partTime','internDay','internTime']){
      const value=params.get(key);
      if(value&&/^\d{1,12}(,\d{1,12}){0,49}$/.test(value))result[key]=value;
    }
    return result;
  }
  function url(city,query,kind,filters={}){
    const code=city==='上海'?'101020100':city==='北京'?'101010100':city;
    const u=new URL('https://www.zhipin.com/web/geek/jobs');
    u.search=new URLSearchParams({...(/^\d{9}$/.test(code)?{city:code}:{}),jobType:kind==='全职'?'1901':'1902',query:query.trim(),...siteFilters(new URLSearchParams(filters))});
    return u.href;
  }
  function migrate(old={}){
    let cfg=migrateBase(old);
    if(cfg.matchRevision<2 && ['数据分析','算法','AI产品','后端开发','FDE'].every(k=>cfg.keywords?.includes(k))){
      const words=new Set(cfg.keywords.map(normalize));
      cfg={...cfg,matchRevision:2,keywords:[...cfg.keywords,...reportAliases.filter(k=>!words.has(normalize(k)))]};
    }
    if((cfg.techBlacklistVersion||0)<2){
      const unban=new Set(goUnban.map(normalize));
      const cleaned=(cfg.excludeKeywords||[]).filter(w=>!unban.has(normalize(w)));
      const existing=new Set(cleaned.map(normalize));
      const added=techBlacklist.filter(w=>!existing.has(normalize(w)));
      cfg={...cfg,techBlacklistVersion:2,excludeKeywords:[...cleaned,...added]};
    }
    if((cfg.capRevision||0)<1){
      const cur=Number(cfg.maxApplications)||0;
      cfg={...cfg,capRevision:1,maxApplications:cur<60?60:cur,dailyCap:(Number(cfg.dailyCap)||0)<60?100:cfg.dailyCap};
    }
    return cfg;
  }
  function migrateBase(old={}){
    // One-time repair for the saved multi-track resume preset. Respect later edits.
    if(old.rulesVersion===7 && !old.matchRevision &&
       ['数据分析','AI产品','算法','FDE','后端开发','数据运营'].every(k=>old.keywords?.includes(k)) &&
       ['工程','助理','专员'].every(k=>old.excludeKeywords?.includes(k))){
      const aliases='产品实习生,产品经理助理,前端开发,后台开发,数据研发,数据建模,数分实习,商分实习,AI知识工程,大模型实习,大模型训练,LLM后训练,深度学习,自然语言处理,智能体开发,评测系统工程师,客户端研发,软件架构工程师'.split(',');
      return {...old,matchRevision:1,keywords:[...new Set([...old.keywords,...aliases])],
        excludeKeywords:old.excludeKeywords.filter(k=>!['工程','助理'].includes(k))};
    }
    if(old.rulesVersion===7){
      const standard=[previous,v7,v755].some(words=>JSON.stringify(old.keywords)===JSON.stringify(words));
      return standard?{...old,keywords:[...defaults.keywords]}:old;
    }
    if(old.rulesVersion===6){
      const unchanged=JSON.stringify(old.keywords)===JSON.stringify(previous);
      return {...old,rulesVersion:7,keywords:unchanged?[...defaults.keywords]:old.keywords};
    }
    return {...defaults,...old,rulesVersion:7,keywords:[...defaults.keywords],
      excludeKeywords:[...new Set([...defaults.excludeKeywords,...(old.excludeKeywords||[])])],
      query:old.query??''};
  }
  function confirmed(labels,count,value,expected,codes){
    const unique=new Set(labels.map(x=>x.trim()).filter(Boolean));
    if(unique.size)return [...unique].every(x=>expected.includes(x))&&(!count||count===unique.size);
    const selected=(value||'').split(',').filter(Boolean);
    return count>0&&count===selected.length&&new Set(selected).size===count&&selected.every(x=>codes.includes(x));
  }
  function activity(text=''){
    const t=String(text).normalize('NFKC').replace(/\s+/g,'');
    if(/离线|不在线|未在线/.test(t))return '未知';
    if(/当前在线|正在在线|^在线$/.test(t))return '在线';
    if(/今日活跃|今天活跃|刚刚在线|刚刚活跃|\d+分钟前活跃/.test(t))return '今日';
    const hours=Number(t.match(/(\d+)小时前活跃/)?.[1]);
    if(hours>=0)return hours<24?'今日':hours<=72?'近3天':hours<=168?'近7天':'更早';
    if(/昨日活跃|昨天活跃|(?:^|[^0-9])3天内活跃|三天内活跃/.test(t))return '近3天';
    if(/本周活跃|一周内活跃|(?:^|[^0-9])7天内活跃|近7天活跃/.test(t))return '近7天';
    const days=Number(t.match(/(\d+)天前活跃/)?.[1]);
    if(days>=0)return days===0?'今日':days<=3?'近3天':days<=7?'近7天':'更早';
    if(/月内活跃|本月活跃|两周内活跃|半月内活跃|近一个月活跃|周前活跃|月前活跃|长期未活跃|30天内活跃/.test(t))return '更早';
    return '未知';
  }
  function activityReason(label,cfg){
    if(!cfg.activityLimit||cfg.activityLimit==='all')return '';
    if(label==='未知')return cfg.skipUnknown?'活跃度未知':'';
    return ['在线','今日','近3天','近7天','更早'].indexOf(label)>Number(cfg.activityLimit)?'招聘者活跃度不符':'';
  }
  function today(now=Date.now()){return new Date(now+28800000).toISOString().slice(0,10)}
  function ledger(saved,now=Date.now()){
    const date=today(now);
    return saved?.date===date?{...saved}:{date,attempts:0,confirmed:0};
  }
  function csv(rows){
    const escape=v=>{
      let s=String(v??'').replace(/[\r\n]+/g,' ');
      if(/^\s*[=+@-]/.test(s))s="'"+s;
      return '"'+s.replaceAll('"','""')+'"';
    };
    return '\ufeff'+[['状态或原因','岗位','企业','地点','薪资','链接','招聘者活跃度','岗位匹配分','分档','评分依据'],...rows.map(x=>[x.reason||'待核对',x.title,x.company,x.area,x.salary,x.href,x.activity,x.fitScore??"",x.fitTier,x.fitSignals])].map(row=>row.map(escape).join(',')).join('\r\n');
  }
  return {jobFit,manualDataReason,activity,activityReason,today,ledger,industries,dailySalary,defaults,techBlacklist,internReason,check,url,classic,siteFilters,migrate,confirmed,csv};
})();
if(typeof module!=='undefined')module.exports=InternRules;


