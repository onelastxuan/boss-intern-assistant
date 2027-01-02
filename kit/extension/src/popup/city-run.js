const webChoice=cityEl('bossWebChoice'), webHistory={}
const webKey=()=>globalThis.jobMode==='full'?'bossWebFull':'bossWebIntern'
const webChoiceKey=()=>webKey()+'ChoiceV2'
function drawWeb(){
 const past=webHistory[webKey()]||[]
 const describe=f=>Object.entries(f).map(([k,v])=>({
 industry:v==='100020'?'互联网':'行业 '+v,scale:v==='304,305,306'?'500 人以上':'规模 '+v,
 stage:v===InternRules.classic.stage?'排除未融资':'融资 '+v,degree:'学历 '+v,salary:'薪资 '+v,experience:'经验 '+v,position:'职位 '+v
 }[k]||k+' '+v)).join(' · ')||'不限（推荐，本地规则自动排雷）'
 webChoice.replaceChildren()
 const add=(label,value)=>webChoice.add(new Option(label,value))
 add('不附加网站行业/规模限制（推荐，岗位最多）','{}')
 add('旧版精选 · 互联网 · 500 人以上 · 排除未融资',JSON.stringify(InternRules.classic))
 if(past.length)add('自动沿用上次网站条件','auto')
 past.forEach((f,i)=>add('历史 '+(i+1)+' · '+describe(f),JSON.stringify(f)))
 const value=localStorage.getItem(webChoiceKey())||'{}'
 if(!Array.from(webChoice.options).some(o=>o.value===value))add('已固定 · '+describe(JSON.parse(value)),value)
 webChoice.value=value
 window.bossWebFilters=value==='auto'?past[0]||{}:JSON.parse(value)
 cityEl('bossWebInfo').textContent=describe(window.bossWebFilters)
}
webChoice.onchange=()=>{localStorage.setItem(webChoiceKey(),webChoice.value);drawWeb()}
new MutationObserver(drawWeb).observe(document.documentElement,{attributes:true,attributeFilter:['data-kind']})
chrome.storage.onChanged.addListener((changes,area)=>{
 if(area==='local'&&changes[webKey()]){webHistory[webKey()]=changes[webKey()].newValue;drawWeb()}
})
const webReady=chrome.storage.local.get(['bossWebFull','bossWebIntern']).then(d=>{Object.assign(webHistory,d);drawWeb()})
function initCityQueue(){
 const start=cityEl('cityRun'),stop=cityEl('cityStop'),status=cityEl('cityStatus')
 const name=code=>code==='100010000'?'全国':cityIndex.get(code)?.[1]||code
 function draw(q){
  start.disabled=!!q?.active
  stop.hidden=!q?.active
  if(!q)return
  const cities=q.config.cities
  status.textContent=[q.status+' · '+(q.index+1)+'/'+cities.length+' '+name(cities[q.index]),
   '已结算 '+q.total+' / '+q.config.maxApplications+' 次沟通',
   q.results.map(x=>name(x.code)+' '+x.count).join(' · ')].filter(Boolean).join('\n')
 }
 chrome.storage.session.get('baCityRun').then(d=>draw(d.baCityRun))
 chrome.storage.onChanged.addListener((d,area)=>{if(area==='session'&&d.baCityRun)draw(d.baCityRun.newValue)})
 stop.onclick=()=>chrome.runtime.sendMessage({type:'BA_CITY_STOP'})
 window.bossCityName=name
 window.prepareCityRun=()=>{
  if(start.disabled)throw Error("BOSS 队列已启动")
  if(!savedCities.length)throw Error('请添加城市')
  const cfg=readConfigFromForm(),cap=cityEl('cityCap')
  if(![cap,cityEl('dailyCap'),els.maxApplications,els.salaryMin,els.salaryMax,els.minDelay,els.maxDelay].every(e=>e.reportValidity()))throw Error('请核对 BOSS 上限及间隔')
  if(!cfg.keywords.length||cfg.jobType!=="全职"&&cfg.dailyMax&&cfg.dailyMin>cfg.dailyMax||cfg.maxDelayMs<cfg.minDelayMs)throw Error('请核对关键词、日薪和操作间隔')
  drawWeb()
  cfg.siteFilters=window.bossWebFilters
  cfg.nationwideFallback=globalThis.localBossNationwide===true
  const perCity=Number(cap.value)||cfg.maxApplications
  const summary='BOSS '+cfg.jobType+' 搜索 '+cfg.query+'，依次沟通：'+cfg.cities.map(name).join(' → ')+(cfg.nationwideFallback?' → 全国补投':'')+'\n整批最多 '+cfg.maxApplications+' 次，每城最多 '+Math.min(perCity,cfg.maxApplications)+' 次。使用平台默认招呼，遇到验证或回执异常停止。'
  return {summary,launch:async()=>{
  start.disabled=true
  try{
   await saveConfig(cfg)
   await chrome.storage.local.set({baCityCap:cap.value})
   const r=await chrome.runtime.sendMessage({type:'BA_CITY_START',config:cfg,perCity})
   if(!r?.ok)throw Error(r?.error||'未启动')
  }catch(e){start.disabled=false;throw e}
 }
  }}
 start.onclick=async()=>{
  try{const run=window.prepareCityRun();if(confirm(run.summary))await run.launch()}catch(e){alert(e.message)}
 }
 window.cityReady=Promise.all([webReady,window.bossReady]).then(()=>chrome.storage.local.get('baCityCap')).then(d=>cityEl('cityCap').value=d.baCityCap||'')
}
initCityQueue()

