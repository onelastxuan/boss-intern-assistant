const test=require('node:test'),assert=require('node:assert/strict')
const T=require('../kit/extension/tracking')
const x={id:'boss:a',site:'BOSS',title:'数据分析实习生',company:'示例有限公司',city:'上海·徐汇区',state:'已确认沟通'}
test('cross-channel match normalizes city, title, and company without merging other cities',()=>{
 const map=T.index([x])
 const y={site:'牛客',company:'示例',city:'Shanghai, China',title:'数据分析实习'}
 assert.equal(T.duplicate(map,y),x)
 for(const change of [{site:'BOSS'},{city:'北京'},{city:''},{title:'数据分析'},{company:'其他'}])assert.equal(T.duplicate(map,{...y,...change}),undefined)
})
test('progress never invents receipts and legacy history survives',()=>{
 const rows=T.records({'log:boss:a':x,'stage:boss:a':'Offer','log:gh:1':{title:'Test'},'receipt:gh:1':1,'sent:a@example.org':'待核实',internBatch200:[x.company+'|'+x.title,'b|c'],done:['legacy']})
 assert.equal(rows.length,5)
 assert.equal(rows.find(r=>r.id===x.id).state,'已确认沟通')
 assert.equal(rows.find(r=>r.id==='gh:1').state,'官网已确认')
 assert.equal(rows.find(r=>r.site==='邮箱').state,'待核实')
})
test('interview context contains explicit material only',()=>{
 const text=T.prep({...x,jd:'岗位详情',filename:'data.pdf',secret:'private-test'},'简介内容')
 for(const word of ['岗位详情','data.pdf','简介内容'])assert.ok(text.includes(word))
 assert.ok(!text.includes('private-test'))
})
test('ignore invalid AI scores',()=>{
 const scores=T.scores({scores:[{id:1,score:88,reason:'匹配'},{id:2,score:120,reason:'错误'},{id:5,score:10,reason:'错误'}]},[x,{id:'b'}])
 assert.equal(scores.size,1);assert.equal(scores.get(x.id).score,88)
})
