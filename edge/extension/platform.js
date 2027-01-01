// All page reads stay in this isolated world until the user opens the desk.
;(()=>{
 const cityNames=new Set(bossCities.map(c=>c[1]))
 const site={'www.zhipin.com':'boss','www.nowcoder.com':'nc','www.shixiseng.com':'sx'}[location.hostname]
 if(!site||location.protocol!=='https:')return
 const list=()=>({boss:/^\/web\/geek\/job/,nc:/^\/jobs\/(?!detail\/)/,sx:/^\/interns/})[site].test(location.pathname)
 const norm=s=>String(s||'').normalize('NFKC').replace(/\s+/g,' ').trim()
 const compact=s=>norm(s).replace(/\s/g,'')
 const text=e=>norm(e?.innerText||e?.textContent)
 const shown=e=>e?.isConnected&&e.getClientRects().length&&!e.disabled&&!e.closest('[hidden],[aria-disabled=true],.disabled')&&getComputedStyle(e).visibility!=='hidden'
 const all=(q,root=document)=>[...root.querySelectorAll(q)].filter(shown)
 const pathRE={boss:/^\/job_detail\/[\w.-]+\/?$/,nc:/^\/jobs\/detail\/[\w.-]+\/?$/,sx:/^\/intern\/inn_[\w-]+\/?$/}
 const risk=/劳务派遣|人力外包|电话销售|房产经纪|乐有家|培训贷|付费培训|地推专员|招商加盟|销售邀约|招聘中介|外包驻场/
 const focus=/腾讯|百度|美团|京东|滴滴|字节跳动|阿里巴巴|网易|拼多多|小米|华为|快手|小红书|蚂蚁集团|DeepSeek|英伟达|微软/i
 // Only a workbench launch may touch the source filter. Never override later user choices.
 if(site==='boss'&&/^#bi-(intern|full)$/.test(location.hash)){
  const want=location.hash==='#bi-intern'?'实习':'全职'
  const code=want==='实习'?'1902':'1901'
  const initial=location.href
  let opened=false,selected=false,ended=false
  const end=msg=>{
   if(ended)return
   ended=true;clearInterval(timer);document.removeEventListener('pointerdown',interrupt,true)
   if(location.hash===new URL(initial).hash)history.replaceState(history.state,'',location.pathname+location.search)
   if(!msg)return
   const tip=document.createElement('div')
   tip.textContent='BossIntern · '+msg
   tip.style.cssText='position:fixed;top:82px;right:24px;z-index:2147483640;background:#17283c;color:white;border-radius:12px;padding:12px 18px;pointer-events:none'
   document.body.append(tip);setTimeout(()=>tip.remove(),5000)
  }
  function interrupt(e){if(e.isTrusted)end('已交由手动筛选')}
  document.addEventListener('pointerdown',interrupt,true)
  const started=Date.now()
  const timer=setInterval(()=>{
   if(!list())return end()
   if(Date.now()-started>10500)return end('未能确认求职类型，请核对网站筛选')
   const group=all('.filter-condition .is-select,.filter-condition .filter-item,.filter-condition .select-item,.filter-condition .select-wrap,.filter-select-box,.filter-select').find(g=>[...g.querySelectorAll('.placeholder-text,.select-label,.filter-label,.label')].some(x=>text(x)==='求职类型')||text(g).startsWith('求职类型'))
   if(!group)return
   const current=text(group.querySelector('.current-select,.select-text,.selected-value'))
   const checked=[...group.querySelectorAll('.active,.checked,[aria-selected=true]')].map(text).filter(t=>['实习','全职','不限','兼职'].includes(t))
   if(current===want||text(group.querySelector('.placeholder-text'))===want||checked.length===1&&checked[0]===want||/[(（]1[)）]/.test(current)&&new URL(location.href).searchParams.get('jobType')===code&&!checked.length)return end('来源已选'+want)
   if(Date.now()-started<1300||selected)return
   const options=all('li,[role=option],.option,.select-option,.dropdown-item',group).filter(x=>text(x)===want&&!x.closest('a,form'))
   if(options.length===1){selected=true;options[0].click();return}
   const trigger=group.querySelector('.current-select,.placeholder-text,.select-text')
   if(!opened&&shown(trigger)&&!trigger.closest('a,form')){opened=true;trigger.click()}
  },250)
 }
 function readBoss(card,node,includePay){
  if(!node)return {title:''}
  const selector='.job-salary,.salary,.salary-text,.job-salary-text,[class*="salary"],.red'
  const salary=card.querySelector(selector)
  const clone=node.cloneNode(true)
  clone.querySelectorAll(selector).forEach(e=>e.remove())
  const full=norm(clone.textContent)
  const tail=full.match(/(?:\s+|^)([\d\uE000-\uF8FF□\uFFFD.]+\s*(?:[-~–至]\s*[\d\uE000-\uF8FF□\uFFFD.]+)?(?:[kK万千]|元\/(?:天|月|时))(?:[·•][\d\uE000-\uF8FF□\uFFFD]+薪)?|薪资面议|面议)$/)
  const title=norm(tail?full.slice(0,tail.index):full)
  if(!includePay)return {title}
  const raw=text(salary)||tail?.[1]||''
  if(!/[\uE000-\uF8FF□\uFFFD]/.test(raw))return {title,pay:raw}
  // Render only the salary string in its loaded page font. No screenshot or digit inference.
  const fallback={title,pay:'薪资见原页'}
  if(!salary||raw.length>32||/[□\uFFFD]/.test(raw))return fallback
  try{
   const family=getComputedStyle(salary).fontFamily
   if(![...document.fonts].some(f=>f.status==='loaded'&&family.includes(f.family.replace(/["']/g,''))))return fallback
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
   const font='28px '+family
   ctx.font=font;canvas.width=Math.ceil(ctx.measureText(raw).width)+8;canvas.height=40
   ctx.font=font;ctx.fillStyle='#bc4329';ctx.fillText(raw,4,30)
   return {title,payImage:canvas.toDataURL()}
  }catch{return fallback}
 }

 function items(includePay=false){
  if(!list())return []
  const jobs=new Map()
  const selectors={boss:'.job-card-wrapper,.job-card-box,.job-primary',nc:'.job-card-item',sx:'a[href*="/intern/inn_"]'}
  for(const el of all(selectors[site])){
   let card=el,a=site==='sx'?el:el.querySelector(site==='boss'?'a[href*="/job_detail/"]':'a[href*="/jobs/detail/"]')
   if(site==='boss'&&el.parentElement.closest(selectors.boss))continue
   if(site==='sx'){
    if(location.search.includes('keyword=')&&a.searchParams?.get('pcm')!=='pc_SearchList'&&new URL(a.href).searchParams.get('pcm')!=='pc_SearchList')continue
    card=a.parentElement
    for(let n=0;n<6&&card;n++,card=card.parentElement){
     if(new Set([...card.querySelectorAll(selectors.sx)].map(x=>x.pathname)).size!==1){card=null;break}
     if([...card.querySelectorAll('a[href^="javascript:"]')].some(x=>text(x))||card.querySelector('a[href*="/com/"],.company-name,.company_name,.com-name,.com_name,.com a,.company .name'))break
    }
    if(!card||new Set([...card.querySelectorAll(selectors.sx)].map(x=>x.pathname)).size!==1)continue
   }
   const company=(site==="sx"&&[...card.querySelectorAll('a[href^="javascript:"]')].map(text).find(Boolean))||text(card.querySelector('.company-name,.company_name,.com-name,.com_name,.com a,.company-text .name,.company .name,a[href*="/com/"]'))||text(card.querySelector('.boss-name'))
   const titleNode=site==='sx'?card.querySelector('a.title,.job-name,.job-title')||a:card.querySelector('.job-name,.job-title,h3,h4')||a
   let {title,pay,payImage}=site==='boss'?readBoss(card,titleNode,includePay):{title:text(titleNode),pay:text(card.querySelector('.job-salary,.salary,.day,.money'))}
   if(site==='sx'){title=text(a).replace(/[\ue000-\uf8ff]+$/g,'');if(/[\ue000-\uf8ff]/.test(pay))pay=''}
   if(!pay&&site==='boss'&&!includePay)pay=text(card.querySelector('.salary,.job-salary,.salary-text'))
   if(!title||!company||title.length>150||company.length>100)continue
   const path=a?.origin===location.origin&&pathRE[site].test(a.pathname)?a.pathname:''
   if(!path&&site!=='boss')continue
   let city=text(card.querySelector('.job-area,.company-location,.job-city,.city,.job-address,.job-info-item.city'))||[...card.querySelectorAll('.job-info-item')].map(text).find(t=>/^[一-龥]{2,6}$/.test(t)&&!/学历|经验|实习|可投|学业|留用|转正|不限|本科|硕士|招聘|应届/.test(t))||(site==='sx'?((card.innerText||'').split('\n').find(t=>/[|｜]/.test(t)&&/周|个月/.test(t))||'').split(/[|｜]/)[0].trim():'')
   const raw=text(card)
   if(site==='nc')city=[city,...raw.split(/[\s·|｜,，/]+/)].find(v=>cityNames.has(v.replace(/市$/,'')))||''
   if(site==='sx')city=(raw.match(/([一-龥]{2,9})\s*[|｜]\s*[^|｜]*天\/周/)?.[1]||city).replace(/市$/,'')
   const kind=positionKind(title,site==='sx'&&/天\/周/.test(raw)&&/个月/.test(raw)?raw+' 实习':raw)
   const flag=risk.exec(company+' '+title+' '+raw)?.[0]||''
   const applied=/继续沟通|已沟通|(?<!未)已投递|已申请/.test(raw)
   const tag=applied?'已操作':flag?'核对 · '+flag:focus.test(company)?'重点企业':/未融资/.test(raw)?'未融资':''
   const id=site+':'+(path||JSON.stringify([company,title,city]))
   if(!jobs.has(id))jobs.set(id,{card,data:{kind,id,site,path,title,pay,payImage,company,city,tag,applied,flag,...evidence(raw),jd:text(card.querySelector('.job-description,.job-desc,.job-requirements')).slice(0,1500)}})
  }
  return [...jobs.values()]
 }
 let pill,observer,timer
 const chips=new Map()
 function paint(){
  observer.disconnect()
  try{
   const rows=items(),live=new Set(rows.map(r=>r.card))
   for(const [card,slot] of chips)if(!live.has(card)){slot.remove();chips.delete(card)}
   for(const {card,data:j} of rows){
    let slot=chips.get(card)
    if(!j.tag){slot?.remove();chips.delete(card);continue}
    if(!slot||!card.contains(slot)){
     slot=document.createElement('span');slot.attachShadow({mode:'open'}).append(document.createElement('span'))
     // Recreate the label only when the host card is recycled.
     const shadow=slot
     slot.style.cssText='display:inline-flex;pointer-events:none;max-width:100%;vertical-align:middle'
     card.append(shadow);chips.set(card,slot)
    }
    slot.title=j.tag
    slot.style.color=j.applied?'#6254ae':j.tag==='重点企业'?'#04745c':'#974600'
    slot.style.background=j.applied?'#f0ebff':j.tag==='重点企业'?'#def8ef':'#fff0d6'
    slot.style.borderRadius='7px';slot.style.padding='2px 7px'
    slot.style.font='600 12px/18px system-ui'
    slot.shadowRoot.firstChild.textContent=j.tag
   }
   if(!rows.length){pill?.remove();pill=null;return}
   if(!pill){
    pill=document.createElement('div')
    pill.style.cssText='position:fixed;bottom:22px;right:22px;z-index:2147483640'
    const root=pill.attachShadow({mode:'open'}),btn=document.createElement('button')
    btn.style.cssText='cursor:pointer;color:white;background:#152238;border:none;padding:12px 18px;font:600 13px system-ui;border-radius:24px;box-shadow:0 5px 22px #16253b36'
    btn.onclick=e=>{if(e.isTrusted)chrome.runtime.sendMessage({type:'openDesk'})}
    root.append(btn);document.body.append(pill)
   }
   pill.shadowRoot.firstChild.textContent='BossIntern  ·  重点 '+rows.filter(x=>x.data.tag==='重点企业').length+'   待核对 '+rows.filter(x=>x.data.flag).length+'   查看清单 ↗'
  }finally{observer.observe(document.body,{childList:true,subtree:true,characterData:true})}
 }
 if(list()){
  observer=new MutationObserver(()=>{if(!timer)timer=setTimeout(()=>{timer=null;paint()},350)})
  paint()
 }
 const desk=chrome.runtime.getURL('index.html')
 chrome.runtime.onMessage.addListener((m,s,reply)=>{
  if(m.type==='source'&&s.id===chrome.runtime.id)reply({site,path:location.pathname,list:list()})
  if(s.url===desk&&s.id===chrome.runtime.id&&m.type==='searchNC'&&site==='nc'&&list()){
   const el=document.querySelector('input[placeholder*="公司名或职位名"],input[placeholder*="职位名称"]')
   if(!el||!el.getBoundingClientRect().width)return reply(false)
   if(el.dataset.biSearched!==m.query){
    el.dataset.biSearched=m.query
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,m.query)
    el.dispatchEvent(new Event('input',{bubbles:true}))
    awaitSearch()
    async function awaitSearch(){
     await new Promise(r=>setTimeout(r,200))
     if(!el.isConnected||el.value!==m.query)return
     for(let p=el.parentElement,i=0;p&&i<4;i++,p=p.parentElement){
      const btn=all('button,[role="button"],.search-btn,.search-button,span,div',p).find(x=>compact(text(x))==='搜索'&&!x.closest('a'))
      if(btn){btn.click();return}
     }
     for(const type of ['keydown','keypress','keyup'])el.dispatchEvent(new KeyboardEvent(type,{key:'Enter',code:'Enter',keyCode:13,which:13,bubbles:true}))
    }
   }
   reply(true);return
  }
  if(s.url===desk&&m.type==='list'&&list())reply(items(true).map(x=>x.data))
 })
 const blocked=()=>/安全验证|验证码|请完成验证|登录后申请|请先登录|扫码登录|操作频繁|过于频繁|访问频繁|达到上限|额度不足|沟通机会|次数已达上限|选择简历|选择投递简历|补充信息|完善简历|确认投递|确认申请|上传简历|申请失败|投递失败|未投递成功|已截止|已下线/.test(document.body.innerText)
 const wait=ms=>new Promise(r=>setTimeout(r,ms))
 const changed=()=>new Promise(resolve=>{
  const observer=new MutationObserver(done),timer=setTimeout(done,500)
  function done(){clearTimeout(timer);observer.disconnect();resolve()}
  observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class','hidden']})
 })
 const has=(root,j)=>[j.title,j.company].every(v=>v&&compact(text(root)).includes(compact(v)))
 function target(j,policy){
  if(blocked()||/已向BOSS发送消息|已成功向BOSS发送|已发送消息|投递成功|申请成功|简历已投递|申请已完成/.test(document.body.innerText))return null
  let root=document.body
  if(site==='boss'){
   const row=items().find(x=>x.data.id===j.id)
   if(!row||reason({...row.data,pay:row.data.pay||j.pay},policy)||row.data.title!==j.title||row.data.company!==j.company||row.data.applied||!has(row.card,j)||!row.card.closest('.active')&&!row.card.querySelector('.active'))return null
   root=all('.job-detail-box,.job-detail-container,.job-detail,.job-detail-body,.job-detail-card').find(e=>!e.contains(row.card)&&has(e,j))
   if(!root)return null
  }else{
   if(location.pathname!==j.path||!pathRE[site].test(j.path)||!has(root,j))return null
   if(/直达官网|官网投递|跳转官网|去官网申请|投递邮箱|已申请|已投递/.test(text(root)))return null
   const headings=all('h1,.job-title,.position-name,.new_job_name');if(headings.some(h=>reason({...j,title:text(h)}, {...policy,allow:''})||(['intern','full'].includes(positionKind(text(h)))&&positionKind(text(h))!==policy.mode)))return null
   if(headings.length&&!headings.some(h=>compact(text(h)).includes(compact(j.title))))return null
  }
  const pattern={boss:/^立即沟通$/,nc:/^(立即申请|投递简历|立即投递|一键投递)$/,sx:/^(投个简历|投递简历|立即投递)$/}[site]
  const choices=all('button,[role=button],a,.resume_apply,.deliver,.deliver-btn,span,div',root).filter(e=>e.children.length<4&&pattern.test(compact(text(e)))&&!e.closest('aside,form,[class*="recommend"],[class*="similar"],[role=dialog],a[href^="http"],a[href^="/"]'))
  const buttons=choices.filter(e=>!choices.some(other=>other!==e&&e.contains(other)))
  return buttons.length===1?buttons[0]:null
 }

 function inspect(j,c){
  const root=site==='boss'?all('.job-detail-box,.job-detail-container,.job-detail,.job-detail-body,.job-detail-card').find(e=>!e.closest('.job-card-wrapper')&&has(e,j)):document.body
  if(!root)return {why:'详情待核实'}
  const desc=all('.job-sec-text,.job-detail-section .text,.job-description,.job-desc,.job-intro,.job-message,.job-detail-description,.intern_detail,.job-detail-content,.job-intro-content',root).filter(e=>!e.closest('aside,[class*=recommend]')).map(text).join(' ')||text(root).split(/职位描述|岗位职责|工作内容/)[1]?.split(/相关推荐|工作地址|推荐职位/)[0]
  if(!desc?.trim())return {why:'职责待核实'}
  const meta=evidence(all('.company-info,.company-tag-list,.company-tags,.boss-active-time,.boss-active,.active-time',root).map(text).join(' '))
  const fresh={...j,...Object.fromEntries(Object.entries(meta).filter(([,v])=>v!=null&&v!==''&&v!=='未知'))}
  if(site==='boss'&&+c.active&&(!fresh.active||fresh.active==='未知'))return {why:'活跃度待核实'}
  return assess(fresh,c,desc)
 }
 let scanning=null
 chrome.runtime.onMessage.addListener((m,s,reply)=>{
  if(s.url!==desk||s.id!==chrome.runtime.id)return
  if(m.type==='cancelDiscover'){if(scanning)scanning.off=true;reply(true);return}
  if(m.type!=='discover'||!list())return
  if(scanning){reply([]);return}
  const run=scanning={off:false},found=new Map(),limit=Math.min(300,Number(m.limit)||100)
  ;(async()=>{
   for(let i=0;i<15&&!run.off&&!blocked();i++){
    const rows=items(true),before=found.size
    for(const {data} of rows)if(found.size<limit)found.set(data.id,data)
    if(found.size===before||found.size>=limit||i===14)break
    if(site==='boss')rows.at(-1).card.scrollIntoView({block:'end'})
    else{
     const next=all('.el-pagination button.btn-next,.pagination button.next,button.pagination-next,.pagination .next a,.pagination a.next').filter(e=>!e.disabled&&!e.closest('form,.disabled,[aria-disabled=true]')&&(!e.href||e.origin===location.origin&&e.pathname===location.pathname&&!e.target))
     if(next.length!==1)break
     next[0].click()
    }
    await wait(2800)
   }
  })().finally(()=>{scanning=null;reply([...found.values()])}).catch(()=>{})
  return true
 })


 chrome.runtime.onConnect.addListener(port=>{
  if(port.name!=='apply175'||port.sender?.id!==chrome.runtime.id||port.sender?.url!==desk){port.disconnect();return}
  let policy,live=true,phase='start',job,candidate
  const stop=reason=>{if(live&&phase!=='end'){phase='end';port.postMessage({type:'stop',reason})}}
  port.onDisconnect.addListener(()=>{live=false})
  port.onMessage.addListener(async m=>{
   try{
    if(!live)return
    if(m.type==='cancel'){live=false;return}
    if(m.type==='prepare'&&phase==='start'){
     port.postMessage({type:'ack'});phase='loading';job=m.job;policy=m.policy;if(reason(job,policy))return stop('当前规则排除该岗位')
     if(job.site!==site||!job.title||!job.company||job.flag||job.applied)return stop('清单信息无效')
     if(site==='boss'){
      const row=items().find(x=>x.data.id===job.id)
      if(!row||reason({...row.data,pay:row.data.pay||job.pay},policy)||!has(row.card,job)||row.data.applied||row.data.flag||blocked())return stop('请核对 BOSS 卡片')
      if(!row.card.closest('.active')&&!row.card.querySelector('.active')){if(row.card.matches('a[href]'))return stop('请在列表中手动选择该职位');row.card.click()}
     }
     const until=Date.now()+11000;while(live&&Date.now()<until){
      if(blocked())return stop('请处理登录、验证或平台提示')
      candidate=target(job,policy)
      if(candidate){
       const result=inspect(job,policy)
       if(result.why){phase='end';port.postMessage({type:'skip',reason:result.why,score:result.score});return}
       phase='ready';port.postMessage({type:'ready',score:result.score});return
      }
      await changed()
     }
     return stop('无法唯一核对岗位或操作按钮')
    }
    if(m.type!=='commit'||phase!=='ready')return
    phase='sent'
    if(inspect(job,policy).why||reason(job,policy)||!live||!candidate?.isConnected||candidate!==target(job,policy))return stop('提交前页面变化')
    if(candidate.closest('a[href]') && !['','#','javascript:void(0)','javascript:;'].includes(candidate.closest('a').getAttribute('href')))return stop('请手动核实跳转链接')
    const before=location.pathname
    const receipt=()=>all('[role=alert],[role=status],[role=dialog],.dialog-wrap,.toast,.message,.dialog-container,.ant-message-notice,.el-message,[class*="toast"],[class*="success"]').some(e=>{
     const t=compact(text(e))
     if(/未成功|失败|不成功|未发送|未投递|未申请|已发送消息记录/.test(t))return false
     return site==='boss'?/^(已向BOSS发送消息|已发送消息|已成功向BOSS发送)([！!。，,]|留在此页|继续沟通|去沟通|查看|等待|$)/i.test(t):/^(投递成功|申请成功|简历已投递|申请已完成)([！!。，,]|等待|查看|$)/.test(t)
    })
    if(receipt())return stop('存在旧回执')
    candidate.click()
    port.postMessage({type:'clicked'})
    const deadline=Date.now()+11000
    while(live&&Date.now()<deadline){
     if(location.pathname!==before||blocked())return stop('页面变化或平台提示，请核实')
     if(site==='boss'&&!items().some(x=>x.data.id===job.id&&x.data.company===job.company&&x.data.title===job.title&&(x.card.closest('.active')||x.card.querySelector('.active'))))return stop('选中岗位已变化')
     if(receipt()){
      phase='end';port.postMessage({type:'confirmed',id:job.id});return
     }
     await changed()
    }
    stop('未收到明确回执')
   }catch{stop('页面已变化')}
  })
 })
})()

