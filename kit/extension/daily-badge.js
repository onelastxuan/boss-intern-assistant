;(()=>{
 const date=()=>new Date(Date.now()+28800000).toISOString().slice(0,10)
 const refresh=(msg)=>navigator.locks.request('dailyBadge',async()=>{
  const {ba_daily:b,biReceipts:r}=await chrome.storage.local.get(['ba_daily','biReceipts'])
  const today=date(),x=r?.date===today?r:{date:today,nc:[],sx:[]}
  if(msg&&!x[msg.channel].includes(msg.id)){
   x[msg.channel].push(msg.id)
   await chrome.storage.local.set({biReceipts:x})
  }
  const boss=b?.date===today?Number(b.confirmed)||0:0,n=x.nc.length,s=x.sx.length,total=boss+n+s
  await chrome.action.setBadgeBackgroundColor({color:'#C42444'})
  await chrome.action.setBadgeText({text:total?String(total):''})
  await chrome.action.setTitle({title:'BossIntern · 今日已确认 '+total+'\nBOSS 沟通 '+boss+' · 牛客 '+n+' · 实习僧 '+s})
 })
 chrome.runtime.onMessage.addListener((m,s,reply)=>{
  if(m?.type!=='BI_CONFIRMED'||s.id!==chrome.runtime.id||s.frameId!==0||s.url?.split(/[?#]/)[0]!==chrome.runtime.getURL('index.html')||!['nc','sx'].includes(m.channel)||typeof m.id!=='string'||!m.id)return
  refresh(m).then(()=>reply(true),()=>reply(false))
  return true
 })
 chrome.storage.onChanged.addListener((c,a)=>{if(a==='local'&&c.ba_daily)refresh()})
 const schedule=()=>chrome.alarms.create('biBadgeMidnight',{when:(Math.floor((Date.now()+28800000)/86400000)+1)*86400000-28800000+1000})
 chrome.alarms.onAlarm.addListener(a=>{if(a.name==='biBadgeMidnight'){refresh();schedule()}})
 chrome.runtime.onInstalled.addListener(()=>refresh())
 chrome.runtime.onStartup.addListener(()=>refresh())
 refresh();schedule()
})()
