'use strict'
;(async()=>{
const sk='bi178:'+(await chrome.tabs.getCurrent()).id
const packet=(await chrome.storage.session.get(sk))[sk]
if(packet)await chrome.storage.session.remove(sk)
const linkSession=packet&&Date.now()-packet.time<60000?packet:null
let summaries={}
'use strict'
const $=id=>document.getElementById(id)
const sites={boss:'BOSS 直聘',nc:'牛客',sx:'实习僧'}
const origins={nc:'https://www.nowcoder.com',sx:'https://www.shixiseng.com'}
const paths={nc:/^\/jobs\/detail\/[\w.-]+\/?$/,sx:/^\/intern\/inn_[\w-]+\/?$/}
const key='edge172History'
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
let items=[],historyMap={},chosen=new Set(),batch=null,reading=false
const label=j=>[sites[j.site],j.company,j.title,j.city].filter(Boolean).join(' · ')

const modeKey='bi173.mode',prefKey=m=>'bi173.filters.'+m
let mode=localStorage.getItem(modeKey)==='full'?'full':'intern',view='pass'
const tabs={pass:'可投',unknown:'待核实',blocked:'已过滤',past:'已处理'}
const num=(k,min,max,fallback)=>Math.max(min,Math.min(max,Math.floor(Number($(k).value)||fallback)))
const extra={role:'auto',level:'balanced',industry:'',size:'0',finance:false,low:'',high:'',active:'0',score:'',query:'',depth:100}
const cfg=()=>({...Object.fromEntries(Object.keys(extra).map(k=>[k,k==='finance'?$(k).checked:$(k).value])),mode,cities:$('cities').value,prefer:$('prefer').value,unique:$('unique').checked,cap:num('cap',1,100,50),gap:num('gap',15,300,15),allow:$('allow').value,deny:$('deny').value})
function restore(){
 const link=$('bossLink')
 link.href='https://www.zhipin.com/web/geek/job?jobType='+(mode==='intern'?'1902':'1901')+'#bi-'+mode
 link.textContent='BOSS 直聘 · '+(mode==='intern'?'实习':'全职')+' ↗'

 let saved
 try{saved=JSON.parse(localStorage.getItem(prefKey(mode)))}catch{}
 for(const k in extra)$(k)[k==='finance'?'checked':'value']=saved?.[k]??extra[k]
 $('payRange').hidden=mode!=='intern'
 if($('board')){$('undoRecipe').disabled=true;$('tip').textContent='';queueMicrotask(chips)}
 $('cities').value=saved?.cities||''
 $('prefer').value=saved?.prefer||''
 $('unique').checked=!!saved?.unique
 $('cap').value=saved?.cap||50
 $('gap').value=saved?.gap||15
 $('allow').value=saved?.allow??''
 $('deny').value=saved?.deny??defaults
 $('saved').textContent=(mode==='intern'?'实习':'全职')+' · '+(saved?'已保存到本机':'默认规则')
}
function group(j){
 if(j.applied||historyMap[j.id])return 'past'
 const why=reason(j,cfg())
 return !why?'pass':why.endsWith('待核实')?'unknown':'blocked'
}
const eligible=j=>group(j)==='pass'
const scoped=()=>items.filter(j=>(!$('channel').value||j.site===$('channel').value)&&cleanTerm(label(j)).includes(cleanTerm($('filter').value)))
function weight(j){
 const fit=assess(j,cfg(),j.jd)
 return ({S:30,A:20,B:10,C:0})[fit.grade]+(fit.score??50)
}
function matches(){
 const p=terms(cfg().prefer).map(cleanTerm)
 const rank=j=>{const n=p.findIndex(v=>cleanTerm(j.company).includes(v));return n<0?p.length:n}
 return scoped().filter(j=>group(j)===view).sort((a,b)=>rank(a)-rank(b)||weight(b)-weight(a))
}
function pick(rows){
 const out=new Set(),companies=new Set(),c=cfg()
 for(const j of rows){
  if(!eligible(j)||out.size>=c.cap||c.unique&&companies.has(cleanTerm(j.company)))continue
  out.add(j.id);companies.add(cleanTerm(j.company))
 }
 return out
}
function explain(){
 const reasons=new Map()
 for(const j of scoped()){
  const why=reason(j,cfg())
  if(why&&!historyMap[j.id]&&!j.applied)reasons.set(why,(reasons.get(why)||0)+1)
 }
 $('stats').textContent=[...reasons].sort((a,b)=>b[1]-a[1]).slice(0,8).map(([r,n])=>r+' · '+n+' 岗').join('\n')||'当前范围没有排除项'
}

function resetView(){for(const j of items){delete j.review;delete j.jdScore}chosen.clear();view='pass';draw()}
for(const k of ['full','intern'])$(k).onclick=()=>{
 if(batch)return
 mode=k;localStorage.setItem(modeKey,k);restore();$('filter').value='';resetView()
}
for(const id of ['cap','gap'])$(id).onchange=()=>{$(id).value=cfg()[id]}
for(const k of [...Object.keys(extra),'allow','deny','prefer','cities','unique','cap','gap'])$(k).oninput=()=>{
 if(linkSession){resetView();return}
 try{localStorage.setItem(prefKey(mode),JSON.stringify(cfg()));$('saved').textContent='已保存到本机'}catch{$('saved').textContent='保存失败'}
 resetView()
}
$('reset').onclick=()=>{localStorage.removeItem(prefKey(mode));restore();resetView()}
$('channel').onchange=resetView
for(const k in tabs)$(k).onclick=()=>{view=k;draw()}
window.addEventListener('storage',e=>{
 if(linkSession)return
 if(e.key===prefKey(mode)||e.key===modeKey){
  if(batch)revoke()
  chosen.clear();mode=localStorage.getItem(modeKey)==='full'?'full':'intern';restore();resetView()
 }
})
restore()
function consent(){
 $('agree').checked=false
 $('agree').disabled=view!=='pass'||!chosen.size||!!batch||reading
 $('start').disabled=linkSession?.filters.autoSearch?$('agree').disabled:true
 $('stop').disabled=!batch
 $('recipients').textContent=items.filter(j=>chosen.has(j.id)).map(label).join('\n')||'还没有勾选岗位'
 explain()
 $('count').textContent='已选 '+chosen.size+' / 共 '+items.length
 $('start').textContent=(linkSession?.filters.autoSearch?'我同意并启动本批投递（':'启动自动投递（')+chosen.size+' 岗）'
}
function draw(){
 
 const box=$('list')
 const misses=scoped().filter(j=>!historyMap[j.id]&&!j.applied&&reason(j,cfg())==='未命中白名单')
 $('filterTip').textContent=misses.length?'有 '+misses.length+' 岗未命中职位白名单。当前匹配 '+terms(cfg().allow).join(' / ')+'。只匹配职位名，可在「已过滤」查看原岗位。':''

 const counts={pass:0,unknown:0,blocked:0,past:0}
 for(const j of scoped())counts[group(j)]++
 $('unknown').hidden=!counts.unknown&&view!=='unknown'
 for(const k in tabs){$(k).textContent=tabs[k]+' '+counts[k];$(k).setAttribute('aria-pressed',k===view)}
 for(const k of ['full','intern'])$(k).setAttribute('aria-pressed',k===mode)
 $('all').hidden=view!=='pass'||!counts.pass

 box.replaceChildren()
 for(const j of matches()){
  const line=document.createElement('label'),input=document.createElement('input'),info=document.createElement('span'),title=document.createElement('b'),tag=document.createElement('em')
  input.type='checkbox';input.checked=chosen.has(j.id);input.disabled=!!batch||reading||!eligible(j)
  input.onchange=()=>{if(input.checked){
 if(chosen.size>=cfg().cap||cfg().unique&&items.some(x=>chosen.has(x.id)&&cleanTerm(x.company)===cleanTerm(j.company))){input.checked=false;$('status').textContent='已到单批上限或同公司重复，请调整投递偏好。';return}
 chosen.add(j.id)}else chosen.delete(j.id);consent()}
  title.textContent=j.title
 if(j.pay||j.payImage){
  const pay=document.createElement(j.payImage?'img':'span')
  pay.className='pay'
  if(j.payImage){pay.src=j.payImage;pay.alt='薪资（原网页字体）';pay.height=20}
  else pay.textContent=j.pay
  title.append(pay)
 }
 info.append(title,[sites[j.site],j.company,j.city].filter(Boolean).join(' · '))
  const fit=assess(j,cfg(),j.jd)
  const proof=document.createElement('small')
  proof.className='evidence'
  proof.textContent=[fit.grade+' 类',j.industry,j.size,j.stage,j.active!=='未知'?j.active:'',j.jdScore!=null?'详情 '+j.jdScore+' 分':fit.score==null?'待详情复核':fit.score+' 分'].filter(Boolean).join(' · ')
  proof.title=fit.signals
  info.append(proof)
  tag.textContent=historyMap[j.id]||(j.applied?'已处理':reason(j,cfg())||(fit.grade==='C'?'待核实 · 企业资料':j.tag))
  if(j.tag==='重点企业')tag.className='good'
  line.className='job';line.append(input,info,tag);box.append(line)
 }
 if(!box.childElementCount)box.textContent=items.length?'当前分组没有岗位。可查看其他分组或调整关键词。':reading?'正在读取已打开的列表…':'暂无匹配岗位。打开上方招聘列表后刷新清单，首次安装请先刷新招聘网页。'
 for(const id of [...Object.keys(extra),'deep','citiesRun','quick','current','gap','cap','cities','unique','prefer','refresh','all','filter','clear','allow','deny','channel','intern','full','reset',...Object.keys(tabs)])$(id).disabled=!!batch||reading
 consent()
}
const searchTabs=new Set()
async function runSearch(f){
 const query=f.query,intern=f.mode==='intern'
 const city=terms(f.cities).map(v=>bossCities.find(([id,n])=>n===v.replace(/市$/,'')||v===id)).find(Boolean)?.[0]||'100010000'
 const urls={
 boss:'https://www.zhipin.com/web/geek/job?'+new URLSearchParams({city,query,jobType:intern?'1902':'1901'})+'#bi-'+f.mode,
 nc:origins.nc+(intern?'/jobs/intern/center':'/jobs/school/jobs')+'?'+new URLSearchParams({keyword:query}),
 sx:origins.sx+'/interns?'+new URLSearchParams({keyword:query,page:'1',type:intern?'intern':'school'})
 }
 const states={},show=(k,t)=>{states[k]=sites[k]+' · '+t;$('searchState').textContent=Object.values(states).join('　｜　')}
 let stopped=false
 $('cancelSearch').onclick=()=>{stopped=true}
 const groups=await Promise.all(f.channels.map(async k=>{
  show(k,'打开中')
  try{
   const {id}=await chrome.tabs.create({url:urls[k],active:false})
   searchTabs.add(id)
   const end=Date.now()+22000
   let prev='',triggered=k!=='nc'||!query
   show(k,'等待列表')
   while(!stopped&&Date.now()<end){
    await new Promise(r=>setTimeout(r,750))
    if(stopped)break
    const ask=type=>Promise.race([chrome.tabs.sendMessage(id,{type,query},{frameId:0}).catch(()=>null),new Promise(r=>setTimeout(()=>r(null),1800))])
    if(!triggered){
     const result=await ask('searchNC')
     if(!result&&end-Date.now()>15000)continue
     triggered=true
     show(k,result?'搜索中':'按本机条件筛选列表')
     await new Promise(r=>setTimeout(r,2000))
     continue
    }
    const rows=await ask('list')
    if(!Array.isArray(rows)||!rows.length||rows.some(j=>j.site!==k))continue
    const key=rows.map(j=>j.id).join(',')
    if(prev!==key){prev=key;continue}
    show(k,'读取 '+rows.length+' 岗')
    return rows.map(j=>({...j,tab:id}))
   }
   show(k,stopped?'已停止':'未读到岗位，请查看列表、登录或验证')
  }catch{show(k,'打开失败')}
  return []
 }))
 $('cancelSearch').hidden=true
 return stopped?[]:groups
}

async function refresh(source=null,expand=false,auto=null){
 if(reading||batch)return
 $('scope').textContent=source?'正在读取来源页…':'筛选只更新清单，不发送申请。'
 reading=true;items=[];chosen.clear();draw()
 try{
  let tabs=await chrome.tabs.query({currentWindow:true})
  if(source?.list)tabs=tabs.filter(t=>t.id===source.id)
  
  if(linkSession?.filters.autoSearch)tabs=tabs.filter(t=>searchTabs.has(t.id))
  const results=auto?await runSearch(auto):expand&&cityQueue?await collectCities():await Promise.all(tabs.map(async t=>{
   const rows=expand?await explore(t.id):await chrome.tabs.sendMessage(t.id,{type:'list'},{frameId:0}).catch(()=>null)
   return Array.isArray(rows)?rows.map(j=>({...j,tab:t.id})):[]
  }))
  const saved=await chrome.storage.local.get([key,'done'])
  historyMap=saved[key]||{}
  const past=new Set(saved.done||[])
  const unique=new Map()
  for(const j of results.flat()){
   if(linkSession&&!linkSession.filters.channels.includes(j.site))continue
   if(!Object.hasOwn(sites,j.site)||!j.id.startsWith(j.site+':'))continue
   if(j.site!=='boss'&&!paths[j.site].test(j.path))continue
   if(past.has(j.id)||past.has('sx:'+j.path.split('/').pop()))j.applied=true
   if(j.applied)j.tag='已操作'
   if(!unique.has(j.id))unique.set(j.id,j)
  }
  items=[...unique.values()]
  if(source){
   items=items.filter(j=>j.site===source.site&&(source.list||j.path===source.path))
   if(!source.list)items=items.map(j=>({...j,tab:source.id,reuse:true}))
   $('channel').value=source.site;$('filter').value='';view='pass'
   chosen=pick(matches())
   $('scope').textContent=items.length?'当前页 · '+sites[source.site]+'，已选 '+chosen.size+' 岗。核对右侧清单后再启动。':'未匹配当前岗位。请保留原招聘列表页并刷新，详情页必须匹配列表中的岗位。'
  }
 }catch(e){$('status').textContent='无法读取列表或记录，请重新打开工作台。'}
 finally{reading=false;draw()}
}
$('refresh').onclick=()=>{view='pass';refresh()}
$('quick').onclick=()=>{view='pass';chosen=pick(matches());draw();$('status').textContent=chosen.size?'已按偏好选好，请核对并授权。':'暂无可选岗位，请查看筛选诊断。'}
$('current').onclick=async()=>{
 const w=await chrome.windows.getCurrent(),key='source174:'+w.id
 const src=(await chrome.storage.session.get(key))[key]
 const now=src&&await chrome.tabs.sendMessage(src.id,{type:'source'},{frameId:0}).catch(()=>null)
 if(!now||now.site!==src.site||now.path!==src.path||now.list!==src.list){$('scope').textContent='请先回到要继续的招聘页，点击工具栏 BossIntern 图标，再点此按钮。';return}
 await refresh(src)
}

$('filter').oninput=()=>{chosen.clear();draw()}
$('all').onclick=()=>{
 const rows=matches().filter(eligible),remove=rows.every(j=>chosen.has(j.id))
 chosen=remove?new Set():pick(rows);draw()
}
$('agree').onchange=()=>{$('start').disabled=!$('agree').checked||!chosen.size||!!batch}
$('clear').onclick=async()=>{
 if(batch||!confirm('仅清除本版的本地去重记录？清除后可能重复投递。'))return
 await chrome.storage.local.remove(key);await refresh()
}
function revoke(){
 const b=batch
 if(!b)return
 if(linkSession&&$('returnCounts').checked){for(const k of Object.keys(summaries))summaries[k]+=' · 已撤回，待核实';chrome.tabs.sendMessage(linkSession.tab,{type:'counts',token:linkSession.token,summary:Object.values(summaries).join('\n')||'已撤回'},{documentId:linkSession.doc}).catch(()=>{})}
 b.off=true
 for(const cancel of [...b.cancel])cancel()
 $('stop').disabled=true
 $('status').textContent='已撤回本批授权。请核实已交给平台的请求。'
}
$('stop').onclick=revoke
window.addEventListener('pagehide',revoke)
const live=b=>batch===b&&!b.off
function progress(b){
 if(live(b))$('status').textContent=Object.entries(b.notes).map(([s,v])=>sites[s]+' · '+v).join('\n')
}
async function record(j,state){
 historyMap[j.id]=state
 await chrome.storage.local.set({[key]:{...historyMap}})
}
function processJob(b,j,id){
 return new Promise(resolve=>{
  let port,ended=false,committing=false,issued=false
  
  let timer,phase='连接',clicked=false
  const stage=(p,ms)=>{
   phase=p
   clearTimeout(timer)
   b.notes[j.site]=j.company+' · '+p
   progress(b)
   timer=setTimeout(()=>finish(p+'超时'),ms)
  }
  stage('页面握手',6000)
  function finish(result){
   if(ended)return
   ended=true;clearTimeout(timer);b.cancel.delete(cancel)
   try{port?.disconnect()}catch{}
   resolve(['skip','ok'].includes(result)?result:result+' · '+(clicked?'已点击，待核实':issued?'已发指令，待核实':'未发提交指令'))
  }
  function cancel(){try{port?.postMessage({type:'cancel'})}catch{}finish('已停止')}
  b.cancel.add(cancel)
  if(!live(b)||reason(j,b.policy))return cancel()
  try{
   port=chrome.tabs.connect(id,{name:'apply175',frameId:0})
   port.onDisconnect.addListener(()=>{void chrome.runtime.lastError;finish(phase+'连接中断，请刷新招聘页')})
   port.onMessage.addListener(async m=>{
    if(ended||!live(b))return cancel()
    if(m.type==='stop')return finish(m.reason)
    if(m.type==='skip'&&!issued){j.review=m.reason;j.jdScore=m.score;return finish('skip')}
    if(m.type==='ready')j.jdScore=m.score
    if(m.type==='ack'&&phase==='页面握手'){stage('核对职位及按钮',25000);return}
    if(m.type==='clicked'&&issued&&phase==='等待点击反馈'){clicked=true;stage('等待平台回执',18000);return}
    if(m.type==='ready'&&!committing&&phase==='核对职位及按钮'){
     if(reason(j,b.policy))return cancel()
     committing=true;stage('保存待核实记录',6000)
     try{
      if(!(await chrome.runtime.sendMessage({type:'BI_DAILY_SLOT'}).catch(()=>false))){finish('三站今日总额已满或计数不可用');return}
      await record(j,'待核实')
      if(ended||!live(b))return cancel()
      stage('等待点击反馈',6000);issued=true;port.postMessage({type:'commit'})
     }catch{finish('记录或授权异常，已停止')}
    }else if(m.type==='confirmed'&&issued&&clicked&&m.id===j.id){
     finish('ok')
    }
   })
   port.postMessage({type:'prepare',job:j,policy:b.policy})
  }catch{finish('无法连接招聘页面')}
 })
}
async function channel(b,site,rows){
 let n=0,skipped=0
 const report=s=>{
 const state=s==='完成'?'完成':s.startsWith('已停止')?(/超时/.test(s)?'超时待核实':/登录|验证/.test(s)?'登录或验证':/休眠/.test(s)?'页面休眠':'已停止，请核对插件'):s.startsWith('页面或本地')?'异常待核实':s.startsWith('等待下一')?'等待下一岗':'处理中'
 publishCounts(site,n,rows.length,skipped,state)
 b.notes[site]='已确认 '+n+'/'+rows.length+' · 复核排除 '+skipped+' · '+s;progress(b)}
 try{
  for(const j of rows){
   if(!live(b))return
   if(historyMap[j.id]||reason(j,b.policy))continue
   report(j.company+' · '+j.title)
   let id=j.tab
   if(site!=='boss'&&!j.reuse){
    if(!paths[site].test(j.path))throw Error()
    const tab=await chrome.tabs.create({url:origins[site]+j.path,active:false})
    id=tab.id
    for(let k=0;k<80&&live(b);k++){
     const t=await chrome.tabs.get(id)
     if(t.status==='complete')break
     await sleep(250)
    }
   }
   if(!live(b))return
   const state=await chrome.tabs.get(id)
   if(state.discarded||state.frozen){report('已停止 · 页面已休眠，请打开招聘页后重试');return}
   if(site==='boss'&&!state.active)await chrome.tabs.update(id,{active:true})
   if(!live(b))return
   const result=await processJob(b,j,id)
   if(result==='skip'){
    skipped++
    if(site!=='boss'&&!j.reuse)await chrome.tabs.remove(id).catch(()=>{})
    report('复核排除 · '+j.review)
    if(j!==rows.at(-1))for(let i=0;i<b.policy.gap*4&&live(b);i++)await sleep(250)
    continue
   }
   if(result!=='ok'){report('已停止 · '+j.company+' · '+result);return}
   await record(j,site==='boss'?'已沟通':'已投递');n++
   if(site!=='boss'&&!j.reuse&&live(b))await chrome.tabs.remove(id).catch(()=>{})
   if(j!==rows.at(-1)){
    report('等待下一岗')
    for(let i=0;i<b.policy.gap*4&&live(b);i++)await sleep(250)
   }
  }
  report('完成')
 }catch{report('页面或本地记录异常，请核实')}
}
$('start').onclick=async e=>{
 if(linkSession?.filters.autoSearch&&e.isTrusted&&!$('agree').disabled)$('agree').checked=true
 if(batch||reading||!$('agree').checked||!chosen.size)return
 const jobs=matches().filter(j=>chosen.has(j.id)&&eligible(j))
 if(!jobs.length||jobs.length!==chosen.size||pick(jobs).size!==jobs.length)return
 summaries={};view='pass';const b=batch={policy:cfg(),cancel:new Set(),off:false,notes:{}}
 draw()
 try{
  await navigator.locks.request('bossintern-172-batch',{ifAvailable:true},async lock=>{
   if(!lock){$('status').textContent='另一个工作台正在运行，请在那里查看或停止。';return}
   if(!live(b))return
   historyMap=(await chrome.storage.local.get(key))[key]||{}
   await Promise.all(Object.keys(sites).map(site=>{
    const rows=jobs.filter(j=>j.site===site)
    return rows.length?channel(b,site,rows):null
   }))
  })
 }catch{$('status').textContent='无法安全启动，请检查扩展。'}
 finally{batch=null;chosen.clear();draw()}
}


let interrupted=false,cityQueue=null
const scans=new Set()
async function explore(id){
 if(interrupted)return []
 const send=type=>chrome.tabs.sendMessage(id,{type,limit:num('depth',10,300,100)},{frameId:0}).catch(()=>null)
 const src=await send('source')
 if(interrupted||!src?.list||$('channel').value&&src.site!==$('channel').value)return []
 scans.add(id)
 try{return await send('discover')||[]}finally{scans.delete(id)}
}
async function collectCities(){
 const results=[]
 for(const city of cityQueue){
  if(interrupted)break
  const params=new URLSearchParams({city,query:$('query').value.trim(),jobType:mode==='intern'?'1902':'1901'})
  const {id}=await chrome.tabs.create({url:'https://www.zhipin.com/web/geek/job?'+params+'#bi-'+mode,active:true})
  for(let i=0;i<24&&!interrupted;i++){
   await sleep(500)
   const src=await chrome.tabs.sendMessage(id,{type:'source'},{frameId:0}).catch(()=>null)
   if(src?.site==='boss'&&src.list){await sleep(2200);break}
  }
  const rows=await explore(id)
  results.push(rows.map(j=>({...j,tab:id})))
  if(!rows.length){$('scope').textContent='未读到岗位，已停止。请检查登录、验证或列表。';break}
 }
 return results
}
async function discover(multi){
 if(batch||reading)return
 if(multi){
  const codes=terms(cfg().cities).map(v=>bossCities.find(([id,n])=>n===v.replace(/市$/,'')||v===id))
  if(!codes.length||codes.some(x=>!x))return $('scope').textContent='请先填写有效城市名，用逗号分隔。'
  cityQueue=[...new Set(codes.map(x=>x[0]))]
  $('cities').value=codes.map(x=>x[1]).join('，');$('cities').oninput()
  $('channel').value='boss'
 }
 interrupted=false;$('halt').disabled=false
 try{await refresh(null,true)}finally{cityQueue=null;$('halt').disabled=true}
}
$('citiesRun').onclick=()=>discover(true)
$('deep').onclick=()=>discover(false)
$('halt').onclick=()=>{
 interrupted=true
 for(const id of scans)chrome.tabs.sendMessage(id,{type:'cancelDiscover'}).catch(()=>{})
 $('scope').textContent='已请求停止读取'
}
$('exportLog').onclick=()=>{
 const data=items.map(j=>({site:j.site,title:j.title,company:j.company,city:j.city,grade:assess(j,cfg()).grade,score:j.jdScore??assess(j,cfg(),j.jd).score,status:historyMap[j.id]||(j.applied?'已处理':reason(j,cfg())||'初筛通过')}))
 const a=document.createElement('a')
 a.download='BossIntern-filter.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}



const recipes=[
 ['AI 产品','AI产品,智能体产品,大模型产品,Agent产品,产品经理','产品销售,产品推广','京东,滴滴'],
 ['Agent 与后端','Agent,智能体,大模型,后端,服务端,算法,LLM','标注员,数据采集员','京东,滴滴'],
 ['数据与 BI','数据分析,数分,数据开发,数仓,商业智能,BI分析,数据科学','标注员,录入员,数据审核员','京东,滴滴'],
 ['战略咨询','战略分析,战略研究,商业分析,经营分析,行业研究,管理咨询,策略分析','课程咨询,招生咨询'],
 ['金融与量化','量化,投研,投资研究,投行,金融工程,风控分析,因子研究','理财顾问,保险经纪,信用卡推广'],
 ['产品运营','产品运营,用户运营,策略运营,增长策略,运营分析','社群拉新,直播运营,私域销售'],
 ['品牌传播','品牌策划,品牌策略,用户研究,市场研究,传播策划,市场调研','达人建联,直播带货,广告投放'],
 ['财务审计','财务分析,财务,会计,审计,税务,预算','开票员,票据录入'],
 ['人力组织','人力资源,组织发展,人事,HRBP,薪酬,招聘','招聘外呼,猎头'],
 ['法务合规','法务,合规,法律,知识产权,专利','电话催收,案件录入'],
 ['设计创意','交互设计,视觉设计,用户体验,动效,工业设计','批量修图,套版'],
 ['教育教研','教研,课程研发,教学设计,课程设计','招生,课程顾问'],
 ['供应链','供应链,采购分析,生产计划,库存管理,物流规划','打包员,分拣员'],
 ['工程研发','机械设计,嵌入式,电气,硬件,芯片,工艺工程','流水线,普工'],
 ['生物医药','生物,药学,临床研究,医学,制药','医药代表,药品销售']
]
const board=document.createElement('details')
board.id='board'
board.innerHTML='<summary>推荐规则 · 一键套用与留言板</summary><div id="recipes"></div><p id="sample"></p><button id="applyRecipe">套用到当前偏好</button> <button id="undoRecipe" disabled>撤销套用</button><p id="tip" role="status"></p><small>替换方向和白名单，追加排除词与优先公司。其他设置保留，不启动投递。× 只移除自定义词，档位规则仍有效。</small><hr><b>本机留言板</b> · <a target="_blank" rel="noreferrer" href="https://github.com/onelastxuan/boss-intern-assistant/issues">公开交流规则 ↗</a><p>本机留言不会上传。公开分享请在 GitHub 自行发帖，勿贴个人信息。</p><input id="memo" maxlength="240" placeholder="记录规则效果或想法"><button id="post">留言</button><div id="notes"></div>'
$('scope').before(board)
function action(host,label,run){
 const el=document.createElement('button')
 el.textContent=label;el.onclick=run;host.append(el);return el
}
let selected,undo
for(const recipe of recipes){
 const btn=action($('recipes'),recipe[0],()=>{
  selected=recipe
  for(const b of $('recipes').children)b.setAttribute('aria-pressed',String(b===btn))
  $('sample').textContent='包含 '+recipe[1]+' ｜ 排除 '+recipe[2]+(recipe[3]?' ｜ 优先 '+recipe[3]:'')
 })
}
$('recipes').firstChild.click()
const fields=['allow','deny','prefer']
function chips(){
 for(const k of fields){
  const box=$(k+'Tags')
  box.replaceChildren()
  const words=terms($(k).value)
  for(const w of words){
   const btn=action(box,w+' ×',()=>{
    if(batch||reading)return
    $(k).value=words.filter(x=>x!==w).join('，');$(k).oninput();chips()
   })
   btn.setAttribute('aria-label','移除 '+w)
  }
 }
}
for(const k of fields){
 const box=document.createElement('div');box.className='chips';box.id=k+'Tags'
 $(k).closest('label').after(box)
 $(k).addEventListener('input',chips)
}
$('allow').closest('label').append($('allowTags'))
$('deny').closest('label').append($('denyTags'))
chips()
$('applyRecipe').onclick=()=>{
 if(batch||reading)return
 undo={mode,...Object.fromEntries([...fields,'role'].map(k=>[k,$(k).value]))}
 $('role').value='auto';$('allow').value=selected[1]
 for(const [k,v] of [['deny',selected[2]],['prefer',selected[3]||'']])$(k).value=terms($(k).value+','+v).join('，')
 $('allow').oninput();chips();$('undoRecipe').disabled=false
 const clashes=terms(cfg().allow).filter(w=>terms(cfg().deny).some(d=>cleanTerm(w).includes(cleanTerm(d))))
 $('tip').textContent='已套用 '+selected[0]+(clashes.length?' · 黑名单仍会拦截 '+clashes.join('、'):'')
}
$('undoRecipe').onclick=()=>{
 if(batch||reading||undo?.mode!==mode)return
 for(const k of [...fields,'role'])$(k).value=undo[k]
 $('allow').oninput();chips();$('undoRecipe').disabled=true;$('tip').textContent='已恢复套用前的关键词与方向'
}
const memoKey='bi177.notes'
function notes(){
 const rows=JSON.parse(localStorage.getItem(memoKey)||'[]')
 $('notes').replaceChildren()
 rows.forEach((v,i)=>{
  const row=document.createElement('p');row.textContent=v+' '
  action(row,'×',()=>{rows.splice(i,1);localStorage.setItem(memoKey,JSON.stringify(rows));notes()}).ariaLabel='删除留言'
  $('notes').append(row)
 })
 return rows
}
$('post').onclick=()=>{
 const v=$('memo').value.trim();if(!v)return
 localStorage.setItem(memoKey,JSON.stringify([v,...notes()]));$('memo').value='';notes()
}
notes()


function publishCounts(site,n,total,skipped,state){
 if(!linkSession||!$('returnCounts').checked)return
 summaries[site]=sites[site]+' · 已确认 '+n+'/'+total+' · 排除 '+skipped+' · '+state
 chrome.tabs.sendMessage(linkSession.tab,{type:'counts',token:linkSession.token,summary:Object.values(summaries).join('\n')},{documentId:linkSession.doc}).catch(()=>{$('returnCounts').checked=false})
}
async function startDesk(){
 if(!linkSession)return refresh()
 const f=linkSession.filters
 mode=f.mode;restore()
 for(const k of ['cities','prefer','allow','level'])$(k).value=f[k]
 $('deny').value=terms($('deny').value+','+f.deny).join('，')
 $('role').value='auto'
 $('saved').textContent='网页临时条件 · 已合并本机黑名单'
 chips()
 const area=document.createElement('section')
 area.className='prefs'
 area.innerHTML='<h2>网页版 · 核对后投递</h2><p></p><button id="fetchWeb">重新读取并选岗</button> <label><input type="checkbox" id="returnCounts"> 允许本页向发起请求的 BossIntern 网站回传平台、进度计数和停止原因类别，用于实时展示。取消勾选即停止回传。</label><small>只读取同一窗口已打开的列表。缺少平台时通过上方入口打开并登录，再重新读取。沿用本机高级偏好。刷新此工作台可退出临时模式。</small>'
 document.querySelector('nav').after(area)
 area.querySelector('p').textContent=f.channels.map(k=>sites[k]).join(' + ')+' · '+(mode==='intern'?'实习':'全职')+' · '+(f.cities||'全国')
 for(const id of ['intern','full','reset','current'])$(id).hidden=true
 if(!f.channels.includes('boss'))$('citiesRun').hidden=true
 for(const o of $('channel').options)if(o.value&&!f.channels.includes(o.value))o.disabled=true
 $('fetchWeb').onclick=async()=>{
  if(batch||reading)return
  $('channel').value='';$('filter').value='';view='pass'
  await refresh()
  $('quick').click()
  $('scope').textContent=f.channels.map(k=>sites[k]+' 读取 '+items.filter(j=>j.site===k).length+' 岗').join(' · ')+'。请核对下方接收方清单。'
 }
 if(f.autoSearch){
  $('query').value=f.query
  area.querySelector('small').textContent='本次搜索 · '+(f.query||'平台推荐')+'。登录后可重新读取本次打开的列表。'
  area.insertAdjacentHTML('beforeend','<p id="searchState" role="status"></p><button id="cancelSearch">停止搜索</button>')
  $('agree').hidden=true
  $('agree').closest('label').lastChild.textContent='点击下方同意按钮即授权向所选平台及招聘方共享上述资料，仅用于本批求职。'
  await refresh(null,false,f)
  $('quick').click()
 }else $('fetchWeb').click()
}
startDesk()


})()