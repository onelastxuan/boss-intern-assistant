async function runSelectedBatch(items,attempt,report,stop){
 const seen=new Set()
 for(const item of items){
  if(stop())break
  if(seen.has(item.id))continue
  seen.add(item.id)
  let state
  try{state=item.skip||await attempt(item)}
  catch(e){state='待处理 · '+e.message}
  await report(item,state)
 }
}
async function batchAttempt(item){
 const {id,cv,contact,homeCity}=item
 const j=jobs.get(id)
 if(!j||j.url!==item.url||j.title!==item.title||!selected.has(id)||cvFor(j)!==cv||!hasCV(cv))return '选择或资料已变化'
 const token=crypto.randomUUID(),expires=Date.now()+45000
 const tab=await apply(j,false,true,{token,expires,cv,contact,homeCity})
 if(!tab)return '已打开、已投或已移出队列'
 const key='blocked:'+token
 try{
  for(;;){
   const d=await chrome.storage.local.get(['receipt:'+id,'log:'+id])
   if(d['receipt:'+id])return '官网已确认'
   const reason=(await chrome.storage.session.get(key))[key]
   if(reason)return '待补充 · '+reason
   if(Date.now()>=expires)return d['log:'+id]?'已发起，待核实或验证':'页面超时，请核对'
   await new Promise(r=>setTimeout(r,900))
  }
 }finally{await chrome.storage.session.remove(key)}
}
function showBatch(rows){
 $('batchRows').replaceChildren(...rows.map(r=>el('div',r.label+' · '+r.state)))
}
async function startBatch(lock,boss=null){
 if(!lock)throw Error('另一个窗口正在投递')
 if(scanning||busy||globalThis.ncRunning)throw Error('请等待当前操作结束')
 const {items,p}=await prepareForeign()
 if(!items.length)throw Error('请先勾选岗位或全选筛选结果')
 const valid=items.filter(i=>!i.skip)
 if(boss&&!valid.length)throw Error('请勾选有可用 PDF 且未投的 Greenhouse 或 Lever 岗位')
 if(valid.length&&!confirm((globalThis.jobMode==='full'?'【全职】':'【实习】')+(boss?boss.summary+'\n同时启动外企队列。\n':'')+'正式批量投递 '+valid.length+' 岗，上传对应简历和联系方式 '+p.email+'。校验通过即提交。\n'+valid.map(i=>i.label).join('\n')))return
 if(boss)await boss.launch()
 return runForeign(items)
}
async function prepareForeign(){
 const p=values(),contact=Object.fromEntries(fields.map(k=>[k,p[k]]))
 if(!p.email||!(p.full||p.first&&p.last))throw Error('请填写姓名和邮箱')
 const saved=await chrome.storage.local.get(null)
 const index=globalThis.Tracker?.index(Tracker.records(saved))
 const items=visible().filter(j=>selected.has(j.id)).map(j=>{
  const cv=cvFor(j),id=j.id
  const skip=index&&Tracker.duplicate(index,j)?'跨渠道重复，已跳过':!jobLink(j.url)||j.ref?'暂不支持自动提交':done.has(id)||saved['log:'+id]||saved['receipt:'+id]?'已有记录':!hasCV(cv)?'缺少简历':''
  return {id,cv,contact,homeCity:p.homeCity,url:j.url,title:j.title,skip,label:[j.company,j.title,j.city,skip||saved['filename:'+cv]||cvs[cv]?.[0]].join(' · ')}
 })
 return {items,p}
}
async function runForeign(items){
 let attempted=false
 let stop=false
 const rows=items.map(i=>({id:i.id,label:i.label,state:'排队中'}))
 const save=async()=>{showBatch(rows);await chrome.storage.local.set({batchReport:rows})}
 $('batchRun').disabled=true
 $('batchStop').disabled=false
 $('batchStop').onclick=()=>{stop=true;$('batchStatus').textContent='当前岗完成后停止'}
 try{
  await save()
  await runSelectedBatch(items,async item=>{
   if(attempted){
    let left=15+Math.floor(Math.random()*11)
    while(left>0&&!stop){
     $('batchStatus').textContent='等待 '+left+' 秒后继续下一岗'
     await new Promise(r=>setTimeout(r,1000));left--
    }
    if(stop)return '已停止，未处理'
   }
   attempted=true
   $('batchStatus').textContent='正在处理 '+item.label
   return batchAttempt(item)
  },async(item,state)=>{if(/验证|频繁|待核实|超时/.test(state))stop=true;rows.find(r=>r.id===item.id).state=state;await save()},()=>stop)
  for(const r of rows)if(r.state==='排队中')r.state='已停止，未处理'
  await save()
  $('batchStatus').textContent=(stop?'已停止':'已结束')+' · 官网确认 '+rows.filter(r=>r.state==='官网已确认').length+' / '+items.length
 }finally{$('batchStop').disabled=true;$('batchRun').disabled=false}
}
action('batchRun',()=>navigator.locks.request('mainland-batch',{ifAvailable:true},startBatch))
const FOREIGN_OPENED_KEY='foreignOpenedBatchIds'
var foreignOpenedIds=new Set()
function saveForeignOpened(){
 if(typeof chrome!=='undefined'&&chrome?.storage?.local?.set)chrome.storage.local.set({[FOREIGN_OPENED_KEY]:[...foreignOpenedIds].slice(-1000)}).catch(()=>{})
}
if(typeof chrome!=='undefined'&&chrome?.storage?.local?.get)chrome.storage.local.get(FOREIGN_OPENED_KEY).then(d=>{
 if(Array.isArray(d[FOREIGN_OPENED_KEY]))foreignOpenedIds=new Set(d[FOREIGN_OPENED_KEY])
}).catch(()=>{})
if($('foreignResetOpened'))$('foreignResetOpened').onclick=()=>{
 foreignOpenedIds.clear();saveForeignOpened()
 $('batchStatus').textContent='已重置外企已开批次记录，可重新从头按 20 个/批打开'
}
action('foreignOpenStep',()=>navigator.locks.request('mainland-batch',{ifAvailable:true},async lock=>{
 if(!lock)throw Error('另一个窗口正在投递')
 if(scanning||busy||globalThis.ncRunning)throw Error('请等待当前操作结束')
 const allVis=visible().filter(j=>!done.has(j.id)&&!foreignOpenedIds.has(j.id))
 const picked=allVis.filter(j=>selected.has(j.id))
 const source=picked.length?picked:allVis
 if(!source.length){
  $('batchStatus').textContent='当前没有未开过的新外企岗位，请先点「一键查新」或「重置已开批次」'
  return
 }
 const batch=source.slice(0,20)
 let stop=false,opened=0,autoAttempted=0
 const rows=batch.map(j=>({id:j.id,label:[j.company,j.title,j.city].filter(Boolean).join(' · '),state:'排队中'}))
 const save=async()=>{showBatch(rows);await chrome.storage.local.set({batchReport:rows})}
 const sleep=async ms=>{for(let left=ms;left>0&&!stop;left-=250)await new Promise(r=>setTimeout(r,Math.min(250,left)))}
 $('batchRun').disabled=true
 if($('foreignOpenStep'))$('foreignOpenStep').disabled=true
 $('batchStop').disabled=false
 $('batchStop').onclick=()=>{stop=true;$('batchStatus').textContent='已请求停止，当前页处理完即停'}
 const p=values()
 const hasContact=!!(p.email&&(p.full||p.first&&p.last))
 try{
  await save()
  for(let idx=0;idx<batch.length;idx++){
   if(stop)break
   const j=batch[idx],row=rows[idx]
   let state='已打开待手点'
   try{
    const cv=jobLink(j.url)?cvFor(j):''
    if(jobLink(j.url)&&!j.ref&&hasContact&&cv&&hasCV(cv)){
     await apply(j,false,true,null)
     state='已前台打开并自动填表/尝试提交'
     autoAttempted++
    }else{
     await chrome.tabs.create({url:j.url,active:true})
     state=!hasContact?'已打开（未填姓名/邮箱，待手点）':jobLink(j.url)&&(!cv||!hasCV(cv))?'已打开（未导英文PDF，待手点）':'已打开官网（待手点）'
    }
   }catch(e){
    await chrome.tabs.create({url:j.url,active:true}).catch(()=>{})
    state='已打开待手点（'+String(e?.message||e)+'）'
   }
   opened++
   foreignOpenedIds.add(j.id);saveForeignOpened()
   selected.delete(j.id);render()
   row.state=state
   await save()
   if(idx<batch.length-1&&!stop){
    const delay=15000+Math.floor(Math.random()*10001)
    $('batchStatus').textContent='外企本批进度 '+opened+'/'+batch.length+'：'+row.label+' · '+state+'（等待 '+(delay/1000).toFixed(1)+' 秒开下一个…）'
    await sleep(delay)
   }
  }
  const rem=Math.max(0,source.length-opened)
  $('batchStatus').textContent='外企本批完成：已开 '+opened+'/'+batch.length+' 个（自动填表尝试 '+autoAttempted+' 个）。'+(rem?'再点一次自动换下一批（剩余 '+rem+' 个）。':'当前列表已全部处理完。')+(stop?'（已手动停止）':'')
 }finally{
  $('batchStop').disabled=true
  $('batchRun').disabled=false
  if($('foreignOpenStep'))$('foreignOpenStep').disabled=false
 }
}))
chrome.storage.local.get('batchReport').then(d=>{if(d.batchReport)showBatch(d.batchReport)})
