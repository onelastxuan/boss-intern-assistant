// Runs in an isolated world on a single public job detail page.
function ncPage(job,submit,confirmDialog=false,cities=[]){
 const clean=s=>String(s||'').normalize('NFKC').replace(/\s/g,'')
 const stripTag=s=>clean(s).replace(/[（(][^）)]*[）)]/g,'').replace(/\d+[-~～]\d+元\/天/g,'')
 const shown=e=>{
  if(!e||e.disabled||e.getAttribute('aria-disabled')==='true')return false
  const r=e.getClientRects()
  if(!r.length)return false
  const st=getComputedStyle(e)
  return st.visibility!=='hidden'&&st.display!=='none'&&parseFloat(st.opacity||'1')>0.05
 }
 const all=q=>[...document.querySelectorAll(q)].filter(shown)
 const diag={url:location.href,submit:!!submit,confirmDialog:!!confirmDialog}
 const ret=state=>({state,diag})
 if(location.origin!=='https://www.nowcoder.com'||'nc:'+location.pathname!==job.id)return ret('职位地址变化')
 const text=document.body.innerText||''
 if(/(?:主要负责|工作内容|岗位职责)[：:]*[电话]*销售邀约|(?:主要负责|工作内容|岗位职责)[：:]*(?:电话销售|陌生拜访|线下拉新|地推获客|电话邀约)/.test(clean(text)))return ret('跳过：岗位职责涉及销售或拉新')
 const cleanBody=clean(text)
 diag.hasChoiceText=/选择投递简历/.test(cleanBody)
 if(/安全验证|请完成验证|滑动验证|频繁操作|操作频繁|访问频繁|请求过于频繁|达到投递上限|操作过于频繁|请先登录|登录后申请/.test(text))return ret('请登录或完成验证')
 const wantTitle=stripTag(job.title),wantCo=stripTag(job.company).split('-')[0]
 const h1List=all('h1,h2,[class*="job-title"],[class*="position-name"]').map(e=>stripTag(e.innerText)).filter(Boolean)
 const titleOk=!wantTitle||h1List.some(h=>h.includes(wantTitle)||wantTitle.includes(h))||cleanBody.includes(wantTitle)
 const exactHeader=clean(document.title)===clean(job.title+'_'+job.company+'实习_牛客网')
 const coOk=!wantCo||cleanBody.includes(wantCo)||exactHeader
 if(!titleOk||!coOk){
  diag.h1=h1List.slice(0,4)
  return ret('请核对职位和公司')
 }
 if(/直达官网|官网投递|跳转官网|去官网申请|网申链接|投递邮箱/.test(text))return ret('跳过官网或邮箱')
 const dialogs=all('[role=dialog],.el-dialog,.ant-modal,.nc-dialog,.modal,[class*="dialog"],[class*="modal"]')
 diag.dialogs=dialogs.slice(0,5).map(e=>({tag:e.tagName,cls:String(e.className||'').slice(0,60),head:clean(e.innerText).slice(0,50)}))
 const failRe=/未投递成功|未申请成功|投递失败|申请失败|未能投递|投递不成功|申请不成功/
 if(dialogs.some(e=>failRe.test(clean(e.innerText))))return ret('页面提示申请失败，请核实')
 const okDialogRe=/(?:投递成功|申请成功|简历已投递|申请已完成|已投递[·•\-]?等待招聘方处理)/
 if(dialogs.some(e=>okDialogRe.test(clean(e.innerText)))||(!failRe.test(cleanBody)&&/(?:投递成功.{0,30}(?:已向|提交申请|申请已完成|查看投递记录|返回职位详情)|申请已完成[，,]?无需重复提交|已投递[·•\-]?等待招聘方处理)/.test(cleanBody)))return ret('已确认')
 if(confirmDialog){
  const safeDialog=e=>/(?:选择投递简历|确认投递|投递简历|预览.{0,12}编辑|\.pdf)/i.test(clean(e.innerText))&&!/安全验证|滑动验证|请先登录|验证码/.test(clean(e.innerText))
  let resumeDialog=dialogs.find(safeDialog)
  if(!resumeDialog&&diag.hasChoiceText){
   const cands=all('div,section,form').filter(e=>e!==document.body&&safeDialog(e)&&/投递简历|确认投递|立即投递|确认申请|提交申请/.test(clean(e.innerText)))
   resumeDialog=cands.find(e=>!cands.some(other=>other!==e&&e.contains(other)))
   diag.fallbackCands=cands.length
  }
  if(resumeDialog){
   if(/意向城市/.test(resumeDialog.innerText)){
    const city=globalThis.biChooseNCCity?globalThis.biChooseNCCity(resumeDialog,cities):'意向城市待核对'
    if(city)return ret(city)
   }
   diag.resumeDialog={tag:resumeDialog.tagName,cls:String(resumeDialog.className||'').slice(0,60)}
   const dControls=[...resumeDialog.querySelectorAll('button,a,[role=button],span,div')].filter(e=>shown(e)&&e.children.length<4)
   const dMatches=dControls.filter(e=>/^(投递简历|确认投递|立即投递|确认申请|提交申请|确定投递)$/.test(clean(e.innerText)))
   const dButtons=dMatches.filter(e=>!dMatches.some(other=>other!==e&&e.contains(other)))
   diag.resumeBtns=dButtons.map(e=>({tag:e.tagName,cls:String(e.className||'').slice(0,40),text:clean(e.innerText),parentTag:e.parentElement?.tagName||''}))
   if(dButtons.length>=1){
    const target=dButtons[0].closest('button,[role=button]')||dButtons[0]
    diag.clickedTarget={tag:target.tagName,cls:String(target.className||'').slice(0,40),disabled:!!target.disabled,inLink:!!target.closest('a[href]')}
    if(!target.closest('a[href],[aria-disabled=true],button:disabled,.disabled')){
     target.click()
     return ret('已确认弹窗')
    }
   }
  }
 }
 if(dialogs.some(e=>/选择投递简历|确认投递|完善简历|补充信息/.test(clean(e.innerText))))return ret('请手动处理弹窗')
 const controls=all('button,a,[role=button],span,div').filter(e=>e.children.length<4)
 if(controls.some(e=>/^(已申请|已投递|申请成功|投递成功|简历已投递|继续沟通)$/.test(clean(e.innerText))))return ret('已确认')
 const matches=controls.filter(e=>/^(立即申请|投递简历|立即投递|一键投递|立即沟通)$/.test(clean(e.innerText))&&!e.closest('aside,[class*="recommend"],[class*="similar"]'))
 const buttons=matches.filter(e=>!matches.some(other=>other!==e&&e.contains(other)))
 diag.mainBtns=buttons.map(e=>({tag:e.tagName,cls:String(e.className||'').slice(0,40),text:clean(e.innerText)}))
 if(!buttons.length)return ret('未识别唯一申请按钮')
 const b=buttons[0].closest('button,[role=button]')||buttons[0]
 if(b.closest('a[href],form,aside,[aria-disabled=true],button:disabled,.disabled'))return ret('跳过外链或不可用岗位')
 if(submit)b.click()
 return ret(submit?'已点击':'可申请')
}
function localNC(j){
 if(j.site!=='牛客'||!j.company||!j.title||j.external)return false
 try{
  const u=new URL(j.url)
  return u.origin==='https://www.nowcoder.com'&&/^\/jobs\/detail\/\d+\/?$/.test(u.pathname)&&j.id==='nc:'+u.pathname
 }catch{return false}
}
const NC_LOG_KEY='ncDebugLogs'
const NC_OPENED_KEY='ncOpenedBatchIds'
var ncOpenedIds=new Set()
let ncLogs=[]
function saveNCOpened(){
 if(typeof chrome!=='undefined'&&chrome?.storage?.local?.set)chrome.storage.local.set({[NC_OPENED_KEY]:[...ncOpenedIds].slice(-1000)}).catch(()=>{})
}
if(typeof chrome!=='undefined'&&chrome?.storage?.local?.get)chrome.storage.local.get(NC_OPENED_KEY).then(d=>{
 if(Array.isArray(d[NC_OPENED_KEY])){ncOpenedIds=new Set(d[NC_OPENED_KEY]);if(typeof drawNC==='function')drawNC()}
}).catch(()=>{})
if($('ncResetOpened'))$('ncResetOpened').onclick=async()=>{
 if(scanning||ncRunning)return
 await chrome.storage.local.set({[NC_OPENED_KEY]:[]});ncOpenedIds.clear();ncGuard=await loadAppliedGuard();await chrome.storage.session.remove(['ncPageIds','ncViewed','ncSelection']);ncCurrent=null;ncSkipped.clear();ncPicked.clear()
 if(typeof drawNC==='function')drawNC()
 $('ncNote').textContent='已恢复未投缓存，已投和待核实岗位仍会跳过。'
}
function renderNCLogs(){
 const v=$('ncLogView')
 if(!v)return
 v.textContent=ncLogs.length?ncLogs.join('\n'):'暂无牛客诊断日志'
 v.scrollTop=v.scrollHeight
}
function ncLog(event,detail){
 const ts=new Date().toISOString().replace('T',' ').slice(0,19)
 const body=detail===undefined?'':' '+JSON.stringify(detail)
 const line='['+ts+'] '+event+body
 ncLogs.push(line)
 if(ncLogs.length>300)ncLogs=ncLogs.slice(-300)
 renderNCLogs()
 if(typeof chrome!=='undefined'&&chrome?.storage?.local?.set)chrome.storage.local.set({[NC_LOG_KEY]:ncLogs}).catch(()=>{})
}
if(typeof chrome!=='undefined'&&chrome?.storage?.local?.get)chrome.storage.local.get(NC_LOG_KEY).then(d=>{
 if(Array.isArray(d[NC_LOG_KEY])){ncLogs=d[NC_LOG_KEY].slice(-300);renderNCLogs()}
}).catch(()=>{})
if($('ncExportLog'))$('ncExportLog').onclick=()=>{
 const text=ncLogs.length?ncLogs.join('\n'):'暂无牛客诊断日志'
 const stamp=new Date().toISOString().replace(/[-:T]/g,'').slice(0,14)
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}))
 a.download='nowcoder-debug-'+stamp+'.log'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),1500)
 $('ncNote').textContent='已导出诊断日志：nowcoder-debug-'+stamp+'.log（保存在浏览器默认下载目录）'
}
if($('ncCopyLog'))$('ncCopyLog').onclick=async()=>{
 const text=ncLogs.length?ncLogs.join('\n'):'暂无牛客诊断日志'
 try{await navigator.clipboard.writeText(text);$('ncNote').textContent='已复制 '+ncLogs.length+' 条诊断日志到剪贴板'}
 catch{$('ncNote').textContent='复制失败，请展开下方「牛客诊断日志」手动复制或点「导出诊断日志」'}
}
if($('ncClearLog'))$('ncClearLog').onclick=()=>{
 ncLogs=[];renderNCLogs()
 chrome.storage.local.remove(NC_LOG_KEY).catch(()=>{})
 $('ncNote').textContent='已清空牛客诊断日志'
}
var ncRunning=false
let ncStopRequested=false
async function ncAttempt(j){
 ncLog('attempt_start',{id:j.id,company:j.company,title:j.title,url:j.url})
 const log='log:'+j.id,receipt='receipt:'+j.id
 const pending=await Tracker.load()
 if(Tracker.duplicate(Tracker.index(Tracker.records(pending)),j)){ncLog('attempt_skip',{id:j.id,reason:'跳过跨渠道重复'});return '跳过跨渠道重复'}
 if(pending[log]||pending[receipt]||pending.done?.includes(j.id)){ncLog('attempt_skip',{id:j.id,reason:'跳过已有记录'});return '跳过已有记录'}
 const t=await chrome.tabs.create({url:j.url,active:false})
 const wait=()=>new Promise(resolve=>setTimeout(resolve,650))
 let cityReady=false
 const inspect=async (submit,confirmDialog=false)=>{
  if(confirmDialog&&!cityReady){await chrome.scripting.executeScript({target:{tabId:t.id},files:['nc-city.js']});cityReady=true}
  if(confirmDialog&&ncStopRequested)return {state:'已停止'}

  const res=(await chrome.scripting.executeScript({target:{tabId:t.id},func:ncPage,args:[j,submit,confirmDialog,quickBatch?.quickCities||[$('ncCity').value]]}))[0]?.result
  return res&&typeof res==='object'?res:{state:res,diag:null}
 }
 const close=()=>chrome.tabs.remove(t.id).catch(()=>{})
 let clicked=false,state='加载超时',lastDiag=null,woke=false
 const loadDeadline=Date.now()+10000
 for(let i=0;i<20&&Date.now()<loadDeadline;i++){
  if(ncStopRequested)return '已停止'
  const tabInfo=await chrome.tabs.get(t.id).catch(()=>null)
  if(!tabInfo)return '页面已关闭'
  if(tabInfo.status==='complete'){
   const r=await inspect(false).catch(()=>({state:'脚本等待中',diag:null}))
   state=r.state;lastDiag=r.diag
   if(!['未识别唯一申请按钮','请核对职位和公司','脚本等待中'].includes(state))break
   if(i>=6&&!woke){woke=true;await chrome.tabs.update(t.id,{active:true}).catch(()=>{})}
  }
  await wait()
 }
 ncLog('precheck_done',{id:j.id,state,diag:lastDiag})
 if(state?.startsWith('跳过')){await close();return state}
 if(Date.now()>=loadDeadline&&state!=='可申请'&&state!=='已确认'&&!/登录|验证|限流|频繁|上限/.test(String(state||''))){
  await close();return '跳过：单岗超10秒，已自动换下一岗'
 }
 if(state==='可申请'){
  if(ncStopRequested||!ncPicked.has(j.id)||!ncList().some(x=>x.id===j.id))return '勾选变化或已停止'
  const reserved=await navigator.locks.request('cross-submit',async()=>{
   const d=await Tracker.load()
   if(d[log]||d[receipt]||d.done?.includes(j.id)||Tracker.duplicate(Tracker.index(Tracker.records(d)),j))return false
   if(!(await chrome.runtime.sendMessage({type:'BI_DAILY_SLOT',channel:'nc'}).catch(()=>false)))return 'limit'
   await chrome.storage.local.set({[log]:{...j,time:Date.now(),state:'牛客待核实'}})
   return true
  })
  if(reserved==='limit'){ncStopRequested=true;return '本平台今日额度已满或计数不可用'}
  if(!reserved){await close();return '跳过已有记录'}
  if(ncStopRequested)return '已停止，请核对记录'
  const clickRes=await inspect(true).catch(()=>({state:'点击异常',diag:null}))
  state=clickRes.state;lastDiag=clickRes.diag
  ncLog('main_click',{id:j.id,state,diag:lastDiag})
  if(state==='已点击'){
   clicked=true
   let dialogConfirmed=false,prevState=''
   const receiptDeadline=Date.now()+10000
   for(let i=0;i<20&&Date.now()<receiptDeadline;i++){
    await wait()
    if(ncStopRequested)break
    const r=await inspect(false,!dialogConfirmed).catch(()=>({state:'回执等待中',diag:null}))
    state=r.state;lastDiag=r.diag
    if(state!==prevState||state==='已确认弹窗'||i===0){
     ncLog('poll',{id:j.id,step:i+1,dialogConfirmed,state,diag:lastDiag})
     prevState=state
    }
    if(state==='已确认弹窗'){dialogConfirmed=true;continue}
    if(state==='已确认'||state==='请登录或完成验证'||state?.startsWith('页面提示'))break
   }
  }
  if(state!=='已确认'){
   const msg=(state==='可申请'?'未收到成功回执':state||'页面已变化')+'，请在牛客核实后再试'
   ncLog('attempt_stop',{id:j.id,msg,diag:lastDiag})
   return msg
  }
 }
 if(state!=='已确认'){ncLog('attempt_end_unconfirmed',{id:j.id,state,diag:lastDiag});return state||'请核对页面'}
 await chrome.storage.local.set({[log]:{...j,time:Date.now()},[receipt]:Date.now()})
 done.add(j.id);selected.delete(j.id);ncPicked.delete(j.id);render()
 await close()
 if(clicked)await chrome.runtime.sendMessage({type:'BI_CONFIRMED',channel:'nc',id:String(j.id)}).catch(()=>{})
 const out=clicked?'已确认':'跳过已投递（历史）'
 ncLog('attempt_done',{id:j.id,result:out})
 return out
}
$('ncStop').onclick=()=>{ncStopRequested=true;ncLog('user_stop');$('ncNote').textContent+='\n已请求停止后续岗位'}
function ncQuickClick(stage,expected){
 if(expected&&expected.id&&(location.origin!=='https://www.nowcoder.com'||'nc:'+location.pathname!==expected.id))return '职位已变化，未操作'
 const clean=s=>String(s||'').normalize('NFKC').replace(/\s/g,'')
 const stripTag=s=>clean(s).replace(/[（(][^）)]*[）)]/g,'').replace(/\d+[-~～]\d+元\/天/g,'')
 const shown=e=>{
  if(!e||e.disabled||e.getAttribute('aria-disabled')==='true')return false
  const r=e.getClientRects()
  if(!r.length)return false
  const st=getComputedStyle(e)
  return st.visibility!=='hidden'&&st.display!=='none'&&parseFloat(st.opacity||'1')>0.05
 }
 const all=q=>[...document.querySelectorAll(q)].filter(shown)
 const body=clean(document.body.innerText||'')
 if(/(?:主要负责|工作内容|岗位职责)[：:]*(?:电话销售|陌生拜访|线下拉新|地推获客|电话邀约)/.test(body))return '跳过：岗位职责涉及销售或拉新'
 if(/安全验证|请完成验证|滑动验证|频繁操作|操作频繁|访问频繁|请求过于频繁|达到投递上限|操作过于频繁|请先登录|登录后申请/.test(body))return '需验证或登录'
 const failRe=/未投递成功|未申请成功|投递失败|申请失败|未能投递|投递不成功|申请不成功/
 if(!failRe.test(body)&&/(?:投递成功|申请成功|简历已投递|申请已完成|已投递[·•\-]?等待招聘方处理|查看投递记录.{0,12}返回职位详情)/.test(body))return '已投递'
 if(stage==='check')return '未见回执'
 if(expected&&expected.title&&expected.company){
  const wantTitle=stripTag(expected.title),wantCo=stripTag(expected.company).split('-')[0]
  const h1List=all('h1,h2,[class*="job-title"],[class*="position-name"]').map(e=>stripTag(e.innerText)).filter(Boolean)
  const titleOk=!wantTitle||h1List.some(h=>h.includes(wantTitle)||wantTitle.includes(h))||body.includes(wantTitle)
  const coOk=!wantCo||body.includes(wantCo)
  if(!titleOk||!coOk)return '等待页面渲染'
 }
 if(stage==='dialog'){
  const dialogs=all('[role=dialog],.el-dialog,.ant-modal,.nc-dialog,.modal,[class*="dialog"],[class*="modal"]')
  const safe=e=>/(?:选择投递简历|确认投递|投递简历|预览.{0,12}编辑|\.pdf)/i.test(clean(e.innerText))&&!/安全验证|滑动验证|验证码/.test(clean(e.innerText))
  let box=dialogs.find(safe)
  if(!box&&/选择投递简历/.test(body)){
   const cands=all('div,section,form').filter(e=>e!==document.body&&safe(e)&&/投递简历|确认投递|立即投递|确认申请|提交申请|确定投递/.test(clean(e.innerText)))
   box=cands.find(e=>!cands.some(o=>o!==e&&e.contains(o)))
  }
  if(!box)return '无弹窗'
  if(/意向城市/.test(box.innerText)){
   const city=globalThis.biChooseNCCity?globalThis.biChooseNCCity(box,expected.cities):'意向城市待核对'
   if(city)return city
  }
  const ctrls=[...box.querySelectorAll('button,a,[role=button],span,div')].filter(e=>shown(e)&&e.children.length<4)
  const hits=ctrls.filter(e=>/^(投递简历|确认投递|立即投递|确认申请|提交申请|确定投递)$/.test(clean(e.innerText)))
  const btns=hits.filter(e=>!hits.some(o=>o!==e&&e.contains(o)))
  if(btns.length>=1){
   const t=btns[0].closest('button,[role=button]')||btns[0]
   if(!t.closest('a[href],[aria-disabled=true],button:disabled,.disabled')){t.click();return '已点确认弹窗'}
  }
  return '待手点弹窗'
 }
 const ctrls=all('button,a,[role=button],span,div').filter(e=>e.children.length<4)
 if(ctrls.some(e=>/^(已申请|已投递|申请成功|投递成功|简历已投递|继续沟通)$/.test(clean(e.innerText))))return '已投递'
 if(/直达官网|官网投递|跳转官网|去官网申请|网申链接/.test(body))return '跳过官网外链'
 const hits=ctrls.filter(e=>/^(立即申请|投递简历|立即投递|一键投递|立即沟通)$/.test(clean(e.innerText))&&!e.closest('aside,[class*="recommend"],[class*="similar"]'))
 const btns=hits.filter(e=>!hits.some(o=>o!==e&&e.contains(o)))
 if(btns.length>=1){
  const t=btns[0].closest('button,[role=button]')||btns[0]
  if(!t.closest('a[href],form,aside,[aria-disabled=true],button:disabled,.disabled')){t.click();return '已点投递'}
 }
 return '等待按钮'
}
action('ncOpenStep',()=>navigator.locks.request('mainland-batch',{ifAvailable:true},async lock=>{
 const note=$('ncNote')
 if(!lock||scanning||busy||globalThis.jobMode!=='intern')return note.textContent='请等待当前任务结束并选择实习'
 ncGuard=await loadAppliedGuard();drawNC()
 const allAvail=ncList()
 const picked=allAvail.filter(j=>ncPicked.has(j.id))
 const source=picked.length?picked:allAvail
 if(!source.length)return note.textContent='当前没有未开过的新牛客岗位，请点「刷新待投清单」'
 return runNCOpenStep(source.slice(0,50),source.length)
}))
async function runNCOpenStep(batch,totalAvail){
 const note=$('ncNote')
 ncRunning=true;drawNC();ncStopRequested=false
 if($('ncOpenStep'))$('ncOpenStep').disabled=true
 $('ncRun').disabled=true;$('ncStop').disabled=false
 const sleep=async ms=>{for(let left=ms;left>0&&!ncStopRequested;left-=250)await new Promise(r=>setTimeout(r,Math.min(250,left)))}
 let opened=0,autoClicked=0
 ncLog('step_open_start',{batchSize:batch.length,totalAvail})
 try{
  for(let idx=0;idx<batch.length;idx++){
   if(ncStopRequested)break
   const j=batch[idx]
   if(!ncEligible(j,await loadAppliedGuard()))continue
   if(ncStopRequested)break
   const label=j.company+' · '+j.title
   const tab=await chrome.tabs.create({url:j.url,active:true})
   opened++
   ncOpenedIds.add(j.id);saveNCOpened()
   ncPicked.delete(j.id);drawNC()
   if(!(await chrome.runtime.sendMessage({type:'BI_DAILY_SLOT',channel:'nc'}).catch(()=>false))){ncStopRequested=true;note.textContent='本平台今日额度已满或计数不可用';break}
   let clickState='已打开'
   const execStage=async stage=>(await chrome.scripting.executeScript({target:{tabId:tab.id},func:ncQuickClick,args:[stage,{id:j.id,title:j.title,company:j.company,cities:[$('ncCity').value]}]}).catch(()=>null))?.[0]?.result
   try{
    for(let w=0;w<15&&!ncStopRequested;w++){
     await sleep(400)
     const cur=await chrome.tabs.get(tab.id).catch(()=>null)
     if(!cur)break
     if(cur.status==='complete')break
    }
    let r1='等待按钮'
    for(let w=0;w<18&&!ncStopRequested;w++){
     r1=await execStage('main')
     if(r1&&r1!=='等待按钮'&&r1!=='等待页面渲染')break
     await sleep(450)
    }
    if(r1==='已投递'){
     clickState='原本已投，已自动关闭'
     done.add(j.id)
     await chrome.storage.local.set({['log:'+j.id]:{...j,time:Date.now(),state:'站内已投'},['receipt:'+j.id]:Date.now()}).catch(()=>{})
     await chrome.tabs.remove(tab.id).catch(()=>{})
    }else if(r1==='跳过官网外链'){
     clickState='跳过官网外链，已关闭'
     await chrome.tabs.remove(tab.id).catch(()=>{})
    }else if(r1==='已点投递'){
     clickState='已自动点投递'
     await chrome.storage.local.set({['log:'+j.id]:{...j,time:Date.now(),state:'牛客待核实'}}).catch(()=>{})
     await chrome.scripting.executeScript({target:{tabId:tab.id},files:['nc-city.js']})
     let r2='无弹窗'
     for(let w=0;w<10&&!ncStopRequested;w++){
      await sleep(400)
      r2=await execStage('dialog')
      if(r2==='已点确认弹窗'||r2==='已投递'||r2==='需验证或登录'||r2==='待手点弹窗')break
     }
     if(r2==='已点确认弹窗'||r2==='无弹窗'||r2==='已投递'){
      let confirmed=r2==='已投递'
      for(let w=0;w<20&&!confirmed&&!ncStopRequested;w++){
       await sleep(500)
       const r3=await execStage('check')
       if(r3==='已投递'){confirmed=true;break}
       if(r3==='需验证或登录'){r2=r3;break}
      }
      if(confirmed){
       clickState='已投递并自动关闭'
       await chrome.runtime.sendMessage({type:'BI_CONFIRMED',channel:'nc',id:String(j.id)}).catch(()=>{})
       autoClicked++
       done.add(j.id)
       await chrome.storage.local.set({['log:'+j.id]:{...j,time:Date.now()},['receipt:'+j.id]:Date.now()}).catch(()=>{})
       await chrome.tabs.remove(tab.id).catch(()=>{})
      }else{
       clickState='已点投递（留页待核实）'
      }
     }else if(r2){
      clickState='已点主按钮（'+r2+'，留页待手点）'
     }
    }else if(r1){
     clickState=(r1==='等待按钮'||r1==='等待页面渲染'?'未识别按钮':r1)+'（留页待手点）'
    }
   }catch{}
   ncLog('step_opened',{idx:opened,batch:batch.length,id:j.id,company:j.company,title:j.title,clickState})
   if(/登录|验证|限流|频繁|上限|额度|已停止|权限/.test(clickState)){ncStopRequested=true;break}
   if(idx<batch.length-1&&!ncStopRequested){
    const delay=5000+Math.floor(Math.random()*4001)
    note.textContent='本批进度 '+opened+'/'+batch.length+'：'+label+'（'+clickState+'）\n剩余未开 '+Math.max(0,totalAvail-opened)+' 个 · 等待 '+(delay/1000).toFixed(1)+' 秒后自动开下一岗…'
    await sleep(delay)
   }
  }
  const rem=Math.max(0,totalAvail-opened)
  ncGuard=await loadAppliedGuard()
  const summary='本批已完成：共开 '+opened+'/'+batch.length+' 个（顺手自动点成 '+autoClicked+' 个，其余留页可手点）。'+(rem?'再点一次按钮即自动换下一批（剩余 '+rem+' 个）。':'点击「换下一批」继续查找。')+(ncStopRequested?'（已停止，请核对保留页面）':'')
  ncLog('step_open_end',{opened,autoClicked,batch:batch.length,remaining:rem,stopped:ncStopRequested})
  note.textContent=summary
 }finally{ncRunning=false;drawNC();$('ncStop').disabled=true}
}
action('ncRun',()=>navigator.locks.request('mainland-batch',{ifAvailable:true},async lock=>{
 const note=$('ncNote')
 if(!lock||scanning||busy||globalThis.jobMode!=='intern')return note.textContent='请等待当前任务结束并选择实习'
 ncGuard=await loadAppliedGuard();drawNC()
 const list=ncList().filter(j=>ncPicked.has(j.id)).slice(0,50)
 if(!list.length)return note.textContent='请先查新并勾选可站内申请的牛客实习岗位'
 if(!confirm('用牛客当前默认简历依次申请 '+list.length+' 个岗位？可能直接提交，不上传工作台 PDF。\n'+list.map(j=>j.company+' · '+j.title).join('\n')))return
 return runNCList(list)
}))
async function runNCList(list){
 const note=$('ncNote')
 ncRunning=true;drawNC();ncStopRequested=false;$('ncRun').disabled=true;$('ncStop').disabled=false
 const lines=[]
 let confirmed=0,skipped=0,halted=false
 const sleep=async ms=>{for(let left=ms;left>0&&!ncStopRequested;left-=250)await new Promise(r=>setTimeout(r,Math.min(250,left)))}
 ncLog('batch_start',{count:list.length})
 try{
  for(let idx=0;idx<list.length;idx++){
   if(ncStopRequested)break
   const j=list[idx]
   if(!ncCompanyOk(j)){skipped++;lines.push(j.company+' · '+j.title+' · 跳过企业筛选');continue}
   const label=j.company+' · '+j.title
   note.textContent=lines.concat('正在核对 '+label).join('\n')
   const result=await ncAttempt(j).catch(e=>{ncLog('attempt_error',{id:j.id,error:String(e?.message||e)});return '页面中断，请核实'})
   if(result==='已确认')confirmed++
   else if(result.startsWith('跳过'))skipped++
   lines.push(label+' · '+result)
   if(ncStopRequested||/登录|验证|限流|频繁|上限|额度|已停止|权限/.test(result)){halted=true;break}
   if(idx<list.length-1&&!ncStopRequested){
    const delay=5000+Math.floor(Math.random()*4001)
    ncLog('batch_wait',{delayMs:delay,next:list[idx+1]?.id})
    note.textContent=lines.concat('等待 '+(delay/1000).toFixed(1)+' 秒后继续下一个岗位…').join('\n')
    await sleep(delay)
   }
  }
  ncGuard=await loadAppliedGuard()
  const summary='本轮新投确认 '+confirmed+' · 跳过 '+skipped+' · 需核实 '+(lines.length-confirmed-skipped)+' · 未处理 '+(list.length-lines.length)+(!ncStopRequested&&!halted&&lines.length>=list.length?' · 本批已完成':'')
  ncLog('batch_end',{confirmed,skipped,total:list.length})
  note.textContent=lines.concat(summary).join('\n')
  return {confirmed,skipped,uncertain:lines.length-confirmed-skipped,stopped:ncStopRequested||halted}
 }finally{ncRunning=false;drawNC();$('ncStop').disabled=true}
}
