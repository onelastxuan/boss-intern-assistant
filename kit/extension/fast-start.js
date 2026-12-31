;(()=>{
 const $=id=>document.getElementById(id),embedded=window.parent!==window
 const start=$('cityRun'),pause=$('cityPause'),solo=start.onclick
 const status=s=>$('fastSummary').textContent=s
 const picker=$('channelPicker'),foreignBtn=$('foreignQuickRun'),resumeBtn=$('resumeCurrentPage')
 const picks={boss:$('pickBoss'),nc:$('pickNC')}
 function getChannels(){
  if(embedded)return {boss:true,nc:false,jobs:false}
  return {boss:!!picks.boss?.checked,nc:!!picks.nc?.checked,jobs:false}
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
  if(ch.nc)names.push('牛客')
  if(!names.length){
   start.disabled=true
   start.textContent='请至少选择 BOSS 或牛客'
  }else{
   start.disabled=false
   start.textContent=names.length===1&&ch.boss?'⚡ 开始 BOSS 自动投递':'⚡ 一键'+(names.length>1?'同时':'')+'投递（'+names.join('+')+'）'
  }
 }
 if(!embedded){
  const defaults={boss:true,nc:false}
  for(const [k,el] of Object.entries(picks)){
   if(!el)continue
   const saved=localStorage.getItem('pickChannelV3_'+k)
   el.checked=saved===null?defaults[k]:saved==='yes'
   el.onchange=()=>{
    localStorage.setItem('pickChannelV3_'+k,el.checked?'yes':'no')
    syncButton()
   }
  }
 }
 syncButton()
 async function openBoardAndLaunch(cfg,ch){
  const base=chrome.runtime.getURL('index.html')
  const contexts=chrome.runtime.getContexts?await chrome.runtime.getContexts({contextTypes:['TAB']}):[]
  const boards=contexts.filter(c=>c.tabId>=0&&c.documentUrl?.split('#')[0]===base)
  const current=await chrome.windows.getCurrent()
  const existing=boards.find(c=>c.windowId===current.id)
  const id=existing?.tabId??(await chrome.tabs.create({url:base+'#both',active:false})).id
  await chrome.storage.session.set({['launchAll:'+id]:{time:Date.now(),cfg,cap:$('cityCap').value,channels:ch}})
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
    status('正在当前牛客页面执行自动投递…')
    const clickNC=stage=>{
     const clean=s=>String(s||'').normalize('NFKC').replace(/\s/g,'')
     const shown=e=>{if(!e||e.disabled||e.getAttribute('aria-disabled')==='true')return false;const r=e.getClientRects();if(!r.length)return false;const st=getComputedStyle(e);return st.visibility!=='hidden'&&st.display!=='none'&&parseFloat(st.opacity||'1')>0.05}
     const all=q=>[...document.querySelectorAll(q)].filter(shown)
     const body=clean(document.body.innerText||'')
     if(/安全验证|请完成验证|滑动验证|请先登录|登录后申请/.test(body))return '需人工验证或登录'
     const failRe=/未投递成功|未申请成功|投递失败|申请失败/
     if(!failRe.test(body)&&/(?:投递成功|申请成功|简历已投递|申请已完成|已投递[·•\-]?等待招聘方处理)/.test(body))return '已投递成功'
     if(stage==='check')return '等待回执'
     if(stage==='dialog'){
      const box=all('[role=dialog],.el-dialog,.ant-modal,.nc-dialog,.modal,[class*="dialog"],[class*="modal"]').find(e=>/选择投递简历/.test(clean(e.innerText)))
      if(!box)return '无弹窗'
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
    const run=async st=>(await chrome.scripting.executeScript({target:{tabId:tab.id},func:clickNC,args:[st]}).catch(()=>null))?.[0]?.result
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
  status([c.query||c.keywords[0]||'未设关键词',c.cities.length+' 个城市','整批最多 '+c.maxApplications+' 次'].join(' · '))
 }
 $('cityStop').textContent='停止 BOSS'
 const ready=Promise.all([window.bossReady,window.cityReady])
 ready.then(summary)
 $('config-form').addEventListener('input',summary)
 new MutationObserver(summary).observe($('cityCards'),{childList:true})
 document.addEventListener('invalid',()=>{$('prefsFold').open=true},true)
 start.onclick=async()=>{
  try{
   await ready
   const ch=getChannels()
   if(!ch.boss&&!ch.nc&&!ch.jobs)throw Error('请至少勾选一个投递渠道')
   const cfg=readConfigFromForm()
   if(ch.boss&&!ch.nc&&!ch.jobs){
    try{window.prepareCityRun()}catch(e){$('prefsFold').open=true;throw e}
    return solo()
   }
   await openBoardAndLaunch(cfg,ch)
   status('已启动所选渠道，请在工作台查看进度')
  }catch(e){status(e.message)}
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
