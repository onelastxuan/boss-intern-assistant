const bossFrame=$('bossFrame')
bossFrame.addEventListener('load',()=>{
 const d=bossFrame.contentDocument
 for(const selector of ['header','#desk','#not-on-page-hint','#scan','#start-btn','#stop-btn','#pause','#reset','#exportReport','#results']){
  const e=d.querySelector(selector);if(e)e.hidden=true
 }
})
function switchView(){
 const view=['boss','jobs','settings','both','records'].includes(location.hash.slice(1))?location.hash.slice(1):'jobs'
 document.body.dataset.view=view
 for(const b of document.querySelectorAll('#modes button[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===view))
 if(view==='records')window.refreshRecords?.()
 if(view==='settings')$('apiBlock').open=true
 if(view==='both')$('profileBlock').open=false
}
for(const b of document.querySelectorAll('#modes button[data-mode]'))b.onclick=()=>{location.hash=b.dataset.mode}
window.addEventListener('hashchange',switchView)
switchView()
function showCity(q){
 $('bossProgress').textContent=q?'BOSS · '+q.status+' · 城市 '+(q.index+1)+'/'+q.config.cities.length+' · 已结算 '+q.total:'BOSS · 未启动'
}
chrome.storage.session.get('baCityRun').then(d=>showCity(d.baCityRun))
chrome.storage.onChanged.addListener((d,area)=>{if(area==='session'&&d.baCityRun)showCity(d.baCityRun.newValue)})
new MutationObserver(()=>{$('jobsProgress').textContent='外企 · '+$('batchStatus').textContent}).observe($('batchStatus'),{childList:true,subtree:true,characterData:true})
$('runBoth').onclick=async()=>{
 const b=$('runBoth');b.disabled=true
 try{
  const w=bossFrame.contentWindow
  if(!w.prepareCityRun)throw Error('BOSS 页面正在加载，请稍后重试')
  await Promise.all([deskReady,w.bossReady,w.cityReady])
  const run=w.prepareCityRun()
  $('bothNote').textContent='两条队列独立运行，外企页需要保持打开。相同公司、职位和城市的跨平台记录会提示或跳过，别名请自行核对。'
  await navigator.locks.request('mainland-batch',{ifAvailable:true},lock=>startBatch(lock,run))
 }catch(e){$('bothNote').textContent=e.message}
 finally{b.disabled=false}
}
$('stopBoth').onclick=async()=>{
 if(!$('batchStop').disabled)$('batchStop').click()
 bossFrame.contentDocument.getElementById('cityStop')?.click()
 $('bothNote').textContent='已请求停止。外企当前岗可能继续提交，已发出的沟通无法撤回。'
}
window.addEventListener('beforeunload',e=>{if(ncRunning||$('batchRun').disabled){e.preventDefault();e.returnValue=''}})
