// Runs in an isolated world on a single public job detail page.
function ncPage(job,submit,confirmDialog=false){
 const clean=s=>String(s||'').normalize('NFKC').replace(/\s/g,'')
 const shown=e=>e.getClientRects().length&&!e.disabled&&e.getAttribute('aria-disabled')!=='true'
 const all=q=>[...document.querySelectorAll(q)].filter(shown)
 const diag={url:location.href,submit:!!submit,confirmDialog:!!confirmDialog}
 const ret=state=>({state,diag})
 if(location.origin!=='https://www.nowcoder.com'||'nc:'+location.pathname!==job.id)return ret('职位地址变化')
 const text=document.body.innerText
 const cleanBody=clean(text)
 diag.hasChoiceText=/选择投递简历/.test(cleanBody)
 if(/安全验证|请完成验证|滑动验证|频繁操作|操作过于频繁|请先登录|登录后申请/.test(text))return ret('请登录或完成验证')
 if(!all('h1').some(e=>clean(e.innerText)===clean(job.title))||!cleanBody.includes(clean(job.company))){
  diag.h1=all('h1').map(e=>clean(e.innerText).slice(0,40))
  return ret('请核对职位和公司')
 }
 if(/直达官网|官网投递|跳转官网|去官网申请|网申链接|投递邮箱/.test(text))return ret('跳过官网或邮箱')
 const dialogs=all('[role=dialog],.el-dialog,.ant-modal,.nc-dialog,.modal')
 diag.dialogs=dialogs.map(e=>({tag:e.tagName,cls:String(e.className||'').slice(0,60),head:clean(e.innerText).slice(0,50)}))
 const failRe=/未投递成功|未申请成功|投递失败|申请失败|未能投递|投递不成功|申请不成功/
 if(dialogs.some(e=>failRe.test(clean(e.innerText))))return ret('页面提示申请失败，请核实')
 const okDialogRe=/(?:投递成功|申请成功|简历已投递|申请已完成|已投递[·•\-]?等待招聘方处理)/
 if(dialogs.some(e=>okDialogRe.test(clean(e.innerText)))||(!failRe.test(cleanBody)&&/(?:投递成功.{0,20}(?:已向|提交申请|申请已完成|查看投递记录)|申请已完成[，,]?无需重复提交|已投递[·•\-]?等待招聘方处理)/.test(cleanBody)))return ret('已确认')
 if(confirmDialog){
  const safeDialog=e=>/选择投递简历/.test(clean(e.innerText))&&!/安全验证|滑动验证|请先登录|验证码/.test(clean(e.innerText))
  let resumeDialog=dialogs.find(safeDialog)
  if(!resumeDialog&&diag.hasChoiceText){
   const cands=all('div,section,form').filter(e=>e!==document.body&&safeDialog(e)&&/投递简历|确认投递|立即投递/.test(clean(e.innerText)))
   resumeDialog=cands.find(e=>!cands.some(other=>other!==e&&e.contains(other)))
   diag.fallbackCands=cands.length
  }
  if(resumeDialog){
   diag.resumeDialog={tag:resumeDialog.tagName,cls:String(resumeDialog.className||'').slice(0,60)}
   const dControls=[...resumeDialog.querySelectorAll('button,a,[role=button],span,div')].filter(e=>shown(e)&&e.children.length<4)
   const dMatches=dControls.filter(e=>/^(投递简历|确认投递|立即投递)$/.test(clean(e.innerText)))
   const dButtons=dMatches.filter(e=>!dMatches.some(other=>other!==e&&e.contains(other)))
   diag.resumeBtns=dButtons.map(e=>({tag:e.tagName,cls:String(e.className||'').slice(0,40),text:clean(e.innerText),parentTag:e.parentElement?.tagName||''}))
   if(dButtons.length===1){
    const target=dButtons[0].closest('button,[role=button]')||dButtons[0]
    diag.clickedTarget={tag:target.tagName,cls:String(target.className||'').slice(0,40),disabled:!!target.disabled,inLink:!!target.closest('a[href]')}
    if(!target.closest('a[href],[aria-disabled=true],button:disabled,.disabled')){
     target.click()
     return ret('已确认弹窗')
    }
   }
  }
 }
 if(dialogs.length)return ret('请手动处理弹窗')
 const controls=all('button,a,[role=button],span,div').filter(e=>e.children.length<4)
 if(controls.some(e=>/^(已申请|已投递|申请成功|投递成功|简历已投递)$/.test(clean(e.innerText))))return ret('已确认')
 const matches=controls.filter(e=>/^(立即申请|投递简历|立即投递)$/.test(clean(e.innerText)))
 const buttons=matches.filter(e=>!matches.some(other=>other!==e&&e.contains(other)))
 diag.mainBtns=buttons.map(e=>({tag:e.tagName,cls:String(e.className||'').slice(0,40),text:clean(e.innerText)}))
 if(buttons.length!==1)return ret('未识别唯一申请按钮')
 const b=buttons[0]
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
 const inspect=async (submit,confirmDialog=false)=>{
  const res=(await chrome.scripting.executeScript({target:{tabId:t.id},func:ncPage,args:[j,submit,confirmDialog]}))[0]?.result
  return res&&typeof res==='object'?res:{state:res,diag:null}
 }
 const close=()=>chrome.tabs.remove(t.id).catch(()=>{})
 let clicked=false,state='加载超时',lastDiag=null
 for(let i=0;i<24;i++){
  if(ncStopRequested)return '已停止'
  if((await chrome.tabs.get(t.id)).status==='complete'){
   const r=await inspect(false)
   state=r.state;lastDiag=r.diag
   if(!['未识别唯一申请按钮','请核对职位和公司'].includes(state))break
  }
  await wait()
 }
 ncLog('precheck_done',{id:j.id,state,diag:lastDiag})
 if(state?.startsWith('跳过')){await close();return state}
 if(state==='可申请'){
  if(ncStopRequested||!ncPicked.has(j.id)||!ncList().some(x=>x.id===j.id))return '勾选变化或已停止'
  const reserved=await navigator.locks.request('cross-submit',async()=>{
   const d=await Tracker.load()
   if(d[log]||d[receipt]||d.done?.includes(j.id)||Tracker.duplicate(Tracker.index(Tracker.records(d)),j))return false
   await chrome.storage.local.set({[log]:{...j,time:Date.now(),state:'牛客待核实'}})
   return true
  })
  if(!reserved){await close();return '跳过已有记录'}
  if(ncStopRequested)return '已停止，请核对记录'
  const clickRes=await inspect(true)
  state=clickRes.state;lastDiag=clickRes.diag
  ncLog('main_click',{id:j.id,state,diag:lastDiag})
  if(state==='已点击'){
   clicked=true
   let dialogConfirmed=false,prevState=''
   for(let i=0;i<20;i++){
    await wait()
    const r=await inspect(false,!dialogConfirmed)
    state=r.state;lastDiag=r.diag
    if(state!==prevState||state==='已确认弹窗'||i===0||i===19){
     ncLog('poll',{id:j.id,step:i+1,dialogConfirmed,state,diag:lastDiag})
     prevState=state
    }
    if(state==='已确认弹窗'){dialogConfirmed=true;continue}
    if(state==='已确认'||state?.startsWith('请')||state?.startsWith('页面提示'))break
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
 const out=clicked?'已确认':'跳过已投递（历史）'
 ncLog('attempt_done',{id:j.id,result:out})
 return out
}
$('ncStop').onclick=()=>{ncStopRequested=true;ncLog('user_stop');$('ncNote').textContent+='\n已请求停止后续岗位'}
function ncQuickClick(stage,expected){
 if(location.origin!=='https://www.nowcoder.com'||'nc:'+location.pathname!==expected.id)return '职位已变化，未操作'
 const clean=s=>String(s||'').normalize('NFKC').replace(/\s/g,'')
 const shown=e=>e.getClientRects().length&&!e.disabled&&e.getAttribute('aria-disabled')!=='true'
 const all=q=>[...document.querySelectorAll(q)].filter(shown)
 const body=clean(document.body.innerText)
 if(/安全验证|滑动验证|请先登录|登录后申请/.test(body))return '需验证或登录'
 if(/投递成功|申请成功|简历已投递|申请已完成|已投递[·•\-]?等待招聘方处理/.test(body))return '已投递'
 if(stage==='check')return '未见回执'
 if(!body.includes(clean(expected.company))||!all('h1').some(e=>clean(e.innerText)===clean(expected.title)))return '职位或公司未匹配，留页核实'
 if(stage==='dialog'){
  const dialogs=all('[role=dialog],.el-dialog,.ant-modal,.nc-dialog,.modal')
  const safe=e=>/选择投递简历/.test(clean(e.innerText))&&!/安全验证|滑动验证|验证码/.test(clean(e.innerText))
  let box=dialogs.find(safe)
  if(!box&&/选择投递简历/.test(body)){
   const cands=all('div,section,form').filter(e=>e!==document.body&&safe(e)&&/投递简历|确认投递|立即投递/.test(clean(e.innerText)))
   box=cands.find(e=>!cands.some(o=>o!==e&&e.contains(o)))
  }
  if(!box)return '无弹窗'
  const ctrls=[...box.querySelectorAll('button,a,[role=button],span,div')].filter(e=>shown(e)&&e.children.length<4)
  const hits=ctrls.filter(e=>/^(投递简历|确认投递|立即投递)$/.test(clean(e.innerText)))
  const btns=hits.filter(e=>!hits.some(o=>o!==e&&e.contains(o)))
  if(btns.length===1){
   const t=btns[0].closest('button,[role=button]')||btns[0]
   if(!t.closest('a[href],[aria-disabled=true],button:disabled,.disabled')){t.click();return '已点确认弹窗'}
  }
  return '待手点弹窗'
 }
 const ctrls=all('button,a,[role=button],span,div').filter(e=>e.children.length<4)
 if(ctrls.some(e=>/^(已申请|已投递|申请成功|投递成功)$/.test(clean(e.innerText))))return '已投递'
 const hits=ctrls.filter(e=>/^(立即申请|投递简历|立即投递)$/.test(clean(e.innerText)))
 const btns=hits.filter(e=>!hits.some(o=>o!==e&&e.contains(o)))
 if(btns.length===1){
  const t=btns[0].closest('button,[role=button]')||btns[0]
  if(!t.closest('a[href],form,aside,[aria-disabled=true],button:disabled,.disabled')){t.click();return '已点投递'}
 }
 return '待手点'
}
action('ncOpenStep',()=>navigator.locks.request('mainland-batch',{ifAvailable:true},async lock=>{
 const note=$('ncNote')
 if(!lock||scanning||busy||globalThis.jobMode!=='intern')return note.textContent='请等待当前任务结束并选择实习'
 ncGuard=await loadAppliedGuard();drawNC()
 const allAvail=ncList()
 const picked=allAvail.filter(j=>ncPicked.has(j.id))
 const source=picked.length?picked:allAvail
 if(!source.length)return note.textContent='当前没有未开过的新牛客岗位，请点「刷新待投清单」'
 return runNCOpenStep(source.slice(0,20),source.length)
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
   let clickState='已打开'
   try{
    for(let w=0;w<10&&!ncStopRequested;w++){
     await sleep(400)
     const cur=await chrome.tabs.get(tab.id).catch(()=>null)
     if(!cur)break
     if(cur.status==='complete')break
    }
    await sleep(500)
    if(ncStopRequested)break
    const r1=(await chrome.scripting.executeScript({target:{tabId:tab.id},func:ncQuickClick,args:['main',{id:j.id,title:j.title,company:j.company}]}).catch(()=>null))?.[0]?.result
    if(r1==='已投递'){
     clickState='原本已投，已自动关闭'
     done.add(j.id)
     await chrome.storage.local.set({['log:'+j.id]:{...j,time:Date.now(),state:'站内已投'},['receipt:'+j.id]:Date.now()})
     await chrome.tabs.remove(tab.id).catch(()=>{})
    }else if(r1==='已点投递'){
     clickState='已自动点投递'
     await chrome.storage.local.set({['log:'+j.id]:{...j,time:Date.now(),state:'牛客待核实'}})
     await sleep(1100)
     if(ncStopRequested)break
     const r2=(await chrome.scripting.executeScript({target:{tabId:tab.id},func:ncQuickClick,args:['dialog',{id:j.id,title:j.title,company:j.company}]}).catch(()=>null))?.[0]?.result
     if(r2==='已点确认弹窗'||r2==='无弹窗'||r2==='已投递'){
      if(r2!=='已投递')await sleep(1200)
      const r3=r2==='已投递'?'已投递':(await chrome.scripting.executeScript({target:{tabId:tab.id},func:ncQuickClick,args:['check',{id:j.id,title:j.title,company:j.company}]}).catch(()=>null))?.[0]?.result
      if(r3==='已投递'){
       clickState='已投递并自动关闭'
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
     clickState=r1+'（留页待手点）'
    }
   }catch{}
   ncLog('step_opened',{idx:opened,batch:batch.length,id:j.id,company:j.company,title:j.title,clickState})
   if(idx<batch.length-1&&!ncStopRequested){
    const delay=5000+Math.floor(Math.random()*3001)
    note.textContent='本批进度 '+opened+'/'+batch.length+'：'+label+'（'+clickState+'）\n剩余未开 '+Math.max(0,totalAvail-opened)+' 个 · 等待 '+(delay/1000).toFixed(1)+' 秒后自动开下一岗…'
    await sleep(delay)
   }
  }
  const rem=Math.max(0,totalAvail-opened)
  ncGuard=await loadAppliedGuard()
  const summary='本批已完成：共开 '+opened+'/'+batch.length+' 个（顺手自动点成 '+autoClicked+' 个，其余留页可手点）。'+(rem?'再点一次按钮即自动换下一批（剩余 '+rem+' 个）。':'点击「换下一批」继续查找。')+(ncStopRequested?'（已手动停止）':'')
  ncLog('step_open_end',{opened,autoClicked,batch:batch.length,remaining:rem,stopped:ncStopRequested})
  note.textContent=summary
 }finally{ncRunning=false;drawNC();$('ncStop').disabled=true}
}
action('ncRun',()=>navigator.locks.request('mainland-batch',{ifAvailable:true},async lock=>{
 const note=$('ncNote')
 if(!lock||scanning||busy||globalThis.jobMode!=='intern')return note.textContent='请等待当前任务结束并选择实习'
 ncGuard=await loadAppliedGuard();drawNC()
 const list=ncList().filter(j=>ncPicked.has(j.id)).slice(0,20)
 if(!list.length)return note.textContent='请先查新并勾选可站内申请的牛客实习岗位'
 if(!confirm('用牛客当前默认简历依次申请 '+list.length+' 个岗位？可能直接提交，不上传工作台 PDF。\n'+list.map(j=>j.company+' · '+j.title).join('\n')))return
 return runNCList(list)
}))
async function runNCList(list){
 const note=$('ncNote')
 ncRunning=true;drawNC();ncStopRequested=false;$('ncRun').disabled=true;$('ncStop').disabled=false
 const lines=[]
 let confirmed=0,skipped=0
 const sleep=async ms=>{for(let left=ms;left>0&&!ncStopRequested;left-=250)await new Promise(r=>setTimeout(r,Math.min(250,left)))}
 ncLog('batch_start',{count:list.length})
 try{
  for(let idx=0;idx<list.length;idx++){
   if(ncStopRequested)break
   const j=list[idx]
   const label=j.company+' · '+j.title
   note.textContent=lines.concat('正在核对 '+label).join('\n')
   const result=await ncAttempt(j).catch(e=>{ncLog('attempt_error',{id:j.id,error:String(e?.message||e)});return '页面中断，请核实'})
   if(result==='已确认')confirmed++
   if(result.startsWith('跳过'))skipped++
   lines.push(label+' · '+result)
   if(result!=='已确认'&&!result.startsWith('跳过'))break
   if(result==='已确认'&&idx<list.length-1&&!ncStopRequested){
    const delay=5000+Math.floor(Math.random()*3001)
    ncLog('batch_wait',{delayMs:delay,next:list[idx+1]?.id})
    note.textContent=lines.concat('等待 '+(delay/1000).toFixed(1)+' 秒后继续下一个岗位…').join('\n')
    await sleep(delay)
   }
  }
  ncGuard=await loadAppliedGuard()
  const summary='本轮新投确认 '+confirmed+' · 跳过 '+skipped+' · 需核实 '+(lines.length-confirmed-skipped)+' · 未处理 '+(list.length-lines.length)
  ncLog('batch_end',{confirmed,skipped,total:list.length})
  note.textContent=lines.concat(summary).join('\n')
 }finally{ncRunning=false;drawNC();$('ncStop').disabled=true}
}
