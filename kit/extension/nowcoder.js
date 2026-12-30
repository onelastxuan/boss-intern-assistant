// Runs in an isolated world on a single public job detail page.
function ncPage(job,submit){
 const clean=s=>String(s||'').normalize('NFKC').replace(/\s/g,'')
 const shown=e=>e.getClientRects().length&&!e.disabled&&e.getAttribute('aria-disabled')!=='true'
 const all=q=>[...document.querySelectorAll(q)].filter(shown)
 if(location.origin!=='https://www.nowcoder.com'||'nc:'+location.pathname!==job.id)return '职位地址变化'
 const text=document.body.innerText
 if(/安全验证|请完成验证|滑动验证|频繁操作|操作过于频繁|请先登录|登录后申请/.test(text))return '请登录或完成验证'
 if(!all('h1').some(e=>clean(e.innerText)===clean(job.title))||!clean(text).includes(clean(job.company)))return '请核对职位和公司'
 if(/直达官网|官网投递|跳转官网|去官网申请|网申链接|投递邮箱/.test(text))return '跳过官网或邮箱'
 const dialogs=all('[role=dialog],.el-dialog,.ant-modal,.nc-dialog,.modal')
 if(dialogs.some(e=>/申请成功|投递成功|简历已投递/.test(e.innerText)))return '已确认'
 if(dialogs.length)return '请手动处理弹窗'
 const controls=all('button,a,[role=button],span,div').filter(e=>e.children.length<4)
 if(controls.some(e=>/^(已申请|已投递|申请成功|投递成功|简历已投递)$/.test(clean(e.innerText))))return '已确认'
 const matches=controls.filter(e=>/^(立即申请|投递简历|立即投递)$/.test(clean(e.innerText)))
 const buttons=matches.filter(e=>!matches.some(other=>other!==e&&e.contains(other)))
 if(buttons.length!==1)return '未识别唯一申请按钮'
 const b=buttons[0]
 if(b.closest('a[href],form,aside,[aria-disabled=true],button:disabled,.disabled'))return '跳过外链或不可用岗位'
 if(submit)b.click()
 return submit?'已点击':'可申请'
}
function localNC(j){
 if(j.site!=='牛客'||!j.company||!j.title||j.external)return false
 try{
  const u=new URL(j.url)
  return u.origin==='https://www.nowcoder.com'&&/^\/jobs\/detail\/\d+\/?$/.test(u.pathname)&&j.id==='nc:'+u.pathname
 }catch{return false}
}
var ncRunning=false
let ncStopRequested=false
async function ncAttempt(j){
 const log='log:'+j.id,receipt='receipt:'+j.id
 const pending=await Tracker.load()
 if(Tracker.duplicate(Tracker.index(Tracker.records(pending)),j))return '跳过跨渠道重复'
 if(pending[log]||pending[receipt]||pending.done?.includes(j.id))return '跳过已有记录'
 const t=await chrome.tabs.create({url:j.url,active:false})
 const wait=()=>new Promise(resolve=>setTimeout(resolve,650))
 const inspect=async submit=>(await chrome.scripting.executeScript({target:{tabId:t.id},func:ncPage,args:[j,submit]}))[0]?.result
 const close=()=>chrome.tabs.remove(t.id).catch(()=>{})
 let state='加载超时'
 for(let i=0;i<24;i++){
  if(ncStopRequested)return '已停止'
  if((await chrome.tabs.get(t.id)).status==='complete'){
   state=await inspect(false)
   if(!['未识别唯一申请按钮','请核对职位和公司'].includes(state))break
  }
  await wait()
 }
 if(state?.startsWith('跳过')){await close();return state}
 if(state==='可申请'){
  if(ncStopRequested||!selected.has(j.id)||!visible().some(x=>x.id===j.id))return '勾选变化或已停止'
  const reserved=await navigator.locks.request('cross-submit',async()=>{
   const d=await Tracker.load()
   if(d[log]||d[receipt]||d.done?.includes(j.id)||Tracker.duplicate(Tracker.index(Tracker.records(d)),j))return false
   await chrome.storage.local.set({[log]:{...j,time:Date.now(),state:'牛客待核实'}})
   return true
  })
  if(!reserved){await close();return '跳过已有记录'}
  if(ncStopRequested)return '已停止，请核对记录'
  state=await inspect(true)
  if(state==='已点击'){
   for(let i=0;i<15;i++){
    await wait()
    state=await inspect(false)
    if(state==='已确认'||state?.startsWith('请'))break
   }
  }
  if(state!=='已确认')return '回执不明，请在牛客核实'
 }
 if(state!=='已确认')return state||'请核对页面'
 await chrome.storage.local.set({[log]:{...j,time:Date.now()},[receipt]:Date.now()})
 done.add(j.id);selected.delete(j.id);render()
 await close()
 return '已确认'
}
action('ncSelect',()=>{
 if(ncRunning||$('batchRun').disabled||globalThis.jobMode!=='intern')return
 const list=visible().filter(j=>localNC(j)&&!done.has(j.id))
 for(const j of list)selected.add(j.id)
 render();$('ncNote').textContent='已选牛客站内岗位 '+list.length+' 个。其他渠道勾选保留。'
})
$('ncStop').onclick=()=>{ncStopRequested=true;$('ncNote').textContent+='\n已请求停止后续岗位'}
action('ncRun',()=>navigator.locks.request('mainland-batch',{ifAvailable:true},async lock=>{
 const note=$('ncNote')
 if(!lock||scanning||busy||globalThis.jobMode!=='intern')return note.textContent='请等待当前任务结束并选择实习'
 const list=visible().filter(j=>selected.has(j.id)&&localNC(j)&&!done.has(j.id))
 if(!list.length)return note.textContent='请先查新并勾选可站内申请的牛客实习岗位'
 if(!confirm('用牛客当前默认简历依次申请 '+list.length+' 个岗位？可能直接提交，不上传工作台 PDF。\n'+list.map(j=>j.company+' · '+j.title).join('\n')))return
 ncRunning=true;ncStopRequested=false;$('ncRun').disabled=true;$('ncStop').disabled=false
 const lines=[]
 try{
  for(const j of list){
   if(ncStopRequested)break
   const label=j.company+' · '+j.title
   note.textContent=lines.concat('正在核对 '+label).join('\n')
   const result=await ncAttempt(j).catch(()=>'页面中断，请核实')
   lines.push(label+' · '+result)
   if(result!=='已确认'&&!result.startsWith('跳过'))break
  }
  note.textContent=lines.concat('本批结束，已处理 '+lines.length+'/'+list.length).join('\n')
 }finally{ncRunning=false;$('ncRun').disabled=false;$('ncStop').disabled=true}
}))
