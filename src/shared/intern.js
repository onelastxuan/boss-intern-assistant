'use strict';
const InternRules = (() => {
  const industries = Object.freeze({'互联网':'100020','人工智能':'100028','大数据':'100005'});
  const defaults = {
    keywords: '数据分析,数据开发,数据工程,数据挖掘,数据科学,数据平台,数据仓库,数仓,数据治理,数据质量,数据智能,数据产品,商业分析,业务分析,策略分析,风控策略,供应链分析,BI开发,BI分析,商业智能,ChatBI,智能问数,Text2SQL,TextToSQL,NL2SQL,Agent,智能体,大模型应用,大模型开发,大模型研发,大模型工程,大模型平台,LLM应用,AI应用,AI研发,AI开发,AI工程,AI平台,AI工具,AI工作流,RAG开发,RAG应用,知识库研发,信息检索,检索增强,搜索算法,机器学习,模型评测,模型评估,模型测评,AI评测,AI评估,AI产品,产品实习生AI,产品经理实习生AI,智能产品经理,策略产品,算法产品,大模型产品,AI策略,产品经理,Python开发,Python工程师,后端开发,后端研发,服务端开发,服务端研发,全栈开发,软件开发,测试开发,FDE,前沿部署,前置部署,驻场开发'.split(','),
    excludeKeywords: ['外包','派遣','猎头','劳务','电话客服','培训招生','直播带货','人力资源','课程顾问'],
    excludeCompanies: [], maxApplications: 10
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
  const sales = /销售|电销|网销|直销|行销|面销|渠道经理|渠道销售|市场推广|客户拓展|客户开发|业务拓展|商务专员|售楼|营销顾问|地推|商务拓展|商务开发|商务代表|商务经理|客户经理|客户代表|客户顾问|招商|拓客|渠道开发|渠道拓展|售前|房产经纪|置业顾问|理财顾问|电话邀约|招生|带货|保险代理|sales|businessdevelopment|bd|招聘专员|人事实习|数据标注|数据采集员|标注员|纯标注|内容运营|社群运营|助播|客服专员/;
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
  function check(job,cfg,detail){
    const title=normalize(job.title),company=normalize(job.company);
    if(!title||!company)return '职位或公司缺失';

    if(/数据标注|数据采集员|标注员|纯标注|内容运营|社群运营|助播/.test(title))return '标注、采集或纯运营';
    if(sales.test(title)||duties.test(title)||/hr|人力|招聘|客服/.test(title))return '销售、拓客或招聘';
    if(cfg.jobType!=="全职"&&/兼职|社招|全职岗位|非实习|不招实习|限27届|劳务派遣|外包岗位/.test(title))return '岗位性质或届别不符';
    if(cfg.jobType!=="全职"&&(cfg.dailyMin||cfg.dailyMax)){
      const pay=dailySalary(job.salary).match(/^(\d+(?:\.\d+)?)(?:[-~至–—](\d+(?:\.\d+)?))?元\/[天日]$/);
      if(!pay)return '无法确认日薪';
      const low=Number(pay[1]),high=Number(pay[2]||pay[1]);
      if(high<low||!low)return '无法确认日薪';
      if(high<(cfg.dailyMin||0)||cfg.dailyMax&&low>cfg.dailyMax)return '日薪不符合 '+job.salary;
    }
    if(/未融资/.test(job.text||'')||/未融资/.test(detail?.companyInfo||''))return '公司未融资';
    const reason=cfg.jobType==="全职"?fullReason(job,detail):internReason(title,job.text);
    if(reason)return reason;

    const hit=(list,str)=>list?.find(w=>normalize(w)&&str.includes(normalize(w)));
    const bad=hit(cfg.excludeCompanies,company)||hit(cfg.excludeKeywords,title);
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
    if(/(?:^|\s)(房地产|银行|证券|保险|机械设备|教育培训|餐饮|物流|批发\/零售)(?=$|\s)/.test(meta))return '非互联网、人工智能或大数据行业';
    if(!preferredAI&&!job.filters?.industry&&!/(?:^|[\s·|/])(?:人工智能|大数据|互联网|移动互联网|产业互联网|互联网服务|互联网平台|互联网金融|互联网电商)(?=$|[\s·|/])/.test(meta))return '未确认互联网、人工智能或大数据行业';
    const sizes=[...meta.replace(/(\d),(?=\d{3})/g,'$1').matchAll(/(\d+)\s*(?:[-–—~至]\s*\d+\s*人|人\s*以上|人\s*\+)/g)];
    if(sizes.some(m=>Number(m[1])<500)||/人以下/.test(meta))return '不足500人';
    if(!preferredAI&&!sizes.length&&!job.filters?.scale)return '未确认公司规模';
    return '';
  }
  function url(city,query,kind){
    const code=city==='上海'?'101020100':city==='北京'?'101010100':city;
    const u=new URL('https://www.zhipin.com/web/geek/jobs');
    u.search=new URLSearchParams({...(/^\d{9}$/.test(code)?{city:code}:{}),jobType:kind==='全职'?'1901':'1902',stage:'802,803,804,805,806,807,808',industry:Object.values(industries).join(','),scale:'304,305,306',query:query.trim()});
    return u.href.replace(/([?&](?:scale|industry)=)[^&]+/g, part=>part.replaceAll('%2C',','));
  }
  function migrate(old={}){
    const cfg=migrateBase(old);
    if(cfg.matchRevision>=2 || !['数据分析','算法','AI产品','后端开发','FDE'].every(k=>cfg.keywords?.includes(k)))return cfg;
    const words=new Set(cfg.keywords.map(normalize));
    return {...cfg,matchRevision:2,keywords:[...cfg.keywords,...reportAliases.filter(k=>!words.has(normalize(k)))]};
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
      query:'数据分析'};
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
    return '\ufeff'+[['状态或原因','岗位','企业','地点','薪资','链接','招聘者活跃度'],...rows.map(x=>[x.reason||'待核对',x.title,x.company,x.area,x.salary,x.href,x.activity])].map(row=>row.map(escape).join(',')).join('\r\n');
  }
  return {activity,activityReason,today,ledger,industries,dailySalary,defaults,internReason,check,url,migrate,confirmed,csv};
})();
if(typeof module!=='undefined')module.exports=InternRules;

