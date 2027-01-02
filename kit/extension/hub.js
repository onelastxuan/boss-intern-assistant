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
 $('bio').disabled=!slot
 if(!slot){sayHub('请选择或新建简历方向，再导入 PDF');return}
 const d=await chrome.storage.local.get(['bio:'+slot,'filename:'+slot])
 if(slot!==val('slotType'))return
 $('bio').value=d['bio:'+slot]||'';invalidateMail()
 sayHub(d['filename:'+slot]||'此方向尚未导入 PDF')
}
$('slotType').onchange=async()=>{
 const slotType=val('slotType')
 if(!slotType)return
 $('resumePDF').value='';$('bio').value='';invalidateMail()
 await chrome.storage.local.set({slotType})
 if(slotType===val('slotType'))await restoreSlot()
}
$('bio').oninput=()=>chrome.storage.local.set({['bio:'+val('slotType')]:val('bio')})
const modelReady=deskReady.then(async()=>{
 const {modelSettings,goal,slotType}=await chrome.storage.local.get(['modelSettings','goal','slotType'])
 if(slotType&&cvs[slotType])$('slotType').value=slotType
 await restoreSlot()
 if(modelSettings){
  const [i,root,model]=modelSettings
  $('provider').selectedIndex=presets[i]?.[0]===root?i:2;$('apiRoot').value=root;$('modelName').value=model
  if(val('apiRoot')===root)$('apiSecret').value=(await chrome.storage.session.get('modelAuth')).modelAuth?.[root]||''
 }
 $('goal').value=goal||''
})
async function pdfText(data){
 const pdfjs=await import('./pdf/pdf.min.mjs')
 pdfjs.GlobalWorkerOptions.workerSrc=chrome.runtime.getURL('pdf/pdf.worker.min.mjs')
 const doc=await pdfjs.getDocument({data:data.slice(),isEvalSupported:false}).promise
 let text=''
 for(let i=1;i<=Math.min(doc.numPages,6);i++)text+=(await(await doc.getPage(i)).getTextContent()).items.map(x=>x.str).join(' ')+'\n'
 await doc.destroy()
 return text
}
hubAction('readPdf',async()=>{
 const f=$('resumePDF').files[0],slot=val('slotType')
 if(!slot)throw Error('请先选择或新建简历方向')
 if(!f||f.size>1800000)throw Error('请选择 1.8 MB 以内的 PDF')
 const data=new Uint8Array(await f.arrayBuffer())
 if(!validPDF(data))throw Error('文件格式错误')
 const text=await pdfText(data)
 let raw=''
 for(let i=0;i<data.length;i+=8192)raw+=String.fromCharCode(...data.subarray(i,i+8192))
 if(slot!==val('slotType'))throw Error('简历方向已切换，请重新选择文件')
 const key='pdf:'+slot
 const old=(await chrome.storage.local.get(key))[key]
 if(old&&old!==btoa(raw)&&!confirm('替换该方向的简历和摘要？原网申档案会重置。'))return
 const info=contacts(text)
 for(const k of ['email','phone'])if(info[k]&&!val(k))$(k).value=info[k]
 const skills=[...new Set(text.match(/Python|SQL|JavaScript|Java|C\+\+|Spring|Excel|Power BI|RAG|Agent|PyTorch|Pandas|Vue|React|Tableau|Linux/gi)||[])]
 const bio=skills.length?'我的简历中涉及 '+skills.slice(0,7).join('、')+'，期待有机会进一步交流。':''
 await chrome.storage.local.set({...(old&&old!==btoa(raw)?{["ats:"+slot]:null}:{}),[key]:btoa(raw),['filename:'+slot]:f.name,['bio:'+slot]:bio,prefs:values(),slotType:slot})
 $('slotType').value=slot;$('bio').value=bio;invalidateMail()
 imported.add(slot);showFiles(await chrome.storage.local.get(null));render()
 sayHub('已导入 '+f.name+'。请核对上方姓名、电话、邮箱及上方摘要。'+(!text.trim()?'扫描件未提取到文字。':''))
})
hubAction('useBoss',async()=>{
 if(!val('bio'))throw Error('请先填写个人介绍')
 const greeting='您好，我对这个岗位很感兴趣。'+val('bio')
 const {ba_config={}}=await chrome.storage.local.get('ba_config')
 await chrome.storage.local.set({ba_config:{...ba_config,greeting}})
 sayHub('已存入 BOSS 弹窗的话术草稿，仅供手动使用。')
})
hubAction('openBoss',()=>chrome.tabs.create({url:'https://www.zhipin.com/web/geek/job'}))
// Short-lived, page-local cache. Never persist prompts, résumé text or results.
const sharedAI=(()=>{
 let service=null
 const memo=new Map()
 function clear(){memo.clear();service=null}
 function run(root,key,model,prompt,timeout){
  if(prompt==='只回复 OK')return askModel(root,key,model,prompt)
  if(!service||service.root!==root||service.model!==model||service.key!==key){
   clear();service={root,model,key}
  }
  const hit=memo.get(prompt)
  if(hit&&Date.now()<hit.until)return hit.task
  if(memo.size>=24)memo.delete(memo.keys().next().value)
  const task=askModel(root,key,model,prompt,timeout)
  memo.set(prompt,{task,until:Date.now()+300000})
  task.catch(()=>{if(memo.get(prompt)?.task===task)memo.delete(prompt)})
  return task
 }
 return {run,clear}
})()
for(const id of ['apiRoot','apiSecret','modelName','provider'])$(id).addEventListener('input',sharedAI.clear)
$('forgetApi').addEventListener('click',sharedAI.clear)
$('configImport').addEventListener('api-auto-ready',sharedAI.clear)
async function connectAI(interactive=true,persist=true){
 const root=val('apiRoot'),model=val('modelName'),key=val('apiSecret'),goal=val('goal')
 const u=new URL(apiTarget(root))
 if(!model||(!key&&u.protocol==='https:'))throw Error('请填写模型和对应的 API Key')
 if(!await (interactive?chrome.permissions.request({origins:[u.origin.replace(/:\d+$/,'')+'/*']}):chrome.permissions.contains({origins:[u.origin.replace(/:\d+$/,'')+'/*']})))throw Error('尚未授予接口访问权限')
 const request=(prompt,timeout)=>sharedAI.run(root,key,model,prompt,timeout)
 request.save=async()=>{
 if(root!==val('apiRoot')||key!==val('apiSecret')||model!==val('modelName'))throw Error('配置已变更，请重新测试')
 await chrome.storage.session.set({modelAuth:{[root]:key}})
 await chrome.storage.local.set({modelSettings:[$('provider').selectedIndex,root,model],goal})
 }
 if(persist)await request.save()
 if(interactive)sayHub('正在请求 '+u.hostname)
 return request
}
async function aiRun(test){
 const request=await connectAI()
 const goal=val('goal'),role=globalThis.jobMode
 if(test){const answer=await request('只回复 OK');sayHub('接口已响应 · '+answer.slice(0,60));return}
 if(!goal||$('batchRun').disabled)throw Error('请先填写筛选条件并等待当前批次结束')
 const rows=visible().filter(j=>!done.has(j.id)&&(!selected.size||selected.has(j.id)))
 if(!rows.length)throw Error('请先查新或放宽筛选条件')
 const chosen=[],freshScores=new Map(),revision=mailRev
 for(let i=0;i<rows.length;i+=40){
  const batch={token:crypto.randomUUID(),rows:rows.slice(i,i+40)}
  const msg=museText(batch).replace('候选人',()=>maskContact(goal)+'，简介：'+maskContact(val('bio')))
  const result=await request(msg+'。另在同一个 JSON 中增加 scores 数组，逐岗按岗位名称、地点和个人简介给出匹配分，每项格式 {"id":1,"score":80,"reason":"简短的匹配或不匹配理由"}。分数为 0 到 100 整数，不推断未提供的要求。')
  for(const [id,r] of Tracker.scores(readAnswer(result),batch.rows))freshScores.set(id,r)
  chosen.push(...readMuse(result,batch))
 }
 if(revision!==mailRev||role!==globalThis.jobMode)throw Error('模式已切换，请重新筛选')
 if($('batchRun').disabled)throw Error('投递中，暂不改变勾选')
 ratings.clear()
 for(const [id,r] of freshScores)ratings.set(id,r)
 selected=new Set(chosen.map(x=>x.id));render();sayHub('已筛选 '+rows.length+' 岗，保留 '+selected.size+' 岗，尚未投递。')
}
hubAction('pingAI',()=>aiRun(true));hubAction('selectAI',()=>aiRun(false))

