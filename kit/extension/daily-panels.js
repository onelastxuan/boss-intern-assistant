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
  panel.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><strong style="font-size:15px">'+name+' · 今日投递</strong><span style="display:inline-flex;align-items:center;gap:6px"><small style="color:#677385">北京时间 · 仅本插件</small><button type="button" class="bi-reset-quota" style="border:1px solid #cbd5e1;background:#f8fafc;color:#1d4ed8;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap">↻ 刷新额度</button></span></div><div style="display:grid;grid-template-columns:repeat(4,1fr);text-align:center;margin:10px 0;color:#616875">'+['已尝试','已确认','待核对','剩余额度'].map(t=>'<span>'+t+'<b style="display:block;font-size:23px;color:#182435;font-variant-numeric:tabular-nums">—</b></span>').join('')+'</div><progress max="100" value="0" style="display:block;width:100%;height:7px;accent-color:#0676e5" aria-label="'+name+'今日额度使用量"></progress><small style="display:block;margin-top:7px;color:#687383">每日上限 100 · 待核对含已占额度但未确认的尝试</small>'
  panel.querySelector('.bi-reset-quota').onclick=async()=>{
   if(!confirm('刷新「'+name+'」今日插件额度为 100？（已投去重记录会完整保留，不会重复投递同一岗位）'))return
   const date=new Date(Date.now()+28800000).toISOString().slice(0,10)
   const cur=(await chrome.storage.local.get('biReceipts')).biReceipts||{}
   const nextReceipts={...(cur.date===date?cur:{date}),date,[ch]:[]}
   await chrome.storage.local.set({['biQuota_'+ch]:{date,used:0},biReceipts:nextReceipts})
   refresh()
  }
  if(before)anchor.before(panel);else anchor.after(panel)
  views.push({ch,nums:panel.querySelectorAll('b'),bar:panel.querySelector('progress')})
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
  for(const {ch,nums,bar} of views){
   const confirmed=new Set(read('biReceipts')?.[ch]||[]).size
   const used=read('biQuota_'+ch)?.used??legacy
   const values=[used,confirmed,Math.max(0,used-confirmed),Math.max(0,100-used)]
   nums.forEach((n,i)=>n.textContent=values[i])
   bar.value=used
  }
 }
 chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&keys.some(k=>changes[k]))refresh()})
 refresh()
 function midnight(){setTimeout(()=>{refresh();midnight()},86400000-(Date.now()+28800000)%86400000+100)}
 midnight()
})()
