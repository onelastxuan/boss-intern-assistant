'use strict'
const $=id=>document.getElementById(id)
function add(root,tag,label,fn){
 const e=document.createElement(tag);e.textContent=label
 if(fn)e.onclick=fn
 root.append(e);return e
}
let timer
function toast(t){
 const o=document.querySelector('output');o.hidden=false;o.textContent=t;clearTimeout(timer);timer=setTimeout(()=>o.hidden=true,3200)
}
function modal(t){$('body').ondrop=$('body').ondragover=null;
 $('heading').textContent=t;$('body').replaceChildren();$('box').showModal();return $('body')
}
function load(k,def){try{return JSON.parse(localStorage.getItem('biweb.'+k))??def}catch{return def}}
function save(k,v){try{localStorage.setItem('biweb.'+k,JSON.stringify(v))}catch{toast('浏览器未允许保存，当前更改仅在本页有效')}}
let mode='intern',tab=0,custom=null,records=load('records',[]),cfg
const presets=[['综合筛选','',''],...recipes]
presets.forEach(([name],i)=>$('template').add(new Option(name,i)))
function examples(){
 const set=recipes.flatMap(([name,a,d],i)=>[terms(a)[0],terms(d)[0]])
 return ['AI产品经理','数据分析','后端开发','网红营销','财务分析','产品经理','算法工程师',...set].map((t,i)=>({
 title:t+(mode==='intern'?'实习生':'专员'),kind:mode,company:['星图科技','海川智能','云桥科技','启航集团'][i%4],city:['北京','深圳','上海'][i%3],...evidence(i===5?'':i%2?'500-999人':'1000-9999人'),jd:['负责产品需求分析和大模型评测','SQL 统计分析与指标体系建设','后端开发和接口设计','','预算编制和财务分析','','负责算法模型训练'][i]||'',sample:true}))
}
function tags(k){
 const box=$(k);box.replaceChildren()
 const words=terms(cfg[k])
 for(const w of words)add(box,'button',w+' ×',()=>{cfg[k]=words.filter(x=>x!==w).join(',');tags(k);changed()})
 const input=add(box,'input','');input.placeholder='输入关键词，回车添加'
 const commit=()=>{if(!input.value.trim())return;cfg[k]=terms(cfg[k]+','+input.value).join(',');tags(k);changed()}
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){commit();box.querySelector('input').focus()}}
 input.onchange=commit
}
function settings(){
 $('template').value=cfg.index
 for(const k of ['cities','level'])$(k).value=cfg[k]
 for(const k of ['allow','deny'])tags(k)
 Array.from($('mode').children).forEach((b,i)=>b.classList.toggle('on',i===(mode==='intern'?0:1)))
 tab=0;render()
}
function choose(i,reset=false){
 const [,allow,deny,prefer='']=presets[i]
 cfg={mode,index:i,level:reset?'balanced':cfg.level,cities:reset?'':cfg.cities,allow,deny:terms((reset?defaults:cfg.deny)+','+deny).join(','),prefer}
 settings();save(mode,cfg)
}
function switchMode(m){
 mode=m;cfg=load(mode,null);if(!cfg)choose(0,true);else settings()
}
function changed(){save(mode,cfg);tab=0;render()}
$('mode').children[0].onclick=()=>switchMode('intern')
$('mode').children[1].onclick=()=>switchMode('full')
$('template').onchange=e=>choose(+e.target.value)
$('reset').onclick=()=>choose(0,true)
for(const k of ['cities','level'])$(k).oninput=e=>{cfg[k]=e.target.value;changed()}
$('memo').value=load('memo','');$('memo').oninput=e=>save('memo',e.target.value)
$('example').onclick=()=>{custom=null;tab=0;render()}
function row(root,j){
 const line=add(root,'div','');line.className='row'
 const info=add(line,'div','')
 add(info,'b',j.title)
 add(info,'p',[j.company,j.city,j.size,j.stage].filter(Boolean).join(' · ')||'企业信息未提供')
 return {line,info}
}
function render(){
 const groups=[[],[],[]],prior=terms(cfg.prefer||'')
 for(const j of custom||examples()){
  const fit=assess(j,cfg,j.jd),why=initialReason(j,cfg)||fit.why
  groups[!why?0:why.endsWith('待核实')?1:2].push({j,fit,why,rank:(prior.some(p=>j.company.includes(p))?110:0)+(fit.score||0)})
 }
 $('source').textContent=custom?'我的岗位 · '+custom.length:'示例岗位 · 模拟数据'
 $('tabs').replaceChildren();$('list').replaceChildren()
 ;['匹配','待核实','已过滤'].forEach((s,i)=>add($('tabs'),'button',s+' '+groups[i].length,()=>{tab=i;render()}).classList.toggle('on',i===tab))
 if(!groups[tab].length)add($('list'),'p','这里暂无岗位。可查看其他分组，或调整城市、关键词和企业要求。')
 for(const {j,fit,why} of groups[tab].sort((a,b)=>b.rank-a.rank)){
  const {line,info}=row($('list'),j)
  const s=add(info,'small',why||[fit.grade+' 类',fit.score==null?'初筛通过 · 待查看职责':fit.score+' 分 · '+fit.signals].join(' · '))
  s.className=why?'bad':'ok'
  if(j.jd){const d=add(info,'details','');add(d,'summary','查看职责');add(d,'p',j.jd)}
  const exists=records.some(x=>x.title===j.title&&x.company===j.company&&x.city===j.city)
  if(!j.sample)add(line,'button',exists?'已记录':'＋ 记录',()=>{
   if(exists)return show(true)
   records.unshift({title:j.title,company:j.company,city:j.city,status:'待投递',date:new Date().toLocaleDateString()});save('records',records);render();toast('已加入本地清单，尚未投递')
  })
 }
}
function gallery(){
 const root=modal('规则广场')
 add(root,'p','15 套内置模板。套用会替换包含词，追加排除词，保留城市和企业要求。')
 recipes.forEach(([n,a,d],i)=>{
 const r=add(root,'div','');r.className='row';const info=add(r,'div','');add(info,'b',n);add(info,'p',a);add(info,'small','排除 '+d)
 add(r,'button','套用',()=>{choose(i+1);show(false);$('box').close()})
 })
}
$('library').onclick=gallery
$('share').onclick=async()=>{
 const url=location.href.split(/[?#]/)[0]+'#'+mode+'-'+cfg.index
 try{await navigator.clipboard.writeText(url);toast('已复制基础模板链接，不含个人修改')}catch{prompt('复制基础模板链接',url)}
}
function show(log){
 $('track').hidden=!log;$('work').hidden=log;$('home').classList.toggle('on',!log);$('log').classList.toggle('on',log)
 if(!log)return render()
 $('history').replaceChildren()
 const stages=['待投递','已投递','面试','录用','未通过']
 $('stats').textContent=stages.map(s=>s+' '+records.filter(r=>r.status===s).length).join('　')
 for(const j of records){
  const {line,info}=row($('history'),j);add(info,'small',j.date)
  const sel=add(line,'select','');stages.forEach(s=>sel.add(new Option(s,s,false,s===j.status)))
  sel.onchange=()=>{j.status=sel.value;save('records',records);show(true)}
  add(line,'button','删除',()=>{records=records.filter(x=>x!==j);save('records',records);show(true)})
 }
}
$('home').onclick=()=>show(false);$('log').onclick=()=>show(true)
$('download').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(records,null,2)],{type:'application/json'}));a.download='BossIntern-records.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}


