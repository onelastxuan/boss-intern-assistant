importScripts('src/background/background.js')
chrome.runtime.onMessage.addListener((m,s,reply)=>{
 if(m.type!=='BOSS_LOCAL'||s.frameId!==0||!s.url?.startsWith('https://www.zhipin.com/web/geek/job'))return
 const keys=m.op==='get'?[m.key]:Object.keys(m.data||{})
 if(!keys.length||!keys.every(k=>['internBatch200','ba_daily','ba_last_report'].includes(k)))return
 const p=m.op==='get'?chrome.storage.local.get(m.key):chrome.storage.local.set(m.data)
 p.then(value=>reply({ok:true,value}),()=>reply({ok:false}))
 return true
})
chrome.action.onClicked.addListener(async()=>{
 const url=chrome.runtime.getURL('index.html')
 const t=(await chrome.tabs.query({})).find(t=>t.url===url)
 if(t){await chrome.tabs.update(t.id,{active:true});await chrome.windows.update(t.windowId,{focused:true})}
 else await chrome.tabs.create({url})
})
chrome.storage.local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'})

chrome.tabs.onRemoved.addListener(id=>chrome.storage.session.remove('apply:'+id))
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
 if(m.kind!=='entry'||!sender.tab)return
 const k='apply:'+sender.tab.id
 chrome.storage.session.get(k).then(data=>{
  const j=data[k]
  reply(sender.frameId===0&&sameApplication(j,new URL(sender.url))?j:null)
 })
 return true
})
importScripts('sources.js')
chrome.runtime.onMessage.addListener((m,sender)=>{
 if(m.kind!=='receipt'||sender.frameId!==0||!sender.tab)return
 const key='apply:'+sender.tab.id
 chrome.storage.session.get(key).then(async data=>{
  const entry=data[key],u=new URL(sender.url)
  if(!entry?.cv||!sameApplication(entry,u)||!(/\/(thanks|confirmation)$/.test(u.pathname)))return
  await chrome.storage.local.set({['receipt:'+entry.id]:Date.now(),['log:'+entry.id]:{title:entry.title,company:entry.company,city:entry.city,cv:entry.cv,time:Date.now()}})
 })
})
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
 if(m.kind!=='cv'||!sender.tab||sender.frameId!==0)return
 const k='apply:'+sender.tab.id
 ;(async()=>{
  const entry=(await chrome.storage.session.get(k))[k]
  const u=new URL(sender.url)
  if(!entry?.cv||!jobLink(u.href)||u.origin!==entry.origin||u.pathname!==entry.path||!cvs[entry.cv])return reply(null)
  const [label,name]=cvs[entry.cv]
  const key='pdf:'+entry.cv
  const stored=(await chrome.storage.local.get(key))[key]
  if(stored)return reply({label,name:'Resume_'+entry.cv+'.pdf',content:stored})
  if(!bundledCV)return reply(null)
  const res=await fetch(chrome.runtime.getURL('cv/'+name))
  if(!res.ok)throw Error()
  const bytes=new Uint8Array(await res.arrayBuffer())
  let str=''
  for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192))
  reply({label,name,content:btoa(str)})
 })().catch(()=>reply(null))
 return true
})


chrome.runtime.onMessage.addListener((m,s,reply)=>{
 if(m.kind!=='reserveSubmit'||!s.tab||s.frameId!==0)return
 const k='apply:'+s.tab.id
 ;(async()=>{
  const j=(await chrome.storage.session.get(k))[k]
  if(j?.batch&&Date.now()>=j.batch.expires)return reply(false)
  if(!(j?.pair||j?.automatic)||!sameApplication(j,new URL(s.url))||new URL(s.url).pathname!==j.path)return reply(false)
  const key='log:'+j.id
  await navigator.locks.request(key,async()=>{
   const d=await chrome.storage.local.get([key,'done','receipt:'+j.id])
   if(d[key]||d.done?.includes(j.id)||d['receipt:'+j.id])return reply(false)
   await chrome.storage.local.set({[key]:{title:j.title,company:j.company,city:j.city,cv:j.cv,time:Date.now(),state:'已发起 · 待核实'}})
   reply(true)
  })
 })().catch(()=>reply(false))
 return true
})


// Only the first load of a user-started application can initiate submission.
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
 if(message.kind!=='claimAutomatic'||!sender.tab||sender.frameId!==0)return
 const key='apply:'+sender.tab.id
 navigator.locks.request(key,async()=>{
  const job=(await chrome.storage.session.get(key))[key]
  const url=new URL(sender.url)
  if(job?.batch&&Date.now()>=job.batch.expires)return false
  if(!job?.automatic||job.claimed||job.origin!==url.origin||job.path!==url.pathname||!jobLink(url.href))return false
  const prior=await chrome.storage.local.get(['done','log:'+job.id,'receipt:'+job.id])
  if(prior.done?.includes(job.id)||prior['log:'+job.id]||prior['receipt:'+job.id])return false
  await chrome.storage.session.set({[key]:{...job,claimed:true}})
  return true
 }).then(reply).catch(()=>reply(false))
 return true
})
chrome.runtime.onMessage.addListener((m,s,reply)=>{
 if(m.kind!=='batchBlocked'||!s.tab||s.frameId!==0)return
 const key='apply:'+s.tab.id
 ;(async()=>{
  const j=(await chrome.storage.session.get(key))[key]
  if(j?.batch&&sameApplication(j,new URL(s.url)))
   await chrome.storage.session.set({['blocked:'+j.batch.token]:String(m.reason).slice(0,180)})
 })().then(()=>reply(true),()=>reply(false))
 return true
})
