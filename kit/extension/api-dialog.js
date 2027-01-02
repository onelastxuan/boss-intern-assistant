// Register before channel initialization, independently of scan controls.
;(()=>{
 const byId=id=>document.getElementById(id)
 const dialog=byId('ncDialog'),config=byId('sharedConfig'),home=byId('apiBlock').querySelector('summary')
 function open(){
  if(dialog.open)return
  dialog.querySelector('section').append(config)
  try{
   dialog.showModal()
   byId('chooseApi').focus()
  }catch{
   home.after(config)
   location.hash='settings'
   requestAnimationFrame(()=>{
    byId('apiBlock').open=true
    byId('apiBlock').scrollIntoView({block:'center'})
    byId('setupResult').textContent='请在「简历与设置」中的「全局 AI 服务」配置接口。'
   })
  }
 }
 byId('quickApi').onclick=open
 byId('ncSetup').onclick=open
 byId('ncClose').onclick=()=>dialog.close()
 dialog.onclose=()=>{if(!dialog.open)home.after(config)}
})()
