importScripts('src/background/background.js','src/shared/config-sync.js')
try{
 chrome.alarms?.create('biRemoteConfigSync',{periodInMinutes:720})
 chrome.alarms?.onAlarm.addListener(a=>{
  if(a?.name!=='biRemoteConfigSync')return
  chrome.storage.local.get('biRemoteConfigUrl').then(d=>{
   if(d?.biRemoteConfigUrl)RemoteConfigSync.syncRemoteConfig(d.biRemoteConfigUrl).catch(()=>{})
  }).catch(()=>{})
 })
}catch{}
chrome.runtime.onMessage.addListener((m,s,reply)=>{
 if(m.type!=='BOSS_LOCAL'||s.frameId!==0||!s.url?.startsWith('https://www.zhipin.com/web/geek/job'))return
 if(m.op==='bossRecord'){
  const {company,title,city,jd,url}=m.job||{}
  if(!company||!title||![company,title,city,jd,url].every(x=>typeof x==='string'&&x.length<=2048))return
  const key='log:boss:'+company+'|'+title
  navigator.locks.request('cross-submit',async()=>{
   const x={company,title,city,site:'BOSS',jd,url,time:Date.now()}
   if(m.step==='reserve'){
    const loaded=await Tracker.load()
    if(loaded[key]||Tracker.duplicate(Tracker.index(Tracker.records(loaded)),x))return reply({ok:true,value:false})
    await chrome.storage.local.set({[key]:{...x,state:'沟通待核实'}})
   }else if(m.step==='confirmed')await chrome.storage.local.set({[key]:{...x,state:'已确认沟通'}})
   else if(m.step==='cancel')await chrome.storage.local.remove(key)
   reply({ok:true,value:true})
  }).catch(()=>reply({ok:false}))
  return true
 }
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
importScripts('sources.js','tracking.js')
chrome.runtime.onMessage.addListener((m,sender)=>{
 if(m.kind!=='receipt'||sender.frameId!==0||!sender.tab)return
 const key='apply:'+sender.tab.id
 chrome.storage.session.get(key).then(async data=>{
  const entry=data[key],u=new URL(sender.url)
  if(!entry?.cv||!sameApplication(entry,u)||!(/\/(thanks|confirmation)$/.test(u.pathname)))return
  const log='log:'+entry.id,prior=(await chrome.storage.local.get(log))[log]||{}
  await chrome.storage.local.set({['receipt:'+entry.id]:Date.now(),['log:'+entry.id]:{site:entry.site,url:entry.url,jd:entry.jd,filename:entry.filename,bio:prior.bio,title:entry.title,company:entry.company,city:entry.city,cv:entry.cv,time:Date.now()}})
 })
})
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
 if(m.kind!=='cv'||!sender.tab||sender.frameId!==0)return
 const k='apply:'+sender.tab.id
 ;(async()=>{
  const entry=(await chrome.storage.session.get(k))[k]
  const u=new URL(sender.url)
  if(/^custom_[a-f0-9-]{36}$/.test(entry?.cv)){
   const field='direction:'+entry.cv
   const label=(await chrome.storage.local.get(field))[field]
   if(label)cvs[entry.cv]=[label,'']
  }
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
  await navigator.locks.request('cross-submit',async()=>{
   const d=await Tracker.load()
   if(Tracker.duplicate(Tracker.index(Tracker.records(d)),j))return reply(false)
   if(d[key]||d.done?.includes(j.id)||d['receipt:'+j.id])return reply(false)
   await chrome.storage.local.set({[key]:{site:j.site,url:j.url,jd:j.jd,filename:j.filename,bio:d['bio:'+j.cv],title:j.title,company:j.company,city:j.city,cv:j.cv,time:Date.now(),state:'已发起 · 待核实'}})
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

importScripts('mail-rules.js','mail-background.js')

;chrome.runtime.onMessage.addListener((m,s,reply)=>{
 if(m?.type!=='BI_DAILY_SLOT'||s.id!==chrome.runtime.id||s.frameId!==0)return
 const boss=s.url?.startsWith('https://www.zhipin.com/web/geek/job')
 if(boss?m.channel!=='boss':(s.url?.split(/[?#]/)[0]!==chrome.runtime.getURL('index.html')||!['nc','sx'].includes(m.channel)))return
 const key='biQuota_'+m.channel
 navigator.locks.request('biQuotaDaily',async()=>{
  const data=await chrome.storage.local.get([key,'biLegacyOther','ba_daily','biDaily150'])
  const date=new Date(Date.now()+28800000).toISOString().slice(0,10)
  const old=data.ba_daily?.date===date?data.ba_daily.attempts:0
  const legacy=data.biDaily150?.date===date?data.biDaily150.used:0
  const other=data.biLegacyOther?.date===date?data.biLegacyOther.used:Math.max(0,legacy-old)
  const used=data[key]?.date===date?Math.max(data[key].used,boss?old:0):boss?old:other
  if(!Number.isInteger(used)||used<0)return false
  if(used>=(boss?120:m.channel==='sx'?200:100))return m.detail===true?'limit':false
  await chrome.storage.local.set({biLegacyOther:{date,used:other},[key]:{date,used:used+1}})
  return true
 }).then(reply,()=>reply(false))
 return true
})


importScripts('daily-badge.js')

chrome.runtime.onMessage.addListener((m,sender,reply)=>{
 if(m?.type!=='BI_START_SELECTED'||sender.id!==chrome.runtime.id||
    sender.url!==chrome.runtime.getURL('src/popup/popup.html')||sender.frameId>0)return
 navigator.locks.request('bi-open-board',async()=>{
  const {channels,cfg,cap}=m
  if(!channels||!cfg||((channels.boss||channels.sx)&&(!cfg.query?.trim()||!cfg.keywords?.length))||!(channels.nc||channels.sx))throw Error('缺少平台或搜索条件')
  const last=(await chrome.storage.session.get('biLaunchStatus')).biLaunchStatus
  if(last&&Date.now()-last.time<4000)throw Error('刚刚已请求启动，请查看工作台')
  const time=Date.now()
  const sxAllowed=!channels.sx||await chrome.permissions.contains({origins:['https://www.shixiseng.com/*']})
  const tab=await chrome.tabs.create({url:chrome.runtime.getURL('index.html#both'),active:false})
  const key='launchAll:'+tab.id
  await chrome.storage.session.set({[key]:{time,cfg,cap,channels,sxAllowed,direct:true},biLaunchStatus:{time,tabId:tab.id,text:'等待工作台接收'}})
  await chrome.tabs.update(tab.id,{active:true}).catch(()=>{})
  return {ok:true}
 }).then(reply,e=>reply({error:e.message}))
 return true
})

chrome.runtime.onMessage.addListener((m,s,reply)=>{
 if(m?.type==='BI_BOSS_PREPARE_CHAT'&&s.id===chrome.runtime.id&&s.tab?.id){
  chrome.storage.session.set({biBossChatRelayLatest:{sourceTabId:s.tab.id,company:String(m.company||''),title:String(m.title||''),score:Number(m.score||0),returnUrl:String(m.returnUrl||''),snap:m.snap||null,config:m.config||null,remaining:Number(m.remaining||0),cityToken:m.cityToken||'',cityUrl:m.cityUrl||'',time:Date.now()}}).then(()=>reply({ok:true}),()=>reply({ok:false}))
  return true
 }
 if(m?.type==='BI_BOSS_CHECK_RELAY'&&s.id===chrome.runtime.id){
  chrome.storage.session.get('biBossChatRelayDone').then(d=>{
   const r=d.biBossChatRelayDone
   const hit=!!(r&&r.time>=Number(m.since||0)&&r.company===String(m.company||'')&&r.title===String(m.title||''))
   reply({done:hit,ok:!!r?.ok})
  },()=>reply({done:false}))
  return true
 }
 if(m?.type==='BI_BOSS_CLAIM_RESUME'&&s.id===chrome.runtime.id&&s.tab?.id){
  const rkey='biBossResume:'+s.tab.id
  chrome.storage.session.get(rkey).then(async d=>{
   const job=d[rkey]
   await chrome.storage.session.remove(rkey).catch(()=>{})
   if(!job||Date.now()-job.time>90000)return reply(null)
   reply(job)
  },()=>reply(null))
  return true
 }
 if(m?.type==='BI_BOSS_CLEAR_RESUME'&&s.id===chrome.runtime.id){
  const keys=['biBossChatRelayLatest']
  if(s.tab?.id)keys.push('biBossResume:'+s.tab.id)
  chrome.storage.session.remove(keys).then(()=>reply({ok:true}),()=>reply({ok:false}))
  return true
 }
 if(m?.type==='BI_SYNC_REMOTE_CONFIG'&&s.id===chrome.runtime.id){
  ;(async()=>{
   const url=m.url||(await chrome.storage.local.get('biRemoteConfigUrl').catch(()=>({})))?.biRemoteConfigUrl||''
   return await RemoteConfigSync.syncRemoteConfig(url)
  })().then(reply,e=>reply({ok:false,rolledBack:true,reason:String(e?.message||e)}))
  return true
 }
 if(m?.type==='BI_GET_REMOTE_CONFIG'&&s.id===chrome.runtime.id){
  RemoteConfigSync.loadConfig().then(reply,()=>reply({source:'none',config:null}))
  return true
 }
 if(m?.type==='BI_AI_JUDGE_JOB'&&s.id===chrome.runtime.id){
  ;(async()=>{
   const [loc,sess]=await Promise.all([
    chrome.storage.local.get('biAiJudge').catch(()=>({})),
    chrome.storage.session.get(['modelAuth','ncAutoModel']).catch(()=>({}))
   ])
   const custom=loc.biAiJudge&&loc.biAiJudge.enabled!==false?loc.biAiJudge:null
   const root=String(custom?.apiRoot||sess.ncAutoModel?.[0]||'').replace(/\/+$/,'')
   const model=String(custom?.model||sess.ncAutoModel?.[1]||'')
   const key=String(custom?.apiKey||sess.modelAuth?.[root]||'')
   const resumeList=Array.isArray(m.resumeTerms)?m.resumeTerms.slice(0,25).join('、'):String(m.resumeTerms||'').slice(0,180)
   const prompt='你是严格的通用实习人岗匹配 L3 语义裁判。请结合求职者的目标方向与简历技能，综合判断该岗位是否值得投递：\n1) 识别并捞出「隐性好岗」（标题一般但实际职责核心、成长性高、与简历契合）；\n2) 严厉识别并踢掉「挂羊头卖狗肉」（标题写得高端但 JD 实质为纯打杂、套壳电销、拉人头、免费劳动力、外包驻场、纯人工标注）；\n3) 支持全行业正常实习方向（技术/AI/数据/产品/运营/市场/财务/金融/设计/法务/硬件/供应链等），不因非技术岗误杀。\n严格只输出JSON：{"pass":true或false,"score":0到100整数,"tag":"隐性好岗或挂羊头卖狗肉或精准匹配或低匹配","reason":"12字内原因"}。\n目标方向/搜索词：'+String(m.query||'').slice(0,60)+'\n求职者简历技能：'+(resumeList||'未提供（按目标方向判断）')+'\n岗位：'+String(m.title||'').slice(0,80)+'\n公司：'+String(m.company||'').slice(0,60)+'\nJD摘要：'+String(m.jd||'').slice(0,550)
   if(!root||!model||(!key&&!/^http:\/\/(?:127\.0\.0\.1|localhost)/i.test(root))){
    // 零成本兜底：尝试调用 Chrome 内置端侧 AI（Gemini Nano Prompt API），不可用则 0ms 静默跳过
    try{
     const lmApi=globalThis.LanguageModel||globalThis.ai?.languageModel
     if(lmApi&&typeof lmApi.create==='function'){
      const avail=typeof lmApi.availability==='function'?await lmApi.availability().catch(()=>'no'):'readily'
      if(avail&&avail!=='no'&&avail!=='unavailable'){
       const session=await Promise.race([lmApi.create({temperature:0,topK:1}),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),2500))])
       try{
        const rawText=await Promise.race([session.prompt(prompt),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),3500))])
        const parsed=JSON.parse(String(rawText||'').replace(/^```(?:json)?\s*|\s*```$/gi,'').trim())
        if(typeof parsed?.pass==='boolean'){
         const score=Number.isFinite(Number(parsed.score))?Math.max(0,Math.min(100,Math.round(Number(parsed.score)))):(parsed.pass?76:35)
         return {skipped:false,source:'chrome-ai',pass:parsed.pass,score,tag:String(parsed.tag||'').slice(0,16),reason:String(parsed.reason||'').slice(0,30)}
        }
       }finally{session?.destroy?.()}
      }
     }
    }catch{}
    return {skipped:true}
   }
   const ctrl=new AbortController()
   const timer=setTimeout(()=>ctrl.abort(),6000)
   try{
    const url=/\/chat\/completions$/i.test(root)?root:root+'/chat/completions'
    const headers={'Content-Type':'application/json'}
    if(key)headers.Authorization='Bearer '+key
    const res=await fetch(url,{
     method:'POST',
     headers,
     signal:ctrl.signal,
     body:JSON.stringify({model,temperature:0,max_tokens:180,messages:[{role:'user',content:prompt}]})
    })
    if(!res.ok)return {skipped:true,reason:'HTTP '+res.status}
    const data=await res.json()
    const raw=String(data?.choices?.[0]?.message?.content||'').replace(/^```(?:json)?\s*|\s*```$/gi,'').trim()
    const parsed=JSON.parse(raw)
    if(typeof parsed?.pass!=='boolean')return {skipped:true}
    const score=Number.isFinite(Number(parsed.score))?Math.max(0,Math.min(100,Math.round(Number(parsed.score)))):(parsed.pass?76:35)
    return {skipped:false,pass:parsed.pass,score,tag:String(parsed.tag||'').slice(0,16),reason:String(parsed.reason||'').slice(0,30)}
   }catch{
    return {skipped:true}
   }finally{clearTimeout(timer)}
  })().then(reply,()=>reply({skipped:true}))
  return true
 }
})

async function runBossChatImageOnTab(tabId,payload){
 const [{result}={}]=(await chrome.scripting.executeScript({
  target:{tabId},
  args:[payload],
  func:async(p)=>{
   const sleep=ms=>new Promise(r=>setTimeout(r,ms))
   const norm=s=>String(s||'').normalize('NFKC').replace(/\s+/g,'').toLowerCase()
   const wantCo=norm(p.company),wantTitle=norm(p.title)
   if(p.selectFriend){
    let items=[]
    for(let i=0;i<18;i++){
     items=[...document.querySelectorAll('.friend-content,.geek-item,.user-list li,[role="listitem"]')].filter(e=>e.getClientRects().length)
     if(items.length)break
     await sleep(400)
    }
    if(items.length){
     const hit=items.find(e=>{const t=norm(e.innerText);return (wantCo&&t.includes(wantCo))||(wantTitle&&t.includes(wantTitle))})||items[0]
     hit.click()
     await sleep(1500)
    }
   }else{
    // 等待左侧列表与输入框均渲染完成，并留足 2.5s 让 BOSS WebSocket 长连接完成握手
    for(let i=0;i<20;i++){
     const hasList=document.querySelector('.friend-content,.geek-item')
     const hasEditor=document.querySelector('#chat-input,.chat-input,[contenteditable="true"]')
     if(hasList&&hasEditor)break
     await sleep(400)
    }
    await sleep(2500)
   }
   const countDelivered=()=>[...document.querySelectorAll('.chat-conversation,.message-content,.chat-message')].map(e=>e.innerText||'').join('\n').match(/送达|已读/g)?.length||0
   const bodyTxt=document.body.innerText||''
   if(/安全验证|请完成验证|验证码|操作频繁/.test(bodyTxt))return {ok:false,reason:'聊天页触发验证，已跳过'}
   if(/对方回复后|回复后才可|暂不支持发送图片/.test(bodyTxt))return {ok:false,reason:'平台限制未回复前发图，已跳过'}

   // 1) 若当前会话尚无我方消息，动态组合岗位名 + 多套自然变体 + 模拟分段敲字（防同质化粘贴风控）
   const myMsgs=document.querySelectorAll('.item-myself,.message-item.self,.chat-message .item-myself')
   let textDelivered=false;let deliveredBefore=countDelivered()
   if(!myMsgs.length){
    const editor=document.querySelector('#chat-input,.chat-input,[contenteditable="true"]')
    const sendBtn=[...document.querySelectorAll('button,.btn-send,[type="send"]')].find(e=>e.getClientRects().length&&/^发送$/.test((e.innerText||'').trim()))
    if(editor&&sendBtn){
     const shortTitle=String(p.title||'').replace(/[（(【\[][^）)】\]]*[）)】\]]/g,'').trim().slice(0,10)
     const shortCo=String(p.company||'').trim().slice(0,12)
     const raw=(p.tailoredGreeting||p.greeting||'').trim()
     let finalMsg=''
     if(p.tailoredGreeting){
      finalMsg=raw
     }else if(/\{岗位\}|\{公司\}/.test(raw)){
      finalMsg=raw.replace(/\{岗位\}/g,shortTitle||'这个方向').replace(/\{公司\}/g,shortCo||'贵司')
     }else{
      const core=raw.replace(/^(?:(?:HR|老师)?您好[！!，,。.\s]*|打扰了[！!，,\s]*)/i,'').replace(/[，,。.\s]*(?:附上(?:我的)?(?:单页)?简历(?:图)?(?:供您参考|请您查阅)?|请您查阅|可发简历吗)[！!。.~～\s]*$/,'').trim()||raw
      const variants=[
       core+'，方便的话可直接发您PDF简历，期待沟通。',
       core+'，很感兴趣这个方向，方便时发您一份完整PDF简历看看？',
       core+'，随时可沟通，需要的话我马上发您PDF附件简历。'
      ]
      finalMsg=variants[Math.floor(Math.random()*variants.length)]
     }
     editor.focus()
     editor.textContent=''
     for(let pos=0;pos<finalMsg.length;){
      const step=2+Math.floor(Math.random()*3)
      const chunk=finalMsg.slice(pos,pos+step)
      pos+=step
      const okExec=document.execCommand&&document.execCommand('insertText',false,chunk)
      if(!okExec){
       editor.textContent+=chunk
       editor.dispatchEvent(new InputEvent('input',{bubbles:true,data:chunk,inputType:'insertText'}))
      }
      await sleep(45+Math.floor(Math.random()*65))
     }
     await sleep(300+Math.floor(Math.random()*250))
     sendBtn.click()
     // 等待文字消息真正变成「送达」（最多等 6 秒，确保 WebSocket 已通）
     for(let w=0;w<15;w++){
      await sleep(400)
      if(countDelivered()>deliveredBefore)break
     }
     textDelivered=countDelivered()>deliveredBefore
     deliveredBefore=countDelivered()
     await sleep(500)
    }
   }

   // 2) 发送图片简历
   if(!p.dataUrl)return {ok:textDelivered,via:'text-only'}
   const parts=p.dataUrl.split(','),bin=atob(parts[1]||'')
   const bytes=new Uint8Array(bin.length)
   for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i)
   const file=new File([bytes],p.name,{type:p.type})
   const dt=new DataTransfer()
   dt.items.add(file)

   const findInput=()=>
    document.querySelector('div[aria-label="发送图片"].btn-sendimg input[type="file"]')||
    document.querySelector('.btn-sendimg input[type="file"]')||
    document.querySelector('.message-controls input[type="file"]')||
    document.querySelector('.chat-controls input[type="file"]')||
    document.querySelector('.toolbar-btn-content input[type="file"]')||
    [...document.querySelectorAll('input[type="file"]')].find(el=>{
     const acc=(el.getAttribute('accept')||'').toLowerCase()
     return acc.includes('image')||acc.includes('png')||acc.includes('jpg')
    })||
    document.querySelector('input[type="file"]')

   let input=findInput(),sentVia=''
   if(input){
    input.files=dt.files
    input.dispatchEvent(new Event('input',{bubbles:true}))
    input.dispatchEvent(new Event('change',{bubbles:true}))
    sentVia='file-input'
   }else{
    const editor=document.querySelector('#chat-input,.chat-input,[contenteditable="true"]')
    if(editor){
     editor.focus()
     editor.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:dt}))
     sentVia='paste'
    }
   }
   if(!sentVia)return {ok:false,reason:'未找到聊天发图控件'}

   await sleep(1200)
   const confirmBtn=[...document.querySelectorAll('button,.btn,[role="button"]')].find(e=>e.getClientRects().length&&/^(确认发送|确认|发送图片|确定)$/.test((e.innerText||'').trim()))
   if(confirmBtn){confirmBtn.click();await sleep(800)}
   const after=document.body.innerText||''
   if(/对方回复后|回复后才可|发送失败|不支持发送图片/.test(after))return {ok:false,reason:'未回复前发图被平台拦截，已跳过'}
   // 等待图片消息真正变成「送达」（最多等 8 秒），绝不在转圈中提前关闭标签页
   let imgDelivered=false
   for(let w=0;w<20;w++){
    await sleep(400)
    if(countDelivered()>deliveredBefore){imgDelivered=true;break}
   }
   await sleep(600)
   return {ok:imgDelivered,via:sentVia,reason:imgDelivered?'':'图片上传未在8秒内收到送达回执'}
  }
 }))||[]
 return result||{ok:false,reason:'发图脚本无返回'}
}

