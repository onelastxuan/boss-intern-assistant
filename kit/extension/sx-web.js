// Site web mode uses rendered job cards only, independent of merchant credentials.
function sxCards(){
 if(/操作过于频繁|操作频繁|访问频繁|访问过于频繁|请求过于频繁|安全验证|请完成验证|请先登录|扫码登录/.test(document.body.innerText||''))return {blocked:true}
 const out=[],seen=new Set()
 if(location.origin!=='https://www.shixiseng.com'||!location.pathname.startsWith('/interns'))return []
 for(const a of document.querySelectorAll('a[href*="/intern/inn_"]')){
  const url=new URL(a.href)
  if(location.search.includes('keyword=')&&document.querySelector('a[href*="pcm=pc_SearchList"]')&&url.searchParams.get('pcm')!=='pc_SearchList')continue
  if(url.origin!==location.origin||!/^\/intern\/inn_[\w-]+\/?$/.test(url.pathname)||seen.has(url.pathname)||!a.getClientRects().length)continue
  let card=a.parentElement
  for(let n=0;n<6&&card;n++,card=card.parentElement){
   if(new Set([...card.querySelectorAll('a[href*="/intern/inn_"]')].map(x=>x.pathname)).size!==1)break
   const text=card.innerText||'',lines=text.split('\n').map(t=>t.trim()).filter(Boolean)
   const pos=lines.findIndex(t=>/[|｜]/.test(t)&&/周|个月/.test(t))
   const company=[...card.querySelectorAll('a[href^="javascript:"]')].map(e=>e.innerText.trim()).find(Boolean)||card.querySelector('a[href*="/com/"],.company-name,.company_name,.company .name')?.innerText?.trim()||(pos>=0?lines[pos+1]:'')
   const title=(a.innerText||a.getAttribute('title')||'').split('\n')[0].trim()
   if(!company||!title||pos<0)continue
   if(/已下线|已投递|已过期|已截止/.test(text))break
   const city=lines[pos].split(/[|｜]/)[0].trim()
   const info=lines[pos+2]||''
   const stage=text.match(/已上市|不需要融资|[A-D]轮|天使轮|战略融资|未融资/)?.[0]||''
   const size=info.match(/\d+(?:[-~至–—]\d+)?人(?:以上|以下)?/)?.[0]||''
   out.push({id:'sx:'+url.pathname.split('/')[2],site:'实习僧',url:url.origin+url.pathname,title,company,city,stage,size,industry:info,jd:text.slice(0,1200)})
   seen.add(url.pathname);break
  }
 }
 if(!out.length&&(/推荐职位|暂无相关|换个关键词|没有找到/.test(document.body.innerText||'')||document.querySelector('.no-result,.empty,[class*="empty"],[class*="no-data"],img[src*="empty"]'))){
  return {empty:true}
 }
 return out
}
function sxSubmit(job,check,approved=null,token=""){
 const visible=e=>e.getClientRects().length&&!e.disabled&&getComputedStyle(e).visibility!=='hidden'
 if(location.origin+location.pathname!==job.url)return '页面变化，请核对'
 const text=document.body.innerText||''
 if(/操作过于频繁|操作频繁|访问频繁|访问过于频繁|请求过于频繁|今日投递已达上限|投递次数已达上限/.test(text))return '平台限流或额度已满'
 if(/安全验证|请先登录|扫码登录|请完成验证/.test(text))return '需要登录或验证'
 const buttons=[...document.querySelectorAll('.resume_apply,.deliver,.deliver-btn,button,a,[role="button"]')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('.recommend,.related,aside'))
 const applied=buttons.some(e=>/^(简历)?已投递$/.test(e.innerText.replace(/\s/g,''))&&!e.closest('a[href*="/intern/inn_"]'))
 if((check==='preview'||check===false)&&applied)return '历史已投'
 if(/已下线|已过期|已截止|已招满/.test(text))return '已下线'
 if(/投递失败|投递未成功|未投递成功/.test(text))return '投递失败'
 const norm=s=>s.replace(/\s/g,'')
 const company=document.querySelector('.com_intro .com-name')?.innerText
 const name=norm(job.title)
 const heading=norm(document.title).split('实习招聘-')[0]
 const masked=/[\uE000-\uF8FF]/
 if(check!==true&&job.blockWords?.some(w=>heading.toLowerCase().includes(norm(w).toLowerCase())))return '详情关键词不符'
 if(check!==true&&job.verifyWord&&!heading.toLowerCase().includes(norm(job.verifyWord).toLowerCase()))return '详情关键词不符'
 const titleOK=masked.test(name)?name.length===heading.length&&name.replace(/[\uE000-\uF8FF]/g,'').length>=2&&[...name].every((c,i)=>masked.test(c)||c===heading[i]):norm(text).includes(name)
 if(!(company?norm(company)===norm(job.company):norm(text).includes(norm(job.company)))||!titleOK)return '公司或岗位不匹配'
 if(applied||/(^|\n)\s*(简历)?投递成功[！!。]?\s*(\n|$)/.test(text))return '已投递'
 if(check==='receipt')return '等待回执'
 if(check===true&&globalThis.__biSxBatch?.token===token&&globalThis.__biSxBatch.clicked)return '等待回执'
 if(check===true&&/选择投递简历/.test(text)&&/确认投递/.test(text)){
  const targets=[...document.querySelectorAll('body *')].filter(e=>e.children.length===0&&e.textContent.trim()==='确认投递'&&visible(e))
  if(targets.length!==1)return '请在实习僧核对简历'
  const button=targets[0]
  let box=button.parentElement
  while(box&&box!==document.body&&!box.innerText.includes('选择投递简历'))box=box.parentElement
  const hasBlankInput=[...box.querySelectorAll('textarea,input[type=text]:not([readonly])')].some(el=>visible(el)&&!String(el.value||'').trim())
  if(!box||box===document.body||!['在线简历','到岗时间','实习时长','每周出勤'].every(t=>box.innerText.includes(t))||
     /请填写|必填|需补充|验证码|同意协议/.test(box.innerText)||
     button.closest('[disabled],[aria-disabled="true"],.disabled')||hasBlankInput)return '请在实习僧核对简历'
  const signature=()=>JSON.stringify([box,...box.querySelectorAll('*')].map(e=>{
   const css=getComputedStyle(e)
   return [e.tagName,e.className,e.getAttribute('aria-checked'),e.checked,e.value,e.getAttribute('src'),css.backgroundImage,css.backgroundPosition,css.color,css.backgroundColor,css.display,...[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim())]
  }))
  const key='__biSxBatch'
  const state=globalThis[key]?.token===token?globalThis[key]:(globalThis[key]={token})
  if(state.clicked)return '等待回执'
  const settings=signature()
  if(approved!==null&&approved!==settings)return '简历选项或出勤条件已变化，请核对'
  // Wait for the site to populate defaults before submitting once.
  if(state.snapshot!==settings){state.snapshot=settings;return '等待回执'}
  state.clicked=true
  button.click()
  return {grant:settings}

 }

 if(/选择简历|请选择简历|确认投递|上传简历|完善简历/.test(text))return '请在实习僧核对简历'
 if(check===true)return '等待回执'
 const primary=[...document.querySelectorAll('.btn_warp .resume_apply')].filter(e=>visible(e)&&norm(e.innerText||'')==='投个简历')
 const actions=primary.length?primary:[...document.querySelectorAll('button,a,[role="button"],.deliver,.deliver-btn')].filter(e=>visible(e)&&/^(投个简历|投递简历|立即投递)$/.test(norm(e.innerText||'')))
 if(actions.length!==1)return '未找到唯一投递按钮'
 if(check==='preview')return '可提交'
 actions[0].click();return '已点击'
}
;(()=>{
 const base='https://www.shixiseng.com/interns',note=$('sxNote'),box=$('sxResults')
 let shared=null,preparing=false
 // The popup can start a batch before the embedded BOSS frame has initialized.
 const sxNames=new Map(bossCities.map(([id,name])=>[String(id),name]))
 function cityFilter(input){
  const values=(Array.isArray(input)?input:[input]).flatMap(x=>String(x??'').split(/[,，、;；\s]+/)).filter(Boolean)
  const cities=[],unknown=[]
  for(const value of values){
   if(['全国','不限','100010000'].includes(value))return {cities:[],unknown:[]}
   const name=sxNames.get(value)||value
   if(/^\d+$/.test(name))unknown.push(value)
   else cities.push(name.replace(/市$/,''))
  }
  return {cities:[...new Set(cities.filter(Boolean))],unknown}
 }
 function sharedConfig(cfg){
  const parts=x=>(Array.isArray(x)?x:String(x||'').split(/[,，、;；\n]/)).map(t=>String(t).trim()).filter(Boolean)
  const nc=cfg?.quickCities?"":parts(val('ncRoles'))[0]||val('ncKeyword')
  const boss=parts(cfg?.query)[0]||parts(cfg?.keywords)[0]
  const word=nc||boss||val('sxWord')
  const {cities,unknown}=cityFilter(cfg?.quickCities||val('ncCity')||(parts(cfg?.cities).length?cfg.cities:val('sxCity')))
  const quality=val('ncQuality')||val('sxQuality')
  return {word,terms:cfg?.quickCities?parts(cfg.keywords):[],cities,unknown,quality,source:nc?'牛客':boss?'BOSS':'实习僧',deny:parts(cfg?.excludeKeywords),companies:parts(cfg?.excludeCompanies)}
 }
 function currentBoss(){
  const w=$('bossFrame').contentWindow
  try{return w?.readConfigFromForm?.()}catch{return null}
 }
 function hint(){
  const cfg=(reading||running||preparing)&&shared||sharedConfig(currentBoss())
  const label=cfg.word?cfg.source+' · '+cfg.word+' · '+(cfg.cities.join('、')||(cfg.unknown.length?'城市编号待核实':'全国'))+' · '+({select:'精选',balanced:'均衡',wide:'广投'}[cfg.quality]):'未找到可用搜索词'
  $('sxHint').textContent=picked.size?'仅投勾选岗位。':'一键投递 · '+label+' · 最多 50 岗，首岗起自动确认站内所选简历与出勤信息'
  $('joinSX').textContent=picked.size?'· 已选 '+picked.size:'· '+label
 }
 let reading=false,pages=0,rows=[],running=false,stop=false,eligible=[],revision=0
 const picked=new Set(),all=$('sxAll'),batch=$('sxBatch'),cancel=$('sxStop')
 function sync(){
  const n=picked.size
  all.disabled=reading||preparing||running||!eligible.length
  all.checked=n>0&&n===eligible.length
  all.indeterminate=n>0&&!all.checked
  batch.disabled=reading||running||preparing
  batch.textContent=n?'自动投递 '+Math.min(50,n)+' 岗'+(n>50?'（已选 '+n+'）':''):'一键筛选并投递（最多 50 岗）'
  cancel.disabled=!(reading||running||preparing);hint()
  for(const id of ['sxRead','sxWord','sxCity','sxQuality'])$(id).disabled=running||reading||preparing
  for(const input of box.querySelectorAll('input'))input.checked=picked.has(input.value)
 }
 all.onchange=()=>{picked.clear();if(all.checked)for(const j of eligible)picked.add(j.id);sync()}
 cancel.onclick=()=>{stop=true;cancel.disabled=true;note.textContent='正在停止，已提交的申请无法撤回。'}
 batch.onclick=async()=>{
  if(running||reading||preparing)return
  if(picked.size)return start(eligible.filter(j=>picked.has(j.id)).slice(0,50))
  if(globalThis.jobMode!=='intern'){note.textContent='请切换到实习模式';return}
  stop=false;preparing=true;sync()
  try{
   if(!await sxAccess())throw Error('未授权读取实习僧网页')
   await deskReady
   if(stop)return
   const plan=await window.sxJoint.prepare(true,true)
   if(!stop)await plan.run()
  }catch(e){note.textContent=e.message}
  finally{preparing=false;sync()}
 }
 async function submit(j,session){
  const key='sxWeb:'+j.id
  return navigator.locks.request(key,async()=>{
   if((await chrome.storage.local.get(key))[key]||done.has(j.id))return '本地已记录'
   const tab=await chrome.tabs.create({url:j.url,active:false})
   const run=async check=>(await bounded(chrome.scripting.executeScript({target:{tabId:tab.id},func:sxSubmit,args:[j,check,session.approved,session.token],injectImmediately:true}),check===false?'提交结果不明，请核实':'读取岗位详情'))[0]?.result
   let result='加载超时',woke=false
   const loadDeadline=Date.now()+10000
   for(let i=0;i<20&&Date.now()<loadDeadline;i++){
    await sleep(500)
    if(stop||globalThis.jobMode!=='intern')return '已停止'
    if((await chrome.tabs.get(tab.id)).status!=='complete'){
     if(i>=6&&!woke){woke=true;await chrome.tabs.update(tab.id,{active:true}).catch(()=>{})}
     continue
    }
    result=await run('preview')
    if(result==='历史已投'){result='已投递';break}
    if(['公司或岗位不匹配','未找到唯一投递按钮'].includes(result)&&i<8){
     if(i>=5&&!woke){woke=true;await chrome.tabs.update(tab.id,{active:true}).catch(()=>{})}
     continue
    }
    if(result!=='可提交')break
    if(stop||globalThis.jobMode!=='intern')return '已停止'
    const slot=await chrome.runtime.sendMessage({type:'BI_DAILY_SLOT',channel:'sx',detail:true}).catch(()=>null)
    if(slot==='limit')return '实习僧今日插件额度已用完'
    if(slot!==true)return '额度服务未响应，请重新加载扩展并重新打开工作台'
    await chrome.storage.local.set({[key]:'待核实'})
    if(stop||globalThis.jobMode!=='intern'){await chrome.storage.local.remove(key);return '已停止'}
    result=await run(false)
    if(result==='已点击'){
     const receiptDeadline=Date.now()+10000
     for(let k=0;k<20&&Date.now()<receiptDeadline;k++){
      await sleep(600)
      if(stop||globalThis.jobMode!=='intern'){result='已停止，请核实当前岗位';break}
      result=await run(true)
      if(result?.grant){session.approved=result.grant;result='等待回执';continue}
      if(result==='请在实习僧核对简历'||result==='公司或岗位不匹配'){
       // A closing dialog can briefly lack its submit control. Never click again.
       for(let n=0;n<12&&!stop;n++){
        await sleep(700)
        const receipt=await run('receipt')
        if(receipt==='历史已投'||receipt==='已投递'){result='已投递';break}
        if(/限流|验证|失败/.test(receipt)){result=receipt;break}
       }
       break
      }
      if(result!=='等待回执')break
     }
     if(result==='已投递')result='投递成功'
    }else if(result==='历史已投')result='已投递'
    else if(result&&result!=='已投递')await chrome.storage.local.remove(key)
    break
   }
   if(['投递成功','已投递'].includes(result)){
    await chrome.storage.local.set({[key]:'已投递'});await mark(j,true)
   }
   if(['投递成功','已投递','已下线','详情关键词不符','加载超时'].includes(result)){
    if((await chrome.tabs.get(tab.id).catch(()=>null))?.url===j.url)await chrome.tabs.remove(tab.id).catch(()=>{})
   }else if(/登录|验证|限流|额度/.test(result))await chrome.tabs.update(tab.id,{active:true}).catch(()=>{})
   return result==='等待回执'||!result?'待核实':result
  })
 }
 function label(j){
  const title=j.title.replace(/[\uE000-\uF8FF\uFFFD]+/g,'…')
  return title+(j.verifyWord?'（搜索词 '+j.verifyWord+'，待详情核对）':'')
 }
 async function start(list,joint=false){
  return navigator.locks.request('sx-submit-queue',{ifAvailable:true},lock=>{
   if(!lock){note.textContent='其他工作台正在投递实习僧，请勿重复启动。';return}
   return runQueue(list,joint)
  })
 }
 async function runQueue(list,joint){
  if(reading||running||!list.length)return
  if(globalThis.jobMode!=='intern'){note.textContent='请先切换至实习模式。';return}
  if(!joint&&!confirm(['将使用实习僧站内简历自动投递 '+list.length+' 岗，首岗自动确认当前站内所选简历和出勤信息，后续设置变化则留页并继续下一岗。每岗处理后随机等待 5–9 秒。「…」表示标题部分不可读。',...list.map(j=>j.company+' · '+label(j)+' · '+j.city)].join('\n')))return
  running=true;stop=false;sync()
  const session={token:crypto.randomUUID(),approved:null}
  let success=0,skip=0,msg='';const pending=[]
  try{
   await draw()
   for(const j of list){
    if(stop||globalThis.jobMode!=='intern'){msg='已停止';break}
    note.textContent='正在处理 '+(success+skip+pending.length+1)+' / '+list.length+' · '+j.company+' · '+label(j)
    const result=await submit(j,session).catch(e=>'页面中断 · '+e.message)
    if(result==='投递成功'){success++;await chrome.runtime.sendMessage({type:'BI_CONFIRMED',channel:'sx',id:String(j.id)}).catch(()=>{});window.biUsageConfirmed?.()}
    else if(['已投递','已下线','详情关键词不符','本地已记录'].includes(result))skip++
    else if(stop||/投递失败|已停止|验证|登录|额度|限流|频繁|权限|上限|扩展上下文|context invalidated/i.test(result)){msg='暂停 · '+j.company+' · '+result;break}
    else pending.push(j.company+' · '+label(j)+' · '+result)
    picked.delete(j.id)
    if(success+skip+pending.length<list.length){
     for(let left=5+Math.floor(Math.random()*5);left>0&&!stop;left--){
      note.textContent='新确认 '+success+' · 跳过 '+skip+' · 待核实 '+pending.length+' · '+left+' 秒后处理下一岗'
      await sleep(1000)
     }
    }
   }
  }catch(e){msg='页面中断，请核对实习僧投递记录 · '+e.message}
  finally{running=false;await draw();sync();note.textContent=(msg||'本批已完成')+' · 新确认 '+success+' · 跳过 '+skip+' · 待核实 '+pending.length+(pending.length?'\n'+pending.join('\n'):'')}
  return {success,stopped:stop||!!msg}
 }
 const sleep=ms=>new Promise(r=>setTimeout(r,ms))
 $('sxOpen').onclick=()=>chrome.tabs.create({url:base})
 async function draw(){
  const rev=++revision;batch.disabled=all.disabled=true
  const stored=await chrome.storage.local.get(rows.map(j=>'sxWeb:'+j.id))
  if(!running&&!reading&&rows.some(j=>stored['sxWeb:'+j.id]==='待核实')){
   const open=await chrome.tabs.query({url:'https://www.shixiseng.com/intern/inn_*'})
   for(const j of rows.filter(j=>stored['sxWeb:'+j.id]==='待核实')){
    const tab=open.find(t=>t.url===j.url&&!t.discarded)
    if(!tab)continue
    await navigator.locks.request('sxWeb:'+j.id,{ifAvailable:true},async lock=>{
     if(!lock)return
     const confirmed=(await bounded(chrome.scripting.executeScript({target:{tabId:tab.id},args:[j.url],func:url=>{
      if(location.href!==url)return false
      const lines=document.body.innerText.split(/\n/).map(s=>s.trim())
      return lines.includes('投递成功')&&lines.includes('已投递')&&!lines.includes('投递失败')
     }}),'补核回执',3000))[0]?.result
     if(!confirmed)return
     await mark(j,true)
     await chrome.storage.local.set({['sxWeb:'+j.id]:'已投递'})
     stored['sxWeb:'+j.id]='已投递'
     await chrome.runtime.sendMessage({type:'BI_CONFIRMED',channel:'sx',id:String(j.id)})
    }).catch(()=>{})
   }
  }
  if(rev!==revision)return
  const grade=j=>ncGrade(j)
  const {cities,unknown}=shared||cityFilter(val('sxCity'))
  const city=cities.join('、'),reasons={},word=(shared?.word||val('sxWord')).toLowerCase()
  const terms=shared?.terms?.length?shared.terms.map(w=>w.toLowerCase()):[word]
  const matchesTitle=j=>terms.some(w=>j.title.toLowerCase().includes(w))
  const allowed=ncSort(rows.filter(j=>{
   const cityOK=cities.length?cities.some(c=>String(j.city||'').includes(c)):!unknown.length
   const denied=shared&&(shared.companies.some(c=>j.company.toLowerCase().includes(c.toLowerCase()))||shared.deny.some(k=>j.title.toLowerCase().includes(k.toLowerCase())))
   const why=denied?'BOSS 排除词':!cityOK?'城市不符':!matchesTitle(j)&&!(j.searchWord&&terms.includes(j.searchWord)&&/[\uE000-\uF8FF]/.test(j.title))?'职位关键词不符':
    !ncPolicy.ok(j)?'投递偏好':!ncAllowed(grade(j).grade,shared?.quality||$('sxQuality').value)?'企业筛选':
    InternRules.manualDataReason(j.title,j.jd)?'需人工核对':excludedByBlacklist(j,values())?'黑名单':''
   if(why)reasons[why]=(reasons[why]||0)+1
   return !why
  }))
  eligible=allowed.filter(j=>!stored['sxWeb:'+j.id]&&!done.has(j.id))
  for(const id of picked)if(!eligible.some(j=>j.id===id))picked.delete(id)
  box.replaceChildren()
  note.textContent=['已读 '+pages+' 页','读取 '+rows.length+' 岗','符合 '+allowed.length+' 岗','可投 '+eligible.length+' 岗',...Object.entries(reasons).map(([k,n])=>k+' '+n)].join(' · ')
  if(unknown.length)note.textContent+='。无法识别城市编号 '+unknown.join('、')+'，请改用城市名。'
  else if(rows.length&&reasons['城市不符']===rows.length)note.textContent+='。没有匹配「'+city+'」的城市。'+(shared?'请检查牛客或 BOSS 城市设置。':'请检查城市输入框。')
  for(const j of allowed){
   j.blockWords=shared?.deny||[]
   j.verifyWord=!matchesTitle(j)?(j.searchWord||word):''
   const row=el('div',''),link=el('a',label(j)),flag=stored['sxWeb:'+j.id]
   link.href=j.url;link.target='_blank';link.rel='noopener'
   const send=el('button',flag||'核对并投递')
   send.disabled=!!flag||reading||running||done.has(j.id)
   send.onclick=()=>start([j])
   const select=document.createElement('input')
   select.type='checkbox';select.value=j.id;select.disabled=send.disabled
   select.setAttribute('aria-label','选择 '+j.company+' '+label(j))
   select.onchange=()=>{if(select.checked)picked.add(j.id);else picked.delete(j.id);sync()}
   row.append(select,link,el('small',[j.company,j.city,grade(j).grade,grade(j).reason].join(' · ')),send)
   box.append(row)
  }
  sync()
 }
 const filters=['sxWord','sxCity','sxQuality']
 for(const id of filters){
  const saved=localStorage.getItem('jointSX:'+id)
  if(saved!==null)$(id).value=saved
  $(id).oninput=()=>{shared=null;localStorage.setItem('jointSX:'+id,val(id));if(!reading)return draw()}
 }
 hint();deskReady.then(hint);$('bossFrame').addEventListener('load',hint);for(const id of ['ncKeyword','ncCity','ncQuality'])$(id).addEventListener('input',hint);$('slotType').addEventListener('change',hint);$('ncRoles').addEventListener('input',hint)
 const status=()=>{const text=note.textContent||'未启动';$('sxProgress').textContent='实习僧 · '+text;chrome.storage.local.set({sxLastProgress:{time:Date.now(),text:text.slice(0,350)}}).catch(()=>{})}
 new MutationObserver(status).observe(note,{childList:true,subtree:true,characterData:true})
 window.sxJoint={
  async prepare(auto,solo=false,popupCfg){
   if(reading||running||(!solo&&preparing))throw Error('实习僧正在运行')
   if(auto&&!solo&&(popupCfg?.quickCities||!picked.size)){
    if(!popupCfg)await $('bossFrame').contentWindow?.bossReady
    const cfg=popupCfg||currentBoss()||(await chrome.storage.local.get('ba_config')).ba_config
    const prefs=sharedConfig(cfg)
    const terms=[prefs.word,...(prefs.terms.length?prefs.terms:val('ncRoles').split(/[,，、;；\n]+/))].filter(Boolean)
    if(!terms.length)throw Error('请先填写搜索词')
    stop=false
    const snapshot=filters.map(val)
    return {list:[],labels:[],run:()=>runDiscoveryRounds('sx',terms,async (word,round,single,cursor)=>{
     shared={...prefs,word,single,cursor,terms:prefs.terms.length?prefs.terms:[word]}
     if(!await $('sxRead').onclick(true))throw Error(note.textContent)
     return {rows:eligible.slice(),more:cursor.more,reason:cursor.reason}
    },list=>start(list,true),()=>stop||stopJoint||filters.some((id,i)=>val(id)!==snapshot[i]))}
   }
   const manual=picked.size>0&&!(auto&&popupCfg?.quickCities)
   if(manual)stop=false
   if(!manual){
    if(!auto)throw Error('请勾选岗位或开启自动搜寻')
    const frame=$('bossFrame').contentWindow
    if(!popupCfg)await frame?.bossReady
    if((solo&&stop)||(!solo&&stopJoint))throw Error('已停止搜索')
    const cfg=popupCfg||currentBoss()||(await chrome.storage.local.get('ba_config')).ba_config
    shared=sharedConfig(cfg)
    hint()
    if((solo&&stop)||(!solo&&stopJoint))throw Error('已停止搜索')
    if(shared.unknown.length&&!shared.cities.length)throw Error('无法识别城市编号 '+shared.unknown.join('、')+'，请改用城市名')
    if(!shared.word)throw Error('未找到牛客或 BOSS 搜索词，未启动投递')
    if(!await $('sxRead').onclick(solo?'solo':true))throw Error(note.textContent)
   }
   await draw()
   const sxPool=popupCfg?[...(popupCfg.keywords||[]),...(popupCfg.query?[popupCfg.query]:[])].map(w=>String(w||'').trim().toLowerCase()).filter(Boolean):[]
   const maskedRe=/[\uE000-\uF8FF]/
   const list=eligible.filter(j=>(!manual||picked.has(j.id))&&(!popupCfg?.quickCities||((!popupCfg.quickCities.length||popupCfg.quickCities.some(c=>String(j.city||'').includes(c)))&&(!sxPool.length||sxPool.some(w=>j.title.toLowerCase().includes(w)||(!!j.verifyWord&&j.verifyWord.toLowerCase()===w)||(maskedRe.test(j.title)&&String(j.searchWord||'').toLowerCase()===w)))))).slice(0,50).map(j=>({...j}))
   if(!list.length)throw Error(note.textContent+' · '+(eligible.length?'所选条件未命中':'没有可投新岗'))
   const snapshot=filters.map(val)
   return {list,labels:list.map(j=>[j.company,label(j),j.city].join(' · ')),run:async()=>{
    if(stop||(!solo&&stopJoint))return
    if(filters.some((id,i)=>val(id)!==snapshot[i]))throw Error('实习僧筛选已改变，请重新启动')
    return start(list,true)
   }}
  },
  stop(){stop=true;if(running||reading||preparing)cancel.click()}
 }
 async function bounded(p,stage,ms=12000){
  let timer
  try{return await Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(stage+'超时，请刷新实习僧列表重试')),ms)})])}
  finally{clearTimeout(timer)}
 }
 async function sxAccess(){
  const perm={origins:['https://www.shixiseng.com/*']}
  note.textContent='正在检查实习僧网页权限…'
  return await bounded(chrome.permissions.contains(perm),'检查权限')||await bounded(chrome.permissions.request(perm),'等待授权',30000)
 }
 async function readPage(id,timeout=12000){
  const res=await bounded(chrome.scripting.executeScript({target:{tabId:id},func:sxCards,injectImmediately:true}),'读取列表',timeout)
  if(res[0]?.result?.blocked)throw Error('平台要求验证、登录或限制访问，已停止翻页')
  return res[0]?.result||[]
 }
 $('sxRead').onclick=async joint=>{
  if(running||reading)return
  const automatic=joint===true||joint==='solo'
  stop=false;if(!automatic)shared=null
  reading=true;revision++;picked.clear();pages=0;rows=[];eligible=[];box.replaceChildren();sync()
  $('sxRead').disabled=true
  let temp,expected,msg=''
  const query=(shared?.word||val('sxWord')).trim().toLowerCase()
  const same=(a,b)=>{
   if(!a||!b)return false
   const key=u=>{
    const x=new URL(u),p=x.searchParams
    return [x.origin,x.pathname.replace(/\/$/,''),p.get('page')||'1',p.get('type')||'intern',(p.get('keyword')||'').toLowerCase()].join('|')
   }
   return key(a)===key(b)
  }
  const add=cards=>{for(const j of cards)found.set(j.id,{...j,searchWord:query})}

  const deadline=joint===true?searchDeadline():null
  const cursor=joint===true?shared?.cursor:null
  if(cursor){cursor.more=false;cursor.reason=''}
  const found=new Map()
  try{
   if(!automatic&&!await sxAccess())throw Error('未授权读取实习僧网页')
   note.textContent='正在查找实习僧列表…'
   const sources=await bounded(chrome.tabs.query({url:base+'*'}),'查找列表')
   const tabs=sources.filter(t=>!query||!t.url||(new URL(t.url).searchParams.get('keyword')||'').toLowerCase()===query)
   const seen=new Set()
   const recent=cursor?[]:tabs.filter(t=>t.id!=null&&!t.discarded&&!t.frozen).sort((a,b)=>(b.lastAccessed||0)-(a.lastAccessed||0)).slice(0,5)
   note.textContent='正在读取 '+recent.length+' 个列表…'
   const results=await Promise.allSettled(recent.map(t=>readPage(t.id,4500)))
   for(const [i,r] of results.entries()){
    if(r.status==='rejected'){
     if(!r.reason.message.includes('读取列表超时'))throw r.reason
     continue
    }
    if(r.value.length){pages++;seen.add(recent[i].url);add(r.value)}
   }
   if(stop)return false
   const first=tabs.filter(t=>t.url&&new URL(t.url).pathname.replace(/\/$/,'')==='/interns').sort((a,b)=>(b.lastAccessed||0)-(a.lastAccessed||0))[0]
   if(query||first){
    // 只按用户填写的「站内搜索词」检索（支持逗号分隔多词），不把下方「职位包含任一词」当搜索词乱搜
    const queries=query?[...new Set(query.split(/[,，、;；\n]+/).map(w=>w.trim().toLowerCase()).filter(Boolean))].slice(0,4):['']
    for(let qi=0;qi<queries.length;qi++){
     const qWord=queries[qi]
     if(found.size>=320)break
     const maxP=cursor?5:qi===0?20:4
     const url=new URL(first?.url||base+'?type=intern');if(qWord)url.searchParams.set('keyword',qWord)
     let page=cursor?cursor.offset:qWord?0:(Number(url.searchParams.get('page'))||1)-(found.size?0:1)
     for(let n=0;n<maxP&&found.size<320;n++){
      if(stop||(joint===true&&stopJoint))throw Error('已停止搜索')
      url.searchParams.set('page',String(++page))
      if([...seen].some(v=>same(v,url.href)))continue
      note.textContent='已读取 '+found.size+' 岗，正在加载'+(qWord?'「'+qWord+'」':'')+'第 '+page+' 页…'
      if(found.size)await sleep(2500+Math.floor(Math.random()*2501))
      if(stop)throw Error('已停止搜索')
      if(!temp)temp=await chrome.tabs.create({url:url.href,active:false})
      else{
       const curTab=await chrome.tabs.get(temp.id).catch(()=>null)
       if(!curTab){temp=await chrome.tabs.create({url:url.href,active:false})}
       else{
        if(n>0&&!same(curTab.url,expected))break
        await chrome.tabs.update(temp.id,{url:url.href})
       }
      }
      expected=url.href
      let cards=[],wokeList=false
      for(let k=0;k<(deadline?64:24);k++){
       await sleep(500)
       if(stop)throw Error('已停止搜索')
       const t=await (deadline?deadline.wait(chrome.tabs.get(temp.id)):chrome.tabs.get(temp.id))
       if(t.status!=='complete'){
        if(k>=6&&!wokeList){wokeList=true;await chrome.tabs.update(temp.id,{active:true}).catch(()=>{})}
        continue
       }
       if(t.url&&!t.url.startsWith(base)&&t.url!=='about:blank')throw Error('页面已跳转，请检查登录或验证')
       if(!t.url||!t.url.startsWith(base))continue
       try{cards=await (deadline?deadline.wait(readPage(temp.id)):readPage(temp.id))}
       catch(e){if(deadline&&e.message.includes('读取列表超时'))continue;throw e}
       if(cards?.empty){cards=[];msg='本词已到末页';break}
       if(cards.length)break
       if(k>=6&&!wokeList){wokeList=true;await chrome.tabs.update(temp.id,{active:true}).catch(()=>{})}
      }
      if(!cards.length&&!msg)throw Error('列表加载超时，请检查登录及页面状态')
      if(cursor&&cards.length){
       const sig=cards.map(j=>j.id).sort().join('|')
       if(cursor.pages.has(sig)){msg='已遇到重复页';break}
       cursor.pages.add(sig);cursor.offset=page
      }
      const before=found.size
      for(const j of cards)found.set(j.id,{...j,searchWord:qWord||query})
      seen.add(url.href)
      if(before===found.size){msg=cards.length?'当前词后续页无新增岗位':'后续页面未读取到岗位，请检查末页或登录状态';break}
      pages++;deadline?.progress()
     }
    }
   }
   if(cursor){cursor.more=!msg&&pages>=5;cursor.reason=msg||(!cursor.more?'当前列表已结束':'')}
  }catch(e){msg=e.message;if(e.code==='BI_SEARCH_IDLE'){if(found.size)return true;throw e}return false}
  finally{
   if(temp)try{if(same((await chrome.tabs.get(temp.id)).url,expected))await chrome.tabs.remove(temp.id)}catch{}
   rows=[...found.values()];reading=false
   try{await draw()}catch(e){eligible=[];picked.clear();note.textContent='筛选异常 · '+e.message;throw e}finally{sync()}
   if(!rows.length)note.textContent='请打开实习僧职位列表，登录并搜索后再读取。'
   if(msg)note.textContent+=' · '+msg
   if(stop)note.textContent='已停止搜索'
  }
  return !stop
 }
})()
