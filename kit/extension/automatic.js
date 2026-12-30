function contactField(input){
 const key=(input.id+' '+input.name).toLowerCase().trim().split(/\s+/)
 const fields={first_name:'first',last_name:'last',email:'email',phone:'phone',name:'full',full_name:'full'}
 return key.filter(k=>Object.hasOwn(fields,k)).map(k=>fields[k])[0]
}

async function submitSaved(job,attachment,note,host){
 const {file,name,bytes}=attachment
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 const active=()=>host.isConnected&&location.origin===job.origin&&location.pathname===job.path
 if(!matchesPosting(job))throw Error('职位标题有变化，请核对后手动申请')
 const profile={...job.contact}
 profile.full ||= [profile.first,profile.last].filter(Boolean).join(' ')
 note.textContent='正在核对 PDF 和申请表…'
 await wait(1500)
 for(let n=0;n<60&&active();n++){
  if(!/analyzing resume|uploading|正在上传|正在解析/i.test(document.body.innerText))break
  await wait(500)
 }
 if(!active())return
 if(/analyzing resume|uploading|正在上传|正在解析/i.test(document.body.innerText))throw Error('简历仍在上传或解析，请稍后重试')
 const buttons=[...document.querySelectorAll('button,input[type=submit]')].filter(b=>
  b.getClientRects().length&&/^(submit application|submit my application|提交申请)$/i.test((b.innerText||b.value||'').trim()))
 if(buttons.length!==1)throw Error('请在官网核对提交按钮')
 const button=buttons[0]
 if(button.formAction&&button.hasAttribute('formaction')&&new URL(button.formAction,location.href).origin!==location.origin)throw Error('提交地址已变化')
 const form=button.form||button.closest('form')||document.querySelector('#application-form')
 if(!form||!form.contains(button))throw Error('未识别申请表，请手动提交')
 if(form.action&&new URL(form.action,location.href).origin!==location.origin)throw Error('请核对表单接收地址')
 const visible=e=>e.getClientRects().length&&!e.disabled
 const contacts=[]
 for(const input of form.querySelectorAll('input')){
  if(!visible(input)||!['text','email','tel'].includes(input.type))continue
  const key=contactField(input)
  if(!key||!profile[key])continue
  contacts.push([input,key])
  if(!input.value&&!input.readOnly){
   Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,profile[key])
   for(const type of ['input','change'])input.dispatchEvent(new Event(type,{bubbles:true}))
   if(input.value)input.style.outline='2px solid #149267'
  }
 }
 await wait(500)
 if(!active())return
 if(!contacts.some(([,k])=>k==='email')||!contacts.some(([,k])=>k==='first'||k==='full'))throw Error('请核对姓名和邮箱后手动提交')
 for(const [input,key] of contacts){
  const normalize=s=>key==='phone'?s.replace(/\D/g,''):s.trim().toLowerCase()
  if(!input.isConnected||normalize(input.value)!==normalize(profile[key]))throw Error('联系方式与已保存资料不一致')
 }
 const selected=file.files?.[0]
 if(selected&&file.isConnected&&form.contains(file)){
  const actual=new Uint8Array(await selected.arrayBuffer())
  if(actual.length!==bytes.length||actual.some((v,i)=>v!==bytes[i]))throw Error('附件已更换，请手动核对')
 }else if(!form.innerText.includes(name))throw Error('官网未确认 PDF，请检查上传结果')
 for(const field of form.querySelectorAll(':invalid,[aria-invalid=true]')){
  if(visible(field))field.style.outline='2px solid #e18a20'
 }
 if(!active()||!visible(button)||button.getAttribute('aria-disabled')==='true'||
    form.querySelector(':invalid,[aria-invalid=true],[aria-busy=true]')||
    /upload failed|failed to upload|uploading|analyzing resume|上传失败|正在上传/i.test(form.innerText)){
  throw Error('请补齐必填项或等待附件上传完成')
 }
 for(const e of form.querySelectorAll('[aria-required=true],input,textarea,select')){
  if(!visible(e))continue
  if(e.getAttribute('role')==='combobox'&&e.parentElement?.parentElement?.querySelector('[class*="single-value"],[class*="singleValue"]')?.textContent.trim())continue
  const label=e.labels?.[0]?.innerText||e.getAttribute('aria-label')||''
  if(!e.required&&e.getAttribute('aria-required')!=='true'&&!label.includes('*'))continue
  if(e.type==='file'||e.type==='radio'&&e.required)continue
  const missing=['checkbox','radio'].includes(e.type)?!e.checked:!String(e.value||'').trim()
  if(missing){
   e.style.outline='2px solid #e18a20'
   throw Error('请在官网补全 '+(label||e.name||'必填项'))
  }
 }
 if(!active())return
 if(!await chrome.runtime.sendMessage({kind:'reserveSubmit'}))throw Error('已有提交记录，请先核实')
 note.textContent='已发起，等待官网回执。遇到验证请在官网完成。'
 if(active()&&visible(button))button.click()
}

function matchesPosting(job){
 const heading=document.querySelector('.posting-headline h2')||document.querySelector('h1')
 const normalizeTitle=s=>s.replace(/[_\s]+/g,' ').trim().toLowerCase()
 return !!heading&&normalizeTitle(heading.innerText)===normalizeTitle(job.title)
}
function applicationHint(text){
 if(/please complete the recaptcha and resubmit/i.test(text))return '验证未通过，未收到回执。完成验证后再提交。'
 if(/正在攻读[^。\n]{0,25}硕士或博士学位/.test(text))return '岗位要求在读硕博，本科申请请先核对资格。'
 if(/Create Account\s*\/\s*Sign In/i.test(text)&&/Sign in with (email|Google)|Forgot your password/i.test(text))return '请先登录招聘账号，登录后继续简历解析。'
 if(/Start Your Application/i.test(text)&&/Autofill with Resume/i.test(text))return '可选择 Autofill with Resume，用 PDF 解析申请信息。'
 if(/LinkedIn Profile\s*\*/i.test(text))return '该岗位必填 LinkedIn 个人主页，请核对链接。'
 if(/Please provide your place of residence/i.test(text))return '请选择下拉列表中的居住城市，并核对确认邮箱。'
 if(/Confirm your email/i.test(text)&&/provide a valid email address/i.test(text))return 'PDF 解析后仍需填写确认邮箱。'
 if(/You declare that you have read/i.test(text))return '请核对必选隐私声明，未来职位通知可单独选择。'
 return ''
}
