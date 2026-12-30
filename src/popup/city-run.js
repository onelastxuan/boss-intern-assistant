function initCityQueue(){
 const start=cityEl('cityRun'),stop=cityEl('cityStop'),status=cityEl('cityStatus')
 const name=code=>cityIndex.get(code)?.[1]||code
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
 window.prepareCityRun=()=>{
  if(start.disabled)throw Error("BOSS 队列已启动")
  if(!savedCities.length)throw Error('请添加城市')
  const cfg=readConfigFromForm(),cap=cityEl('cityCap')
  if(![cap,cityEl('dailyCap'),els.maxApplications,els.salaryMin,els.salaryMax,els.minDelay,els.maxDelay].every(e=>e.reportValidity()))throw Error('请核对 BOSS 上限及间隔')
  if(!cfg.keywords.length||cfg.jobType!=="全职"&&cfg.dailyMax&&cfg.dailyMin>cfg.dailyMax||cfg.maxDelayMs<cfg.minDelayMs)throw Error('请核对关键词、日薪和操作间隔')
  const perCity=Number(cap.value)||cfg.maxApplications
  const summary='BOSS '+cfg.jobType+' 搜索 '+cfg.query+'，依次沟通：'+cfg.cities.map(name).join(' → ')+'\n整批最多 '+cfg.maxApplications+' 次，每城最多 '+Math.min(perCity,cfg.maxApplications)+' 次。使用平台默认招呼，遇到验证或回执异常停止。'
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
 window.cityReady=chrome.storage.local.get('baCityCap').then(d=>cityEl('cityCap').value=d.baCityCap||'')
}
initCityQueue()

