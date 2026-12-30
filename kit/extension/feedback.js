const feedbackBox=document.querySelector('.qq-feedback')
feedbackBox.addEventListener('toggle',()=>{
 if(feedbackBox.open)feedbackBox.scrollIntoView({block:'nearest'})
})
feedbackBox.querySelector('button').onclick=async()=>{
 const status=feedbackBox.querySelector('[role=status]')
 try{
  await navigator.clipboard.writeText(feedbackBox.querySelector('span').textContent)
  status.textContent='群号已复制，请在 QQ 中搜索'
 }catch{status.textContent='请点击群号选中后手动复制'}
}
const copySetupButton=document.getElementById('copySetup')
copySetupButton.onclick=async()=>{
 const text=document.getElementById('setupText'),status=document.getElementById('setupResult')
 try{
  await navigator.clipboard.writeText(text.value)
  status.textContent='已复制，粘贴给 AI 即可'
 }catch{
  document.getElementById('setupDetails').open=true
  text.focus();text.select()
  status.textContent='已选中，请手动复制'
 }
}