async function tailorBossGreeting({company,title,jd,baseGreeting,evidenceList,identityLine}){
 try{
  const [loc,sess]=await Promise.all([
   chrome.storage.local.get('biAiJudge').catch(()=>({})),
   chrome.storage.session.get(['modelAuth','ncAutoModel']).catch(()=>({}))
  ])
  const custom=loc.biAiJudge&&loc.biAiJudge.enabled!==false?loc.biAiJudge:null
  const root=String(custom?.apiRoot||sess.ncAutoModel?.[0]||'').replace(/\/+$/,'')
  const model=String(custom?.model||sess.ncAutoModel?.[1]||'')
  const key=String(custom?.apiKey||sess.modelAuth?.[root]||'')
  if(!root||!model||(!key&&!/^http:\/\/(?:127\.0\.0\.1|localhost)/i.test(root)))return ''
  const ev=Array.isArray(evidenceList)&&evidenceList.length?evidenceList.map((e,i)=>(i+1)+'. '+e).join('\n'):baseGreeting
  const prompt=[
   '你是BOSS直聘实习生真人打招呼改写器。根据目标岗位JD，从下方【真实经历白名单】里挑1-2条最对口的硬证据，写一条发给HR的口语打招呼。',
   '硬红线（违反任意一条直接作废）：',
   '1. 黄金前18字必须直接亮出学历/核心硬证据或实习背书（例如“某高校大三，有相关实习或核心项目经历…”），绝不写“您好，看到贵司在招…”这种废话开头；',
   '2. 严禁编造白名单以外的任何经历、技能、公司或数字；',
   '3. 禁止出现书名号/引号照抄JD长标题（如「xxx实习生」），禁止“懂技术懂业务”“挺契合的”“深耕”“赋能”“附上简历图”等模板味/空话；',
   '4. 必须自然带上“可全勤3-6个月、随时到岗”以及引导看PDF简历的简短结尾；',
   '5. 纯文本一段话，总字数严格控制在55-95字，大白话、真诚简洁，不要输出任何解释或引号。',
   '求职者基础身份：'+(identityLine||'本科大三在读，可全勤3-6个月随时到岗'),
   '【真实经历白名单】：\n'+ev,
   '目标公司：'+String(company||'').slice(0,40)+' | 目标岗位：'+String(title||'').slice(0,50),
   'JD摘要：'+String(jd||'').slice(0,420)
  ].join('\n')
  const ctrl=new AbortController()
  const timer=setTimeout(()=>ctrl.abort(),2500)
  try{
   const url=/\/chat\/completions$/i.test(root)?root:root+'/chat/completions'
   const headers={'Content-Type':'application/json'}
   if(key)headers.Authorization='Bearer '+key
   const res=await fetch(url,{
    method:'POST',headers,signal:ctrl.signal,
    body:JSON.stringify({model,temperature:0.3,max_tokens:150,messages:[{role:'user',content:prompt}]})
   })
   if(!res.ok)return ''
   const d=await res.json()
   const out=String(d?.choices?.[0]?.message?.content||'').replace(/^["'「『\s]+|["'」』\s]+$/g,'').replace(/\s+/g,' ').trim()
   if(out.length<35||out.length>120)return ''
   if(/「|」|懂技术懂业务|挺契合|附上简历图|贵司深耕|怀着无比/.test(out))return ''
   return out
  }finally{clearTimeout(timer)}
 }catch{return ''}
}

function pickResumeProfile(cfg,title){
 const t=String(title||'').toLowerCase()
 if(Array.isArray(cfg?.profiles)){
  for(const p of cfg.profiles){
   if(!p?.dataUrl)continue
   const kws=String(p.keywords||'').split(/[,，、|;；\s]+/).map(x=>x.trim().toLowerCase()).filter(Boolean)
   if(kws.length&&kws.some(k=>t.includes(k))){
    return {
     name:String(p.name||'resume.jpg'),
     type:String(p.type||'image/jpeg'),
     dataUrl:String(p.dataUrl),
     greeting:String(p.greeting||cfg.greeting||''),
     matchedLabel:String(p.label||p.name||'')
    }
   }
  }
 }
 return {
  name:String(cfg?.name||'resume.png'),
  type:String(cfg?.type||'image/png'),
  dataUrl:String(cfg?.dataUrl||''),
  greeting:String(cfg?.greeting||''),
  matchedLabel:'默认'
 }
}

chrome.tabs.onUpdated.addListener((tabId,changeInfo,tab)=>{
 if(changeInfo.status!=='complete'||!tab?.url?.startsWith('https://www.zhipin.com/web/geek/chat'))return
 chrome.storage.session.get('biBossChatRelayLatest').then(async d=>{
  const relay=d.biBossChatRelayLatest
  if(!relay||Date.now()-relay.time>30000)return
  if(tabId!==relay.sourceTabId&&tab.openerTabId!==relay.sourceTabId)return
  if(relay.cityToken){
   const q=(await chrome.storage.session.get('baCityRun')).baCityRun
   if(!q?.active||q.token!==relay.cityToken||q.status==='正在停止')return
  }
  let blocked=false
  try{
  await chrome.storage.session.remove('biBossChatRelayLatest')
  const cfg=(await chrome.storage.local.get('biBossResumeImg')).biBossResumeImg
  const sameTab=!!(relay.sourceTabId&&tabId===relay.sourceTabId)
  const allowImg=!!(cfg?.enabled&&(cfg?.dataUrl||cfg?.profiles?.length)&&(cfg.highOnly===false||Number(relay.score||0)>=80))
  const chosen=allowImg?pickResumeProfile(cfg,relay.title):{name:'',type:'',dataUrl:'',greeting:String(cfg?.greeting||''),matchedLabel:'仅文字'}
  if(!sameTab&&!chosen.dataUrl)return
  const tailoredGreeting=await tailorBossGreeting({
   company:relay.company,title:relay.title,jd:relay.snap?.jd||'',
   baseGreeting:chosen.greeting,evidenceList:cfg?.evidenceList,identityLine:cfg?.identityLine
  })
  await navigator.locks.request('bi-boss-img-send',async()=>{
   const r=await runBossChatImageOnTab(tabId,{company:relay.company,title:relay.title,name:chosen.name,type:chosen.type,dataUrl:chosen.dataUrl,greeting:chosen.greeting,tailoredGreeting,selectFriend:false})
   blocked=/验证|登录|频繁|额度|上限/.test(r?.reason||'')
   await chrome.storage.session.set({biBossChatRelayDone:{company:relay.company,title:relay.title,ok:!!r?.ok,time:Date.now()}}).catch(()=>{})
   if(!sameTab){
    await chrome.tabs.remove(tabId).catch(()=>{})
    if(relay.sourceTabId)await chrome.tabs.update(relay.sourceTabId,{active:true}).catch(()=>{})
    return
   }
   // 同标签页从职位列表跳转进了 /web/geek/chat：补记账 + 自动跳回职位列表页续投下一岗
   if(r?.ok&&relay.snap?.company&&relay.snap?.title){
    const lkey='log:boss:'+relay.snap.company+'|'+relay.snap.title
    const today=new Date(Date.now()+28800000).toISOString().slice(0,10)
    const cur=await chrome.storage.local.get('ba_daily').catch(()=>({}))
    const daily=cur.ba_daily&&cur.ba_daily.date===today?cur.ba_daily:{date:today,attempts:0,confirmed:0}
    daily.confirmed=(Number(daily.confirmed)||0)+1
    await chrome.storage.local.set({[lkey]:{...relay.snap,site:'BOSS',time:Date.now(),state:'已确认沟通'},ba_daily:daily}).catch(()=>{})
   }
   if(relay.cityToken)return // City queue owns the return and continuation.
   if(relay.returnUrl&&relay.returnUrl.startsWith('https://www.zhipin.com/web/geek/job')&&relay.config&&Number(relay.remaining||0)>0){
    const nextCfg={...relay.config,maxApplications:Number(relay.remaining)}
    await chrome.storage.session.set({['biBossResume:'+tabId]:{url:relay.returnUrl,config:nextCfg,cityToken:relay.cityToken||'',cityUrl:relay.cityUrl||'',time:Date.now()}}).catch(()=>{})
    await new Promise(res=>setTimeout(res,1200+Math.floor(Math.random()*1200)))
    await chrome.tabs.update(tabId,{url:relay.returnUrl}).catch(()=>{})
   }else if(relay.returnUrl&&relay.returnUrl.startsWith('https://www.zhipin.com/web/geek/job')){
    await new Promise(res=>setTimeout(res,1000))
    await chrome.tabs.update(tabId,{url:relay.returnUrl}).catch(()=>{})
   }
  }).catch(()=>{})
  }finally{
   if(relay.cityToken&&tabId===relay.sourceTabId){
    await navigator.locks.request('ba-city-queue',async()=>{
     const q=(await chrome.storage.session.get('baCityRun')).baCityRun
     if(!q?.active||q.tab!==tabId||q.token!==relay.cityToken||q.status!=='沟通中')return
     const current=await chrome.tabs.get(tabId)
     if(!current.url?.startsWith('https://www.zhipin.com/web/geek/chat'))return
     const halt=status=>chrome.storage.session.set({baCityRun:{...q,active:false,status}})
     if(blocked||Date.now()-q.returnAt>=90000)return halt('聊天页需核对，请检查平台提示')
     await chrome.tabs.update(tabId,{url:q.url}).catch(()=>halt('返回搜索页失败，请核对聊天记录'))
    })
   }
  }
 }).catch(()=>{})
})

chrome.runtime.onMessage.addListener((m,s,reply)=>{
 if(m?.type!=='BI_BOSS_SEND_IMAGE'||s.id!==chrome.runtime.id||s.frameId!==0||!s.url?.startsWith('https://www.zhipin.com/web/geek/job'))return
 navigator.locks.request('bi-boss-img-send',async()=>{
  const cfg=(await chrome.storage.local.get('biBossResumeImg')).biBossResumeImg
  if(!cfg?.enabled||(!cfg?.dataUrl&&!cfg?.profiles?.length))return {ok:false,skipped:true}
  if(cfg.highOnly!==false&&Number(m.score||0)<80)return {ok:false,skipped:true}
  const chosen=pickResumeProfile(cfg,m.title)
  if(!chosen.dataUrl)return {ok:false,skipped:true}
  let tab=null
  try{
   tab=await chrome.tabs.create({url:'https://www.zhipin.com/web/geek/chat',active:false})
   const deadline=Date.now()+10000
   let woke=false
   while(Date.now()<deadline){
    const info=await chrome.tabs.get(tab.id).catch(()=>null)
    if(!info)return {ok:false,reason:'聊天页已关闭'}
    if(info.status==='complete')break
    if(!woke&&Date.now()>deadline-6500){woke=true;await chrome.tabs.update(tab.id,{active:true}).catch(()=>{})}
    await new Promise(r=>setTimeout(r,350))
   }
   await new Promise(r=>setTimeout(r,1200))
   const r=await runBossChatImageOnTab(tab.id,{company:String(m.company||''),title:String(m.title||''),name:chosen.name,type:chosen.type,dataUrl:chosen.dataUrl,greeting:chosen.greeting,selectFriend:true})
   return {...r,matchedLabel:chosen.matchedLabel}
  }catch(e){
   return {ok:false,reason:e?.message||'发图异常'}
  }finally{
   if(tab?.id)await chrome.tabs.remove(tab.id).catch(()=>{})
  }
 }).then(reply,e=>reply({ok:false,reason:e?.message||'发图异常'}))
 return true
})
