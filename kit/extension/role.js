;(()=>{
 const board=location.pathname==='/index.html'
 const embedded=window.parent!==window
 const ui=document.createElement('div')
 ui.className='roleSwitch'
 ui.innerHTML='<button type="button" data-kind="intern">实习</button><button type="button" data-kind="full">全职</button><span></span>'
 document.querySelector('header').after(ui)
 if(embedded){ui.hidden=true;document.body.classList.add('embedded')}
 const current=()=>localStorage.getItem('bossInternMode')==='full'?'full':'intern'
 function draw(mode){
  globalThis.jobMode=mode
  const full=mode==='full'
  document.documentElement.dataset.kind=mode
  ui.querySelector('span').textContent=full?'校招 / 社招 · 排除实习与兼职':'仅实习岗位'
  for(const b of ui.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.kind===mode))
  const label=document.getElementById('roleLabel')
  if(label)label.textContent=full?'全职':'实习'
 }
 function change(next){
  if(next===globalThis.jobMode)return
  if(board&&(scanning||busy||ncRunning||document.getElementById('batchRun').disabled)){
   document.getElementById('bothNote').textContent='当前批次结束后再切换'
   return
  }
  draw(next)
  if(board){
   selected.clear();cursors.clear();fresh.clear();liveTitles.clear()
   $('newOnly').checked=false
   invalidateMail()
   render();statusText('已切换，待投勾选已清空。请重新查新。')
   $('bossFrame').contentWindow?.setBossMode?.(next)
  }
 }
 globalThis.setBossMode=change
 ui.onclick=async e=>{
  const next=e.target.dataset.kind
  if(!next||next===globalThis.jobMode)return
  if((await chrome.storage.session.get('baCityRun')).baCityRun?.active||board&&(scanning||busy||ncRunning||$('batchRun').disabled))return alert('请先结束正在运行的任务再切换')
  change(next)
  localStorage.setItem('bossInternMode',next)
 }
 window.addEventListener('storage',e=>{if(e.key==='bossInternMode')change(current())})
 draw(current())
 document.addEventListener('DOMContentLoaded',()=>{
  draw(globalThis.jobMode)
  if(!board){
   const row=document.getElementById('salaryMin').closest('.row')
   row.classList.add('internOnly');row.nextElementSibling.classList.add('internOnly')
   if(embedded)document.querySelector('header').hidden=true
   if(embedded)for(const id of ['desk','not-on-page-hint','scan','start-btn','stop-btn','pause','reset','exportReport','results'])document.getElementById(id)?.setAttribute('hidden','')
  }
 })
})()
