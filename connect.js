'use strict'
;(()=>{
 let autoSearch=false
 const status=$('biStatus'),button=$('biReview')
 const channels=()=>Array.from(document.querySelectorAll('#biPanel input:checked'),el=>el.value)
 function update(){
  const {level,cities,allow,deny,prefer}=cfg
  button.dataset.filters=JSON.stringify({mode,level,cities,allow:allow||$('biQuery').value.trim(),deny,prefer,autoSearch,query:$('biQuery').value.trim()||terms(allow)[0]||'',channels:channels()})
  button.hidden=!button.dataset.ready;$('installEdge').hidden=!!button.dataset.ready;button.disabled=!channels().length||!button.dataset.ready
 }
 document.addEventListener('bi178:ready',e=>{
  const [a,b,c]=JSON.parse(e.detail).split('.').map(Number)
  autoSearch=a>1||a===1&&(b>7||b===7&&c>=9)
  $('searchRow').hidden=!autoSearch;button.textContent=autoSearch?'打开平台并搜岗筛选 →':'同步筛选并核对岗位 →'
  $('biVersion').textContent='已连接 · '+JSON.parse(e.detail)
  status.textContent='可以同步筛选。实际投递前请在插件核对清单并授权。';button.dataset.ready='1';update()
 })
 document.addEventListener('bi178:state',e=>status.textContent=JSON.parse(e.detail))
 document.addEventListener('click',e=>{if(e.target===button){update();status.textContent='正在打开工作台…'}},true)
 $('biPanel').onchange=update
 $('biCheck').onclick=()=>{status.textContent='在 Edge 商店确认添加后刷新本页。旧版可先打开插件独立使用。';button.dataset.ready='';$('biVersion').textContent='未连接 · 需 Edge 插件 1.7.8 或以上';update();document.dispatchEvent(new Event('bi178:ping'))}
 $('biCheck').click()
})()
