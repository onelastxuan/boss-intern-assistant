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
  panel.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><strong style="font-size:15px">'+name+' · 今日投递</strong><span style="display:inline-flex;align-items:center;gap:6px"><small style="color:#677385">北京时间 · 仅本插件</small><button type="button" class="bi-reset-quota" style="border:1px solid #cbd5e1;background:#f8fafc;color:#1d4ed8;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap">↻ 重置本轮</button></span></div><div style="display:grid;grid-template-columns:repeat(4,1fr);text-align:center;margin:10px 0;color:#616875">'+['本轮尝试','本轮确认','本轮待核对','今日累计尝试'].map(t=>'<span>'+t+'<b style="display:block;font-size:23px;color:#182435;font-variant-numeric:tabular-nums">—</b></span>').join('')+'</div><progress max="'+(ch==='sx'?200:100)+'" value="0" style="display:block;width:100%;height:7px;accent-color:#0676e5" aria-label="'+name+'今日额度使用量"></progress><small style="display:block;margin-top:7px;color:#687383">'+(ch==='sx'?'平台总上限 200 次（账号反馈） · ':'')+'重置只清本轮显示，不恢复平台额度 · 插件上限 '+(ch==='sx'?200:100)+' · 仅统计本浏览器，平台用量以站内为准</small><div class="bi-stall-bar" hidden style="margin-top:8px;padding:7px 10px;border-radius:10px;background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;font-size:12px;display:none;align-items:center;justify-content:space-between;gap:8px"><span class="bi-stall-msg">搜索状态</span></div>'
  panel.querySelector('.bi-reset-quota').onclick=async()=>{
   const snapshot=panel.roundSnapshot
   if(!snapshot||!confirm('重置'+name+'本轮统计？今日累计、平台额度和去重记录均不变。'))return
   await chrome.storage.local.set({['biRound_'+ch]:snapshot})
   await refresh()
  }
  const stallBar=panel.querySelector('.bi-stall-bar')
  const stallMsg=panel.querySelector('.bi-stall-msg')
  if(before)anchor.before(panel);else anchor.after(panel)
  views.push({ch,nums:panel.querySelectorAll('b'),bar:panel.querySelector('progress'),stallBar,stallMsg,lastUsed:null,lastAt:Date.now()})
 }
 const bossDash=$('dashboard')
 let bossStall={bar:null,msg:null,lastUsed:null,lastAt:Date.now(),rem:120}
 let bossRunning=false
 function updateBoss(q){
  bossRunning=!!q?.active&&q.status==='运行中'
  bossStall.lastAt=Date.now()
  if(bossStall.bar)bossStall.bar.style.display='none'
 }
 if(bossDash){
  chrome.storage.session.get('baCityRun').then(d=>updateBoss(d.baCityRun))
  chrome.storage.onChanged.addListener((changes,area)=>{if(area==='session'&&changes.baCityRun)updateBoss(changes.baCityRun.newValue)})
  const bBar=document.createElement('div')
  bBar.style.cssText='margin-top:8px;padding:7px 10px;border-radius:10px;background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;font-size:12px;display:none;align-items:center;justify-content:space-between;gap:8px'
  bBar.innerHTML='<span class="bi-stall-msg">BOSS 状态</span>'
  bossDash.append(bBar)
  bossStall.bar=bBar;bossStall.msg=bBar.querySelector('.bi-stall-msg')
 }
 for(const ch of ['sx','nc']){
  if($('dashboard'))add(ch,$('dashboard'))
  else{add(ch,$(ch+'Note'),true);add(ch,$('bothNote'))}
 }
 const keys=['biRound_sx','biRound_nc','biQuota_sx','biQuota_nc','biReceipts','biDaily150','ba_daily','biLegacyOther']
 let revision=0
 async function refresh(){
  const id=++revision,data=await chrome.storage.local.get(keys)
  if(id!==revision)return
  const date=new Date(Date.now()+28800000).toISOString().slice(0,10)
  const read=k=>data[k]?.date===date?data[k]:null
  const legacy=read('biLegacyOther')?.used??Math.max(0,(read('biDaily150')?.used||0)-(read('ba_daily')?.attempts||0))
  const bossUsed=read('ba_daily')?.attempts||0
  bossStall.rem=Math.max(0,120-bossUsed)
  if(bossStall.lastUsed===null||bossUsed!==bossStall.lastUsed){
   bossStall.lastUsed=bossUsed;bossStall.lastAt=Date.now()
   if(bossStall.bar)bossStall.bar.style.display='none'
  }
  for(const v of views){
   const {ch,nums,bar,stallBar}=v
   const confirmed=new Set(read('biReceipts')?.[ch]||[]).size
   const used=read('biQuota_'+ch)?.used??legacy
   const base=read('biRound_'+ch)
   const attempts=Math.max(0,used-(base?.used||0))
   const successes=Math.max(0,confirmed-(base?.confirmed||0))
   bar.parentElement.roundSnapshot={date,used,confirmed}
   const values=[attempts,successes,Math.max(0,attempts-successes),used]
   nums.forEach((n,i)=>n.textContent=values[i])
   bar.max=ch==='sx'?200:100;bar.value=used
   v.rem=Math.max(0,bar.max-used)
   if(v.lastUsed===null||used!==v.lastUsed){
    v.lastUsed=used;v.lastAt=Date.now()
    if(stallBar){stallBar.hidden=true;stallBar.style.display='none'}
   }
  }
 }
 setInterval(()=>{
  const now=Date.now()
  if(bossRunning&&bossStall.bar&&bossStall.rem>0&&now-bossStall.lastAt>=90000){
   const sec=Math.floor((now-bossStall.lastAt)/1000)
   bossStall.msg.textContent='⚠️ BOSS 已 '+sec+' 秒无新增长，可能当前词已扫完或卡住'
   bossStall.bar.style.display='flex'
  }
  for(const v of views){
   const note=$(v.ch+'Note')
   const text=note?.textContent||''
   if(v.lastNote!==text){v.lastNote=text;v.lastAt=now}
   const active=note?.dataset.jointRunning==='1'&&!stopJoint&&v.rem>0
   const stalled=active&&now-v.lastAt>=90000
   v.stallBar.hidden=!stalled
   v.stallBar.style.display=stalled?'flex':'none'
   if(stalled){
    v.stallMsg.textContent=(note.dataset.round||'当前任务')+' · '+Math.floor((now-v.lastAt)/1000)+' 秒未收到进度，请检查平台页面'
   }
  }
 },2000)
 chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&keys.some(k=>changes[k]))refresh()})
 refresh()
 function midnight(){setTimeout(()=>{refresh();midnight()},86400000-(Date.now()+28800000)%86400000+100)}
 midnight()
})()
