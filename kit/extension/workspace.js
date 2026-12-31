;(()=>{
 const stages=['未更新','已回复','笔试','面试','Offer','已结束']
 const storage=chrome.storage.local
 const notify=s=>$('planHint').textContent=s
 const filters=['inc','exc','ban','min','max','unknown','degree','hide','defaultCV','slotType']
 const boss=()=>$('bossFrame').contentWindow
 async function ready(){
  await deskReady
  const w=boss()
  if(!w?.bossReady||!w.cityReady)throw Error('BOSS 设置正在加载，请稍后再试')
  await Promise.all([w.bossReady,w.cityReady])
  if(scanning||busy||ncRunning||sending||$('batchRun').disabled||(await chrome.storage.session.get('baCityRun')).baCityRun?.active)throw Error('请先结束运行中的任务')
  return w
 }
 function planButton(name,fn){
  return btn(name,async()=>{try{await fn()}catch(e){notify(e.message)}})
 }
 async function drawPlans(){
  const {jobPlans=[]}=await storage.get('jobPlans')
  $('plans').replaceChildren()
  for(const p of jobPlans){
   const group=el('span','')
   const choose=planButton(p.name,async()=>{
    const w=await ready()
    if(selected.size&&!confirm('切换方案会清空当前勾选，继续？'))return
    if(p.filters.defaultCV&&!hasCV(p.filters.defaultCV))throw Error('方案中的默认简历不可用，请先重新导入。')
    const cfg={...w.readConfigFromForm(),...p.boss}
    selected.clear()
    setBossMode(p.mode);localStorage.setItem('bossInternMode',p.mode)
    w.setBossMode(p.mode)
    w.writeConfigToForm(cfg)
    w.document.getElementById('cityCap').value=p.cap
    for(const id of filters){
     const input=$(id)
     input[input.type==='checkbox'?'checked':'value']=p.filters[id]
    }
    cvChoice.clear()
    invalidateMail()
    await storage.set({baCityCap:p.cap,prefs:values(),defaultCV:val('defaultCV'),slotType:val('slotType'),cvChoice:[],queue:[]})
    await w.saveConfig(cfg);await restoreSlot();render()
    notify('已切换到「'+p.name+'」，请核对简历并重新查新。')
   })
   const remove=planButton('×',async()=>{
    if(!confirm('删除方案「'+p.name+'」？简历和记录将保留。'))return
    const {jobPlans=[]}=await storage.get('jobPlans')
    await storage.set({jobPlans:jobPlans.filter(x=>x.name!==p.name)})
    notify('已删除方案。')
   })
   remove.setAttribute('aria-label','删除方案 '+p.name)
   choose.title=[p.boss.jobType,p.boss.query,p.boss.cities.length+' 个城市'].join(' · ')
   group.append(choose,remove);$('plans').append(group)
  }
 }
 $('savePlan').onclick=async()=>{
  try{
   const w=await ready()
   const name=prompt('保存 BOSS 城市、关键词、上限、外企筛选条件和默认简历方向。切换时会清空勾选和单岗简历覆盖。请输入方案名。')?.trim()
   if(!name)return
   if(name.length>24)throw Error('名称最多 24 个字')
   const {jobPlans=[]}=await storage.get('jobPlans')
   if(jobPlans.some(x=>x.name===name)&&!confirm('更新同名方案？'))return
   const {greeting,...config}=w.readConfigFromForm()
   if(!w.document.getElementById('cityCap').checkValidity()||!w.document.getElementById('maxApplications').checkValidity()||!w.document.getElementById('dailyCap').checkValidity())throw Error('请核对沟通上限')
   const p={name,mode:globalThis.jobMode,boss:config,cap:w.document.getElementById('cityCap').value,
    filters:Object.fromEntries(filters.map(id=>[id,$(id).type==='checkbox'?$(id).checked:$(id).value]))}
   await storage.set({jobPlans:[...jobPlans.filter(x=>x.name!==name),p]})
   notify('已保存「'+name+'」，点击名称即可切换。')
  }catch(e){notify(e.message)}
 }
 for(const label of ['全部进度','待核实',...stages])$('recFilter').add(new Option(label,label))
 let records=[],data={}
 function display(){
  const box=$('recRows'),q=val('recSearch').toLowerCase(),filter=val('recFilter')
  box.replaceChildren()
  for(const x of records){
   const k='stage:'+x.id,stage=data[k]||stages[0]
   if(![x.title,x.company,x.site,x.city].join(' ').toLowerCase().includes(q))continue
   if(filter==='待核实'?!x.state.includes(filter):filter!=='全部进度'&&filter!==stage)continue
   const line=el('article',''),info=el('div',''),ops=el('div',''),menu=el('select','')
   ops.className='tools'
   info.append(el('b',[x.company,x.title].filter(Boolean).join(' · ')),el('small',[x.site,x.city,x.state,x.filename,x.time?new Date(x.time).toLocaleString():''].filter(Boolean).join(' · ')))
   for(const s of stages)menu.add(new Option(s,s,false,s===stage))
   menu.setAttribute('aria-label','更新进度 '+x.title)
   menu.onchange=async()=>{await storage.set({[k]:menu.value});data[k]=menu.value;display()}
   ops.append(menu,btn('准备面试',()=>{
    const j=jobs.get(x.id)||{}
    $('prepText').value=Tracker.prep({...j,...x},x.bio||'')
    $('prep').showModal()
   }))
   if(typeof x.url==='string'&&(allowed(x.url)||/^https:\/\/www\.zhipin\.com\/job_detail\//.test(x.url)))ops.append(btn('看岗位',()=>chrome.tabs.create({url:x.url})))
   if(x.state.includes('待核实')&&!/^(old:|boss:|sent:)/.test(x.id)&&!done.has(x.id)){
    ops.append(btn('确认已投',()=>mark(x,true)),btn('解除锁定',async()=>{
     if(confirm('已核实官网未收到申请？解除后可再次投递。'))await storage.remove(['log:'+x.id,k])
    }))
   }
   line.append(info,ops);box.append(line)
  }
  $('recCount').textContent=box.childElementCount+' 条'
  if(!box.childElementCount)box.append(el('small',records.length?'没有符合条件的记录。':'暂无记录。提交或标记已投后，可在这里跟进。'))
 }
 $('downloadPrep').onclick=()=>{
  const a=el('a','')
  a.href=URL.createObjectURL(new Blob([$('prepText').value],{type:'text/plain;charset=utf-8'}))
  a.download='context.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 $('recSearch').oninput=display;$('recFilter').onchange=display
 window.refreshRecords=async()=>{
  data=await Tracker.load()
  records=Tracker.records(data)
  const pending=records.filter(r=>r.state?.includes('待核实')).length
  $('hint-records').textContent=records.length?'共 '+records.length+' 条 · '+(pending?pending+' 条待核实':'查看进度'):'查看进度，准备面试'
  crossIndex=Tracker.index(records)
  if(document.body.dataset.view==='records')display()
 }
 chrome.storage.onChanged.addListener((changes,area)=>{
  if(area!=='local')return
  if(changes.jobPlans)drawPlans()
  if(Object.keys(changes).some(k=>/^(sent:|mailInfo:|internBatch200|stage:)/.test(k)))refreshRecords()
 })
 drawPlans()
 deskReady.then(async()=>{await refreshRecords();render()})
})()
