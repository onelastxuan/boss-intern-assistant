const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const {check,defaults,url}=require('../src/shared/intern')
const read=f=>fs.readFileSync(__dirname+'/../kit/extension/'+f,'utf8')
const core=require('../kit/extension/core')
test('full-time BOSS skips internships and ignores daily pay',()=>{
 const j={title:'AI 产品经理',company:'示例科技',text:'全职 15-25K',area:'上海'}
 const cfg={...defaults,jobType:'全职',dailyMin:200}
 const detail={description:'设计评测任务',companyInfo:'互联网 500-999人'}
 assert.equal(check(j,cfg,detail),'')
 for(const text of ['实习 15-25K','兼职 15-25K','经验不限'])assert.ok(check({...j,text},cfg,detail))
 assert.equal(new URL(url('101020100','AI','全职')).searchParams.get('jobType'),'1901')
})
test('overseas filters keep location and role separate',()=>{
 const ctx={};vm.runInNewContext(read('rules.js'),ctx)
 const j={title:'Data Engineer',city:'Shanghai',type:'Full-time'}
 assert.equal(ctx.eligible(j,'full'),true)
 assert.equal(ctx.eligible(j,'intern'),false)
 for(const title of ['Intern','Internship','Part time'])assert.equal(ctx.eligible({...j,title},'full'),false)
 assert.equal(ctx.eligible({...j,city:'Paris'},'full'),false)
})
test('import accepts a single compatible endpoint',()=>{
 const ctx={...core};vm.runInNewContext(read('api-import.js'),ctx)
 assert.equal(ctx.parseModelFile('DASHSCOPE_API_KEY=demo\nDASHSCOPE_MODEL=demo').model,'demo')
 assert.equal(ctx.parseModelFile('{"base_url":"https://example.org/v1","api_key":"demo"}').root,'https://example.org/v1')
 assert.throws(()=>ctx.parseModelFile('OPENAI_API_KEY=a\nKIMI_API_KEY=b'))
 assert.throws(()=>ctx.parseModelFile('api_key=a\nbase_url=http://example.org'))
})
test('AI letters are reordered by id, never by suggested recipient',async()=>{
 const rows=core.directRows('a@example.org Data\nb@example.org PM','')
 const request=async p=>{
  assert.doesNotMatch(p,/@|13800000000/)
  return JSON.stringify({letters:[{id:2,body:'乙'},{id:1,body:'甲',to:'x@example.org'}]})
 }
 assert.deepEqual(await core.writeLetters(request,rows,'test@example.org 13800000000','全职'),['甲','乙'])
 for(const response of ['bad','{}','{"letters":[{"id":1,"body":"x"},{"id":1,"body":"x"}]}','{"letters":[{"id":1,"body":"a@example.org"},{"id":2,"body":"x"}]}'])await assert.rejects(core.writeLetters(async()=>response,rows,'',''))
 assert.throws(()=>core.directRows('招聘 a@example.org b@example.org','数据'))
})
function mailDesk(result){
 const fields={},sent=[],db={'pdf:data':'demo','filename:data':'demo.pdf','sent:c@example.org':'待核实'}
 const $=id=>fields[id]??={selectedIndex:0,value:'',addEventListener(){},checkValidity:()=>true,add(){}}
 for(const [k,v] of Object.entries({full:'Demo',email:'me@example.org',slotType:'data',bio:'test',addresses:'a@example.org A\nb@example.org B\na@example.org C\nc@example.org D'}))$(k).value=v
 const chrome={storage:{onChanged:{addListener(){}},local:{get:async()=>db,set:async data=>Object.assign(db,data)}},runtime:{sendNativeMessage:async(host,m)=>{
  if(m.check)return {from:'me@example.org'}
  sent.push(m);return {ok:result($)}
 }}}
 const ctx={...core,$,chrome,modelChoices:[],deskReady:new Promise(()=>{}),navigator:{locks:{request:(key,run)=>run()}}}
 vm.runInNewContext(read('hub.js'),ctx)
 ctx.connectAI=async()=>async()=>JSON.stringify({letters:[{id:1,body:'岗位一'},{id:2,body:'岗位二'}]})
 return {$,sent,db,run:()=>{$('directOK').checked=true;return $('directSend').onclick()}}
}
test('one click skips preview, duplicate and unconfirmed addresses',async()=>{
 const d=mailDesk(()=>true)
 await d.run()
 assert.deepEqual(d.sent.map(x=>x.to),['a@example.org','b@example.org'])
 assert.equal(d.$('directOK').checked,false)
 await d.run();assert.equal(d.sent.length,2)
})
test('unconfirmed SMTP reply stops the batch',async()=>{
 const d=mailDesk(()=>false);await d.run()
 assert.equal(d.sent.length,1);assert.equal(d.db['sent:a@example.org'],'待核实')
})
test('stop after first envelope',async()=>{
 const d=mailDesk($=>{$('cancelMail').onclick();return true});await d.run()
 assert.equal(d.sent.length,1)
})
test('dual start confirms once and launches both queues',async()=>{
 const calls=[],fields={},$=id=>fields[id]??={replaceChildren(){}}
 const ctx={$,action(){},chrome:{storage:{local:{get:async()=>({}),set:async()=>{}}}},scanning:false,busy:false,values:()=>({full:'Demo',email:'me@example.org'}),fields:[],visible:()=>[{id:'job'}],selected:new Set(['job']),cvFor:()=>1,jobLink:()=>true,done:new Set(),hasCV:()=>true,cvs:{1:['cv']},confirm:()=>calls.push('confirm'),el:()=>({})}
 vm.runInNewContext(read('batch.js'),ctx)
 ctx.batchAttempt=async()=>calls.push('jobs')
 await ctx.startBatch(true,{launch:async()=>calls.push('boss')})
 assert.deepEqual(calls,['confirm','boss','jobs'])
})

