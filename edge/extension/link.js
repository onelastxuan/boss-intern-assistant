'use strict'
;(()=>{
 const valid=()=>location.origin==='https://onelastxuan.github.io'&&/^\/boss-intern-assistant\/(index\.html)?$/.test(location.pathname)&&window===top
 if(!valid())return
 const emit=(event,data)=>document.dispatchEvent(new CustomEvent('bi178:'+event,{detail:JSON.stringify(data)}))
 let pending=false,token=''
 const hello=()=>{if(valid()&&chrome.runtime?.id)emit('ready',chrome.runtime.getManifest().version)}
 document.addEventListener('bi178:ping',hello)
 hello()
 document.addEventListener('click',async e=>{
  if(!valid()||!e.isTrusted||e.target.id!=='biReview'||pending)return
  pending=true
  try{
   const data=JSON.parse(e.target.dataset.filters)
   token=crypto.randomUUID()
   const res=await chrome.runtime.sendMessage({type:'webReview',data,token})
   emit('state',res?.ok?'工作台已打开，请在插件核对岗位并授权。':'无法打开，请检查筛选条件或刷新网页。')
  }catch{emit('state','未能连接，请刷新页面后重试。')}
  finally{pending=false}
 })
 chrome.runtime.onMessage.addListener((m,s)=>{
  if(valid()&&s.id===chrome.runtime.id&&s.url===chrome.runtime.getURL('index.html')&&token&&m.token===token&&m.type==='counts')emit('state',m.summary)
 })
})()