$('paste').onclick=()=>{
 const root=modal('粘贴招聘信息')
 add(root,'p','批量模式每行一岗，用竖线或制表符分隔。单岗模式可以粘贴多行职责。请保留实习或全职标记。')
 const multi=add(root,'select','');multi.add(new Option('批量 · 职位 | 公司 | 城市 | 规模或融资 | 职责','batch'));multi.add(new Option('单岗 · 第一行职位，其余为职责','one'))
 const text=add(root,'textarea','');text.placeholder='数据分析实习生 | 示例公司 | 上海 | 500-999人 | 用 SQL 做统计分析'
 const note=add(root,'p','')
 add(root,'button','开始筛选',()=>{
 const lines=text.value.trim().split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
 if(!lines.length||lines.length>500||text.value.length>150000)return note.textContent='请输入 1–500 行，总计不超过 15 万字。'
 const rows=multi.value==='one'?[[lines[0],'','',lines.slice(1).join(' '),lines.slice(1).join('\n')]]:lines.map(l=>l.split(/[|｜\t]/).map(x=>x.trim()))
 if(rows.some(r=>!r[0]))return note.textContent='有一行缺少职位名，请补充。'
 custom=rows.map(([title,company='',city='',meta='',...rest])=>({title,company,city,kind:positionKind(title,meta),jd:rest.join(' '),...evidence(meta)}))
 tab=0;render();$('box').close();$('body').replaceChildren();$('source').scrollIntoView({block:'start'})
 }).className='primary'
}
const keywords=['PRD,原型,产品需求,用户调研','Python,Java,RAG,LLM,API,模型训练','SQL,Tableau,指标体系,可视化','行研,行业分析,市场规模','估值,回测,因子,证券','留存,转化率,用户增长','传播方案,品牌策略','预算,核算,财报','人才盘点,绩效','法律检索,合同审查','Figma,平面设计','教学设计,教案','库存优化,采购','电路,CAD,仿真','实验设计,细胞培养']
$('resume').onclick=()=>{
 const root=modal('从简历推荐方向')
 add(root,'p','选择或拖入文字版 PDF，或粘贴简历文字。按关键词重合推荐模板，不上传文件，不保存简历。')
 const input=add(root,'input','');input.type='file';input.accept='.pdf'
 const text=add(root,'textarea','');text.placeholder='也可以粘贴项目经历、技能和目标岗位'
 const result=add(root,'div','')
 function rank(str){
  const t=cleanTerm(str)
  const hits=recipes.map(([name,a],i)=>({i,name,words:terms(a+','+keywords[i]).filter(w=>t.includes(cleanTerm(w)))})).filter(x=>x.words.length).sort((a,b)=>b.words.length-a.words.length).slice(0,3)
  result.textContent=hits.length?'按命中词数量推荐':'未识别到匹配词。扫描件请改为粘贴文字。'
  for(const {i,name,words} of hits){
   add(result,'p',name+' · '+words.join('、'))
   add(result,'button','使用 '+name,()=>{choose(i+1);$('box').close();root.replaceChildren()})
  }
 }
 add(root,'button','分析文字',()=>rank(text.value)).className='primary'
 async function pdf(f){
  if(!f||f.size>12*1024*1024)return result.textContent='请选择不超过 12 MB 的 PDF。'
  result.textContent='正在本地读取…'
  let doc
  try{
   const lib=await import('./pdf/pdf.min.mjs')
   lib.GlobalWorkerOptions.workerSrc='./pdf/pdf.worker.min.mjs'
   doc=await lib.getDocument({data:await f.arrayBuffer(),isEvalSupported:false,useSystemFonts:true}).promise
   let str=''
   for(let i=1;i<=Math.min(10,doc.numPages);i++)str+=(await (await doc.getPage(i)).getTextContent()).items.map(x=>x.str).join(' ')
   rank(str)
  }catch{result.textContent='PDF 无法解析，请换用未加密的文字版或粘贴文字。'}finally{await doc?.destroy()}
 }
 input.onchange=()=>pdf(input.files[0])
 root.ondragover=e=>e.preventDefault();root.ondrop=e=>{e.preventDefault();pdf(e.dataTransfer.files[0])}
}
$('box').onclose=()=>{if($('box').open)return;$('body').ondrop=$('body').ondragover=null;$('body').replaceChildren()}
$('privacy').onclick=()=>add(modal('数据与使用说明'),'p','本站由 GitHub Pages 托管。打开网页会请求站点资源，托管方可接收 IP 等连接信息。简历仅在浏览器内读取前 10 页，岗位文本在当前页面处理。筛选偏好、留言和手动记录保存在此站点的浏览器存储，清除站点数据可删除。导出文件需自行保管。\n\n精选、均衡、广投分别使用 75、60、35 分职责门槛。缺少职责时只做初筛。公司规模、融资和标题为规则判断依据。模板来自通用求职方向，无实时热度统计。\n\n网页版检测兼容插件版本。你可将类型、城市、档位、关键词、优先公司和平台传给插件进行临时筛选。投递须在插件逐批授权。可另行勾选向发起页回传平台、数量和状态类别，仅在本页展示，取消后停止后续回传。手动记录仍独立。')
function launch(){
 const m=location.hash.match(/^#(intern|full)-(\d+)$/)
 switchMode(m?.[1]||'intern')
 if(m&&presets[+m[2]]){
 const root=modal('收到模板 · '+presets[+m[2]][0]);add(root,'p',presets[+m[2]][1]||'综合筛选')
 add(root,'button','套用模板',()=>{choose(+m[2]);show(false);$('box').close()})
 }
}
window.onhashchange=launch;launch()


