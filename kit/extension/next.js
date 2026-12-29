;(async()=>{
 let j=await chrome.runtime.sendMessage({kind:'entry'})
 if(!j)return
 if(j.automatic&&location.pathname===j.path){
  if(!await chrome.runtime.sendMessage({kind:'claimAutomatic'}))return
 }
 if(j.cv&&location.hostname==='job-boards.greenhouse.io'&&location.pathname===j.path+'/confirmation'){
  for(let n=0;n<20;n++){
   if(/thank you for applying|application (?:has been |was )?(?:received|submitted)|thank you for your application/i.test(document.body.innerText)){
    await chrome.runtime.sendMessage({kind:'receipt',boardId:j.boardId}).catch(()=>{});break
   }
   await new Promise(r=>setTimeout(r,500))
  }
  return
 }
 if(j.cv&&location.hostname==='jobs.lever.co'&&location.pathname!==j.path){
  const result=[...document.querySelectorAll('h1,h2,h3')].find(h=>leverState(h.innerText)==='confirmed')
  if(!result)return
  await chrome.runtime.sendMessage({kind:'receipt',boardId:j.boardId})
  return
 }
 const host=document.createElement('div')
 const root=host.attachShadow({mode:'closed'})
 const pane=document.createElement('aside')
 pane.style.cssText='position:fixed;right:14px;bottom:12px;padding:12px;background:#112f39;color:white;z-index:2147483646;border-radius:12px;max-width:350px;box-shadow:0 3px 20px #0002;font:13px/1.6 sans-serif'
 const title=document.createElement('div')
 title.textContent=[j.company,j.title].join(' · ')
 pane.append(title)
 function button(text,fn){
  const b=document.createElement('button');b.textContent=text;b.style.cssText='border:0;border-radius:5px;margin:6px 6px 0 0;padding:7px;background:white;color:#125b55;cursor:pointer'
  b.onclick=fn;pane.append(b);return b
 }
 async function next(completed){
  pane.replaceChildren('处理中…')
  const msg=await chrome.runtime.sendMessage({kind:'next',boardId:j.boardId,completed}).catch(()=>null)
  pane.textContent=msg||'请回到助手继续'
  setTimeout(()=>host.remove(),3500)
 }
 const note=document.createElement('div')
 note.textContent='请先在官网提交，下方按钮只记录进度。';pane.append(note)
 const hint=document.createElement('div')
 hint.setAttribute('role','status')
 pane.append(hint)
 const refreshHint=()=>{
  if(!host.isConnected)return
  const value=applicationHint(document.body.innerText)
  if(hint.textContent!==value)hint.textContent=value
 }
 const hintTimer=setInterval(()=>host.isConnected?refreshHint():clearInterval(hintTimer),2000)
 const finish=button('已投，下一条',()=>next(true))
 if(j.cv&&location.hostname==='jobs.lever.co'){
  finish.disabled=true;finish.textContent='等待申请回执'
  const check=setInterval(()=>{
   if(!host.isConnected)return clearInterval(check)
   if([...document.querySelectorAll('h1,h2,h3')].some(h=>leverState(h.innerText)==='confirmed')){
    clearInterval(check);finish.disabled=false;finish.textContent='已投，下一条'
    chrome.runtime.sendMessage({kind:'receipt',boardId:j.boardId}).catch(()=>{})
   }
  },1200)
 }
 button('跳过',()=>next(false));button('关闭',()=>host.remove())
 
 if(j.automatic){
  root.append(pane)
  document.body.append(host)
  finish.disabled=true
  const retry=button('补全后提交',()=>run())
  let attachment
  async function run(){
   retry.disabled=true
   try{
    
    if(!attachment)attachment=await attachCV(j,note,()=>host.isConnected&&retry.isConnected)
    if(!attachment)throw Error('请核对简历附件并在官网完成申请')
    await submitSaved(j,attachment,note,retry)
   }catch(error){
    note.textContent='暂停 · '+error.message
    if(j.batch)chrome.runtime.sendMessage({kind:'batchBlocked',reason:error.message}).catch(()=>{})
    retry.disabled=false
   }
  }
  await run()
  return
 }
 if(j.cv)attachCV(j,note).catch(()=>note.textContent='请手动上传简历并核对。'); root.append(pane);document.body.append(host)
})()
async function attachCV(j,note,active=()=>true){
 const valid=()=>active()&&location.origin===j.origin&&location.pathname===j.path
 if(!valid())return
 for(let n=0;n<30;n++){
  if(!valid())return
  const fields=[...document.querySelectorAll('input[type=file]')].filter(e=>{
   const key=[e.id,e.name,e.getAttribute('aria-label'),e.labels?.[0]?.textContent].join(' ')
   return !e.disabled&&/resume|résumé|\bcv\b|简历/i.test(key)&&!/cover|letter|求职信/i.test(key)
  })
  if(fields.length===1){
   
   if(j.automatic&&!matchesPosting(j))throw Error('岗位标题未匹配，请核对后重试')
   const e=fields[0]
   if(e.files.length){note.textContent='已选文件，请核对简历后提交。';return}
   const pdf=await chrome.runtime.sendMessage({kind:'cv'})
   if(!pdf||!valid()||!e.isConnected||e.files.length)break
   const transfer=new DataTransfer()
   const bytes=Uint8Array.from(atob(pdf.content),c=>c.charCodeAt(0))
   transfer.items.add(new File([bytes],pdf.name,{type:'application/pdf'}))
   e.files=transfer.files
   e.dispatchEvent(new Event('input',{bubbles:true}))
   e.dispatchEvent(new Event('change',{bubbles:true}))
   if(j.automatic)return {file:e,name:pdf.name,bytes}
   if(location.hostname==='jobs.lever.co')return reviewLever(j,note,e)
   if(j.pair)return !!e.files?.length||document.body.innerText.includes(pdf.name)
   note.textContent='已选择 '+pdf.label+' 英文版，请核对官网上传结果及必填项后提交。'
   return
  }
  await new Promise(resolve=>setTimeout(resolve,400))
 }
 note.textContent='未识别到唯一可用的简历框，请手动附上英文简历。'
}


async function reviewLever(j,note,file){
 note.textContent='等待 Lever 解析，完成后再核对所在地和当前公司。'
 const city=document.querySelector('#location-input')
 const company=document.querySelector('input[name="org"],input[name="company"]')
 const touched=new Set()
 const track=e=>{if(e.isTrusted)touched.add(e.target)}
 for(const field of [city,company])field?.addEventListener('input',track)
 try{
  for(let i=0;i<120;i++){
   await new Promise(r=>setTimeout(r,500))
   if(location.pathname!==j.path||!file.isConnected)return
   const msg=file.closest('li')?.innerText||document.body.innerText
   if(leverState(msg)!=='attached')continue
   const set=(field,value)=>{
    if(!field||touched.has(field)||field.disabled||field.readOnly)return
    field.value=value
    for(const type of ['input','change'])field.dispatchEvent(new Event(type,{bubbles:true}))
   }
   if(j.homeCity&&city?.value!==j.homeCity)set(city,j.homeCity)
   if(/^new oriental$/i.test(company?.value.trim()||''))set(company,'')
   note.textContent='简历解析完成。请核对当前公司和所在地，若有城市下拉框请选中对应城市。提交后如有验证码，请完成验证并等待官网回执。'
   return true
  }
  note.textContent='未确认解析成功。请检查附件、所在地和当前公司，勿重复提交。'
 }finally{
  for(const field of [city,company])field?.removeEventListener('input',track)
 }
}

