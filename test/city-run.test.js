const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
async function setup(max=5,perCity=2){
 const data={},events={},urls=[],popup={url:'ext/src/popup/popup.html'}
 const listen=k=>({addListener:f=>events[k]=f})
 const chrome={storage:{session:{get:async()=>structuredClone(data),set:async v=>Object.assign(data,structuredClone(v))}},runtime:{getURL:p=>'ext/'+p,onMessage:listen('message')},tabs:{onRemoved:listen('removed'),onUpdated:listen('updated'),create:async()=>({id:7}),update:async(_,o)=>{if(o.url)urls.push(o.url)},sendMessage:async()=>({ok:true})}}
 const c=vm.createContext({chrome,URL,URLSearchParams,crypto,navigator:{locks:{request:(_,f)=>f()}}})
 for(const file of ['shared/intern','popup/cities','background/city-run'])vm.runInContext(fs.readFileSync('src/'+file+'.js','utf8'),c)
 const send=(m,s=popup)=>new Promise(resolve=>events.message(m,s,resolve))
 const sender=()=>({tab:{id:7},frameId:0,documentId:'d'+urls.length,url:urls.at(-1)})
 const start=()=>send({type:'BA_CITY_START',config:{cities:['101020100','101010100','101280100'],keywords:['AI'],maxApplications:max,query:'AI'},perCity})
 assert.equal((await start()).ok,true)
 const ready=()=>send({type:'BA_CITY_READY'},sender())
 const done=(job,count,reason='列表到底或连续 10 次没有新职位')=>send({type:'BA_CITY_DONE',token:job.token,reason,count},sender())
 return {ready,done,urls,events,status:()=>data.baCityRun,stop:()=>send({type:'BA_CITY_STOP'}),start}
}
test('city sequence: 2 + 2 + 1, stale response ignored',async()=>{
 const {ready,done,urls,status,start}=await setup()
 assert.ok((await start()).error)
 const a=await ready();assert.equal(a.config.maxApplications,2)
 await done(a,2,'已达到本次尝试上限 2')
 const b=await ready()
 await done(a,2);assert.equal(urls.length,2)
 await done(b,2)
 const c=await ready();assert.equal(c.config.maxApplications,1)
 await done(c,1,'已达到本次尝试上限 1')
 assert.equal(status().total,5);assert.equal(status().active,false)
 assert.deepEqual(urls.map(u=>new URL(u).searchParams.get('city')),['101020100','101010100','101280100'])
})
test('empty city advances and stop prevents next',async()=>{
 const q=await setup();await q.done(await q.ready(),0,'已确认无职位')
 const b=await q.ready();await q.stop();await q.done(b,0)
 assert.equal(q.urls.length,2);assert.equal(q.status().active,false)
})
for(const why of ['请检查平台提示','未见确认','已手动停止','没有识别到职位卡片'])test('stop '+why,async()=>{
 const q=await setup();await q.done(await q.ready(),0,why)
 assert.equal(q.status().active,false);assert.equal(q.urls.length,1)
})
test('stop before load',async()=>{const q=await setup();await q.stop();assert.equal(await q.ready(),null)})
test('normal completion with fewer matches',async()=>{
 const q=await setup();for(let i=0;i<3;i++)await q.done(await q.ready(),1)
 assert.equal(q.status().total,3);assert.equal(q.status().status,'全部城市已完成')
})
test('closed tab stops',async()=>{const q=await setup();await q.events.removed(7);assert.equal(q.status().active,false)})
