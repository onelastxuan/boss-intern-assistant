const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs')
test('200 old entries do not block new batches or erase deduplication',async()=>{
 const src=fs.readFileSync('src/content/content.js','utf8')
 const history=Array.from({length:200},(_,i)=>'org|'+i)
 const state={reasons:{}},hits=[]
 let current
 const mocks={InternRules:require("../src/shared/intern"),discoveries:new Map(),state,location:{href:'mock'},chrome:{storage:{local:{get:async()=>({internBatch200:history}),set:async()=>{}}}},log(){},reportProgress(){},visible:()=>true,eligible:()=>null,extractJobInfo:c=>({company:'org',title:c.title}),MATCH:()=>({matched:true}),isCardAlreadyChatted:()=>false,detailReason:()=>"",checkDetail:()=>true,waitFor:async()=>true,document:{body:{innerText:''}},controls:r=>r.test('立即沟通')?[{innerText:'立即沟通',click:()=>hits.push(current)}]:[],getJobCards:()=>['0','200','201'].map(title=>({title,isConnected:true,querySelector:()=>null,closest:()=>null,click:()=>current=title}))}
 const batch=Function(...Object.keys(mocks), src.slice(src.indexOf('async function explore'),src.indexOf('async function scanJobs'))+';return '+src.slice(src.indexOf('async function batch('),src.indexOf('async function runAutomation')))(...Object.values(mocks))
 for(let i=0;i<2;i++){await batch({maxApplications:1});assert.equal(state.remaining,0)}
 assert.deepEqual(hits,['200','201']);assert.equal(history.length,202)
})

test('first 15 skipped, next load processed, stop at configured cap',async()=>{
 const src=fs.readFileSync('src/content/content.js','utf8')
 const state={reasons:{},skippedCount:0,appliedCount:0},hits=[]
 let offset=0,current
 const box={scrollTop:0,clientHeight:600,scrollBy(){offset+=15;this.scrollTop+=600}}
 const mocks={InternRules:require("../src/shared/intern"),state,discoveries:new Map(),location:{href:'mock'},chrome:{storage:{local:{get:async()=>({}),set:async()=>{}}}},sleep:async()=>{},log(){},reportProgress(){},visible:()=>true,eligible:title=>Number(title)<15?'不符合条件':'',extractJobInfo:c=>({company:'org',title:c.title}),MATCH:()=>({matched:true}),isCardAlreadyChatted:()=>false,detailReason:()=>"",checkDetail:()=>true,waitFor:async()=>true,document:{scrollingElement:box,body:{innerText:''}},controls:r=>r.test('立即沟通')?[{innerText:'立即沟通',click:()=>hits.push(current)}]:r.test('留在此页')?[{click(){}}]:[],getJobCards:()=>Array.from({length:15},(_,i)=>({title:String(offset+i),isConnected:true,querySelector:()=>null,closest:()=>null,click:()=>current=offset+i}))}
 const batch=Function(...Object.keys(mocks),src.slice(src.indexOf('async function explore'),src.indexOf('async function scanJobs'))+';return '+src.slice(src.indexOf('async function batch('),src.indexOf('async function runAutomation')))(...Object.values(mocks))
 const result=await batch({maxApplications:1})
 assert.match(result,/上限/);assert.deepEqual(hits,[15]);assert.equal(state.skippedCount,15);assert.equal(state.reasons['不符合条件'],15);assert.equal(state.found,16)
})


test('preview checks detail but never contacts or saves attempts',async()=>{
 const src=fs.readFileSync('src/content/content.js','utf8')
 let validated=0
 const mocks={InternRules:require("../src/shared/intern"),state:{reasons:{}},location:{href:'mock'},chrome:{storage:{local:{get:async()=>({}),set:()=>assert.fail('history write')}}},log(){},eligible:()=>'',extractJobInfo:()=>({title:'数据开发实习',company:'甲'}),isCardAlreadyChatted:()=>false,waitFor:async()=>true,detailReason:()=>{validated++;return ''},document:{body:{innerText:''}},controls:r=>r.test('立即沟通')?[{click:()=>assert.fail('sent')}]:[],explore:async visit=>{const record={};await visit({isConnected:true,closest:()=>true,querySelector:()=>null},record);return record.reason}}
 const batch=Function(...Object.keys(mocks),'return '+src.slice(src.indexOf('async function batch('),src.indexOf('async function runAutomation')))(...Object.values(mocks))
 assert.equal(await batch({maxApplications:1},true),'通过')
 assert.equal(validated,1)
})
