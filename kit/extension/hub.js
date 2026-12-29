const sayHub=s=>$('hubMsg').textContent=s
function hubAction(id,fn){
 $(id).onclick=async()=>{const b=$(id);b.disabled=true;try{await fn()}catch(e){sayHub(e.message)}finally{b.disabled=false}}
}
const val=id=>$(id).value.trim()
const presets=[['https://api.deepseek.com/v1','deepseek-chat'],['https://dashscope.aliyuncs.com/compatible-mode/v1','qwen-plus'],['','']]
for(const [name,url,id] of modelChoices){
 $('provider').add(new Option(name,name))
 presets.push([url,id])
}
$('provider').onchange=()=>{[$('apiRoot').value,$('modelName').value]=presets[$('provider').selectedIndex];$('apiSecret').value=''}
$('apiRoot').oninput=()=>{$('apiSecret').value=''}
$('provider').onchange()
async function restoreSlot(){
 const slot=val('slotType')
 const d=await chrome.storage.local.get(['bio:'+slot,'filename:'+slot])
 $('bio').value=d['bio:'+slot]||''
 sayHub(d['filename:'+slot]||'此方向尚未导入 PDF')
}
$('slotType').onchange=restoreSlot
$('bio').oninput=()=>chrome.storage.local.set({['bio:'+val('slotType')]:val('bio')})
deskReady.then(async()=>{
 const {modelSettings,goal,slotType}=await chrome.storage.local.get(['modelSettings','goal','slotType'])
 if(slotType)$('slotType').value=slotType
 await restoreSlot()
 if(modelSettings){
  const [i,root,model]=modelSettings
  $('provider').selectedIndex=presets[i]?.[0]===root?i:2;$('apiRoot').value=root;$('modelName').value=model
  if(val('apiRoot')===root)$('apiSecret').value=(await chrome.storage.session.get('modelAuth')).modelAuth?.[root]||''
 }
 $('goal').value=goal||''
})
hubAction('readPdf',async()=>{
 const f=$('resumePDF').files[0],slot=val('slotType')
 if(!f||f.size>1800000)throw Error('请选择 1.8 MB 以内的 PDF')
 const data=new Uint8Array(await f.arrayBuffer())
 if(!validPDF(data))throw Error('文件格式错误')
 const pdfjs=await import('./pdf/pdf.min.mjs')
 pdfjs.GlobalWorkerOptions.workerSrc=chrome.runtime.getURL('pdf/pdf.worker.min.mjs')
 const doc=await pdfjs.getDocument({data:data.slice(),isEvalSupported:false}).promise
 let text=''
 for(let i=1;i<=Math.min(doc.numPages,6);i++)text+=(await(await doc.getPage(i)).getTextContent()).items.map(x=>x.str).join(' ')+'\n'
 await doc.destroy()
 let raw=''
 for(let i=0;i<data.length;i+=8192)raw+=String.fromCharCode(...data.subarray(i,i+8192))
 const key='pdf:'+slot
 const old=(await chrome.storage.local.get(key))[key]
 if(old&&old!==btoa(raw)&&!confirm('替换该方向的简历和摘要？'))return
 const info=contacts(text)
 for(const k of ['email','phone'])if(info[k]&&!val(k))$(k).value=info[k]
 const skills=[...new Set(text.match(/Python|SQL|JavaScript|Java|C\+\+|Spring|Excel|Power BI|RAG|Agent|PyTorch|Pandas|Vue|React|Tableau|Linux/gi)||[])]
 const bio=skills.length?'我的简历中涉及 '+skills.slice(0,7).join('、')+'，期待有机会进一步交流。':''
 await chrome.storage.local.set({[key]:btoa(raw),['filename:'+slot]:f.name,['bio:'+slot]:bio,prefs:values(),slotType:slot})
 $('slotType').value=slot;$('bio').value=bio
 imported.add(slot);showFiles(await chrome.storage.local.get(null));render()
 sayHub('已导入 '+f.name+'。请核对左侧姓名、电话、邮箱及上方摘要。'+(!text.trim()?'扫描件未提取到文字。':''))
})
hubAction('useBoss',async()=>{
 if(!val('bio'))throw Error('请先填写个人介绍')
 const greeting='您好，我对这个岗位很感兴趣。'+val('bio')
 const {ba_config={}}=await chrome.storage.local.get('ba_config')
 await chrome.storage.local.set({ba_config:{...ba_config,greeting}})
 sayHub('已存入 BOSS 弹窗的话术草稿，仅供手动使用。')
})
hubAction('openBoss',()=>chrome.tabs.create({url:'https://www.zhipin.com/web/geek/job'}))
async function aiRun(test){
 const root=val('apiRoot'),model=val('modelName'),key=val('apiSecret'),goal=val('goal')
 const u=new URL(apiTarget(root))
 if(!model||(!key&&u.protocol==='https:'))throw Error('请填写模型和对应的 API Key')
 if(!await chrome.permissions.request({origins:[u.origin.replace(/:\d+$/,'')+'/*']}))throw Error('尚未授予接口访问权限')
 await chrome.storage.session.set({modelAuth:{[root]:key}})
 await chrome.storage.local.set({modelSettings:[$('provider').selectedIndex,root,model],goal})
 sayHub('正在请求 '+u.hostname)
 if(test){const answer=await askModel(root,key,model,'只回复 OK');sayHub('接口已响应 · '+answer.slice(0,60));return}
 if(!goal||$('batchRun').disabled)throw Error('请先填写筛选条件并等待当前批次结束')
 const rows=visible().filter(j=>!done.has(j.id)&&(!selected.size||selected.has(j.id)))
 if(!rows.length)throw Error('请先查新或放宽筛选条件')
 const chosen=[]
 for(let i=0;i<rows.length;i+=40){
  const batch={token:crypto.randomUUID(),rows:rows.slice(i,i+40)}
  const msg=museText(batch).replace('候选人',()=>goal)
  const result=await askModel(root,key,model,msg)
  chosen.push(...readMuse(result,batch))
 }
 if($('batchRun').disabled)throw Error('投递中，暂不改变勾选')
 selected=new Set(chosen.map(x=>x.id));render();sayHub('已筛选 '+rows.length+' 岗，保留 '+selected.size+' 岗，尚未投递。')
}
hubAction('pingAI',()=>aiRun(true));hubAction('selectAI',()=>aiRun(false))
let mailing
for(const id of ['bio','addresses','subjectRole','slotType','full','email','phone','resumePDF'])$(id).addEventListener('input',()=>{mailing=null;$('previewMail').textContent=''})
hubAction('draftMail',async()=>{
 mailing=null;$('previewMail').textContent=''
 const d=await chrome.storage.local.get(null),slot=val('slotType'),pdf=d['pdf:'+slot]
 if(!pdf||!val('full')||!val('bio')||!val('email'))throw Error('请核对所选方向的 PDF、姓名、简介和邮箱')
 const rows=mailRows(val('addresses'),val('subjectRole')).filter(x=>!d['sent:'+x.to])
 if(!rows.length)throw Error('全部收件人已有发送或待核实记录')
 const list=rows.map(x=>({to:x.to,subject:'应聘 '+x.title+' - '+val('full'),body:'您好！\r\n\r\n我希望申请贵公司的'+x.title+'岗位。'+val('bio')+'\r\n随信附上简历，感谢您的时间。\r\n\r\n'+[val('full'),val('phone'),val('email')].filter(Boolean).join('\r\n')}))
 $('previewMail').textContent=d['filename:'+slot]+'\n'+list.map(x=>[x.to,x.subject,x.body].join('\n')).join('\n——\n')
 mailing={list,pdf,slot,from:val('email')}
})
const b64mail=s=>btoa(unescape(encodeURIComponent(s)))
hubAction('exportMail',()=>{
 if(!mailing)throw Error('请先整理并预览')
 const enc=s=>'=?UTF-8?B?'+b64mail(s)+'?='
 const wrap=s=>s.match(/.{1,76}/g).join('\r\n')
 for(const [i,m] of mailing.list.entries()){
 const sep='kit_'+crypto.randomUUID()
 const data=['X-Unsent: 1','To: '+m.to,'Subject: '+enc(m.subject),'MIME-Version: 1.0','Content-Type: multipart/mixed; boundary="'+sep+'"','','--'+sep,'Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',wrap(b64mail(m.body)),'--'+sep,'Content-Type: application/pdf','Content-Disposition: attachment; filename="Resume.pdf"','Content-Transfer-Encoding: base64','',wrap(mailing.pdf),'--'+sep+'--',''].join('\r\n')
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([data],{type:'message/rfc822'}));link.download='Application-'+(i+1)+'.eml';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 }
 sayHub('已请求下载草稿，未发送。多文件下载可能需要浏览器许可。')
})
hubAction('sendMail',async()=>{
 const pack=mailing
 if(!pack)throw Error('请先整理并预览')
 const host='cn.internkit.mail'
 const status=await chrome.runtime.sendNativeMessage(host,{check:true})
 if(!status.from||status.from.toLowerCase()!==pack.from.toLowerCase())throw Error('邮件组件的发件地址与申请邮箱不一致')
 if(!confirm('由 '+status.from+' 向以下邮箱逐封发送预览内容和 PDF？\n'+pack.list.map(x=>x.to).join('\n')))return
 let sent=0
 await navigator.locks.request('internkit-mail',async()=>{
 for(const msg of pack.list){
  const k='sent:'+msg.to,p='pdf:'+pack.slot,d=await chrome.storage.local.get([k,p])
  if(d[k])continue
  if(d[p]!==pack.pdf)throw Error('简历已变更，请重新预览')
  await chrome.storage.local.set({[k]:'待核实'})
  const r=await chrome.runtime.sendNativeMessage(host,{...msg,from:pack.from,pdf:pack.pdf})
  if(!r.ok)throw Error('发送未确认，已停止。请核实 '+msg.to)
  await chrome.storage.local.set({[k]:new Date().toISOString()});sent++;sayHub('SMTP 已接收 '+sent+' 封')
 }
 })
 mailing=null;sayHub('本次 SMTP 接收 '+sent+' 封。请在邮箱核对退信。')
})
