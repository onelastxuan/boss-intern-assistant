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
