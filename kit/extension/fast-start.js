
const ncPrefs=(()=>{
 const defaults={ncPrefer:'',ncAvoid:'乐有家、樂有家、房产中介、房产经纪',ncRoles:'',ncReject:'房产销售、置业顾问、房产经纪、电话销售、保险销售、地推、外包、劳务派遣'}
 const norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s·_-]/g,'')
 const words=s=>s.split(/[,，、;；\n]+/).map(norm).filter(Boolean)
 const read=k=>{const v=localStorage.getItem('ncRules_'+k);return k==='ncPrefer'&&v==='京东、滴滴'?'':(v??defaults[k])}
 function policy(){
  const [prefer,avoid,roles,reject]=Object.keys(defaults).map(k=>words(read(k)))
  const has=(s,a)=>a.some(w=>s.includes(w))
  function rank(j){
   const co=norm(j.company)
   if(/外包|派遣|劳务|人力资源|猎头|代理商/.test(co))return prefer.length
   const i=prefer.findIndex(w=>w==='京东'?/京东(?!方)|^jd\.com/.test(co):w==='滴滴'?/滴滴|^didi(?:global|出行|$)/.test(co):co.includes(w))
   return i<0?prefer.length:i
  }
  return {avoid,reject,roles,priority:j=>rank(j)<prefer.length,sort:rows=>rows.sort((a,b)=>rank(a)-rank(b)),
   ok(j){
    const co=norm(j.company),title=norm(j.title)
    return !!co&&!!title&&!has(co,avoid)&&!has(title,avoid)&&!has(title,reject)&&(!roles.length||has(title,roles))
   }}
 }
 return {defaults,policy,read}
})()
;(()=>{
 const $=id=>document.getElementById(id),embedded=window.parent!==window
 if(!embedded)document.body.classList.add('popupDock')
 const start=$('cityRun'),pause=$('cityPause'),solo=start.onclick
 const status=s=>$('fastSummary').textContent=s
 function popupAlert(msg,focusEl){
  const text=String(msg||'操作未完成，请检查设置')
  status('⚠️ '+text)
  let box=document.getElementById('biErrorPopup')
  if(!box){
   box=document.createElement('div')
   box.id='biErrorPopup'
   box.setAttribute('role','alert')
   box.style.cssText='position:fixed;inset:12px 12px auto;z-index:9999;background:#fff1f0;border:1.5px solid #e5484d;color:#9f1219;border-radius:12px;padding:10px 12px;box-shadow:0 8px 24px rgba(180,35,24,.18);font:13px/1.5 system-ui;display:flex;align-items:flex-start;justify-content:space-between;gap:10px'
   box.innerHTML='<div style="display:flex;gap:7px;align-items:flex-start"><span style="font-size:15px;line-height:1.3">⚠️</span><span id="biErrorPopupText" style="font-weight:600;word-break:break-word"></span></div><button type="button" id="biErrorPopupClose" style="border:0;background:transparent;color:#9f1219;font-size:16px;line-height:1;cursor:pointer;padding:0 2px" aria-label="关闭提示">×</button>'
   document.body.append(box)
   box.querySelector('#biErrorPopupClose').onclick=()=>{box.hidden=true}
  }
  box.querySelector('#biErrorPopupText').textContent=text
  box.hidden=false
  clearTimeout(box._t)
  box._t=setTimeout(()=>{box.hidden=true},8000)
  if(focusEl){try{focusEl.scrollIntoView({behavior:'smooth',block:'center'});focusEl.focus()}catch{}}
 }
 const picker=$('channelPicker'),foreignBtn=$('foreignQuickRun'),resumeBtn=$('resumeCurrentPage')
 const picks={boss:$('pickBoss'),nc:$('pickNC'),sx:$('pickSX')}
 function getChannels(){
  if(embedded)return {boss:true,nc:false,sx:false,jobs:false}
  return {boss:!!picks.boss?.checked,nc:globalThis.jobMode!=="full"&&!!picks.nc?.checked,sx:globalThis.jobMode!=="full"&&!!picks.sx?.checked,jobs:false}
 }
 function syncButton(){
  if(embedded){
   if(picker)picker.hidden=true
   if(foreignBtn)foreignBtn.hidden=true
   if(resumeBtn)resumeBtn.hidden=true
   start.disabled=false
   start.textContent='开始 BOSS 自动投递'
   return
  }
  const ch=getChannels(),names=[]
  if(ch.boss)names.push('BOSS')
  if(ch.nc)names.push('牛客');if(ch.sx)names.push('实习僧')
  if(!names.length){
   start.disabled=true
   start.textContent='请选择平台'
  }else{
   start.disabled=false
   start.textContent='⚡ 一键投递'
  }
 }
 if(!embedded){
  const defaults={boss:true,nc:true,sx:true}
  for(const [k,el] of Object.entries(picks)){
   if(!el)continue
   const saved=localStorage.getItem('channelV4_'+k)??localStorage.getItem('pickChannelV3_'+k)
   el.checked=saved===null?defaults[k]:saved==='yes'
   window.addEventListener('storage',e=>{if(e.key==='channelV4_'+k){el.checked=e.newValue==='yes';syncButton()}})
   el.onchange=()=>{
    localStorage.setItem('channelV4_'+k,el.checked?'yes':'no')
    syncButton()
   }
  }
 }
 syncButton()
 new MutationObserver(syncButton).observe(document.documentElement,{attributes:true,attributeFilter:["data-kind"]})
 async function openBoardAndLaunch(cfg,ch,sxAllowed=true){
  if(ch.nc||ch.sx){
   const r=await chrome.runtime.sendMessage({type:'BI_START_SELECTED',channels:ch,cfg,cap:$('cityCap').value})
   if(!r?.ok)throw Error(r?.error||'后台未响应，请重新加载扩展')
   return
  }
  const base=chrome.runtime.getURL('index.html')
  const [contexts,current]=await Promise.all([chrome.runtime.getContexts?chrome.runtime.getContexts({contextTypes:['TAB']}):[],chrome.windows.getCurrent()])
  const boards=contexts.filter(c=>c.tabId>=0&&c.documentUrl?.split('#')[0]===base)
  const existing=boards.find(c=>c.windowId===current.id)
  const id=existing?.tabId??(await chrome.tabs.create({url:base+'#both',active:false})).id
  await chrome.storage.session.set({['launchAll:'+id]:{time:Date.now(),cfg,cap:$('cityCap').value,channels:ch,sxAllowed}})
 }
 if(foreignBtn)foreignBtn.onclick=async()=>{
  try{
   await ready
   const cfg=readConfigFromForm()
   await openBoardAndLaunch(cfg,{boss:false,nc:false,jobs:true})
   status('已启动外企实验性一键投递，请在工作台查看进度')
  }catch(e){status(e.message)}
 }
 if(resumeBtn)resumeBtn.onclick=async()=>{
  try{
   await ready
   const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
   const url=tab?.url||''
   if(url.startsWith('https://www.zhipin.com/')){
    const btn=$('start-btn')
    if(btn&&!btn.disabled){btn.click();status('已直接在当前 BOSS 页面继续投递');return}
    status('当前 BOSS 页面正在运行或未就绪，请稍候')
    return
   }
   if(url.startsWith('https://www.nowcoder.com/jobs/detail/')){
    const {ncAllowedIds=[]}=await chrome.storage.session.get('ncAllowedIds')
    if(!ncAllowedIds.includes('nc:'+new URL(url).pathname)){status('当前岗位不在筛选结果中，请先在牛客工作台刷新并核对');return}
    status('正在当前牛客页面执行自动投递…')
    const clickNC=(stage,policy)=>{
     const clean=s=>String(s||'').normalize('NFKC').replace(/\s/g,'')
     const shown=e=>{if(!e||e.disabled||e.getAttribute('aria-disabled')==='true')return false;const r=e.getClientRects();if(!r.length)return false;const st=getComputedStyle(e);return st.visibility!=='hidden'&&st.display!=='none'&&parseFloat(st.opacity||'1')>0.05}
     const all=q=>[...document.querySelectorAll(q)].filter(shown)
     const body=clean(document.body.innerText||'')
     const norm=s=>clean(s).toLowerCase().replace(/[·_-]/g,'')
     const title=norm(all('h1,[class*="job-title"],[class*="position-name"]')[0]?.innerText)
     if(policy.avoid.some(w=>norm(body).includes(w))||!title||policy.reject.some(w=>title.includes(w)))return '岗位被筛选或无法核对，请在牛客工作台查看'
     if(/安全验证|请完成验证|滑动验证|请先登录|登录后申请/.test(body))return '需人工验证或登录'
     const failRe=/未投递成功|未申请成功|投递失败|申请失败/
     if(!failRe.test(body)&&/(?:投递成功|申请成功|简历已投递|申请已完成|已投递[·•\-]?等待招聘方处理)/.test(body))return '已投递成功'
     if(stage==='check')return '等待回执'
     if(stage==='dialog'){
      const box=all('[role=dialog],.el-dialog,.ant-modal,.nc-dialog,.modal,[class*="dialog"],[class*="modal"]').find(e=>/选择投递简历/.test(clean(e.innerText)))
      if(!box)return '无弹窗'
      if(/意向城市/.test(box.innerText)){
       const city=globalThis.biChooseNCCity?globalThis.biChooseNCCity(box,policy.cities):'意向城市待核对'
       if(city)return city
      }
      const hits=[...box.querySelectorAll('button,a,[role=button],span,div')].filter(e=>shown(e)&&e.children.length<4&&/^(投递简历|确认投递|立即投递|确认申请|提交申请|确定投递)$/.test(clean(e.innerText)))
      const btns=hits.filter(e=>!hits.some(o=>o!==e&&e.contains(o)))
      if(btns.length){(btns[0].closest('button,[role=button]')||btns[0]).click();return '已点确认弹窗'}
      return '待手点弹窗'
     }
     const ctrls=all('button,a,[role=button],span,div').filter(e=>e.children.length<4)
     if(ctrls.some(e=>/^(已申请|已投递|申请成功|投递成功|继续沟通)$/.test(clean(e.innerText))))return '已投递成功'
     const hits=ctrls.filter(e=>/^(立即申请|投递简历|立即投递|一键投递|立即沟通)$/.test(clean(e.innerText))&&!e.closest('aside,[class*="recommend"],[class*="similar"]'))
     const btns=hits.filter(e=>!hits.some(o=>o!==e&&e.contains(o)))
     if(btns.length){(btns[0].closest('button,[role=button]')||btns[0]).click();return '已点投递'}
     return '未找到可投按钮'
    }
    await chrome.scripting.executeScript({target:{tabId:tab.id},files:['nc-city.js']})
    const cities=readConfigFromForm().cities.map(code=>cityIndex.get(String(code))?.[1]||cityIndex.get(code)?.[1]||String(code))
    const run=async st=>(await chrome.scripting.executeScript({target:{tabId:tab.id},func:clickNC,args:[st,JSON.parse(JSON.stringify({...ncPrefs.policy(),cities}))]}).catch(()=>null))?.[0]?.result
    const r1=await run('main')
    if(r1==='已点投递'){
     for(let i=0;i<8;i++){
      await new Promise(r=>setTimeout(r,450))
      const r2=await run('dialog')
      if(r2==='已点确认弹窗'||r2==='已投递成功'||r2==='需人工验证或登录')break
     }
     let finalState='已点击，请在页面核实'
     for(let i=0;i<14;i++){
      await new Promise(r=>setTimeout(r,500))
      const r3=await run('check')
      if(r3==='已投递成功'||r3==='需人工验证或登录'){finalState=r3;break}
     }
     status('当前牛客页：'+finalState)
    }else{
     status('当前牛客页：'+(r1||'请核对页面'))
    }
    return
   }
   status('请先切到 BOSS 搜索页或牛客职位详情页，再点「在当前页面继续投递」')
  }catch(e){status(e.message)}
 }
 function summary(){
  const c=readConfigFromForm()
  status([c.query?'✎ '+c.query:'点击填写求职方向',c.cities.length+' 个城市','整批最多 '+c.maxApplications+' 次'].join(' · '))
 }
 $('cityStop').textContent='停止 BOSS'
 let launching=false,loaded=false
 const ready=Promise.all([window.bossReady,window.cityReady])
 ready.then(()=>{loaded=true}).catch(e=>status(e.message))
 if(!embedded)chrome.storage.session.get('biLaunchStatus').then(({biLaunchStatus:r})=>{
  if(!r||Date.now()-r.time>120000||launching)return
  const msg=document.createElement('small')
  msg.textContent='上次一键投递 · '+(r.text==='等待工作台接收'&&Date.now()-r.time>30000?'工作台未响应，请重新打开扩展':r.text)
  start.parentElement.after(msg)
 })
 ready.then(summary)
 $('config-form').addEventListener('input',summary)
 new MutationObserver(summary).observe($('cityCards'),{childList:true})
 document.addEventListener('invalid',()=>{$('prefsFold').open=true},true)
 start.onclick=async()=>{
  if(launching)return
  launching=true;start.disabled=true;for(const el of Object.values(picks))el.disabled=true
  try{
   const ch=getChannels()
   if(ch.sx&&!await chrome.permissions.contains({origins:['https://www.shixiseng.com/*']})){
    try{await chrome.permissions.request({origins:['https://www.shixiseng.com/*']})}catch{}
   }
   if(!loaded)await ready
   if(!ch.boss&&!ch.nc&&!ch.sx&&!ch.jobs)throw Error('请至少勾选一个投递渠道')
   const cfg=readConfigFromForm()
   if(!cfg.query.trim()&&cfg.keywords.length){
    cfg.query=cfg.keywords[0]
    const qEl=$('query');if(qEl){qEl.value=cfg.query;qEl.dispatchEvent(new Event('input',{bubbles:true}))}
   }
   if((ch.boss||ch.sx)&&(!cfg.query.trim()||!cfg.keywords.length))throw Error('请填写搜索词和职位包含词')
   cfg.quickCities=cfg.cities.map(code=>cityIndex.get(String(code))?.[1]||cityIndex.get(code)?.[1]||String(code))
   if(ch.boss&&!ch.nc&&!ch.sx&&!ch.jobs){
    try{window.prepareCityRun()}catch(e){$('prefsFold').open=true;throw e}
    return solo()
   }
   status('正在连接工作台…')
   await openBoardAndLaunch(cfg,ch)
   status('请求已发送，请查看各平台进度')
  }catch(e){
   const msg=e?.message||String(e)
   popupAlert(msg,/搜索词|包含词/.test(msg)?$('query'):null)
  }
  finally{launching=false;for(const el of Object.values(picks))el.disabled=false;syncButton()}
 }
 async function update(q){
  start.hidden=!!q?.active
  pause.hidden=!q?.active||q.status!=='运行中'
  if(!pause.hidden){
   const r=await chrome.tabs.sendMessage(q.tab,{type:'BA_GET_STATE'}).catch(()=>null)
   pause.textContent=r?.paused?'继续 BOSS':'暂停 BOSS'
  }
 }
 chrome.storage.session.get('baCityRun').then(d=>update(d.baCityRun))
 chrome.storage.onChanged.addListener((d,a)=>{if(a==='session'&&d.baCityRun)update(d.baCityRun.newValue)})
 pause.onclick=async()=>{
  const {baCityRun:q}=await chrome.storage.session.get('baCityRun')
  if(q?.active&&q.status==='运行中'){
   const r=await chrome.tabs.sendMessage(q.tab,{type:'BA_PAUSE'}).catch(()=>null)
   if(r)pause.textContent=r.paused?'继续 BOSS':'暂停 BOSS'
   else status('无法暂停，请检查 BOSS 职位页')
  }
 }
})()