test('direct AI writes personalized text, preserving local contacts and recipients',async()=>{
 const d=mailDesk(()=>true)
 d.$('directAI').checked=true
 await d.run()
 assert.deepEqual(d.sent.map(m=>m.to),['a@example.org','b@example.org'])
 assert.ok(d.sent[0].body.startsWith('岗位一'))
 assert.ok(d.sent[1].body.startsWith('岗位二'))
 assert.ok(d.sent.every(m=>m.body.endsWith('me@example.org')&&m.pdf==='demo'))
})
function ncFixture(text='立即申请',extra=''){
 let clicks=0
 const elem=innerText=>({innerText,getClientRects:()=>[1],getAttribute:()=>null,children:[],closest:()=>null,click:()=>clicks++})
 const job={site:'牛客',id:'nc:/jobs/detail/123',title:'数据分析实习',company:'示例公司',url:'https://www.nowcoder.com/jobs/detail/123'}
 const ctx={action(){},$:()=>({}),location:new URL(job.url),URL,document:{body:{innerText:job.company+extra},querySelectorAll:q=>q==='h1'?[elem(job.title)]:q.startsWith('button')?[elem(text)]:[]}}
 vm.runInNewContext(read('nowcoder.js'),ctx)
 return {ctx,job,clicks:()=>clicks}
}
test('牛客 only clicks after title, employer, host and path match',()=>{
 const {ctx,job,clicks}=ncFixture()
 assert.equal(ctx.localNC(job),true)
 assert.equal(ctx.localNC({...job,external:true}),false)
 assert.equal(ctx.localNC({...job,url:'https://example.org/jobs/detail/123'}),false)
 assert.equal(ctx.ncPage(job,false),'可申请')
 ctx.ncPage({...job,title:'其他'},true)
 ctx.ncPage({...job,company:'其他'},true)
 ctx.ncPage({...job,id:'wrong'},true)
 assert.equal(clicks(),0)
 assert.equal(ctx.ncPage(job,true),'已点击')
 assert.equal(clicks(),1)
})
for(const [label,extra,result] of [['已投递','','已确认'],['立即申请','安全验证','请登录或完成验证'],['立即申请','直达官网','跳过官网或邮箱'],['立即沟通','','未识别唯一申请按钮']])test('牛客 '+result,()=>{
 const {ctx,job,clicks}=ncFixture(label,extra)
 assert.equal(ctx.ncPage(job,true),result)
 assert.equal(clicks(),0)
})
