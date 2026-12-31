;(()=>{
 const $=id=>document.getElementById(id),embedded=window.parent!==window
 const start=$('cityRun'),pause=$('cityPause'),solo=start.onclick
 const status=s=>$('fastSummary').textContent=s
 const picker=$('channelPicker'),foreignBtn=$('foreignQuickRun')
 const picks={boss:$('pickBoss'),nc:$('pickNC')}
 function getChannels(){
  if(embedded)return {boss:true,nc:false,jobs:false}
  return {boss:!!picks.boss?.checked,nc:!!picks.nc?.checked,jobs:false}
 }
 function syncButton(){
  if(embedded){
   if(picker)picker.hidden=true
   if(foreignBtn)foreignBtn.hidden=true
   start.disabled=false
   start.textContent='开始 BOSS 自动投递'
   return
  }
  const ch=getChannels(),names=[]
  if(ch.boss)names.push('BOSS')
  if(ch.nc)names.push('牛客')
  if(!names.length){
   start.disabled=true
   start.textContent='请至少选择 BOSS 或牛客'
  }else{
   start.disabled=false
   start.textContent=names.length===1&&ch.boss?'⚡ 开始 BOSS 自动投递':'⚡ 一键'+(names.length>1?'同时':'')+'投递（'+names.join('+')+'）'
  }
 }
 if(!embedded){
  const defaults={boss:true,nc:false}
  for(const [k,el] of Object.entries(picks)){
   if(!el)continue
   const saved=localStorage.getItem('pickChannelV3_'+k)
   el.checked=saved===null?defaults[k]:saved==='yes'
   el.onchange=()=>{
    localStorage.setItem('pickChannelV3_'+k,el.checked?'yes':'no')
    syncButton()
   }
  }
 }
 syncButton()
 async function openBoardAndLaunch(cfg,ch){
  const base=chrome.runtime.getURL('index.html')
  const contexts=chrome.runtime.getContexts?await chrome.runtime.getContexts({contextTypes:['TAB']}):[]
  const boards=contexts.filter(c=>c.tabId>=0&&c.documentUrl?.split('#')[0]===base)
  const current=await chrome.windows.getCurrent()
  const existing=boards.find(c=>c.windowId===current.id)
  const id=existing?.tabId??(await chrome.tabs.create({url:base+'#both',active:false})).id
  await chrome.storage.session.set({['launchAll:'+id]:{time:Date.now(),cfg,cap:$('cityCap').value,channels:ch}})
 }
 if(foreignBtn)foreignBtn.onclick=async()=>{
  try{
   await ready
   const cfg=readConfigFromForm()
   await openBoardAndLaunch(cfg,{boss:false,nc:false,jobs:true})
   status('已启动外企实验性一键投递，请在工作台查看进度')
  }catch(e){status(e.message)}
 }
 function summary(){
  const c=readConfigFromForm()
  status([c.query||c.keywords[0]||'未设关键词',c.cities.length+' 个城市','整批最多 '+c.maxApplications+' 次'].join(' · '))
 }
 $('cityStop').textContent='停止 BOSS'
 const ready=Promise.all([window.bossReady,window.cityReady])
 ready.then(summary)
 $('config-form').addEventListener('input',summary)
 new MutationObserver(summary).observe($('cityCards'),{childList:true})
 document.addEventListener('invalid',()=>{$('prefsFold').open=true},true)
 start.onclick=async()=>{
  try{
   await ready
   const ch=getChannels()
   if(!ch.boss&&!ch.nc&&!ch.jobs)throw Error('请至少勾选一个投递渠道')
   const cfg=readConfigFromForm()
   if(ch.boss&&!ch.nc&&!ch.jobs){
    try{window.prepareCityRun()}catch(e){$('prefsFold').open=true;throw e}
    return solo()
   }
   await openBoardAndLaunch(cfg,ch)
   status('已启动所选渠道，请在工作台查看进度')
  }catch(e){status(e.message)}
 }
 async function update(q){
  start.hidden=!!q?.active
  pause.hidden=!q?.active||q.status!=='运行中'
  if(!pause.hidden){
   const r=await chrome.tabs.sendMessage(q.tab,{type:'BA_GET_STATE'}).catch(()=>null)
   pause.textContent=r?.paused?'继续 BOSS':'暂停 BOSS'
  }
 }
 chrome.storage.session.get('baCityRun').then(d=>update(d.baCityRun))
 chrome.storage.onChanged.addListener((d,a)=>{if(a==='session'&&d.baCityRun)update(d.baCityRun.newValue)})
 pause.onclick=async()=>{
  const {baCityRun:q}=await chrome.storage.session.get('baCityRun')
  if(q?.active&&q.status==='运行中'){
   const r=await chrome.tabs.sendMessage(q.tab,{type:'BA_PAUSE'}).catch(()=>null)
   if(r)pause.textContent=r.paused?'继续 BOSS':'暂停 BOSS'
   else status('无法暂停，请检查 BOSS 职位页')
  }
 }
})()
