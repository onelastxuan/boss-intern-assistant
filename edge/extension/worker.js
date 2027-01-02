// Keep older extension data inaccessible to scripts running on recruiting pages.
chrome.storage.local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'})
const desk=chrome.runtime.getURL('index.html')
async function openDesk(source){
 const windowId=source.windowId
 const origin=await chrome.tabs.sendMessage(source.id,{type:'source'},{frameId:0}).catch(()=>null)
 const entry=origin?{...origin,id:source.id}:null
 await chrome.storage.session.set({['source174:'+windowId]:entry})
 const tab=(await chrome.tabs.query({windowId})).find(t=>t.url===desk)
 if(tab){
  await chrome.tabs.update(tab.id,{active:true})
  await chrome.windows.update(tab.windowId,{focused:true})
  return
 }
 await chrome.tabs.create({url:desk})
}
chrome.action.onClicked.addListener(openDesk)
chrome.runtime.onMessage.addListener((m,sender)=>{
 if(m?.type==='openDesk'&&sender.id===chrome.runtime.id&&sender.frameId===0&&sender.tab)openDesk(sender.tab)
})

chrome.runtime.onMessage.addListener((msg,s,reply)=>{
 if(msg?.type!=='webReview'||s.id!==chrome.runtime.id||s.frameId!==0||!s.tab||!s.documentId)return
 const u=new URL(s.url)
 if(u.origin!=='https://onelastxuan.github.io'||!/^\/boss-intern-assistant\/(index\.html)?$/.test(u.pathname))return
 const d=msg.data
 if(!d||!['intern','full'].includes(d.mode)||!['strict','balanced','wide'].includes(d.level)||!Array.isArray(d.channels)||!d.channels.length||d.channels.length>3||!d.channels.every(v=>['boss','nc','sx'].includes(v)))return
 const filters={autoSearch:d.autoSearch===true,query:typeof d.query==="string"?d.query.trim().slice(0,60):"",mode:d.mode,level:d.level,channels:[...new Set(d.channels)]}
 for(const k of ['cities','allow','deny','prefer']){
  if(typeof d[k]!=='string'||d[k].length>2500)return
  filters[k]=d[k]
 }
 ;(async()=>{
  const t=await chrome.tabs.create({windowId:s.tab.windowId,url:'about:blank'})
  const key='bi178:'+t.id
  await chrome.storage.session.set({[key]:{filters,token:msg.token,tab:s.tab.id,doc:s.documentId,time:Date.now()}})
  await chrome.tabs.update(t.id,{url:desk})
  reply({ok:true})
 })().catch(()=>reply({ok:false}))
 return true
})
chrome.tabs.onRemoved.addListener(id=>chrome.storage.session.remove('bi178:'+id))


;chrome.runtime.onMessage.addListener((m,s,reply)=>{
 if(m?.type!=='BI_DAILY_SLOT'||s.id!==chrome.runtime.id||s.frameId!==0)return
 if(s.url!==chrome.runtime.getURL('index.html')&&!s.url?.startsWith('https://www.zhipin.com/web/geek/job'))return
 navigator.locks.request('bi-three-sites-daily',async()=>{
  const {biDaily150:x,ba_daily:old}=await chrome.storage.local.get(['biDaily150','ba_daily'])
  const date=new Date(Date.now()+28800000).toISOString().slice(0,10)
  const used=Math.max(x?.date===date?x.used:0,old?.date===date?old.attempts:0)
  if(!Number.isInteger(used)||used<0||used>=150)return false
  await chrome.storage.local.set({biDaily150:{date,used:used+1}})
  return true
 }).then(reply,()=>reply(false))
 return true
})
