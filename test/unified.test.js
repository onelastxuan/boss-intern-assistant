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
 assert.equal(ctx.ncPage(job,false).state,'可申请')
 ctx.ncPage({...job,title:'其他'},true)
 ctx.ncPage({...job,company:'其他'},true)
 ctx.ncPage({...job,id:'wrong'},true)
 assert.equal(clicks(),0)
 assert.equal(ctx.ncPage(job,true).state,'已点击')
 assert.equal(clicks(),1)
})
for(const [label,extra,result] of [['已投递','','已确认'],['立即申请','安全验证','请登录或完成验证'],['立即申请','直达官网','跳过官网或邮箱'],['立即沟通','','未识别唯一申请按钮']])test('牛客 '+result,()=>{
 const {ctx,job,clicks}=ncFixture(label,extra)
 assert.equal(ctx.ncPage(job,true).state,result)
 assert.equal(clicks(),0)
})
test('牛客 不把失败弹窗当成功',()=>{
 const {ctx,job}=ncFixture()
 const before=ctx.document.querySelectorAll
 const dialog={getClientRects:()=>[1],getAttribute:()=>null,innerText:'未投递成功'}
 ctx.document.querySelectorAll=q=>q.startsWith('[role=dialog]')?[dialog]:before(q)
 assert.match(ctx.ncPage(job,false).state,/失败/)
 dialog.innerText='投递成功！'
 assert.equal(ctx.ncPage(job,false).state,'已确认')
})
for(const prior of [true,false])test('牛客 识别历史和本次回执 '+prior,async()=>{
 const {ctx,job}=ncFixture()
 const states=prior?['已确认']:['可申请','已点击','已确认']
 Object.assign(ctx,{Tracker:{load:async()=>({}),duplicate:()=>null,index:()=>null,records:()=>[]},ncPicked:new Set([job.id]),ncList:()=>[job],selected:new Set([job.id]),done:new Set(),visible:()=>[job],render(){},navigator:{locks:{request:(_,fn)=>fn()}},setTimeout:fn=>fn(),chrome:{storage:{local:{set:async()=>{}}},tabs:{create:async()=>({id:1}),get:async()=>({status:'complete'}),remove:async()=>{}},scripting:{executeScript:async()=>[{result:states.shift()}]}}})
 assert.equal(await ctx.ncAttempt(job),prior?'跳过已投递（历史）':'已确认')
 assert.equal(states.length,0)
})

for(const accepted of [true,false])test('三渠道仅确认一次 · '+(accepted?'启动':'取消'),async()=>{
 const code=read('unified.js'),launched=[],messages=[]
 const w={prepareCityRun:()=>({summary:'BOSS',launch:async()=>launched.push('boss')})}
 const ctx={scanning:false,busy:false,ncRunning:false,sending:false,stopJoint:false,jobMode:'intern',bossFrame:{contentWindow:w},
  $:id=>({checked:id!=='autoDirect',disabled:false}),ncList:()=>[{id:'nc'}],ncPicked:new Set(['nc']),visible:()=>[{id:'job'}],selected:new Set(['job']),jobLink:()=>true,
  prepareForeign:async()=>({items:[{label:'pdf'}],p:{email:'demo@example.org'}}),
  runNCList:async()=>launched.push('nc'),runForeign:async()=>launched.push('jobs'),jointNote(){},confirm:s=>{messages.push(s);return accepted}}
 vm.runInNewContext(code.slice(code.indexOf('async function launchJoint'),code.indexOf('async function startJoint')),ctx)
 await ctx.launchJoint(true)
 assert.equal(messages.length,1)
 assert.match(messages[0],/牛客 1 岗/)
 assert.match(messages[0],/外企 1 岗/)
 assert.deepEqual(launched,accepted?['boss','nc','jobs']:[])
})

test('一键同时投递自动搜寻新岗并免弹窗启动',async()=>{
 const code=read('unified.js'),launched=[],confirmed=[]
 const w={prepareCityRun:()=>({summary:'BOSS',launch:async()=>launched.push('boss')})}
 const ctx={scanning:false,busy:false,ncRunning:false,sending:false,stopJoint:false,jobMode:'intern',bossFrame:{contentWindow:w},
  Tracker:{},loadAppliedGuard:async()=>({ids:new Set(),keys:new Set(),saved:{}}),
  autoDiscoverNC:async()=>[{id:'nc:new',company:'示例',title:'数据分析实习',city:'上海'}],
  autoDiscoverForeign:async()=>({runnable:[{id:'gh:new',label:'WorldQuant · Quant Intern'}],total:1,p:{email:'me@example.org'}}),
  $:()=>({checked:true,disabled:false}),
  runNCList:async rows=>launched.push('nc:'+rows.length),runForeign:async rows=>launched.push('jobs:'+rows.length),jointNote(){},confirm:s=>{confirmed.push(s);return true}}
 vm.runInNewContext(code.slice(code.indexOf('async function launchJoint'),code.indexOf('async function startJoint')),ctx)
 await ctx.launchJoint(true)
 assert.equal(confirmed.length,0)
 assert.deepEqual(launched,['boss','nc:1','jobs:1'])
})

test('技术栈黑名单拦截不会的技术栈，不把 Python 等做成白名单制',()=>{
 const ctx={jobMode:'intern'};vm.runInNewContext(read('rules.js'),ctx)
 const f={inc:'',exc:ctx.DEFAULT_EXCLUDE_WORDS.join(','),ban:'',degree:true,min:'',max:'',unknown:true}
 // 拦截不会的技术栈
 for(const title of ['Java开发实习生','C++后端研发实习生','iOS客户端实习生','前端开发实习生','嵌入式软件实习生','Golang实习生','Android开发实习']){
  assert.equal(ctx.matches({title,city:'北京',company:'示例公司',type:'实习'},f),false,title)
  assert.equal(ctx.excludedByBlacklist({title,city:'北京',company:'示例公司'},f),true,title)
 }
 // 非白名单制：Python、AI、数据分析、商业分析、含 scenarios 英文词等均正常放行
 for(const title of ['Python开发实习生','AI Agent 实习生','数据分析实习生','商业分析实习生','Business Scenarios Intern','LLM Research Intern']){
  assert.equal(ctx.matches({title,city:'上海',company:'示例公司',type:'实习'},f),true,title)
  assert.equal(ctx.excludedByBlacklist({title,city:'上海',company:'示例公司'},f),false,title)
 }
 // BOSS 端规则同样生效
 const detail={description:'负责日常开发',companyInfo:'互联网 1000人以上'}
 assert.match(check({title:'Java开发实习生',company:'示例科技',text:'实习 4天/周 3个月'},defaults,detail),/排除词/)
 assert.equal(check({title:'Python后端开发实习生',company:'示例科技',text:'实习 4天/周 3个月'},defaults,detail),'')
 assert.equal(check({title:'AI Agent 实习生',company:'示例科技',text:'实习 4天/周 3个月'},defaults,detail),'')
})
