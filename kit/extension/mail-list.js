;(()=>{
 const input=$('addresses'),role=$('subjectRole'),saved=$('mailSaved')
 const parse=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
 const scope=()=>['mailListV1',globalThis.jobMode,val('slotType')].join(':')
 let active='',seq=0,loaded=false
 function save(){
  if(!loaded||active!==scope())return
  try{
   localStorage.setItem(active,JSON.stringify({addresses:input.value,role:role.value}))
   saved.textContent='已保存到本机 · '+$('slotType').selectedOptions[0]?.textContent+' · '+jobKind()
  }catch{saved.textContent='本地存储空间不足，名单未保存，请先复制备份'}
 }
 function restore(){
  const key=scope()
  if(active===key)return
  active=key;loaded=true
  const draft=parse(key,{})
  input.value=draft.addresses||'';role.value=draft.role||''
  saved.textContent=draft.addresses?'已恢复本机名单 · '+jobKind():'名单将自动保存在本机'
  invalidateMail();refreshMailDesk();renderOutbox()
 }
 for(const el of [input,role])el.addEventListener('input',save)
 $('slotType').addEventListener('change',restore)
 new MutationObserver(restore).observe(document.documentElement,{attributes:true,attributeFilter:['data-kind']})
 chrome.storage.onChanged.addListener((changes,area)=>{
  if(area!=='local')return
  if(changes.slotType)restore()
  if(Object.keys(changes).some(k=>['outboxJob'].includes(k)||k.startsWith('sent:')))renderOutbox()
 })
 window.addEventListener('storage',e=>{if(e.key===active&&!sending&&!mailing&&document.activeElement!==input){active='';restore()}})
 modelReady.then(restore)
 async function task(action,options={}){
  const res=await chrome.runtime.sendMessage({kind:'mailTask',action,...options})
  if(!res?.ok)throw Error(res?.error||'后台未响应，请重新加载插件')
 }
 window.mailTask=task
 async function renderOutbox(){
  const n=++seq
  const {outboxJob:o}=await chrome.storage.local.get('outboxJob')
  if(n!==seq)return
  const out=o?.state==='running'
  if(o){
   $('outboxNote').textContent=[{running:'后台发送中',paused:'已中断',stopped:'已停止',done:'发送结束'}[o.state],'SMTP 已接收 '+(o.count-o.skipped)+' 封','跳过 '+o.skipped+' 封','共 '+o.total+' 封',o.error].filter(Boolean).join(' · ')
   $('cancelMail').disabled=!out&&!sending
   $('sendMail').disabled=out;showDirect()
   refreshMailDesk()
  }
 }
})()
