function boardSearch(){
 const b=document.getElementById('openFastSearch'),out=document.getElementById('fastSearchInfo')
 b.onclick=async()=>{
  if(b.disabled)return
  b.disabled=true
  const word=encodeURIComponent(document.getElementById('ncKeyword')?.value.trim()||(await chrome.storage.local.get('ba_config')).ba_config?.query||'')
  const urls=['https://www.zhipin.com/web/geek/job?jobType=1902','https://www.nowcoder.com/jobs/intern/center?recruitType=2&search='+word,'https://www.shixiseng.com/interns?type=intern']
  const results=await Promise.allSettled(urls.map(async url=>{

    return chrome.tabs.create({url,active:false})
   }))
  out.textContent='已打开 '+results.filter(x=>x.status==='fulfilled').length+'/3 页，请核对登录状态和筛选条件'
  b.disabled=false
 }
}
;(async()=>{
 const $=id=>document.getElementById(id),btn=$('openFastSearch'),out=$('fastSearchInfo')
 const popup=!!$('fastArea'), wrap=btn.parentElement
 if(popup&&parent!==window){wrap.hidden=true;wrap.style.display='none';return}
 if(!popup){boardSearch();return}
 btn.disabled=true
 await Promise.all([window.bossReady,window.cityReady])
 const presets=[
 [
  "🔥 AI Agent / 大模型应用开发",
  "大模型",
  "Agent,智能体,AI Agent,大模型应用,LLM,RAG,AI应用,AI开发,AI工程,Prompt,多智能体,工作流,Workflow,MCP,LangGraph,LangChain,大模型开发,大模型工程,AIGC,生成式AI,AI后端,智能应用,AI平台"
 ],
 [
  "🔥 FDE / 前线部署 & AI 解决方案",
  "解决方案",
  "前线部署,FDE,Forward Deployed,解决方案,AI解决方案,售前解决方案,大模型解决方案,技术解决方案,行业解决方案,AI交付,大模型交付,客户成功技术,技术顾问,架构师,AI架构,应用架构,部署工程师,现场应用,FAE,Solution Architect,Solutions Engineer"
 ],
 [
  "🔥 AI Eval / 大模型评测与数据",
  "评测",
  "大模型评测,模型评测,模型评估,AI评测,算法评测,评测工程师,评估工程师,AI Eval,Evaluation,Benchmark,数据合成,数据构建,对齐,RLHF,SFT,后训练,Prompt工程,模型质量,AI测试,大模型测试,安全评测,红队测试"
 ],
 [
  "🔥 Data Agent / 数据智能开发",
  "数据分析",
  "Data Agent,数据智能,数据开发,数仓,数据仓库,数据工程,数据平台,BI开发,Text2SQL,NL2SQL,ChatBI,智能分析,数据分析,商业智能,数据治理,指标平台,ETL,大数据开发,Data Engineer,Analytics Engineer"
 ],
 [
  "🔥 AI 产品经理",
  "AI产品经理",
  "AI产品经理,AI产品,大模型产品,Agent产品,智能体产品,AIGC产品,策略产品,数据产品,平台产品,技术产品,商业化产品,增长产品,产品经理,AI PM,AI Product Manager"
 ],
 [
  "🔥 财务 BP / 商业财务分析",
  "财务BP",
  "财务BP,商业财务,财务分析,经营分析,FP&A,业财融合,财务管理,预算分析,成本分析,财务规划,财务实习,经分,商业分析,Finance BP,Financial Analyst"
 ],
 [
  "🔥 量化研究 / 量化开发",
  "量化",
  "量化,量化研究,量化开发,量化策略,量化交易,因子挖掘,策略研究,金融工程,金工,Quant,Quantitative Researcher,Quantitative Developer,Alpha,回测,高频交易"
 ],
 [
  "🔥 商业分析 / 经营分析 (BA)",
  "商业分析",
  "商业分析,经营分析,业务分析,策略分析,商业智能,数据分析,商业化分析,用户分析,增长分析,电商分析,经分,商分,BA,Business Analyst,Commercial Analysis"
 ],
 [
  "🔥 战略发展 / 战略投资 / 咨询 PTA",
  "战略",
  "战略,战略分析,战略发展,战略投资,战略BP,战略规划,业务战略,咨询,管理咨询,PTA,行研,行业研究,竞品分析,商业模式,Strategy,Corp Dev,Consulting"
 ],
 [
  "🔥 商业化 / 电商与社区运营",
  "运营",
  "商业化,内容运营,社区运营,电商运营,商家运营,活动运营,用户运营,增长运营,达人运营,KOL运营,小红书运营,直播运营,品类运营,垂类运营,Operations"
 ],
 [
  "🔥 新媒体 / 小红书与抖音运营",
  "新媒体",
  "新媒体,新媒体运营,小红书运营,抖音运营,短视频运营,内容运营,社媒运营,自媒体,达人运营,KOL运营,账号运营,爆文,选题策划,内容策划,社群运营,私域运营,Social Media"
 ],
 [
  "🔥 跨境电商 / 出海本地化运营",
  "跨境电商",
  "跨境电商,出海,海外运营,亚马逊,亚马逊运营,TikTok,TikTok运营,独立站,Shopify,全球购,海外社媒,海外营销,本地化,跨境运营,外贸,Global Operations,Cross-border"
 ],
 [
  "🔥 供应链 / 采购与履约管理",
  "供应链",
  "供应链,供应链运营,供应链管理,供应链计划,采购,采购助理,物流运营,仓储物流,履约,履约策略,计划专员,S&OP,关务,Supply Chain,Procurement"
 ],
 [
  "🔥 投行 IBD / 券商行研 / PE·VC",
  "行业研究",
  "行业研究,行研,投行,IBD,券商,研报,一级市场,二级市场,PE,VC,投资实习,风险投资,私募,公募,固收,权益研究,宏观研究,买方,卖方,Equity Research,Investment Banking"
 ],
 [
  "🔥 用户研究 / 消费者洞察 (UXR)",
  "市场",
  "用户研究,用研,消费者洞察,市场调研,定性研究,定量研究,体验研究,问卷分析,深访,UX研究,UXR,User Research,Consumer Insights,Market Research"
 ],
 [
  "🔥 AI 训练师 / 提示词 & AIGC 内容",
  "AI训练师",
  "AI训练师,提示词,Prompt,AIGC,AI内容,AI创意,AI写作,AI标注,数据标注,大模型训练师,AI运营,多模态内容,AI视频,AI设计,Prompt Engineer"
 ],
 [
  "🔥 芯片 IC / 硬件 & 智能终端",
  "硬件",
  "硬件,硬件工程师,IC设计,IC验证,数字IC,模拟IC,芯片,半导体,PCB,嵌入式,固件,驱动,FPGA,射频,结构设计,智能硬件,AI硬件,Hardware,ASIC,Firmware"
 ],
 [
  "计算机科学 / 软件工程",
  "后端开发",
  "后端,服务端,Java,Python,软件开发,研发工程师,后台开发,后台研发,后端研发,服务端研发,软件工程师,软件研发,应用开发,应用研发,平台开发,平台研发,系统开发,系统研发,全栈,前端,客户端开发,移动端开发,Android,iOS,测试开发,自动化测试,基础架构,基础平台,中间件,数据库开发,分布式系统,云原生,云计算,微服务,Golang,Go开发,C++,C#,Rust,PHP,JavaScript,TypeScript,Node.js,Web开发,AI应用,Agent,智能体,大模型应用,研发效能,开发工具,数据开发,Software Engineer,Software Developer,Backend,Back-end,Full Stack,Frontend,Front-end,SDE Intern"
 ],
 [
  "人工智能 / 机器学习",
  "算法",
  "算法,机器学习,深度学习,大模型,Agent,智能体,AI应用,人工智能,智能算法,模型训练,模型推理,模型评测,模型评估,模型优化,算法评测,机器视觉,计算机视觉,自然语言处理,多模态,推荐系统,搜索推荐,搜广推,强化学习,生成式AI,AI开发,AI工程,AI产品,AI平台,大语言模型,知识图谱,向量检索,推理加速,具身智能,LLM,AIGC,NLP,RAG,AI Agent,Machine Learning,Deep Learning,Computer Vision,Applied Scientist,ML Engineer"
 ],
 [
  "数据科学 / 统计学 / 数学",
  "数据分析",
  "数据分析,数据科学,商业分析,数据挖掘,经营分析,业务分析,策略分析,用户分析,增长分析,运营分析,产品分析,商业智能,数据运营,分析师,统计分析,定量分析,数据建模,数据工程,数据开发,数据仓库,数仓,数据治理,数据可视化,BI开发,BI分析,数据产品,商业策略,指标体系,Data Analyst,Data Analytics,Data Science,Data Scientist,Data Engineer,Business Analyst"
 ],
 [
  "产品 / 信息管理",
  "产品经理",
  "产品经理,产品助理,产品运营,产品策划,产品实习,产品专员,产品设计,产品分析,产品策略,策略产品,平台产品,数据产品,增长产品,商业化产品,用户产品,产品研发管理,中台产品,产品管理,产品项目,AI产品,智能产品,技术产品,产品规划,需求分析,Product Manager,Product Intern,Product Operations,Product Analyst"
 ],
 [
  "金融 / 经济学",
  "金融",
  "金融,研究员,投研,量化,证券,风控,投资分析,行业研究,宏观研究,投资研究,权益研究,固定收益,资产管理,基金,投资银行,投行,股权投资,信用分析,风险管理,风险策略,经济研究,信贷分析,Equity Research,Investment Analyst,Risk Analyst,Asset Management"
 ],
 [
  "会计 / 财务管理",
  "财务",
  "财务,会计,审计,税务,财务分析,财务BP,财务管理,财务共享,财务规划,财务核算,管理会计,成本分析,财务控制,资金管理,内审,内控,税收,预算管理,会计师,财会,财税,FP&A,Finance Intern,Financial Analyst,Accounting,Audit Intern,Tax Intern"
 ],
 [
  "电子信息 / 通信工程",
  "嵌入式",
  "嵌入式,硬件,通信工程师,FPGA,电子工程,电路设计,模拟电路,数字电路,集成电路,通信研发,通信算法,通信技术,信号处理,射频,天线,芯片,半导体,单片机,固件,驱动开发,物联网,电气工程,电源设计,PCB,IC设计,IC验证,MCU,Firmware,Embedded,Hardware Engineer"
 ],
 [
  "机械 / 自动化",
  "机械设计",
  "机械,自动化,机电,机器人,机械工程,机械研发,结构工程,结构设计,工业工程,制造工程,工艺工程,设备工程,控制工程,运动控制,电控,机电一体化,智能制造,仿真工程,模具设计,机械制图,电气设计,产线设计,精密制造,PLC,CAE,CAD设计,Mechanical Engineer,Robotics,Automation Engineer"
 ],
 [
  "市场营销 / 广告学",
  "市场策划",
  "市场策划,品牌策划,品牌运营,市场研究,市场分析,消费者洞察,市场调研,品牌管理,品牌传播,整合营销,营销策划,活动策划,创意策划,数字营销,市场洞察,品牌战略,广告策划,品牌实习,公关传播,Marketing Intern,Brand Intern,Market Research,Consumer Insights"
 ],
 [
  "新闻传播 / 中文",
  "内容运营",
  "内容运营,新媒体,编辑,文案,内容策划,内容编辑,内容创作,内容制作,新闻采编,撰稿,记者,出版,传播策划,视频策划,编导,品牌传播,公关实习,媒体运营,项目策划,社交媒体,采编,选题策划,Editorial,Copywriter,Content Marketing,Social Media"
 ],
 [
  "视觉传达 / 设计",
  "视觉设计",
  "视觉设计,平面设计,UI设计,交互设计,视觉传达,品牌设计,动效设计,界面设计,用户体验,体验设计,数字设计,插画,美术设计,创意设计,包装设计,游戏界面,三维设计,3D设计,用户研究,UX设计,UI/UX,Graphic Design,Visual Design,UX Research,Interaction Design"
 ],
 [
  "生物 / 医药",
  "生物",
  "生物,医药,临床,药物,制药,医学事务,医学信息,医学写作,医学研究,药学,药理,药代,药品注册,药物警戒,医疗器械,药品研发,分子实验,细胞实验,基因组,免疫学,微生物,健康经济,Clinical Research,Medical Affairs,Pharmacovigilance,Bioinformatics"
 ],
 [
  "法学 / 法律",
  "法务",
  "法务,律师,合规,法律,律师助理,知识产权,专利,商标,诉讼,仲裁,争议解决,法律研究,合同管理,公司治理,数据保护,隐私保护,法规事务,Legal Intern,Paralegal,Compliance,Intellectual Property"
 ],
 [
  "人力资源管理",
  "人力资源",
  "人力资源,人事,招聘,HR,人才发展,人才获取,人才管理,组织发展,组织文化,企业文化,绩效管理,薪酬福利,培训发展,学习发展,雇主品牌,员工关系,人力运营,人才寻访,人才招募,人力分析,HRBP,Talent Acquisition,Human Resources,People Operations"
 ]
]
 const panel=document.createElement('div')
 panel.id='quickPrefs'
 panel.innerHTML='<div class="qpLine"><label>快捷模板 · 可选<select id="qpMajor"><option value="">自定义</option></select></label><div id="qpWord"></div></div><div id="qpTags"></div><small id="qpState" role="status"></small>'
 $('fastSummary').before(panel)
 const major=$('qpMajor'),q=$('query'),k=$('keywords'),state=$('qpState')
 const RECENT_PRESET_KEY='biRecentPresets',RECENT_QUERY_KEY='biRecentQueries'
 const readArr=key=>{try{const a=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(a)?a:[]}catch{return []}}
 const pushRecent=(key,val,max)=>{const v=String(val||'').trim();if(!v)return;const next=[v,...readArr(key).filter(x=>x!==v)].slice(0,max);localStorage.setItem(key,JSON.stringify(next))}
 function renderMajorOptions(selected){
  const recents=readArr(RECENT_PRESET_KEY)
  const ordered=[
   ...recents.map(n=>presets.find(p=>p[0]===n)).filter(Boolean),
   ...presets.filter(p=>!recents.includes(p[0]))
  ]
  major.replaceChildren(new Option('自定义',''))
  for(const [name] of ordered){
   const labelTxt=recents.includes(name)?'★ 最近 · '+name:name
   major.add(new Option(labelTxt,name))
  }
  major.value=selected||''
 }
 renderMajorOptions('')
 const qList=document.createElement('datalist')
 qList.id='biRecentQueries'
 document.body.append(qList)
 q.setAttribute('list','biRecentQueries')
 function renderQueryHistory(){
  qList.replaceChildren(...readArr(RECENT_QUERY_KEY).map(w=>new Option(w)))
 }
 renderQueryHistory()
 const label=q.closest('label')
 label.firstChild.textContent='站内搜索词 '
 const req=document.createElement('span')
 req.textContent='* 必填'
 req.style.cssText='color:#d93025;font-size:12px;font-weight:700'
 label.insertBefore(req,q)
 const syncQueryBorder=()=>{
  const empty=!q.value.trim()
  q.style.borderColor=empty?'#e5484d':''
  q.style.background=empty?'#fff5f5':''
 }
 q.addEventListener('input',syncQueryBorder)
 setTimeout(syncQueryBorder,120)
 $('qpWord').append(label)
 $('qpWord').parentNode.prepend($('qpWord'))
 q.placeholder='输入任意职位'
 k.closest('label').firstChild.textContent='岗位偏好词 · BOSS 用于详情评分，实习僧用于筛选'
 k.rows=2
 $('qpTags').append(k.closest('label'))
 panel.append(document.querySelector('.cityHead'),$('cityCards'),$('cityPicker'))
 $('prefsFold').querySelector('summary').textContent='高级设置 · 排除词、薪资与上限'
 $('channelPicker').after(btn,out)
 document.querySelector('main').append(wrap)
 $('fastArea').after($('not-on-page-hint'))
 $('fastSummary').before($('channelPicker'))
 $('fastSummary').after(btn,out)
 document.querySelector('.subtitle').textContent='选方向和城市 → 打开岗位核对 → 确认后投递'
 const get=()=>presets.find(p=>p[0]===major.value)
 major.value=localStorage.getItem('quickMajor')||''
 if(get()&&!splitList(k.value).length)major.value=''
 

 const ex=$('excludeKeywords')
 const split=t=>t.split(/[,，、;；\n]+/).map(x=>x.trim()).filter(Boolean)
 const norm=t=>t.normalize('NFKC').toLowerCase().replace(/\s/g,'')
 const unique=t=>[...new Map(split(t).map(w=>[norm(w),w])).values()]
 const info=document.createElement('small'),more=document.createElement('button'),fix=document.createElement('button')
 const bar=document.createElement('div')
 bar.style.cssText='display:flex;gap:6px;align-items:center;flex-wrap:wrap'
 for(const b of [more,fix]){b.type='button';b.style.cssText='width:auto;padding:3px 7px;color:#065fc1;background:#edf4ff;font-size:12px;border-radius:7px'}
 bar.append(info,more,fix);$('qpTags').after(bar)
 let expanded=false
 const conflicts=()=>unique(ex.value).filter(x=>unique(k.value).some(w=>norm(w).includes(norm(x))))
 function describe(){
  const count=unique(k.value).length,blocked=conflicts()
  info.textContent=count+' 个筛选词 · 逗号分隔'
  more.hidden=count<5
  more.textContent=expanded?'收起':'展开全部'
  k.style.height=expanded?'min(210px,35vh)':'56px'
  fix.hidden=!blocked.length
  fix.textContent='解除 '+blocked.length+' 个排除冲突'
  fix.title=blocked.join('、')
 }
 more.onclick=()=>{expanded=!expanded;describe()}
 fix.onclick=()=>{
  const blocked=conflicts()
  if(!confirm('从排除词中移除以下项目？将影响后续筛选。\n'+blocked.join('、')))return
  ex.value=split(ex.value).filter(x=>!blocked.includes(x)).join(', ')
  undo.hidden=false;save()
 }
 ex.addEventListener('input',describe)
 describe()
 let previous=q.value
 function save(){
  previous=q.value;describe()
  if(q.value.trim()){pushRecent(RECENT_QUERY_KEY,q.value.trim(),10);renderQueryHistory()}
  localStorage.setItem('quickMajor',major.value)
  $('config-form').dispatchEvent(new Event('input'))
  saveConfig(readConfigFromForm()).then(()=>state.textContent='已保存到本机').catch(()=>state.textContent='保存失败，请重试')
 }
 const undo=document.createElement('button')
 undo.type='button';undo.textContent='撤销换词';undo.hidden=true
 undo.style.cssText='width:auto;font-size:12px;background:#edf4ff;color:#065fc1;padding:4px 9px;border:0;border-radius:9px'
 state.before(undo)
 let prior=[major.value,q.value,k.value,ex.value]
 undo.onclick=()=>{[major.value,q.value,k.value,ex.value]=prior;undo.hidden=true;save()}
 function remember(){if(undo.hidden)prior=[major.value,q.value,k.value,ex.value]}
 for(const el of [q,k,major])el.addEventListener('focus',remember)
 $('fastSummary').onclick=()=>{q.focus();q.select()}
 major.onchange=()=>{
  undo.hidden=false
  const p=get()
  if(p){q.value=p[1];k.value=p[2];const blocked=conflicts();if(blocked.length)ex.value=split(ex.value).filter(x=>!blocked.includes(x)).join(', ');pushRecent(RECENT_PRESET_KEY,p[0],6);renderMajorOptions(p[0])}else{q.focus()}
  save()
 }
 q.oninput=()=>{
  undo.hidden=false; if(!k.value.trim()||k.value.trim()===previous.trim())k.value=q.value
  save()
 }
 k.oninput=()=>{undo.hidden=false;if(!k.value.trim())major.value='';save()}
 const picks=()=>[$('pickBoss').checked,jobMode!=='full'&&$('pickNC').checked,jobMode!=='full'&&$('pickSX').checked]
 function draw(){
  const n=picks().filter(Boolean).length
  btn.disabled=!n
  btn.textContent=n?'打开 '+n+' 个平台搜'+(jobMode==='full'?'全职':'实习'):'请先选择渠道'
  out.textContent='仅打开列表，不投递。BOSS 预览首城，牛客和实习僧在投递时筛城市。'
 }
 $('channelPicker').addEventListener('change',draw)
 new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['data-kind']})
 draw()
 btn.onclick=async()=>{
  const c=readConfigFromForm(),word=encodeURIComponent(c.query.trim()),chosen=picks()
  const urls=[InternRules.url(c.cities[0],c.query,c.jobType,window.bossWebFilters),'https://www.nowcoder.com/jobs/intern/center?recruitType=2&search='+word,'https://www.shixiseng.com/interns?type=intern&keyword='+word+'&page=1'].filter((u,i)=>chosen[i])
  btn.disabled=true
  try{
   await saveConfig(c)
   const r=await Promise.allSettled(urls.map(async url=>{

    return chrome.tabs.create({url,active:false})
   }))
   out.textContent='已打开 '+r.filter(x=>x.status==='fulfilled').length+'/'+urls.length+' 页，未投递。请核对站内搜索条件。'
  }catch(e){out.textContent=e.message}finally{btn.disabled=false}
 }
})()


