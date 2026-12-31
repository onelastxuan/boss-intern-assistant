const bossFrame=$('bossFrame')
bossFrame.addEventListener('load',()=>{
 const d=bossFrame.contentDocument
 for(const selector of ['header','#desk','#not-on-page-hint','#scan','#start-btn','#stop-btn','#pause','#reset','#exportReport','#results']){
  const e=d.querySelector(selector);if(e)e.hidden=true
 }
})
function switchView(){
 const view=['home','boss','nc','jobs','settings','both','records'].includes(location.hash.slice(1))?location.hash.slice(1):'home'
 document.body.dataset.view=view
 if(view==='nc')drawNC()
 if(view==='jobs')$('profileBlock').open=false
 for(const b of document.querySelectorAll('#modes button[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===view))
 if(view==='records')window.refreshRecords?.()
 if(view==='settings'){
  $('profileBlock').open=true
  $('apiBlock').open=false
  $('mailBlock').open=false
 }
 if(view==='home'){
  const count=imported.size
  $('hint-settings').textContent=count?'已导入 '+count+' 份 PDF · AI 和邮件':'导入 PDF、配置 AI 和邮件'
  window.refreshRecords?.()
 }
 $('editionTitle').textContent=view==='settings'?'简历与设置':'岗位来源'
 document.documentElement.scrollTop=0
 document.title=view==='home'?'BossIntern · 求职工作台':document.querySelector('[data-mode="'+view+'"] span').textContent+' · BossIntern'
 if(view==='both')$('profileBlock').open=false
}
for(const b of document.querySelectorAll('#modes button[data-mode]'))b.onclick=()=>{location.hash=b.dataset.mode}
window.addEventListener('hashchange',switchView)
$('homeFill').onclick=()=>$('fill').click()
window.addEventListener('storage',e=>{
 if(e.key!=='bossInternOpenHome'||ncRunning||busy||scanning||sending||$('batchRun').disabled||document.querySelector('dialog[open]'))return
 if(location.hash!=='#home')location.hash='home'
 else document.documentElement.scrollTop=0
})
deskReady.then(()=>{if(document.body.dataset.view==='home')$('hint-settings').textContent=imported.size?'已导入 '+imported.size+' 份 PDF · AI 和邮件':'导入 PDF、配置 AI 和邮件'}).catch(showError)
function showCity(q){
 $('bossProgress').textContent=q?'BOSS · '+q.status+' · 城市 '+(q.index+1)+'/'+q.config.cities.length+' · 已结算 '+q.total:'BOSS · 未启动'
}
chrome.storage.session.get('baCityRun').then(d=>showCity(d.baCityRun))
chrome.storage.onChanged.addListener((d,area)=>{if(area==='session'&&d.baCityRun)showCity(d.baCityRun.newValue)})
new MutationObserver(()=>{$('jobsProgress').textContent='外企 · '+$('batchStatus').textContent}).observe($('batchStatus'),{childList:true,subtree:true,characterData:true})
window.addEventListener('beforeunload',e=>{if(ncRunning||$('batchRun').disabled){e.preventDefault();e.returnValue=''}})

const ncPicked=new Set()
let ncRestored=false
const ncSelectionReady=deskReady.then(async()=>{
 const {ncSelection=[],ncPageIds,ncViewed=[]}=await chrome.storage.session.get(['ncSelection','ncPageIds','ncViewed'])
 if(Array.isArray(ncPageIds)&&ncPageIds.every(id=>jobs.has(id))){
  ncCurrent=new Set(ncPageIds)
  for(const key of ncViewed)ncSkipped.add(key)
 }
 if(!ncPicked.size)for(const id of ncSelection)ncPicked.add(id)
 ncGuard=await loadAppliedGuard();ncRestored=true;drawNC()
}).catch(showError)
let ncCurrent=null
function ncCompanyOk(j){
 if($('ncFilterJunk')?.checked){
  if(typeof isJunkCompany==='function'&&isJunkCompany(j.company))return false
  if(typeof isUnfundedNC==='function'&&isUnfundedNC(j))return false
 }
 if($('ncFamousOnly')?.checked&&typeof isKnownGoodCompany==='function'&&!isKnownGoodCompany(j.company))return false
 return true
}
let ncGuard=null
const ncSkipped=new Set()
function ncEligible(j,guard,skip=null){
 if(!localNC(j)||!eligible(j,'intern')||j.applied||ncOpenedIds.has(j.id)||done.has(j.id)||!ncCompanyOk(j))return false
 if(guard&&isAlreadyApplied(j,guard))return false
 if(skip&&(skip.has(identity(j.id))||skip.has(Tracker.key(j))))return false
 if(InternRules.manualDataReason(j.title,j.jd||''))return false
 const word=$('ncKeyword').value.trim().toLowerCase(),city=$('ncCity').value.trim()
 return !excludedByBlacklist(j,values())&&(j.title+' '+j.company).toLowerCase().includes(word)&&String(j.city||'').includes(city)
}
function ncList(){
 if(globalThis.jobMode!=='intern')return []
 const rows=ncCurrent?[...ncCurrent].map(id=>jobs.get(id)).filter(Boolean):[...jobs.values()]
 return rows.filter(j=>ncEligible(j,ncGuard))
}
function drawNC(){
 const list=ncList(),ids=new Set(list.map(j=>j.id))
 for(const id of ncPicked)if(!ids.has(id))ncPicked.delete(id)
 if(ncRestored&&(document.body.dataset.view==='nc'||ncRunning))chrome.storage.session.set({ncSelection:[...ncPicked]})
 $('joinNC').textContent='· 已选 '+ncPicked.size
 const locked=scanning||ncRunning
 for(const id of ['ncRead','ncNext','ncResetOpened','ncKeyword','ncCity','ncFilterJunk','ncFamousOnly'])$(id).disabled=locked
 $('ncAll').checked=list.length>0&&ncPicked.size===list.length
 $('ncAll').indeterminate=ncPicked.size>0&&ncPicked.size<list.length
 $('ncAll').disabled=locked||!list.length
 $('ncSelect').disabled=locked||!list.length
 $('ncRun').disabled=locked||!ncPicked.size
 if($('ncOpenStep'))$('ncOpenStep').disabled=locked||!list.length
 $('ncSelect').textContent=list.length&&ncPicked.size===list.length?'取消全选':'全选当前结果'
 $('ncCount').textContent=(ncCurrent?'本次读取':'本地缓存')+' '+list.length+' 个 · 已选 '+ncPicked.size
 const box=$('ncRows')
 box.replaceChildren()
 if(!list.length)box.append(el('p',ncCurrent?'没有符合条件的站内岗位，请调整筛选或更换牛客列表后重新读取。':'请读取牛客岗位，或调整筛选条件。'))
 for(const j of list){
  const row=el('article',''),ck=el('input',''),info=el('div',''),link=el('a','查看岗位 ↗')
  ck.type='checkbox';ck.checked=ncPicked.has(j.id);ck.disabled=locked
  ck.setAttribute('aria-label',j.company+' '+j.title)
  ck.onchange=()=>{ck.checked?ncPicked.add(j.id):ncPicked.delete(j.id);drawNC()}
  info.append(el('b',j.title),el('small',[j.company,j.stage,j.city,j.pay,j.degree].filter(Boolean).join(' · ')))
  link.href=j.url;link.target='_blank';link.rel='noopener'
  row.append(ck,info,link);box.append(row)
 }
}
$('ncLogin').onclick=()=>$('nc').click()
for(const id of ['ncKeyword','ncCity'])$(id).oninput=drawNC
for(const [id,def] of [['ncFilterJunk',true],['ncFamousOnly',false]]){
 const el=$(id)
 if(!el)continue
 const saved=localStorage.getItem('ncOpt_'+id)
 el.checked=saved===null?def:saved==='yes'
 el.onchange=()=>{localStorage.setItem('ncOpt_'+id,el.checked?'yes':'no');drawNC()}
}
$('ncAll').onchange=$('ncSelect').onclick=()=>{
 const list=ncList()
 if(ncPicked.size===list.length)ncPicked.clear()
 else for(const j of list)ncPicked.add(j.id)
 drawNC()
}
async function scanNC(next,auto=false){
 const note=$('ncNote'),skip=new Set(next?ncSkipped:[])
 const target=auto?20:100
 if(next&&ncCurrent)for(const id of ncCurrent){
  const j=jobs.get(id);if(!j)continue
  skip.add(identity(j.id))
  const k=Tracker.key(j);if(k)skip.add(k)
 }
 const guard=await loadAppliedGuard()
 if(next&&!ncCurrent)for(const j of ncList())if(!isAlreadyApplied(j,guard))skip.add(identity(j.id))
 const base='https://www.nowcoder.com/jobs/intern/center'
 const existing=(await chrome.tabs.query({url:base+'*'})).sort((a,b)=>b.lastAccessed-a.lastAccessed)[0]
 // Use a separate live list, never page through a user's open tab.
 const u=new URL(existing?.url||base)
 if(u.origin!=='https://www.nowcoder.com'||u.pathname.replace(/\/$/,'')!=='/jobs/intern/center')throw Error('请先打开牛客实习广场')
 for(const key of ['page','pageNo','pageNum','pageIndex','currentPage'])u.searchParams.delete(key)
 const tab=await chrome.tabs.create({url:u.href,active:false})
 const freshRows=new Map(),unique=new Set(),pagesSeen=new Set()
 let pages=0,reason=''
 try{
  const started=Date.now()
  while((await chrome.tabs.get(tab.id)).status==='loading'&&Date.now()-started<12000)await new Promise(r=>setTimeout(r,250))
  let rows=await readTab(tab)
  if(!rows.length)throw Error('未读到岗位，请检查牛客登录或实习广场')
  while(rows.length){
   if(ncStopRequested||auto&&stopJoint)throw Error('已停止')
   const signature=rows.map(j=>identity(j.id)).sort().join('|')
   if(pagesSeen.has(signature)){reason='已遇到重复页';break}
   pagesSeen.add(signature);pages++
   for(const j of rows){
    const k=Tracker.key(j),id=identity(j.id)
    if(!id||freshRows.has(id)||(k&&unique.has(k))||!ncEligible(j,guard,skip))continue
    freshRows.set(id,j);if(k)unique.add(k)
   }
   note.textContent='牛客已查 '+pages+' 页 · 已筛出 '+freshRows.size+' / '+target+' 个未投岗位'
   if(freshRows.size>=target)break
   if(auto&&pages>=15){reason='自动搜寻已达 15 页';break}
   const moved=await moveList(tab,rows)
   if(!moved?.rows?.length){reason=moved?.note||'无法翻页';break}
   rows=moved.rows
  }
  if(ncStopRequested||auto&&stopJoint)throw Error('已停止')
  const list=Array.from(freshRows.values())
  if(auto)list.splice(target) // 手动选岗保留最后一整页，自动投递维持原上限
  if(!list.length&&reason&&reason!=='已到末页')throw Error(reason)
  if(!list.length&&next){
   note.textContent='已查 '+pages+' 页，暂无下一批，保留原清单。可刷新或调整筛选。'
   return []
  }
  ingest(list)
  for(const j of list)jobs.set(j.id,j)
  await persist()
  ncGuard=guard;ncSkipped.clear();for(const k of skip)ncSkipped.add(k)
  ncCurrent=new Set(list.map(j=>j.id))
  ncPicked.clear()
  if(auto)for(const j of list)ncPicked.add(j.id)
  await chrome.storage.session.set({ncSelection:[...ncPicked],ncPageIds:[...ncCurrent],ncViewed:[...ncSkipped]})
  render();drawNC()
  note.textContent='已查 '+pages+' 页 · 未投 '+list.length+' 岗，已排除历史、已打开及重复岗位。'+(reason||'')+(!auto&&list.length<target?'，未满 100 岗，仅展示实际结果。':'')+(list.length&&!auto?' 核对后点击投递。':'')
  return list
 }finally{await chrome.tabs.remove(tab.id).catch(()=>{})}
}
async function refreshNC(next){
 await ncSelectionReady
 const note=$('ncNote')
 if(scanning||busy||ncRunning||$('batchRun').disabled||globalThis.jobMode!=='intern')return note.textContent='请先结束其他任务并选择实习'
 scanning=true;ncStopRequested=false;drawNC();$('ncStop').disabled=false
 note.textContent=next?'正在查找下一批未投岗位…':'正在重新读取牛客实习广场…'
 try{await scanNC(next)}
 catch(e){note.textContent='读取未完成 · '+e.message+'。保留原清单。'}
 finally{scanning=false;drawNC();$('ncStop').disabled=true}
}
for(const [id,next] of [['ncRead',false],['ncNext',true]])action(id,()=>navigator.locks.request('mainland-batch',{ifAvailable:true},lock=>lock?refreshNC(next):$('ncNote').textContent='请等待当前投递结束'))

switchView()

const jointNote=s=>$('bothNote').textContent=s
new MutationObserver(()=>{
 $('ncProgress').textContent='牛客 · '+($('ncNote').textContent.trim().split('\n').pop()||'未启动')
}).observe($('ncNote'),{childList:true,characterData:true,subtree:true})
let stopJoint=false
async function loadAppliedGuard(){
 const saved=await Tracker.load()
 Object.assign(saved,await chrome.storage.local.get(NC_OPENED_KEY))
 const ids=new Set(saved.done||[])
 for(const k of Object.keys(saved)){
  if(k.startsWith('log:'))ids.add(k.slice(4))
  else if(k.startsWith('receipt:'))ids.add(k.slice(8))
 }
 const keys=new Set()
 for(const r of Tracker.records(saved)){
  const k=Tracker.key(r)
  if(k)keys.add(k)
 }
 for(const id of saved[NC_OPENED_KEY]||[])if(id.startsWith('nc:'))ids.add(id)
 for(const id of [...ids])if(id.startsWith('nc:')){
  ids.add(identity(id))
  // Older receipts can contain only a job ID. Recover the company/title/city if cached.
  const row=jobs.get(id)||jobs.get(identity(id))
  const key=row&&Tracker.key(row)
  if(key)keys.add(key)
 }
 return {ids,keys,saved}
}
function isAlreadyApplied(j,guard){
 if(!j)return true
 if(done.has(j.id)||guard.ids.has(j.id)||guard.ids.has(identity(j.id)))return true
 const k=Tracker.key(j)
 return !!(k&&guard.keys.has(k))
}
async function autoDiscoverNC(){
 scanning=true;ncStopRequested=false;drawNC()
 try{return await scanNC(false,true)}
 finally{scanning=false;drawNC()}
}
async function autoDiscoverForeign(guard){
 $('batchStatus').textContent='正在自动搜寻外企（Greenhouse / Lever）新岗…'
 const overseas=await useOverseas()
 if(overseas){
  const tasks=[]
  for(const [key,site] of [['gh','Greenhouse'],['lv','Lever']]){
   for(const c of new Set($(key).value.trim().split(/[,，\s]+/).filter(Boolean))){
    tasks.push(fetchBoard(site,c).then(({rows})=>{
     for(const j of rows)liveTitles.set(j.id,j.title)
     ingest(rows)
    }).catch(()=>{}))
   }
  }
  await Promise.all(tasks)
  await persist()
 }
 const pending=await chrome.storage.session.get(null)
 const openTabs=await chrome.tabs.query({})
 const freshForeign=visible().filter(j=>jobLink(j.url)&&!j.ref&&!isAlreadyApplied(j,guard)&&hasCV(cvFor(j))&&!isOpenJob(j.id,pending,openTabs))
 selected=new Set(freshForeign.map(j=>j.id))
 render()
 if(!freshForeign.length){
  $('batchStatus').textContent=overseas?'自动搜寻完成：暂无未投的新外企岗位':'外企网络不可用，暂无可投新岗'
  return []
 }
 const {items,p}=await prepareForeign()
 const runnable=items.filter(i=>!i.skip)
 $('batchStatus').textContent='自动搜寻完成：筛出 '+runnable.length+' 个未投新岗（已去重）'
 return {runnable,total:items.length,p}
}
async function launchJoint(lock,fromPopup){
 if(!lock||scanning||busy||ncRunning||sending||$('batchRun').disabled)throw Error('请等待其他投递任务结束')
 const warnings=[],summaries=[],w=bossFrame.contentWindow
 const autoMode=$('autoDirect')?.checked??false
 let boss=null,foreign=[],ncRows=[]
 if($('withBoss').checked){
  try{
   if(!w.prepareCityRun)throw Error('正在加载，请重试')
   await Promise.all([w.bossReady,w.cityReady])
   if(fromPopup){
    if(fromPopup.cfg.jobType!==(globalThis.jobMode==='full'?'全职':'实习'))throw Error('求职类型已变化')
    w.writeConfigToForm(fromPopup.cfg)
    w.document.getElementById('cityCap').value=fromPopup.cap
   }
   boss=w.prepareCityRun()
   summaries.push(boss.summary)
  }catch(e){warnings.push('BOSS · '+e.message)}
 }
 const guard=typeof loadAppliedGuard==='function'&&typeof Tracker!=='undefined'?await loadAppliedGuard():null
 if($('withNC').checked&&globalThis.jobMode==='intern'){
  if(autoMode&&typeof autoDiscoverNC==='function'&&guard){
   jointNote('正在自动搜寻并筛选牛客、外企新岗（已去重）…')
   try{ncRows=await autoDiscoverNC(guard)}
   catch(e){warnings.push('牛客 · '+e.message)}
  }else{
   ncRows=ncList().filter(j=>ncPicked.has(j.id)&&(!guard||!isAlreadyApplied(j,guard))).slice(0,20)
  }
  if(ncRows.length)summaries.push('牛客 '+ncRows.length+' 岗 · 站内默认简历，自动去重后投递')
  else if(!warnings.some(x=>x.startsWith('牛客')))warnings.push('牛客 · 暂无符合条件的未投新岗')
 }
 if($('withJobs').checked){
  try{
   if(autoMode&&typeof autoDiscoverForeign==='function'&&guard){
    const res=await autoDiscoverForeign(guard)
    if(res&&res.runnable?.length){
     foreign=res.runnable
     summaries.push('外企 '+foreign.length+' 岗 · 上传对应 PDF 和联系方式 '+res.p.email+'，自动去重后投递')
     if(res.total>foreign.length)warnings.push('外企 · 跳过 '+(res.total-foreign.length)+' 个不可自动投递岗位')
    }else throw Error('暂无符合条件的未投新岗（请检查 PDF 简历或企业来源）')
   }else{
    if(!visible().some(j=>selected.has(j.id)&&jobLink(j.url)))throw Error('未勾选 Greenhouse 或 Lever 岗位')
    const {items,p}=await prepareForeign()
    foreign=items.filter(i=>!i.skip)
    if(!foreign.length)throw Error('无可投岗位，请核对 PDF 和投递记录')
    summaries.push('外企 '+foreign.length+' 岗 · 上传对应 PDF 和联系方式 '+p.email+'，校验后直接提交')
    if(items.length>foreign.length)warnings.push('外企 · 跳过 '+(items.length-foreign.length)+' 个不可自动投递岗位')
   }
  }catch(e){warnings.push('外企 · '+e.message)}
 }
 if(stopJoint)return jointNote('已停止，未启动。')
 if(!summaries.length)throw Error(warnings.join('；')||'请至少选择一个渠道')
 const skipped=warnings.length?'本轮跳过：'+warnings.join('；'):''
 const labels=[...ncRows.map(j=>'牛客 · '+j.company+' · '+j.title+' · '+j.city),...foreign.map(i=>'外企 · '+i.label)]
 if(!autoMode&&!confirm([...summaries,skipped,'确认启动以上队列？不发送邮件。',...labels].filter(Boolean).join('\n')))return jointNote('已取消，未启动。')
 stopJoint=false
 jointNote('全自动投递中，请保留此页。'+(skipped?' '+skipped:''))
 const errors=[]
 if(boss)try{await boss.launch()}catch(e){errors.push('BOSS · '+e.message)}
 if(!stopJoint){
  const tasks=[]
  if(ncRows.length)tasks.push(runNCList(ncRows))
  if(foreign.length)tasks.push(runForeign(foreign))
  for(const r of await Promise.allSettled(tasks))if(r.status==='rejected')errors.push(r.reason?.message||'请核对渠道记录')
 }
 jointNote([stopJoint?'已请求停止，已提交的申请无法撤回。':'本轮同时投递已结束，请查看各渠道进度。',skipped,...errors].filter(Boolean).join(' '))
}
async function startJoint(fromPopup){
 const start=$('runBoth')
 if(start.disabled)return
 start.disabled=true
 stopJoint=false
 try{
  await deskReady
  await ncSelectionReady
  await navigator.locks.request('mainland-batch',{ifAvailable:true},lock=>launchJoint(lock,fromPopup))
 }catch(e){jointNote(e.message)}
 finally{start.disabled=false}
}
$('runBoth').onclick=()=>{if($('withJobs'))$('withJobs').checked=false;startJoint()}
const channelPairs=[['homePickBoss','withBoss','BOSS'],['homePickNC','withNC','牛客']]
function syncJointChannelLabels(){
 const names=[]
 for(const [homeId,bothId,label] of channelPairs){
  const bothEl=$(bothId),homeEl=$(homeId)
  if(bothEl&&homeEl)homeEl.checked=bothEl.checked
  if(bothEl?.checked&&(bothId!=='withNC'||globalThis.jobMode==='intern'))names.push(label)
 }
 const text=names.length?'⚡ 一键'+(names.length>1?'同时':'')+'投递（'+names.join('+')+'）':'请至少选择 BOSS 或牛客'
 for(const btnId of ['homeLaunchAll','runBoth','heroQuickLaunch']){
  const btn=$(btnId)
  if(!btn)continue
  btn.textContent=btnId==='heroQuickLaunch'?(names.length?'⚡ 投递（'+names.join('+')+'）':'⚡ 一键投递'):text
  if(btnId!=='heroQuickLaunch')btn.disabled=!names.length
 }
}
const defaultJointChannels={withBoss:true,withNC:false}
for(const [homeId,bothId] of channelPairs){
 const homeEl=$(homeId),bothEl=$(bothId)
 if(bothEl){
  const saved=localStorage.getItem('jointChannelV3_'+bothId)
  bothEl.checked=saved===null?defaultJointChannels[bothId]:saved==='yes'
  bothEl.addEventListener('change',()=>{
   localStorage.setItem('jointChannelV3_'+bothId,bothEl.checked?'yes':'no')
   syncJointChannelLabels()
  })
 }
 if(homeEl&&bothEl){
  homeEl.checked=bothEl.checked
  homeEl.addEventListener('change',()=>{
   bothEl.checked=homeEl.checked
   localStorage.setItem('jointChannelV3_'+bothId,bothEl.checked?'yes':'no')
   syncJointChannelLabels()
  })
 }
}
if($('withJobs'))$('withJobs').checked=false
syncJointChannelLabels()
function triggerOneClickAll(){
 location.hash='both'
 if($('withJobs'))$('withJobs').checked=false
 syncJointChannelLabels()
 startJoint()
}
function triggerForeignOneClick(){
 location.hash='both'
 const prevBoss=$('withBoss')?.checked,prevNC=$('withNC')?.checked
 if($('withBoss'))$('withBoss').checked=false
 if($('withNC'))$('withNC').checked=false
 if($('withJobs'))$('withJobs').checked=true
 startJoint().finally(()=>{
  if($('withBoss'))$('withBoss').checked=!!prevBoss
  if($('withNC'))$('withNC').checked=!!prevNC
  if($('withJobs'))$('withJobs').checked=false
  syncJointChannelLabels()
 })
}
if($('homeLaunchAll'))$('homeLaunchAll').onclick=triggerOneClickAll
if($('heroQuickLaunch'))$('heroQuickLaunch').onclick=triggerOneClickAll
if($('homeLaunchForeign'))$('homeLaunchForeign').onclick=triggerForeignOneClick
if($('runForeignOnly'))$('runForeignOnly').onclick=triggerForeignOneClick
$('stopBoth').onclick=()=>{
 stopJoint=true
 if(ncRunning)$('ncStop').click()
 if(!$('batchStop').disabled)$('batchStop').click()
 bossFrame.contentDocument.getElementById('cityStop')?.click()
 jointNote('已请求停止全部队列。正在处理的岗位可能已提交。')
}
;(async()=>{
 const tab=await chrome.tabs.getCurrent()
 if(!tab?.id)return
 const key='launchAll:'+tab.id
 let consumed=0
 async function receive(req){
  if(!req||req.time<=consumed||Date.now()-req.time>30000)return
  consumed=req.time
  await chrome.storage.session.remove(key)
  location.hash='both'
  await chrome.tabs.update(tab.id,{active:true})
  if(tab.windowId)await chrome.windows.update(tab.windowId,{focused:true})
  if(document.readyState!=='complete')await new Promise(resolve=>window.addEventListener('load',resolve,{once:true}))
  await deskReady
  await ncSelectionReady
  if(req.channels){
   $('withBoss').checked=!!req.channels.boss
   $('withNC').checked=!!req.channels.nc
   $('withJobs').checked=!!req.channels.jobs
  }else{
   for(const id of ['withBoss','withJobs','withNC'])$(id).checked=true
  }
  syncJointChannelLabels()
  await startJoint(req)
 }
 chrome.storage.onChanged.addListener((c,a)=>{if(a==='session'&&c[key]?.newValue)receive(c[key].newValue).catch(e=>jointNote(e.message))})
 await receive((await chrome.storage.session.get(key))[key])
})().catch(e=>jointNote(e.message))
