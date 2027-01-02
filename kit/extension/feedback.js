const feedbackBox=document.querySelector('.qq-feedback')
feedbackBox.addEventListener('toggle',()=>{
 if(feedbackBox.open)feedbackBox.scrollIntoView({block:'nearest'})
})
feedbackBox.querySelector('button').onclick=async()=>{
 const status=feedbackBox.querySelector('[role=status]')
 try{
  await navigator.clipboard.writeText(feedbackBox.querySelector('span').textContent)
  status.textContent='群号已复制，请在 QQ 中搜索'
 }catch{status.textContent='请点击群号选中后手动复制'}
}
const copySetupButton=document.getElementById('copySetup')
copySetupButton.onclick=async()=>{
 const text=document.getElementById('setupText'),status=document.getElementById('setupResult')
 try{
  await navigator.clipboard.writeText(text.value)
  status.textContent='已复制，粘贴给 AI 即可'
 }catch{
  document.getElementById('setupDetails').open=true
  text.focus();text.select()
  status.textContent='已选中，请手动复制'
 }
}

if(location.pathname.endsWith('/popup.html')){
 document.getElementById('quickApi').onclick=async()=>{
  const base=chrome.runtime.getURL('index.html')
  const existing=(await chrome.tabs.query({currentWindow:true})).find(t=>t.url?.split('#')[0]===base)
  if(existing)await chrome.tabs.update(existing.id,{active:true,url:base+'#api'})
  else await chrome.tabs.create({url:base+'#api'})
 }
}

;(()=>{
 if(window.parent!==window)return
 const key='biUsageOpt1',today=()=>Math.floor(Date.now()/86400000)
 function load(){return JSON.parse(localStorage.getItem(key)||'null')}
 function show(){
  const data=load(),box=document.getElementById('usageOpt')
  if(!box)return
  box.checked=!!data
  document.getElementById('usageCopy').hidden=!data
  document.getElementById('usageText').textContent=data?'BossIntern '+chrome.runtime.getManifest().version+' · '+(chrome.runtime.getManifest().name?.includes('桌面')?'桌面':'插件')+' · 开启统计后使用 '+data.days.length+' 天 · 首次确认 '+(data.first==null?'暂无':'第 '+(data.first-data.start+1)+' 天'):'默认关闭。仅统计开启后的打开天数与首次沟通或投递确认，不自动上传。'
 }
 function record(hit){
  const data=load()
  if(!data)return
  if(!data.days.includes(today()))data.days.push(today())
  if(hit&&data.first==null)data.first=today()
  localStorage.setItem(key,JSON.stringify(data));show()
 }
 window.addEventListener('DOMContentLoaded',()=>{
  record(false);show()
  const box=document.getElementById('usageOpt')
  if(!box)return
  box.onchange=()=>{if(box.checked)localStorage.setItem(key,JSON.stringify({start:today(),days:[today()]}));else localStorage.removeItem(key);show()}
  const btn=document.getElementById('usageCopy')
  btn.onclick=async()=>{if(!load())return;try{await navigator.clipboard.writeText(document.getElementById('usageText').textContent);btn.textContent='已复制，可自行粘贴到反馈群'}catch{btn.textContent='请手动复制上方摘要'}}
 })
 window.addEventListener('storage',e=>{if(e.key===key)show()})
 chrome.storage.onChanged.addListener((changes,area)=>{
  if(area!=='local'||!load())return
  if(Object.entries(changes).some(([k,d])=>k.startsWith('log:')&&['站内已投','已确认沟通'].includes(d.newValue?.state)&&d.oldValue?.state!==d.newValue.state))record(true)
 })
 window.biUsageConfirmed=()=>record(true)
})()

;(()=>{
 const toggle=document.getElementById('toggleExtras')
 if(!toggle)return
 function draw(){
   const compact=localStorage.getItem('expandedTools')!=='yes'
   document.body.classList.toggle('compactStart',compact)
   toggle.textContent=compact?'更多工具':'精简模式'
   toggle.setAttribute('aria-expanded',String(!compact))
 }
 toggle.onclick=()=>{localStorage.setItem('expandedTools',document.body.classList.contains('compactStart')?'yes':'no');draw()}
 draw()
})()
