const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs')
const R=require('../src/shared/intern')
test('活跃度分组与未知保护',()=>{
 for(const [text,v] of Object.entries({'在线':'在线','刚刚活跃':'今日','2小时前活跃':'今日','3天内活跃':'近3天','4天前活跃':'近7天','本周活跃':'近7天','本月活跃':'更早','12天前活跃':'更早','未在线':'未知','':'未知'}))assert.equal(R.activity(text),v)
 assert.ok(R.activityReason('今日',{activityLimit:'0'}))
 assert.equal(R.activityReason('未知',{activityLimit:'3'}),'')
 assert.ok(R.activityReason('未知',{activityLimit:'3',skipUnknown:true}))
 assert.equal(R.activityReason('更早',{activityLimit:'all'}),'')
})
test('北京午夜切换日统计',()=>{
 const d=R.ledger(null,Date.parse('2026-12-28T15:59:00Z'));d.attempts=5
 assert.equal(R.ledger(d,Date.parse('2026-12-28T16:00:00Z')).attempts,0)
})
function setup(time='在线',n=1,detail=true){
 const src=fs.readFileSync('src/content/content.js','utf8')
 const storage={},state={reasons:{},appliedCount:0,skippedCount:0,errorCount:0},records=[]
 const mocks={InternRules:R,state,location:{href:'mock'},chrome:{storage:{local:{get:async()=>storage,set:async o=>Object.assign(storage,structuredClone(o))}}},log(){},reportProgress(){},visible:()=>true,eligible:()=>'',extractJobInfo:c=>({title:c.title,company:'公司'}),isCardAlreadyChatted:()=>false,waitFor:async()=>detail,detailReason:()=>'',document:{body:{innerText:''}},controls:r=>r.test('立即沟通')?[{innerText:'立即沟通',click(){state.clicks=(state.clicks||0)+1}}]:r.test('留在此页')?[{click(){}}]:[],explore:async visit=>{
 for(let i=0;i<n;i++){
 const row={};records.push(row)
 const stop=await visit({title:String(records.length),isConnected:true,closest:()=>true,querySelector:()=>null,querySelectorAll:()=>[{innerText:time}]},row)
 if(stop)return stop
 }}}
 const run=Function(...Object.keys(mocks),'return '+src.slice(src.indexOf('async function batch('),src.indexOf('async function runAutomation')))(...Object.values(mocks))
 return {run,state,storage,records}
}
test('活跃度拦截先于沟通，不占额度',async()=>{
 const x=setup('本月活跃')
 await x.run({activityLimit:'3'})
 assert.equal(x.records[0].reason,'招聘者活跃度不符')
 assert.equal(x.state.clicks,undefined);assert.equal(x.storage.ba_daily,undefined)
})
test('跨任务日限额，预览不受限制',async()=>{
 const x=setup()
 for(let i=0;i<2;i++)assert.match(await x.run({dailyCap:1}),/今日尝试上限/)
 await x.run({dailyCap:1},true)
 assert.equal(x.records.at(-1).reason,'通过')
 assert.equal(x.state.clicks,1);assert.equal(x.storage.ba_daily.confirmed,1)
})
test('连续三次详情异常终止',async()=>{
 const x=setup('在线',6,false)
 assert.match(await x.run({}),/连续3次/)
 assert.equal(x.records.length,3);assert.equal(x.state.clicks,undefined)
})
