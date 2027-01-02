;(()=>{
 const L=chrome.storage.local,S=chrome.storage.session,alarm='mail-watch'
 const get=async(k,store=L)=>(await store.get(k))[k]
 const wait=ms=>new Promise(r=>setTimeout(r,ms))
 const wake=()=>chrome.alarms.create(alarm,{periodInMinutes:1})
 const live=async(j,key)=>(await get(key))?.id===j.id
 async function sendStep(j){
  const pack=await get('outboxPack',S)
  if(!pack||pack.id!==j.id)throw Error('会话已结束，请核对记录后重新选择未发名单')
  if(j.next>Date.now()){await wait(Math.min(5000,j.next-Date.now()));return}
  const msg=pack.list[j.count],key='sent:'+msg.to
  if(j.pending)throw Error('上次发送回执不明，请先核对已发送邮件')
  const pdf=await get('pdf:'+pack.slot)
  if(!pdf||pdf!==pack.pdf)throw Error('简历已变化，请重新预览')
  const host='cn.internkit.mail'
  const status=await chrome.runtime.sendNativeMessage(host,{check:true})
  if(status?.from?.toLowerCase()!==pack.from.toLowerCase())throw Error('发件账户变化，已停止')
  if(await get(key)){j.skipped++;j.count++;return}
  const reserved=await navigator.locks.request('mail-control',async()=>{
  if(!await live(j,'outboxJob'))return false
  j.pending=true
  await L.set({outboxJob:j,[key]:'待核实',['mailInfo:'+msg.to]:{title:msg.subject.split(' - ')[0],filename:pack.filename,bio:pack.bio,time:Date.now()}})
  return true
  })
  if(!reserved||!await live(j,'outboxJob'))return
  const r=await chrome.runtime.sendNativeMessage(host,{...msg,from:pack.from,pdf})
  if(!r?.ok)throw Error('发送未确认，请核对已发送邮件')
  await L.set({[key]:new Date().toISOString()})
  j.pending=false;j.count++;j.next=Date.now()+20000+Math.floor(Math.random()*20001)
 }
 const pump=key=>navigator.locks.request('pump:'+key,{ifAvailable:true},async lock=>{
  if(!lock)return
  while(true){
   const j=await get(key)
   if(j?.state!=='running')return
   try{
    await sendStep(j);if(j.count>=j.total)j.state='done'
   }catch(e){j.state='paused';j.error=e.message?.includes('http')?'读取失败，请检查页面后继续':e.message}
   await navigator.locks.request('mail-control',async()=>{
    if(!await live(j,key))return
    await L.set({[key]:j})
    if(j.state!=='running')await S.remove('outboxPack')
   })
  }
 })
 async function recover(){
  if((await get("outboxJob"))?.state==="running"){await wake();pump("outboxJob")}
  else await chrome.alarms.clear(alarm)
 }
 chrome.runtime.onStartup.addListener(recover)
 chrome.runtime.onInstalled.addListener(recover)
 chrome.alarms.onAlarm.addListener(a=>{if(a.name===alarm)recover()})
 chrome.runtime.onMessage.addListener((m,s,reply)=>{
  if(m?.kind!=='mailTask'||s.frameId!==0||s.url?.split('#')[0]!==chrome.runtime.getURL('index.html'))return
  if(!['send','cancelSend'].includes(m.action)){reply({error:'不支持的邮件操作'});return false}
  const key='outboxJob'
  navigator.locks.request('mail-control',async()=>{
   const old=await get(key),id=crypto.randomUUID()
   if(m.action==='cancelSend'){
    if(old?.state==='running')await L.set({[key]:{...old,id,state:'stopped'}})
    await S.remove('outboxPack')
    return
   }
   if(old?.state==='running')throw Error('已有任务运行中')
   await wake()
   if(m.action==='send'){
    if(!m.pack?.list?.length)throw Error('名单为空')
    await S.set({outboxPack:{...m.pack,id}})
    await L.set({outboxJob:{id,count:0,skipped:0,total:m.pack.list.length,state:'running'}})
   }
  }).then(()=>{reply({ok:true});pump(key)},e=>reply({error:e.message}))
  return true
 })
})()
