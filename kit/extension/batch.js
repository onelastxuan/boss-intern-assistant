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
 const p=values(),contact=Object.fromEntries(fields.map(k=>[k,p[k]]))
 if(!p.email||!(p.full||p.first&&p.last))throw Error('请填写姓名和邮箱')
 const saved=await chrome.storage.local.get(null)
 const index=globalThis.Tracker?.index(Tracker.records(saved))
 const items=visible().filter(j=>selected.has(j.id)).map(j=>{
  const cv=cvFor(j),id=j.id
  const skip=index&&Tracker.duplicate(index,j)?'跨渠道重复，已跳过':!jobLink(j.url)||j.ref?'暂不支持自动提交':done.has(id)||saved['log:'+id]||saved['receipt:'+id]?'已有记录':!hasCV(cv)?'缺少简历':''
  return {id,cv,contact,homeCity:p.homeCity,url:j.url,title:j.title,skip,label:[j.company,j.title,j.city,skip||saved['filename:'+cv]||cvs[cv]?.[0]].join(' · ')}
 })
 if(!items.length)throw Error('请先勾选岗位或全选筛选结果')
 const valid=items.filter(i=>!i.skip)
 if(boss&&!valid.length)throw Error('请勾选有可用 PDF 且未投的 Greenhouse 或 Lever 岗位')
 if(valid.length&&!confirm((globalThis.jobMode==='full'?'【全职】':'【实习】')+(boss?boss.summary+'\n同时启动外企队列。\n':'')+'正式批量投递 '+valid.length+' 岗，上传对应简历和联系方式 '+p.email+'。校验通过即提交。\n'+valid.map(i=>i.label).join('\n')))return
 if(boss)await boss.launch()
 let stop=false
 const rows=items.map(i=>({id:i.id,label:i.label,state:'排队中'}))
 const save=async()=>{showBatch(rows);await chrome.storage.local.set({batchReport:rows})}
 $('batchRun').disabled=true
 $('batchStop').disabled=false
 $('batchStop').onclick=()=>{stop=true;$('batchStatus').textContent='当前岗完成后停止'}
 try{
  await save()
  await runSelectedBatch(items,async item=>{
   $('batchStatus').textContent='正在处理 '+item.label
   return batchAttempt(item)
  },async(item,state)=>{rows.find(r=>r.id===item.id).state=state;await save()},()=>stop)
  for(const r of rows)if(r.state==='排队中')r.state='已停止，未处理'
  await save()
  $('batchStatus').textContent=(stop?'已停止':'已结束')+' · 官网确认 '+rows.filter(r=>r.state==='官网已确认').length+' / '+items.length
 }finally{$('batchStop').disabled=true;$('batchRun').disabled=false}
}
action('batchRun',()=>navigator.locks.request('mainland-batch',{ifAvailable:true},startBatch))
chrome.storage.local.get('batchReport').then(d=>{if(d.batchReport)showBatch(d.batchReport)})
