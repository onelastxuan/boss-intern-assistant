const $=id=>document.getElementById(id), statusText=s=>$('status').textContent=s
const keys='inc exc ban min max unknown degree hide full first last email phone homeCity sites companies gh lv sxq'.split(' ')
const values=()=>Object.fromEntries(keys.map(k=>[k,$(k).type==='checkbox'?$(k).checked:$(k).value.trim()]))
let jobs=new Map(),done=new Set(),selected=new Set(),page=0,session=null,busy=false
let boardId=crypto.randomUUID()
const fields=['full','first','last','email','phone']
const isWD=u=>/^https:\/\/[\w.-]+\.(myworkdayjobs|myworkdaysite)\.com\//i.test(u)
const allowed=u=>jobLink(u)||isWD(u)||/^https:\/\/(?:(?:jobs|careers)\.smartrecruiters\.com\/|www\.nowcoder\.com\/jobs\/)/i.test(u)
const showError=e=>statusText(e.message||String(e))
const action=(id,fn)=>$(id).onclick=()=>Promise.resolve().then(fn).catch(showError)
const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n}
function btn(label,fn){const n=el('button',label);n.onclick=async()=>{n.disabled=true;try{await fn()}catch(e){showError(e)}finally{n.disabled=false}};return n}
const ratings=new Map()
function visible(){
 const f=values()
 return [...jobs.values()].filter(j=>(!$('newOnly').checked||fresh.has(j.id)||selected.has(j.id))&&matches(j,f)&&!(f.hide&&done.has(j.id))).sort((a,b)=>(ratings.get(b.id)?.score??-1)-(ratings.get(a.id)?.score??-1))
}
const liveTitles=new Map()
const cvChoice=new Map()
const cvFor=j=>cvChoice.get(j.id)??($('defaultCV').value||(hasCV(pickCV(j.title))?pickCV(j.title):imported.size===1?[...imported][0]:pickCV(j.title)))
function render(){
 window.drawNC?.()
 const rows=visible(),box=$('results');box.replaceChildren()
 const active=new Set(rows.map(x=>x.id))
 selected=new Set([...selected].filter(id=>active.has(id)&&!done.has(id)))
 const applied=[...jobs.keys()].filter(k=>done.has(k)&&$('hide').checked).length
 $('counts').textContent='已查 '+seen.size+' · 本轮跳过重复 '+skipped+' · 缓存 '+jobs.size+' · 隐藏已投 '+applied+' · 条件排除 '+(jobs.size-rows.length-applied)+' · 可见 '+rows.length
 $('joinJobs').textContent='· 已选 '+rows.filter(j=>selected.has(j.id)&&jobLink(j.url)).length
 saveQueue().catch(showError)
 $('count').textContent=rows.length+' 个岗位 · 已选 '+selected.size
 $('queue').textContent='按队列申请'+(selected.size?' ('+selected.size+')':'')
 for(const j of rows){
  const article=el('article',''),ck=el('input',''),info=el('div',''),ops=el('div','')
  ck.type='checkbox';ck.checked=selected.has(j.id);ck.disabled=done.has(j.id)
  ck.onchange=()=>{ck.checked?selected.add(j.id):selected.delete(j.id);render()}
  info.append(el('em',j.site+'　'+(j.pay||'日薪未标')),el('br',''),el('b',j.title),el('small',[j.company,j.city||j.country,j.degree].filter(Boolean).join(' · ')))
  const rating=ratings.get(j.id)
  if(rating)info.append(el('small','AI 匹配 '+rating.score+'/100 · '+rating.reason))
  const other=Tracker.duplicate(crossIndex,j)
  if(other){
   const warn=el('small','可能重复 · '+other.site+' 有记录，批量投递将跳过')
   warn.className='cross-match';info.append(warn)
  }
  if(jobLink(j.url)&&!done.has(j.id)){
   const menu=el('select','')
   menu.setAttribute('aria-label','英文简历 · '+j.title)
   for(const [key,label] of [['','未匹配 · 手动选择'],...Object.entries(cvs).map(([k,v])=>[k,v[0]])]){
    const opt=el('option',label);opt.value=key;opt.selected=key===cvFor(j);menu.append(opt)
   }
   menu.onchange=()=>{cvChoice.set(j.id,menu.value);chrome.storage.local.set({cvChoice:[...cvChoice]})}
   info.append(menu)
  }
  ops.className='tools'
  if(jobLink(j.url)&&!done.has(j.id)){
   ops.append(btn('一键投递',async()=>{
    const cv=cvFor(j)
    if(!hasCV(cv))throw Error('请先选择 PDF 简历')
    const p=values()
    if(!p.email||!(p.full||p.first&&p.last))throw Error('请先在申请资料保存姓名和邮箱')
    const names=await chrome.storage.local.get(['filename:'+cv,'pdf:'+cv])
    const file=names['filename:'+cv]||(names['pdf:'+cv]?'已导入 · '+cvs[cv][0]:cvs[cv][1])
    if(!confirm([j.company,j.title,j.city,file,p.email,'将上传简历、填写联系方式并在校验通过后正式提交。'].join('\n')))return
    await apply(j,false,true)
   }))
  }
  if(!done.has(j.id))ops.append(btn(j.site==='实习僧'?'核对投递':'去申请',()=>apply(j)))
  ops.append(btn(done.has(j.id)?'撤销已投':'标记已投',()=>mark(j,!done.has(j.id))))
  article.append(ck,info,ops);box.append(article)
 }
 if(!rows.length)box.append(el('small',jobs.size?'已有缓存。可放宽筛选或取消隐藏已投。':'点击一键查新，读取第一批岗位。'))
}
let crossIndex=new Map()
async function historyView(){
 await window.refreshRecords?.()
 render()
}
chrome.storage.onChanged.addListener((changes,area)=>{
 if(area!=='local')return
 for(const k of Object.keys(changes))if(k.startsWith('receipt:')&&changes[k].newValue){done.add(k.slice(8));render()}
 if(Object.keys(changes).some(k=>/^(log:|receipt:|done$)/.test(k)))historyView().catch(showError)
})
async function mark(j,on){
 if(on){
   const cv=j.cv||(jobLink(j.url)?cvFor(j):'')
   const info=await chrome.storage.local.get(['filename:'+cv,'bio:'+cv])
   await chrome.storage.local.set({['log:'+j.id]:{...j,cv,filename:j.filename||info['filename:'+cv],bio:j.bio||info['bio:'+cv],time:j.time||Date.now()}})
  }
 else await chrome.storage.local.remove(['log:'+j.id,'stage:'+j.id])
 if(!on)await chrome.storage.local.remove('receipt:'+j.id); on?done.add(j.id):done.delete(j.id);selected.delete(j.id)
 await chrome.storage.local.set({done:[...done]});render()
}
async function get(url,opts={}){
 const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',...opts,signal:AbortSignal.timeout(16000)})
 if(!res.ok)throw Error(res.status===429?'平台限流，请稍后再试':'HTTP '+res.status)
 return res
}
async function sr(company,offset){
 if(!/^[\w-]+$/.test(company))throw Error('企业标识无效')
 const data=await (await get('https://api.smartrecruiters.com/v1/companies/'+company+'/postings?country=cn&limit=100&offset='+offset)).json()
 const rows=data.content.map(fromSR)
 rows.total=Number(data.totalFound)
 return rows
}
async function nc(){
 const url='https://www.nowcoder.com/jobs/intern/center'
 const html=await (await get(url)).text()
 const rows=readPage(new DOMParser().parseFromString(html,'text/html'),url)
 if(!rows.length)throw Error('请打开牛客实习广场后重新筛选')
 return rows
}
async function sx(path,params={}){
 const id=$('appid').value.trim(),secret=$('secret').value.trim(),ts=String(Math.floor(Date.now()/1000))
 if(!id||!secret)throw Error('需先填写实习僧商户授权')
 const sign=md5(id+secret+ts).toUpperCase()
 const res=await get('https://open.shixiseng.com/'+path,{method:'POST',redirect:'error',headers:{Authorization:btoa(id+':'+ts)},body:new URLSearchParams({appid:id,sign,...params})})
 const data=await res.json()
 if(+data.code!==100)throw Error('实习僧返回 '+data.code+'，请核对授权、IP 白名单及账号状态')
 return data.msg
}
action('auth',async()=>{
 session=null;$('resume').replaceChildren()
 const uid=$('uid').value.trim()
 if(!uid)throw Error('请填写已绑定 UID')
 const token=await sx('user/auth',{uid})
 const list=await sx('user/resume',{token})
 for(const r of list)if(r.chuuid)$('resume').add(new Option((r.name||r.lan||'简历')+' · '+r.chuuid,r.chuuid))
 session={token};statusText('实习僧授权成功，请选择简历并重新筛选。')
})
for(const k of ['appid','secret','uid'])$(k).oninput=()=>{session=null;$('resume').replaceChildren()}
async function deliver(j){
 const ruuid=$('resume').value
 if(!session||!ruuid)throw Error('请在左侧授权实习僧并选择简历')
 const p={token:session.token,iuuid:j.uuid,ruuid}
 const {res,score,design,isfilter,cont}=await sx('user/deliver/request',p)
 if(+res!==1||!design||score==null||!isfilter)throw Error(cont||'平台不允许投递')
 if(!confirm([j.company,j.title,j.city,ruuid,cont,'确认向以上岗位提交这份简历？'].join('\n')))return
 const sdtoken=await sx('user/sdtoken',{token:p.token})
 if(!sdtoken)throw Error('未获取提交凭证')
 const receipt=await sx('user/deliver/confirm',{...p,score,design,isfilter,sdtoken})
 if(typeof receipt!=='string'||!receipt.startsWith('dlv_'))throw Error('未收到有效回执，请先核对投递记录')
 await mark(j,true);statusText('实习僧已确认投递 '+j.title)
}
async function apply(j,pair=false,automatic=false,batch=null){
 if(busy||done.has(j.id)||!pair&&!visible().some(r=>r.id===j.id))return
 busy=true
 try{
  const priorData=await Tracker.load()
  const conflict=Tracker.duplicate(Tracker.index(Tracker.records(priorData)),j)
  if(conflict){
   if(batch||automatic||pair)throw Error('跨渠道重复 · '+conflict.site+' 已有记录')
   if(!confirm(conflict.site+' 已有同公司、同名、同城记录，继续手动核对？'))return
  }
  if(j.site==='实习僧')return await deliver(j)
  let url=j.url
  if(j.ref){
   if(!/^https:\/\/api\.smartrecruiters\.com\/v1\/companies\/[\w-]+\/postings\/\d+$/.test(j.ref))throw Error('职位链接无效')
   const d=await (await get(j.ref)).json()
   if(!eligible(fromSR(d))||String(d.id)!==j.id.slice(3))throw Error('职位有变，请重新筛选')
   url=d.applyUrl||d.postingUrl
  }
  if(!allowed(url))throw Error('请在官网核对职位地址')
  if(jobLink(url)){
   const prior=await chrome.storage.local.get(['log:'+j.id,'receipt:'+j.id,'done'])
   if(prior['log:'+j.id]||prior['receipt:'+j.id]||prior.done?.includes(j.id))throw Error('已投或待核实，请查看投递记录')
   const entries=await chrome.storage.session.get(null)
   if(isOpenJob(j.id,entries,await chrome.tabs.query({}))){
    const t=(await chrome.tabs.query({})).find(t=>entries['apply:'+t.id]?.id===j.id)
    if(t&&!batch)await chrome.tabs.update(t.id,{active:true})
    $('hint').textContent='这个岗位已有打开的申请页，请先核对进度。'
    return
   }
  }
  const cv=jobLink(url)?cvFor(j):''
  if(cv&&!hasCV(cv))throw Error('请在申请资料中导入对应的英文 PDF')
  if(jobLink(url)&&!cvs[cv])throw Error('请先为该岗位选择英文简历')
  if(batch&&(!jobLink(url)||cv!==batch.cv||!selected.has(j.id)))throw Error('选择有变化')
  const t=await chrome.tabs.create({active:!batch,url:cv?'about:blank':url})
  await chrome.storage.session.set({['apply:'+t.id]:{boardId,id:j.id,title:j.title,company:j.company,city:j.city,site:j.site,url:j.url,jd:j.jd,filename:priorData["filename:"+cv],pair,automatic,batch,contact:batch?batch.contact:automatic?Object.fromEntries(fields.map(k=>[k,$(k).value.trim()])):null,origin:new URL(url).origin,path:new URL(url).pathname,cv,homeCity:batch?batch.homeCity:j.site==="Lever"?$("homeCity").value.trim():""}})
  if(cv)await chrome.tabs.update(t.id,{url})
  selected.delete(j.id);render()
  $('hint').textContent=automatic?'一键投递 · '+j.title+'，请查看申请页进度和投递记录。':'已打开 '+j.title+'。按官网提示申请，提交成功后手动标记已投。'
  if(batch)return t.id
  await refresh(t.id)
  if(j.site==='Workday')await openWorkdayForm(t.id,url)
 }finally{busy=false}
}
async function refresh(id){
 const old=id||$('target').value
 $('target').replaceChildren()
 for(const t of await chrome.tabs.query({}))if(allowed(t.url))$('target').add(new Option(t.title||t.url,t.id))
 if([...$('target').options].some(o=>o.value===String(old)))$('target').value=old
}
function fill(p,expected,attachment){
 if(expected&&location.href!==expected)throw Error("申请页已变化，请刷新")
 const used=new Set()
 let count=0
 for(const e of document.querySelectorAll('input:not([type]),input[type=text],input[type=email],input[type=tel],textarea')){
  if(!e.getClientRects().length||e.value||e.disabled||e.readOnly)continue
  const name=[e.placeholder,e.autocomplete,e.name,e.id,e.getAttribute('data-automation-id'),e.getAttribute('aria-label'),e.labels?.[0]?.innerText||e.labels?.[0]?.textContent].filter(Boolean).join(' ').toLowerCase()
  if(/refer|manager|employer|emergency|referr|recommend|company|公司名称|单位名称|学校地址|院校地址|专业排名|学位证|school.?address|major.?rank|parent|guardian|监护人|证明人|亲属|学校联系人|紧急|推荐人|联系人|search|登录|login|sign.in|password/.test(name))continue
  const k=/school.?name|^school$|university|院校|学校名称|毕业学校/.test(name)?'School':/major|专业名称|所学专业|^专业$/.test(name)?'Major':/degree|最高学历|^学历$/.test(name)?'Degree':/实习经历|实习描述|internship.?description/.test(name)&&e.tagName==='TEXTAREA'?'Exp':/项目经历|项目描述|project.?description/.test(name)&&e.tagName==='TEXTAREA'?'Project':/first.?name|given.?name|名字/.test(name)?'first':/family.?name|last.?name|surname|姓氏/.test(name)?'last':/full.?name|姓名/.test(name)?'full':/e.?mail|邮箱/.test(name)?'email':/phone.?number|mobile|手机号|联系电话/.test(name)?'phone':null
  if(!k||!p[k]||used.has(k)||e.maxLength>0&&p[k].length>e.maxLength)continue
  used.add(k)
  Object.getOwnPropertyDescriptor(e.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,'value').set.call(e,p[k])
  for(const ev of ['input','change'])e.dispatchEvent(new Event(ev,{bubbles:true}))
  if(e.value){markField(e,true);count++}
 }
 function markField(e,ok){
  const original=e.style.outline
  e.style.outline='2px solid '+(ok?'#149267':'#e18a20')
  e.addEventListener('input',()=>{e.style.outline=original},{once:true})
 }
 let missing=0
 for(const e of document.querySelectorAll('input:invalid,textarea:invalid,select:invalid,[aria-invalid="true"]')){
  if(e.getClientRects().length&&!e.disabled&&!e.readOnly){markField(e,false);missing++}
 }
 let attached=false
 if(attachment){
  const files=[...document.querySelectorAll('input[type=file]')].filter(e=>{
   const label=[e.id,e.name,e.getAttribute('aria-label'),e.labels?.[0]?.innerText].join(' ')
   return !e.disabled&&!e.files.length&&/resume|简历|\bcv\b/i.test(label)&&!/cover|求职信|photo|照片/i.test(label)&&(!e.accept||/pdf|\*\//i.test(e.accept))
  })
  if(files.length===1){
   const dt=new DataTransfer()
   dt.items.add(new File([Uint8Array.from(atob(attachment.pdf),c=>c.charCodeAt(0))],attachment.name,{type:'application/pdf'}))
   files[0].files=dt.files
   for(const ev of ['input','change'])files[0].dispatchEvent(new Event(ev,{bubbles:true}))
   attached=files[0].files.length===1
  }
 }
 return {count,missing,attached}
}
action('refresh',()=>refresh())
async function wdOpen(force=false,opened=[]){
 const tabs=await chrome.tabs.query({})
 for(const raw of $('sites').value.split(/\s+/).filter(Boolean)){
  if(!isWD(raw))throw Error('请填写有效的 Workday 招聘站 HTTPS 地址')
  const u=new URL(raw)
  if(!force&&tabs.some(t=>isWD(t.url)&&(globalThis.jobMode==='full'?new URL(t.url).searchParams.get('q')!=='intern':new URL(t.url).searchParams.get('q')==='intern')&&new URL(t.url).host===u.host&&new URL(t.url).pathname.endsWith(u.pathname)&&!/\/job\/|\/apply|\/login/i.test(t.url)))continue
  if(globalThis.jobMode==='full'){if(u.searchParams.get('q')==='intern')u.searchParams.delete('q')}else if(!u.searchParams.has('q'))u.searchParams.set('q','intern')
  const tab=await chrome.tabs.create({url:u.href,active:force});opened.push({id:tab.id,url:u.href})
 }
}
async function readTab(t){
 let fault
 for(let i=0;i<20;i++){
  try{
   const [r]=await chrome.scripting.executeScript({target:{tabId:t.id},func:readPage})
   if(r?.result?.length)return r.result
   fault=null
  }catch(e){
   if(/No tab|closed|permission|Cannot access/i.test(e.message))throw e
   fault=e
  }
  await new Promise(r=>setTimeout(r,1000))
 }
 if(fault)throw fault
 return []
}
const seen=new Set(),fresh=new Set()
let skipped=0
function identity(id){
 const raw=String(id||'').split(/[?#]/)[0].replace(/\/+$/,'')
 if(!raw||/:(undefined|null|)$/.test(raw))return ''
 if(raw.startsWith('wd:'))return raw.replace(/\/[a-z]{2}-[A-Z]{2}\//,'/')
 return raw
}

function advanceList(){
 const nc=location.hostname==='www.nowcoder.com'
 if(nc&&!location.pathname.includes('/jobs/intern/center'))return '页面已切换'
 if(!nc&&(!location.hostname.endsWith('.myworkdayjobs.com')&&!location.hostname.endsWith('.myworkdaysite.com')||/\/job\/|\/apply|\/login/i.test(location.pathname)))return '页面已切换'
 const controls=nc?'.el-pagination button.btn-next':'button[data-automation-id="paginationNextButton"],button[data-automation-id="nextPageButton"],button[aria-label="Next Page" i],button[aria-label="Go to next page" i],button[aria-label="下一页"]'
 const candidates=[...document.querySelectorAll(controls)].filter(b=>b.getClientRects().length&&!b.closest('form'))
 if(candidates.length!==1)return '未找到唯一的下一页按钮，请手动翻页'
 const b=candidates[0]
 if(b.disabled||b.getAttribute('aria-disabled')==='true')return '已到末页'
 b.click()
 return 'ok'
}
async function moveList(t,old){
 const [step]=await chrome.scripting.executeScript({target:{tabId:t.id},func:advanceList})
 if(step?.result!=='ok')return {note:typeof step?.result==='string'?step.result:'无法翻页'}
 const previous=new Set(old.map(x=>x.id))
 for(let i=0;i<16;i++){
  await new Promise(r=>setTimeout(r,750))
  const [result]=await chrome.scripting.executeScript({target:{tabId:t.id},func:readPage})
  const rows=result?.result
  if(rows?.length&&rows.some(x=>!previous.has(x.id)))return {rows}
 }
 return {note:'翻页后列表未变化，请检查页面'}
}
const cursors=new Map()
let scanning=false
function persist(){return chrome.storage.local.set({seenIds:[...seen],freshIds:[...fresh],savedJobs:[...jobs.values()],positions:[...cursors],queue:[...selected],lastScan:Date.now()})}
function saveQueue(){return chrome.storage.local.set({queue:[...selected]})}
function ingest(rows){
 let added=0,duplicates=0,outside=0
 for(const j of rows){
  const key=identity(j.id)
  if(!key||!j.title||(!j.city&&!j.country))continue
  if(seen.has(key)){duplicates++;skipped++;continue}
  if(!eligible(j)){
   if(/实习|\bintern(?:s|ship)?\b/i.test(j.title+' '+j.type)&&!mainland(j.city,j.country))outside++
   continue
  }
  seen.add(key);jobs.set(j.id,j);fresh.add(j.id);added++
 }
 return {added,matched:added,duplicates,outside}
}
async function scan(next,onlyNewSites=false){
 if(scanning||ncRunning)return
 if(globalThis.jobMode!=='full'&&+$('max').value&&+$('min').value>+$('max').value)throw Error('最低日薪不能高于最高日薪')
 liveTitles.clear();fresh.clear();skipped=0
 scanning=true
 for(const k of ['scan','more','clear'])$(k).disabled=true
 const before=jobs.size,notes=new Map(),tasks=[]
 let read=0,failed=0
 function report(label){statusText([label,...[...notes].map(([n,s])=>n+'　'+s)].join('\n'))}
 function update(n,s){notes.set(n,s);report('正在更新 · 已有 '+jobs.size+' 个岗位')}
 function track(n,fn){
  update(n,'读取中…')
  tasks.push(Promise.resolve().then(fn).catch(e=>{failed++;update(n,'读取失败，已保留记录 · '+e.message)}))
 }
 async function pages(name,key,limit,fetchPage){
  let pos=next?cursors.get(key)||0:0
  if(pos===-1&&next){update(name,'已读完，点一键查新可复查首页');return}
  const restart=pos===-1
  if(restart)pos=0
  let count=0,hits=0,added=0,excluded=0
  for(let i=0;i<5;i++){
   const rows=await fetchPage(pos)
   if(!Array.isArray(rows))throw Error('返回格式异常')
   if(!rows.length&&rows.total>pos)throw Error('分页提前返回空数据，请继续获取重试')
   const r=ingest(rows)
   read+=rows.length
   added+=r.added;hits+=r.matched;count+=rows.length
   excluded+=r.outside
   pos+=rows.length
   const end=!rows.length||(Number.isFinite(rows.total)?pos>=rows.total:rows.length<limit)
   cursors.set(key,end?-1:pos)
   await persist()
   render()
   update(name,(restart?'从头查新 · ':'')+'读取 '+count+' · 新增大陆岗位 '+added+(excluded?' · 地区排除 '+excluded:'')+(end?' · 已读完':' · 已读至 '+pos))
   if(end||r.added)break
  }
 }
 try{
  const overseas=await useOverseas();if(!overseas&&globalThis.jobMode==='full')throw Error('全职查新需要启用外企来源并检查网络')
  if(overseas)for(const [key,site] of [['gh','Greenhouse'],['lv','Lever']]){
   for(const c of new Set($(key).value.trim().split(/[,，\s]+/).filter(Boolean))){
    const name=site+' · '+c
    track(name,async()=>{
     const {count,rows}=await fetchBoard(site,c)
     for(const j of rows)liveTitles.set(j.id,j.title)
     const r=ingest(rows);read+=count
     update(name,'读取 '+count+' · 大陆岗位 '+rows.length+' · 重复 '+r.duplicates+' · 新增 '+r.added)
     render();await persist()
    })
   }
  }
  if(!onlyNewSites||!overseas){
  if(overseas)for(const c of new Set($('companies').value.split(/[,，\s]+/).filter(Boolean))){
   const n='SmartRecruiters · '+c
   track(n,()=>pages(n,'sr:'+c,100,o=>sr(c,o)))
  }
  if(globalThis.jobMode==='full')update('全职','仅查支持全职的渠道')
  else if($('appid').value&&$('secret').value){
   const keyword=$('sxq').value.trim()
   track('实习僧',()=>pages('实习僧','sx:'+keyword,30,async o=>(await sx('intern/search',{keyword,page:Math.floor(o/30)+1,limit:30})).map(fromSX)))
  }else update('实习僧','未填写商户凭据，本轮跳过')
  if(globalThis.jobMode!=='full'&&!next)track('牛客首页',async()=>{
   const rows=await nc(),r=ingest(rows)
   read+=rows.length
   await persist()
   update('牛客首页','读取 '+rows.length+' · 重复 '+r.duplicates+' · 新增 '+r.added)
   render()
  })
  try{
   const opened=[]
   if(overseas)await wdOpen(false,opened).catch(e=>update('Workday',e.message))
   const tabs=await chrome.tabs.query({})
   const ncURL='https://www.nowcoder.com/jobs/intern/center'
   if(globalThis.jobMode!=='full'&&!tabs.some(t=>(t.pendingUrl||t.url||'').startsWith(ncURL))){
    try{const t=await chrome.tabs.create({url:ncURL,active:false});tabs.push({id:t.id,url:ncURL})}
    catch(e){update('牛客列表',e.message)}
   }
   const visited=new Set()
   for(const tab of opened)if(!tabs.some(t=>t.id===tab.id&&allowed(t.pendingUrl||t.url)))tabs.push(tab)
   let n=0,w=0
   for(const t of tabs){
    const u=t.pendingUrl||t.url
    if(globalThis.jobMode==='full'&&u?.startsWith(ncURL))continue
    if(!overseas&&!u?.startsWith(ncURL))continue
    if(!allowed(u)||/\/job\/|\/jobs\/detail\/|\/apply|\/login/i.test(u))continue
    if(!isWD(u)&&!u.includes('careers.smartrecruiters.com')&&!u.includes('/jobs/intern/center'))continue
    const base=new URL(u)
    base.hash=''
    if(visited.has(base.href))continue
    visited.add(base.href)
    if(isWD(u))w++
    const name=new URL(u).hostname+' · 列表 '+(++n)
    track(name,async()=>{
     let rows=await readTab(t)
     if(!rows.length){update(name,'未读到卡片，请检查加载、验证或页面格式');return}
     let count=0,dup=0,added=0
     const isNCList=u.includes('/jobs/intern/center')
     const maxFlips=isNCList?12:4
     for(let i=0;i<maxFlips;i++){
      const r=ingest(rows)
      read+=rows.length;count+=rows.length;dup+=r.duplicates;added+=r.added
      await persist();render()
      const info='读取 '+count+' · 重复 '+dup+' · 新增 '+added+' · 翻页 '+i+' 次'
      update(name,info)
      if(i===maxFlips-1)break
      if(isNCList){
       if(added>=80||(i>0&&r.added===0&&rows.length>0))break
      }else{
       if((!next&&added)||(i>0&&r.added)||!isWD(u))break
      }
      const moved=await moveList(t,rows)
      if(!moved.rows){update(name,info+' · '+moved.note);break}
      rows=moved.rows
     }
    })
   }
   if(overseas&&!w&&!notes.has('Workday'))update('Workday','未找到职位列表，打开搜索页后重试')
  }catch(e){update('标签页',e.message)}
  }
  await Promise.all(tasks)
  render();await persist()
  report((read?(failed?'部分来源读取失败':'更新完成'):'本轮未读取到岗位，以下为缓存')+' · 本轮读取 '+read+' · 新增 '+(jobs.size-before)+' · 累计 '+jobs.size+' · 当前可见 '+visible().length+(read&&jobs.size===before?'\n本轮无新增。继续获取会向后翻页；到末页后可换关键词或新增企业。':''))
 }finally{
  scanning=false;window.drawNC?.()
  for(const k of ['scan','more','clear'])$(k).disabled=false
 }
}
$('newOnly').onchange=()=>render()
action('reset',async()=>{
 $('newOnly').checked=false
 for(const k of ['inc','exc','ban','min','max'])$(k).value=''
 $('unknown').checked=true;$('degree').checked=false
 await chrome.storage.local.set({prefs:values()});render()
})
action('clear',async()=>{
 if(!confirm('清空缓存岗位和待申请队列？保留已查、已投历史和筛选设置。'))return
 jobs.clear();ratings.clear();fresh.clear();selected.clear();cursors.clear();await persist();render()
 $('hint').textContent='下一次从第一批重新读取。'
 statusText('已清空列表，已查和已投记录仍保留。')
})
action('scan',()=>scan(false));action('more',()=>scan(true))
action('nc',()=>chrome.tabs.create({url:'https://www.nowcoder.com/jobs/intern/center'}))
action('wd',()=>wdOpen(true))
action('all',()=>{const rows=visible().filter(j=>!done.has(j.id));selected=new Set(selected.size===rows.length?[]:rows.map(j=>j.id));render()})
action('quick',async()=>{
 if(scanning||busy)return statusText('正在处理，请稍后再试')
 const candidates=()=>visible().filter(j=>jobLink(j.url)&&!done.has(j.id)&&hasCV(cvFor(j)))
 if(!($('newOnly').checked&&candidates().some(j=>currentListing(j,liveTitles))))await scan(false,true)
 const logs=await chrome.storage.local.get(null)
 const pending=await chrome.storage.session.get(null)
 const openTabs=await chrome.tabs.query({})
 const list=candidates().filter(j=>!logs["log:"+j.id]&&currentListing(j,liveTitles)&&!isOpenJob(j.id,pending,openTabs))
 if(!list.length){$('hint').textContent='未找到可直接申请的岗位。请检查简历导入、筛选和来源状态。已打开或未在本轮确认的岗位会跳过。';return}
 selected=new Set(list.map(j=>j.id));render();await apply(list[0])
})

action('queue',async()=>{if(!selected.size)throw Error('请先勾选岗位，每次打开一个申请页。');await apply(jobs.get([...selected][0]))})
function syncDirections(data){
 for(const [key,name] of Object.entries(data)){
  if(/^direction:custom_[a-f0-9-]{36}$/.test(key)&&typeof name==='string'&&name.trim())cvs[key.slice(10)]=[name,'']
 }
 for(const id of ['slotType','atsSlot']){
  for(const [key,[label]] of Object.entries(cvs)){
   if(![...$(id).options].some(o=>o.value===key))$(id).add(new Option(label,key))
  }
 }
}
$('addDirection').onclick=async()=>{
 const name=$('directionName').value.trim()
 if(!name||name.length>32)return sayHub('请输入 1 到 32 个字的简历方向')
 await deskReady
 const data=await chrome.storage.local.get(null)
 syncDirections(data)
 let key=[...$('slotType').options].find(o=>o.textContent===name)?.value
 if(!key){
  key='custom_'+crypto.randomUUID()
  const field='direction:'+key
  await chrome.storage.local.set({[field]:name})
  data[field]=name;syncDirections(data)
 }
 showFiles(data)
 $('slotType').value=key
 $('slotType').dispatchEvent(new Event('input',{bubbles:true}))
 $('slotType').dispatchEvent(new Event('change',{bubbles:true}))
 $('directionName').value=''
 $('addDirectionBox').open=false
 render()
}

const imported=new Set()
function hasCV(key){return !!cvs[key]&&(bundledCV||imported.has(key))}
function showFiles(data){
 syncDirections(data)
 const box=$('cvFiles');box.replaceChildren()
 for(const [key,[label]] of Object.entries(cvs)){
  if(![...$('defaultCV').options].some(o=>o.value===key))$('defaultCV').add(new Option(label,key))
  const slot='pdf:'+key
  const filename='filename:'+key
  if(data[slot])imported.add(key)
  const status=el('small','')
  function update(){status.textContent=label+' · '+(imported.has(key)?(data[filename]||'已导入'):bundledCV?'内置':'待导入')}
  update()
  const picker=el('input','');picker.type='file';picker.accept='.pdf';picker.setAttribute('aria-label',label)
  picker.onchange=async()=>{
   try{
    const f=picker.files[0]
    if(!f)return
    if(f.size>1800000)throw Error('PDF 超过 1.8 MB')
    const bytes=new Uint8Array(await f.arrayBuffer())
    if(!validPDF(bytes))throw Error('请选择有效 PDF')
    let raw=''
    for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192))
    await chrome.storage.local.set({[slot]:btoa(raw),[filename]:f.name})
    data[filename]=f.name
    imported.add(key);update();render()
   }catch(e){showError(e)}finally{picker.value=''}
  }
  box.append(status,picker,btn('移除导入文件',async()=>{
   await chrome.storage.local.remove([slot,filename]);imported.delete(key);update();render()
  }))
 }
}
async function init(){
 const data=await chrome.storage.local.get(null)
 for(const [k,v] of data.cvChoice||[])cvChoice.set(k,v)
 done=new Set(data.done||[])
 const receipts=data
 showFiles(receipts)
 $('defaultCV').value=receipts.defaultCV||''
 $('defaultCV').onchange=async()=>{await chrome.storage.local.set({defaultCV:$('defaultCV').value});render()}
 
 
 for(const key of Object.keys(receipts))if(key.startsWith('receipt:'))done.add(key.slice(8))
 for(const id of [...(data.seenIds||[]),...done,...(data.savedJobs||[]).map(j=>j.id)])if(identity(id))seen.add(identity(id))
 for(const id of data.freshIds||[])fresh.add(id)
 for(const j of data.savedJobs||[])if(eligible(j,"full")||eligible(j,"intern"))jobs.set(j.id,j)
 for(const [k,v] of data.positions||[])cursors.set(k,v)
 selected=new Set(data.queue||[])
 if(data.boardId)boardId=data.boardId
 else await chrome.storage.local.set({boardId})
 if(jobs.size)statusText('已恢复 '+jobs.size+' 条本地缓存，重新筛选可更新列表。')
 for(const k of keys){
  const e=$(k)
  if(data.prefs?.[k]!=null)e[e.type==='checkbox'?'checked':'value']=data.prefs[k]
  e.oninput=()=>{chrome.storage.local.set({prefs:values()});render()}
 }
 if((data.techBlacklistVersion||0)<2&&typeof TECH_STACK_BLACKLIST!=='undefined'){
  const goUnban=new Set(['golang','go开发','go工程师','go后端','go语言'])
  const cur=$('exc').value.split(/[，,、;；\n]+/).map(s=>s.trim()).filter(s=>s&&!goUnban.has(s.toLowerCase()))
  const norm=new Set(cur.map(s=>s.toLowerCase()))
  const merged=[...cur,...TECH_STACK_BLACKLIST.filter(w=>!norm.has(w.toLowerCase()))]
  $('exc').value=merged.join(',')
  await chrome.storage.local.set({prefs:values(),techBlacklistVersion:2})
 }
 if((data.foreignPoolVersion||0)<2){
  const mergeCsv=(el,extras)=>{
   const list=el.value.split(/[,，\s]+/).map(s=>s.trim()).filter(Boolean)
   const seenSet=new Set(list.map(s=>s.toLowerCase()))
   for(const x of extras)if(!seenSet.has(x.toLowerCase())){seenSet.add(x.toLowerCase());list.push(x)}
   el.value=list.join(',')
  }
  mergeCsv($('gh'),['riotgames','payoneer','canonical','duolingo','worldquant','mongodb','jumptrading','landor','agoda','appier','airbnb','adyen','databricks','purestorage'])
  mergeCsv($('lv'),['veeva','weride','ekimetrics'])
  const curSites=$('sites').value.split(/\s+/).filter(Boolean)
  for(const u of ['https://nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite','https://intel.wd1.myworkdayjobs.com/en-US/External','https://amd.wd1.myworkdayjobs.com/AMD','https://paypal.wd1.myworkdayjobs.com/jobs','https://cadence.wd1.myworkdayjobs.com/External_Careers']){
   if(!curSites.includes(u))curSites.push(u)
  }
  $('sites').value=curSites.join('\n')
  await chrome.storage.local.set({prefs:values(),foreignPoolVersion:2})
 }
 if(/^Continental,BoschGroup$/i.test($('companies').value.trim()))$('companies').value+=',QIMA,HmGroup'
 if($('sites').value.trim()==='https://nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite')$('sites').value+='\nhttps://intel.wd1.myworkdayjobs.com/en-US/External'
 render();await Promise.all([historyView(),refresh()])
}
const deskReady=init();deskReady.catch(showError)

// Only open the Workday application-method chooser, never submit a form.
async function openWorkdayForm(id,url){
 for(let i=0;i<12;i++){
  await new Promise(r=>setTimeout(r,650))
  const tab=await chrome.tabs.get(id).catch(()=>null)
  if(!tab||!tab.active)return
  if(tab.status!=='complete'||!tab.url)continue
  if(new URL(tab.url).origin!==new URL(url).origin)return
  const [r]=await chrome.scripting.executeScript({target:{tabId:id},func:()=>{
   if(!location.pathname.includes('/job/')||/apply|application/i.test(location.pathname.split('/').pop())||document.querySelector('form input:not([type=hidden])'))return false
   const a=document.querySelector('[data-automation-id="adventureButton"],[data-automation-id="applyButton"]')
   if(!a||!a.getClientRects().length||a.closest('form')||!/^(apply|申请|立即申请)$/i.test(a.innerText.trim()))return false
   a.click();return true
  }})
  if(r.result)return
 }
}

chrome.runtime.onMessage.addListener((m,sender,reply)=>{
 if(!['next','receipt'].includes(m.kind)||m.boardId!==boardId||!sender.tab)return
 ;(async()=>{
  const k='apply:'+sender.tab.id,entry=(await chrome.storage.session.get(k))[k]
  if(!entry||entry.boardId!==boardId||!sameApplication(entry,new URL(sender.url))||!jobs.has(entry.id))return reply('已失效，请回到助手。')
  if(m.kind==='receipt'){
   const url=new URL(sender.url)
   if(!entry.cv||!(/\/(thanks|confirmation)$/.test(url.pathname)))return reply('回执不匹配')
   done.add(entry.id);selected.delete(entry.id);await chrome.storage.local.set({done:[...done]});render();$('hint').textContent='官网确认投递成功 · '+entry.title
   return reply('已记录')
  }
  await chrome.storage.session.remove(k)
  if(m.completed)await mark(jobs.get(entry.id),true)
  if(!selected.size)return reply('队列已结束')
  const next=jobs.get([...selected][0])
  if(!next||next.site==='实习僧'||busy)return reply('请回到助手继续')
  await apply(next)
  reply('已打开下一条')
 })().catch(e=>{showError(e);reply('请回到助手检查')})
 return true
})


