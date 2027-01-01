;(()=>{
 const repo='https://github.com/onelastxuan/boss-intern-assistant'
 const get=id=>document.getElementById(id)
 const footer='项目名称：BossIntern\nGitHub 搜索：boss-intern-assistant'
 const versions={
  red:[
   '找实习，先把岗位筛选和投递记录整理好\n\n分享一个开源求职工作台 BossIntern。可以按城市和关键词筛选 BOSS 直聘岗位，先预览沟通对象，再查看投递记录。基础筛选不需要配置 AI。\n\n#找实习 #求职工具 #开源项目',
   '投实习前，把简历和求职邮件整理好\n\nBossIntern 支持按岗位方向管理 PDF 简历、整理招聘邮件草稿和投递记录。也可在工作台查找牛客实习及外企在华岗位，部分投递功能还在测试。使用前记得核对岗位和材料。\n\n#实习投递 #简历 #求职经验'
  ],
  chat:['分享一个开源求职工作台 BossIntern，支持 BOSS 直聘多城市岗位筛选、简历管理、投递预览和记录。适合正在找实习、校招或全职的同学。','最近在找实习的同学可以看看 BossIntern。能整理求职邮件草稿、查询外企在华岗位，也有牛客实习投递试用功能。基础筛选不需要配置 AI。'],
  weibo:['#找实习# 分享开源求职工具 BossIntern，支持 BOSS 直聘多城市岗位筛选、沟通预览、简历管理和投递记录。','开源求职工作台 BossIntern：整理多份简历和求职邮件草稿，查询外企在华岗位，牛客批量投递仍在测试。#开源项目#']
 }
 const draft=get('shareDraft'),go=get('shareGo'),hint=get('shareHint'),tabs=get('shareTabs')
 const index={red:0,chat:0,weibo:0},saved={}
 let current='red'
 function draw(){
  draft.value=saved[current]??(versions[current][index[current]]+'\n\n'+footer)
  for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.social===current))
  go.textContent={red:'复制并打开小红书',chat:'复制到微信 / QQ',weibo:'打开微博分享页'}[current]
  get('shareCopy').hidden=current==='chat'
  hint.textContent={red:'打开创作平台后，粘贴文案并自行发布。',chat:'复制后到聊天窗口粘贴发送。',weibo:'文案将带到微博，由你确认发布。'}[current]
 }
 for(const b of tabs.children)b.onclick=()=>{saved[current]=draft.value;current=b.dataset.social;draw()}
 get('shareNext').onclick=()=>{
  index[current]=(index[current]+1)%versions[current].length
  delete saved[current];draw()
 }
 const copy=async value=>{
  try{await navigator.clipboard.writeText(value);return true}catch{return false}
 }
 get('shareLink').onclick=async()=>{
  const b=get('shareLink')
  if(await copy(repo)){
   b.textContent='链接已复制'
   setTimeout(()=>b.textContent='复制 GitHub 链接',2200)
  }else window.prompt('请手动复制 GitHub 链接',repo)
 }
 async function share(open){
  const text=draft.value.trim(),channel=current
  if(!text){hint.textContent='请先填写文案';return}
  if(open&&channel==='weibo'){
   const u=new URL('https://service.weibo.com/share/share.php')
   u.searchParams.set('title',text.replace(repo,'').trim())
   if(text.includes(repo))u.searchParams.set('url',repo)
   await chrome.tabs.create({url:u.href});return
  }
  if(!await copy(text)){draft.select();hint.textContent='请按 Ctrl+C 手动复制';return}
  hint.textContent='文案已复制，可粘贴后发布。'
  if(open&&channel==='red')await chrome.tabs.create({url:'https://creator.xiaohongshu.com/publish/publish?target=image'})
 }
 for(const id of ['shareCopy','shareGo'])get(id).onclick=()=>share(id==='shareGo').catch(()=>hint.textContent='打开失败，请复制文案后手动打开平台')
 draw()
})()
