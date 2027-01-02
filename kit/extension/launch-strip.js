;(()=>{
 if(window.top!==window)return
 const by=id=>document.getElementById(id)
 const popup=!!by('cityRun')
 const channels=['Boss','NC','SX'].map((id,i)=>({source:by((popup?'pick':'with')+id),name:['BOSS','牛客','实习僧'][i]}))
 if(channels.some(c=>!c.source))return
 const bars=[]
 const draw=()=>{
  const full=globalThis.jobMode==='full'
  for(const {bar,start,labels} of bars){
   bar.hidden=start.hidden
   const selected=[]
   labels.forEach(({label,input},i)=>{
    const {source,name}=channels[i]
    label.hidden=full&&i!==0
    input.checked=source.checked
    input.disabled=source.disabled
    if(!label.hidden&&input.checked)selected.push(name)
   })
   start.title=selected.length?'启动投递 · '+selected.join('、'):'请至少选一个平台'
   start.setAttribute('aria-label',start.title)
  }
 }
 const observer=new MutationObserver(draw)
 for(const id of popup?['cityRun']:['runBoth','homeLaunchAll','heroQuickLaunch']){
  const start=by(id)
  if(!start)continue
  const bar=document.createElement('div')
  bar.className='bi-launch-strip'
  const group=document.createElement('div')
  group.className='bi-switches'
  group.setAttribute('role','group')
  group.setAttribute('aria-label','本次投递平台，可多选')
  const labels=channels.map(({source,name})=>{
   const label=document.createElement('label'),input=document.createElement('input'),span=document.createElement('span')
   input.type='checkbox';input.setAttribute('aria-label',name)
   span.textContent=name
   label.append(input,span);group.append(label)
   input.onchange=()=>{
    if(!source.disabled&&source.checked!==input.checked)source.click()
    draw()
   }
   return {label,input}
  })
  start.before(bar);bar.append(group,start)
  bars.push({bar,start,labels})
  observer.observe(start,{childList:true,attributes:true,attributeFilter:['hidden','disabled']})
 }
 for(const {source} of channels){
  source.addEventListener('change',draw)
  observer.observe(source,{attributes:true,attributeFilter:['disabled']})
 }
 observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-kind']})
 window.addEventListener('storage',draw)
 draw()
})()