const jobKind=()=>globalThis.jobMode==='full'?'全职':'实习'
function reviewAI(){
 return confirm('将简历文字或简介、意向发往 '+new URL(apiTarget(val('apiRoot'))).origin+'。常见手机号和邮箱会被遮盖，其他个人信息可能保留。继续？')
}
let cvWords=null
hubAction('analyzeCV',async()=>{
 if(!reviewAI())return
 const rev=mailRev,slot=val('slotType'),request=await connectAI()
 const key='pdf:'+slot,pdf=(await chrome.storage.local.get(key))[key]
 if(!pdf)throw Error('请先导入当前方向的 PDF')
 const text=await pdfText(Uint8Array.from(atob(pdf),x=>x.charCodeAt(0)))
 if(!text.trim())throw Error('未提取到文字，请换用文字版 PDF')
 const result=readAnswer(await request(cvPrompt(text,jobKind(),val('goal'))))
 const words=getWords(result)
 if(typeof result.analysis!=='string'||typeof result.bio!=='string'||!result.bio.trim())throw Error('未获得有效分析')
 if(rev!==mailRev||pdf!==(await chrome.storage.local.get(key))[key])throw Error('资料已改变，请重新分析')
 if(confirm('替换当前方向的个人介绍？\n'+result.bio)){
  $('bio').value=result.bio;$('bio').dispatchEvent(new Event('input'))
  cvWords={rev:mailRev,slot,kind:jobKind(),bio:val('bio'),goal:val('goal'),words}
 }
 $('cvInsight').textContent=result.analysis+'\n推荐词：'+words.join('、')+'\n建议简介：'+result.bio
 sayHub('分析完成，请核对经历和技能。')
})
hubAction('suggestWords',async()=>{
 if(!val('bio'))throw Error('请先填写简介')
 const rev=mailRev
 let words
 if(cvWords&&cvWords.rev===rev&&cvWords.slot===val('slotType')&&cvWords.kind===jobKind()&&cvWords.bio===val('bio')&&cvWords.goal===val('goal'))words=cvWords.words
 else{
  if(!reviewAI())return
  const request=await connectAI()
  words=getWords(readAnswer(await request(cvPrompt(val('bio'),jobKind(),val('goal')))))
 }
 const w=$('bossFrame').contentWindow
 await w.bossReady
 const el=w.document.getElementById('keywords')
 if(!el||rev!==mailRev)throw Error('资料已改变或页面未就绪')
 if(confirm('替换 BOSS 岗位关键词？\n'+words.join('、'))){
  el.value=words.join(', ');el.dispatchEvent(new w.Event('change',{bubbles:true}))
  sayHub('已填写 BOSS 筛选词，未启动沟通。')
 }
})
let mailing,mailRev=0,stopped=false,sending=false
function showDirect(){
 const slot=val('slotType'),rev=mailRev
 $('directSend').disabled=true
 try{
  const rows=directRows(val('addresses'),val('subjectRole'))
  chrome.storage.local.get(['outboxJob','filename:'+slot,...rows.map(x=>'sent:'+x.to)]).then(d=>{
   if(rev!==mailRev)return
   const n=rows.filter(x=>!d['sent:'+x.to]).length
   $('directInfo').textContent=(val('email')||'未填邮箱')+' · '+(d['filename:'+slot]||'缺少 PDF')+' · 待发 '+n+' 封 · '+($('directAI').checked?'AI 写信，内容未经核对':'本地模板')
   $('directSend').disabled=d.outboxJob?.state==='running'||sending||!$('directOK').checked||!n||!d['filename:'+slot]||!val('email')||!val('full')||!val('bio')
  })
 }catch(e){$('directInfo').textContent=e.message}
}
function invalidateMail(){
 cvWords=null
 if(typeof ratings!=='undefined'&&ratings.size){ratings.clear();render()}
 mailRev++;mailing=null;$('previewMail').textContent='';$('cvInsight').textContent=''
 $('directOK').checked=false;showDirect()
}
for(const id of ['bio','addresses','subjectRole','slotType','full','email','phone','resumePDF','directAI','goal','apiRoot','apiSecret','modelName','provider','configImport'])$(id).addEventListener('input',invalidateMail)
$('directOK').onchange=showDirect
$('mailBlock').ontoggle=showDirect
async function makeDraft(useAI,direct=false,connected=null){
 const rev=mailRev
 mailing=null;$('previewMail').textContent=''
 const request=connected||(useAI?await connectAI():null)
 const d=await chrome.storage.local.get(null),slot=val('slotType'),pdf=d['pdf:'+slot]
 if(!pdf||!val('full')||!val('bio')||!val('email')||!$('email').checkValidity())throw Error('请核对所选方向的 PDF、姓名、简介和邮箱')
 const rows=(direct?directRows:mailRows)(val('addresses'),val('subjectRole')).filter(x=>!d['sent:'+x.to])
 if(!rows.length)throw Error('全部收件人已有发送或待核实记录')
 const bodies=request?await writeLetters(request,rows,val('bio'),jobKind()):null
 if(rev!==mailRev||stopped&&sending)throw Error('已停止或资料已更改，请重试')
 const list=rows.map((x,i)=>({to:x.to,subject:'应聘 '+x.title+' - '+val('full'),body:(bodies?bodies[i]:'您好！\r\n\r\n我希望申请贵公司的'+x.title+'岗位。'+val('bio')+'\r\n随信附上简历，感谢您的时间。')+'\r\n\r\n'+[val('full'),val('phone'),val('email')].filter(Boolean).join('\r\n')}))
 const pack={list,pdf,slot,from:val('email'),rev,filename:d['filename:'+slot],bio:val('bio')}
 if(direct)return pack
 $('previewMail').textContent=d['filename:'+slot]+'\n'+list.map(x=>[x.to,x.subject,x.body].join('\n')).join('\n——\n')
 mailing=pack;sayHub('已生成 '+list.length+' 封，尚未发送。')
}
hubAction('draftMail',()=>makeDraft(false))
hubAction('aiMail',()=>makeDraft(true))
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
async function deliverMail(direct){
 if(sending)return
 if(direct&&!$('directOK').checked)throw Error('请先允许免预览')
 $('directOK').checked=false;$('directOK').disabled=true;$('directSend').disabled=true
 sending=true;stopped=false;refreshMailDesk();$('cancelMail').disabled=false
 try{
 const pending=mailing,rev=mailRev
 const ai=direct&&$('directAI').checked
 const request=ai?await connectAI():null
 if(!direct&&!pending)throw Error('请先整理并预览')
 const host='cn.internkit.mail'
 const status=await chrome.runtime.sendNativeMessage(host,{check:true}).catch(()=>{throw Error('邮件组件未连接，请运行安装包中的 setup.cmd 配置邮箱')})
 if(stopped||rev!==mailRev)throw Error('已停止或资料已更改，请重试')
 if(!status.from||status.from.toLowerCase()!==val('email').toLowerCase())throw Error('邮件组件的发件地址与申请邮箱不一致')
 const pack=direct?await makeDraft(ai,true,request):pending
 if(!direct&&!confirm('由 '+status.from+' 向以下邮箱逐封发送预览内容和 PDF？\n'+pack.list.map(x=>x.to).join('\n')))return
 await window.mailTask('send',{pack})
 mailing=null;sayHub('已交给后台发送，可关闭工作台。')
 }finally{sending=false;refreshMailDesk();$('directOK').disabled=false;$('cancelMail').disabled=(await chrome.storage.local.get('outboxJob')).outboxJob?.state!=='running';showDirect()}
}
$('cancelMail').onclick=async()=>{stopped=true;await window.mailTask('cancelSend');sayHub('正在停止，已交给邮箱的邮件无法撤回。')}
hubAction('sendMail',()=>deliverMail(false))
$('directSend').onclick=()=>deliverMail(true).catch(e=>sayHub(e.message))
chrome.storage.onChanged.addListener((changes,area)=>{
 if(area==='local'&&changes['pdf:'+val('slotType')])invalidateMail()
})
