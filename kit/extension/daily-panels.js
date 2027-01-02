;(()=>{
 if(window.parent!==window)return
 const $=id=>document.getElementById(id)
 const views=[]
 function add(ch,anchor,before=false){
  if(!anchor)return
  const panel=document.createElement('section')
  const name=ch==='sx'?'实习僧':'牛客'
  panel.dataset.channel=ch
  panel.style.cssText='background:#fff;border:1px solid #e6ebf2;border-radius:16px;padding:14px 16px;margin:10px 0;box-sizing:border-box;width:100%;color:#182435;font:13px/1.5 system-ui'
  panel.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><strong style="font-size:15px">'+name+' · 今日投递</strong><span style="display:inline-flex;align-items:center;gap:6px"><small style="color:#677385">北京时间 · 仅本插件</small><button type="button" class="bi-reset-quota" style="border:1px solid #cbd5e1;background:#f8fafc;color:#1d4ed8;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap">↻ 刷新额度</button></span></div><div style="display:grid;grid-template-columns:repeat(4,1fr);text-align:center;margin:10px 0;color:#616875">'+['已尝试','已确认','待核对','剩余额度'].map(t=>'<span>'+t+'<b style="display:block;font-size:23px;color:#182435;font-variant-numeric:tabular-nums">—</b></span>').join('')+'</div><progress max="100" value="0" style="display:block;width:100%;height:7px;accent-color:#0676e5" aria-label="'+name+'今日额度使用量"></progress><small style="display:block;margin-top:7px;color:#687383">每日上限 100 · 待核对含已占额度但未确认的尝试</small><div class="bi-stall-bar" hidden style="margin-top:8px;padding:7px 10px;border-radius:10px;background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;font-size:12px;display:none;align-items:center;justify-content:space-between;gap:8px"><span class="bi-stall-msg">⚠️ 已 20 秒无新增长，可能当前词已扫完或卡住</span><button type="button" class="bi-rotate-go" style="border:0;background:#ea580c;color:#fff;border-radius:8px;padding:4px 10px;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap">⚡ 换简词续投</button></div>'
  panel.querySelector('.bi-reset-quota').onclick=async()=>{
   if(!confirm('刷新「'+name+'」今日插件额度为 100？（已投去重记录会完整保留，不会重复投递同一岗位）'))return
   const date=new Date(Date.now()+28800000).toISOString().slice(0,10)
   const cur=(await chrome.storage.local.get('biReceipts')).biReceipts||{}
   const nextReceipts={...(cur.date===date?cur:{date}),date,[ch]:[]}
   await chrome.storage.local.set({['biQuota_'+ch]:{date,used:0},biReceipts:nextReceipts})
   refresh()
  }
  const stallBar=panel.querySelector('.bi-stall-bar')
  const stallMsg=panel.querySelector('.bi-stall-msg')
  panel.querySelector('.bi-rotate-go').onclick=()=>rotateAndRestart(ch,stallBar)
  if(before)anchor.before(panel);else anchor.after(panel)
  views.push({ch,nums:panel.querySelectorAll('b'),bar:panel.querySelector('progress'),stallBar,stallMsg,lastUsed:null,lastAt:Date.now()})
 }
 const shortPool=['大模型','AI','算法','数据分析','Python','数据开发','产品','后端','前端','运营','商业分析','测试']
 let poolIdx=Number(localStorage.getItem('biRotatePoolIdx')||0)
 async function rotateAndRestart(ch,bar){
  const qEl=$('query')
  let picked=shortPool[poolIdx%shortPool.length]
  if(qEl){
   const cur=String(qEl.value||'').trim().toLowerCase()
   for(let i=0;i<shortPool.length;i++){
    const cand=shortPool[(poolIdx+i)%shortPool.length]
    if(cand.toLowerCase()!==cur){picked=cand;poolIdx=(poolIdx+i+1)%shortPool.length;break}
   }
   localStorage.setItem('biRotatePoolIdx',String(poolIdx))
   qEl.value=picked
   qEl.dispatchEvent(new Event('input',{bubbles:true}))
   qEl.dispatchEvent(new Event('change',{bubbles:true}))
  }
  if(bar){
   const msg=bar.querySelector('.bi-stall-msg')
   if(msg)msg.textContent='⚡ 已换简词「'+picked+'」，正在重新启动投递…'
  }
  for(const v of views)if(v.ch===ch)v.lastAt=Date.now()
  // 若旧队列仍占着锁导致主按钮 disabled，先点停止释放再重启
  const goBtn=$('cityRun')||$('runBoth')||$('start-btn')
  if(goBtn&&goBtn.disabled){
   const stopBtn=$('cityStop')||$('stopBoth')
   if(stopBtn&&!stopBtn.hidden&&!stopBtn.disabled){
    stopBtn.click()
    await new Promise(r=>setTimeout(r,500))
   }
  }
  const targetBtn=$('cityRun')||$('runBoth')||$('start-btn')
  if(targetBtn&&!targetBtn.disabled){
   targetBtn.click()
   setTimeout(()=>{if(bar){bar.hidden=true;bar.style.display='none'}},1500)
  }
 }
 const bossDash=$('dashboard')
 let bossStall={bar:null,msg:null,lastUsed:null,lastAt:Date.now(),rem:150}
 if(bossDash){
  const bBar=document.createElement('div')
  bBar.style.cssText='margin-top:8px;padding:7px 10px;border-radius:10px;background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;font-size:12px;display:none;align-items:center;justify-content:space-between;gap:8px'
  bBar.innerHTML='<span class="bi-stall-msg">⚠️ BOSS 已 20 秒无新增长，可能当前词已扫完或卡住</span><button type="button" class="bi-rotate-go" style="border:0;background:#ea580c;color:#fff;border-radius:8px;padding:4px 10px;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap">⚡ 换简词续投</button>'
  bBar.querySelector('.bi-rotate-go').onclick=()=>{bossStall.lastAt=Date.now();rotateAndRestart('boss',bBar)}
  bossDash.append(bBar)
  bossStall.bar=bBar;bossStall.msg=bBar.querySelector('.bi-stall-msg')
 }
 for(const ch of ['sx','nc']){
  if($('dashboard'))add(ch,$('dashboard'))
  else{add(ch,$(ch+'Note'),true);add(ch,$('bothNote'))}
 }
 const keys=['biQuota_sx','biQuota_nc','biReceipts','biDaily150','ba_daily','biLegacyOther']
 let revision=0
 async function refresh(){
  const id=++revision,data=await chrome.storage.local.get(keys)
  if(id!==revision)return
  const date=new Date(Date.now()+28800000).toISOString().slice(0,10)
  const read=k=>data[k]?.date===date?data[k]:null
  const legacy=read('biLegacyOther')?.used??Math.max(0,(read('biDaily150')?.used||0)-(read('ba_daily')?.attempts||0))
  const bossUsed=read('ba_daily')?.attempts||0
  bossStall.rem=Math.max(0,150-bossUsed)
  if(bossStall.lastUsed===null||bossUsed!==bossStall.lastUsed){
   bossStall.lastUsed=bossUsed;bossStall.lastAt=Date.now()
   if(bossStall.bar)bossStall.bar.style.display='none'
  }
  for(const v of views){
   const {ch,nums,bar,stallBar}=v
   const confirmed=new Set(read('biReceipts')?.[ch]||[]).size
   const used=read('biQuota_'+ch)?.used??legacy
   const values=[used,confirmed,Math.max(0,used-confirmed),Math.max(0,100-used)]
   nums.forEach((n,i)=>n.textContent=values[i])
   bar.value=used
   v.rem=values[3]
   if(v.lastUsed===null||used!==v.lastUsed){
    v.lastUsed=used;v.lastAt=Date.now()
    if(stallBar){stallBar.hidden=true;stallBar.style.display='none'}
   }
  }
 }
 setInterval(()=>{
  const now=Date.now()
  if(bossStall.bar&&bossStall.lastUsed>0&&bossStall.rem>0&&now-bossStall.lastAt>=20000){
   const sec=Math.floor((now-bossStall.lastAt)/1000)
   bossStall.msg.textContent='⚠️ BOSS 已 '+sec+' 秒无新增长，可能当前词已扫完或卡住'
   bossStall.bar.style.display='flex'
  }
  for(const v of views){
   if(v.stallBar&&v.lastUsed>0&&v.rem>0&&now-v.lastAt>=20000){
    const sec=Math.floor((now-v.lastAt)/1000)
    v.stallMsg.textContent='⚠️ '+(v.ch==='sx'?'实习僧':'牛客')+'已 '+sec+' 秒无新增长，可能当前词已扫完或卡住'
    v.stallBar.hidden=false;v.stallBar.style.display='flex'
   }
  }
 },2000)
 chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&keys.some(k=>changes[k]))refresh()})
 refresh()
 function midnight(){setTimeout(()=>{refresh();midnight()},86400000-(Date.now()+28800000)%86400000+100)}
 midnight()
})()
