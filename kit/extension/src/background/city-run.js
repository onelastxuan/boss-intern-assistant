'use strict';
(()=>{
 const key='baCityRun',store=chrome.storage.session
 const save=q=>store.set({[key]:q})
 const get=async()=> (await store.get(key))[key]
 const serialize=fn=>navigator.locks.request('ba-city-queue',fn)
 const popup=chrome.runtime.getURL('src/popup/popup.html')
 const finish=(q,status)=>save({...q,active:false,status})
 async function open(q){
  q.carried=0;q.returnAt=0; q.token=crypto.randomUUID()
  q.status='加载中'
  q.url=InternRules.url(q.config.cities[q.index],q.config.query,q.config.jobType,q.config.siteFilters)
  q.limit=Math.min(q.national?q.config.maxApplications:q.perCity,q.config.maxApplications-q.total)
  await save(q)
  try{await chrome.tabs.update(q.tab,{url:q.url})}
  catch{await finish(q,'无法打开城市搜索页')}
 }
 function matches(q,url){
  if(!url)return false
  const a=new URL(url),b=new URL(q.url)
  return a.origin===b.origin&&a.pathname===b.pathname&&[...b.searchParams].every(([k,v])=>{
   const got=a.searchParams.get(k)
   if(k==='city'&&v==='100010000')return !got||got==='100010000'
   return got===v
  })
 }
 async function handle(m,s){
  const q=await get()
  if(m.type==='BA_CITY_START'&&s.url===popup){
   if(q?.active)return {error:'已有城市队列运行中'}
   const c=m.config
   if(!Array.isArray(c?.cities)||!c.cities.length||c.cities.some(id=>!bossCities.some(row=>row[0]===id))||
    !Number.isInteger(c.maxApplications)||c.maxApplications<1||c.maxApplications>200||
    !Number.isInteger(m.perCity)||m.perCity<1||m.perCity>200||!c.keywords?.length)return {error:'请核对城市、关键词和上限'}
   c.cities=[...new Set(c.cities)]
   const t=await chrome.tabs.create({url:'about:blank',active:false})
   await open({active:true,tab:t.id,index:0,total:0,config:c,perCity:m.perCity,results:[]})
   await chrome.tabs.update(t.id,{active:true}).catch(()=>{})
   return {ok:true}
  }
  if(!q?.active)return
  if(m.type==='BA_CITY_STOP'&&s.url===popup){
   if(q.status==='运行中'){
    const r=await chrome.tabs.sendMessage(q.tab,{type:'BA_STOP'}).catch(()=>null)
    if(r?.ok){q.status='正在停止';await save(q);return {ok:true}}
   }
   await finish(q,'已停止');return {ok:true}
  }
  if(!s.tab||s.tab.id!==q.tab||s.frameId!==0)return
  if(m.type==='BA_CITY_RESTORED')return {reload:q.status==='沟通中'&&q.token===m.token&&matches(q,s.url)&&Date.now()-q.returnAt<90000}
  if(m.type==='BA_CITY_READY'){
   if(q.status==='沟通中'&&matches(q,s.url)&&Date.now()-q.returnAt<90000){
    q.status='加载中'
    q.document=s.documentId
    if(q.limit===0){await save(q);return handle({type:'BA_CITY_DONE',token:q.token,count:0,reason:'已达到本次尝试上限 0'},s)}
   }
   if(q.status!=='加载中'||!matches(q,s.url)){await finish(q,'页面已变更，请核对');return}
   q.status='运行中';q.document=s.documentId
   await save(q)
   return {token:q.token,config:{...q.config,maxApplications:q.limit},url:q.url}
  }
  if(m.type!=='BA_CITY_DONE'||q.token!==m.token||s.documentId!==q.document)return
  const {count,reason}=m
  if(!Number.isInteger(count)||count<0||count>q.limit)return finish(q,'计数异常，已停止')
  const settled=(q.carried||0)+count
  q.results.push({code:q.config.cities[q.index],count:settled,reason})
  q.total+=settled
  if(q.status==='正在停止'||reason==='已手动停止')return finish(q,'已手动停止')
  if(!matches(q,s.url))return finish(q,'页面条件已变化')
  if(reason.startsWith('本批已达上限 '))return finish(q,'本批已达上限')
  const normal=['达到探索目标','列表到底或连续 10 次没有新职位','已到滚动次数上限','已确认无职位','已达到本次尝试上限 '+q.limit]
  if(!normal.includes(reason))return finish(q,'已中止 · '+reason)
  if(q.total>=q.config.maxApplications)return finish(q,'已达到整批上限')
  if(q.index+1===q.config.cities.length){
   if(!q.config.nationwideFallback||q.config.cities.includes('100010000')||reason==='已达到本次尝试上限 '+q.limit)
    return finish(q,q.national?'全国可用岗位已处理完':'全部城市已完成')
   q.config.cities.push('100010000')
   q.national=true
  }
  q.index++
  await open(q)
 }
 chrome.runtime.onMessage.addListener((m,s,reply)=>{
  if(!m?.type?.startsWith('BA_CITY_'))return
  serialize(()=>handle(m,s)).then(r=>reply(r||null),e=>reply({error:e.message}))
  return true
 })
 chrome.tabs.onRemoved.addListener(id=>serialize(async()=>{
  const q=await get()
  if(q?.active&&q.tab===id)await finish(q,'任务页已关闭')
 }))
 chrome.tabs.onUpdated.addListener((id,change,tab)=>{
  if(!change.url||change.url==='about:blank')return
  serialize(async()=>{
   const q=await get()
   if(tab?.active&&(!q?.active||id!==q.tab||!matches(q,change.url))&&change.url.startsWith('https://www.zhipin.com/web/geek/jobs?')){
    const params=new URL(change.url).searchParams
    const type=params.get('jobType')
    const filters=InternRules.siteFilters(params)
    if(['1901','1902','4'].includes(type)&&Object.keys(filters).length){
     const key=type==='1901'?'bossWebFull':'bossWebIntern'
     const past=(await chrome.storage.local.get(key))[key]||[]
     const same=x=>JSON.stringify(x)===JSON.stringify(filters)
     if(!same(past[0]))await chrome.storage.local.set({[key]:[filters,...past.filter(x=>!same(x))].slice(0,8)})
    }
   }
   if(q?.active&&q.tab===id&&!matches(q,change.url)){
    if(/^https:\/\/www\.zhipin\.com\/web\/geek\/chat(?:[?#/]|$)/.test(change.url)){
     if(q.status==='沟通中'&&Date.now()-q.returnAt<90000)return
     const relay=(await store.get('biBossChatRelayLatest')).biBossChatRelayLatest
     if(q.status==='运行中'&&relay?.sourceTabId===id&&relay.cityToken===q.token&&Date.now()-relay.time<30000&&Number.isInteger(relay.remaining)&&relay.remaining>=0&&relay.remaining<q.limit){
      q.carried=(q.carried||0)+q.limit-relay.remaining
      q.limit=relay.remaining;q.returnAt=Date.now();q.status='沟通中'
      await save(q)
      return
     }
    }
    await chrome.tabs.sendMessage(id,{type:'BA_STOP'}).catch(()=>{})
    await finish(q,'页面跳转，请核对登录、验证或搜索条件')
   }
  })
 })
})()
