'use strict'
;(()=>{
 const status=$('biStatus'),button=$('biReview')
 const channels=()=>Array.from(document.querySelectorAll('#biPanel input:checked'),el=>el.value)
 function update(){
  const {level,cities,allow,deny,prefer}=cfg
  button.dataset.filters=JSON.stringify({mode,level,cities,allow,deny,prefer,channels:channels()})
  button.disabled=!channels().length||!button.dataset.ready
 }
 document.addEventListener('bi178:ready',e=>{
  $('biVersion').textContent='已连接 · '+JSON.parse(e.detail)
  button.dataset.ready='1';update()
 })
 document.addEventListener('bi178:state',e=>status.textContent=JSON.parse(e.detail))
 document.addEventListener('click',e=>{if(e.target===button){update();status.textContent='正在打开工作台…'}},true)
 $('biPanel').onchange=update
 $('biCheck').onclick=()=>{button.dataset.ready='';$('biVersion').textContent='未连接 · 需 Edge 插件 1.7.8 或以上';update();document.dispatchEvent(new Event('bi178:ping'))}
 $('biCheck').click()
})()
