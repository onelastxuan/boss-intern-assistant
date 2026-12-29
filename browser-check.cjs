const fs=require('fs'),path=require('path'),os=require('os'),{spawn}=require('child_process')
const browsers={Chrome:'C:/Program Files/Google/Chrome/Application/chrome.exe',Edge:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',Brave:'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe'}
const delay=n=>new Promise(r=>setTimeout(r,n))
async function check(name,edition){
 const root=path.resolve('dist',edition,'extension'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'boss-smoke-'))
 const proc=spawn(browsers[name],['--headless=new','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-sync','--remote-debugging-pipe','--enable-unsafe-extension-debugging','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']})
 let id=0,buf='',pending=new Map(),errors=[],world
 proc.stdio[4].setEncoding('utf8').on('data',s=>{
  const chunks=(buf+s).split('\0');buf=chunks.pop()
  for(const chunk of chunks){
   const m=JSON.parse(chunk)
   if(m.method==='Runtime.executionContextCreated'&&m.params.context.auxData?.type==='isolated'&&m.params.context.origin.startsWith('chrome-extension://'))world=m.params.context.id
   if(m.method==='Fetch.requestPaused')call('Fetch.fulfillRequest',{requestId:m.params.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/html; charset=utf-8'}],body:Buffer.from('<html><body>模拟职位列表</body></html>').toString('base64')},m.sessionId)
   if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description?.slice(0,100))
   pending.get(m.id)?.(m)
  }
 })
 function call(method,params={},sessionId){
  return new Promise((resolve,reject)=>{
   const key=++id,t=setTimeout(()=>reject(Error('timeout '+method)),8000)
   pending.set(key,m=>{clearTimeout(t);pending.delete(key);m.error?reject(Error(m.error.message)):resolve(m.result)})
   proc.stdio[3].write(JSON.stringify({id:key,method,params,sessionId})+'\0')
  })
 }
 try{
  const ext=(await call('Extensions.loadUnpacked',{path:root})).id
  const {targetId}=await call('Target.createTarget',{url:'about:blank'})
  const {sessionId}=await call('Target.attachToTarget',{targetId,flatten:true})
  const send=(method,params)=>call(method,params,sessionId)
  await send('Runtime.enable')
  async function open(file,expression){
   await send('Page.navigate',{url:'chrome-extension://'+ext+'/'+file})
   await delay(1100)
   const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
   if(r.exceptionDetails)throw Error(r.exceptionDetails.exception.description)
   return r.result.value
  }
  const popup=await open('src/popup/popup.html',`(async()=>[document.querySelector('h1').innerText,dailyCap.value,activityLimit.value,!!desk.onclick,(await chrome.runtime.sendMessage({type:'BA_GET_LATEST_STATE'})).running])()`)
  const board=await open('index.html',`(async()=>{await deskReady;return [editionTitle.innerText,provider.options.length,getComputedStyle(wd).display,typeof askModel,typeof useOverseas]})()`)
  const fallback=await send('Runtime.evaluate',{expression:"(async()=>{window.fetch=async()=>{throw Error('offline')};return await useOverseas()})()",awaitPromise:true})
  if(fallback.result.value!==false)throw Error('offline fallback')
  await send('Fetch.enable',{patterns:[{urlPattern:'*'}]})
  await send('Page.navigate',{url:'https://www.zhipin.com/web/geek/jobs?jobType=1902'})
  await delay(1200)
  if(!world)throw Error('content script not loaded')
  const probe=await send('Runtime.evaluate',{contextId:world,expression:`(async()=>{await bossStore.set({ba_daily:{attempts:7},internBatch200:['fake']});return [(await bossStore.get('ba_daily')).ba_daily.attempts,(await bossStore.get('internBatch200')).internBatch200[0],InternRules.activity('今日活跃')]})()`,awaitPromise:true,returnByValue:true})
  if(probe.result.value?.join()!=='7,fake,今日')throw Error(probe.exceptionDetails?.exception.description||'bridge')
  console.log(name,edition,popup,board,'offline + storage OK',errors)
  if(errors.length||popup[1]!=='100'||!popup[3]||board[1]!== (edition==='CN'?4:7))process.exitCode=1
 }catch(e){console.log(name,edition,e.message.slice(0,180),errors);process.exitCode=1}
 finally{await call('Browser.close').catch(()=>{});await delay(400);if(proc.exitCode===null)proc.kill()}
}
Promise.all(Object.keys(browsers).map(async name=>{for(const edition of ['CN','Global'])await check(name,edition)}))
