;(()=>{
 const repo='https://github.com/onelastxuan/boss-intern-assistant'
 const get=id=>document.getElementById(id)
 const versions={
  red:[
   '找实习，少开几个招聘网页吧\n\n整理了一个开源求职工作台 BossIntern。选好城市和关键词，可以让 BOSS 按城市依次沟通。想投外企，还能在同一页找在华岗位，按方向选 PDF。\n\n第一次用建议先预览几条，看看筛选条件合不合适。\n\n#找实习 #求职工具 #开源项目',
   '投实习前，先把简历分好类\n\n数据、开发、产品各放一份 PDF，在 BossIntern 里按岗位选简历。走邮箱投递时，把招聘邮箱和岗位名按行粘进去，就能批量生成邮件草稿。基础功能不用配 AI。\n\n#实习投递 #简历 #求职经验'
  ],
  chat:['分享一个开源求职插件 BossIntern，可以按城市筛 BOSS 岗位、找外企实习、整理邮件草稿。下载聚合版，解压后加载 extension 文件夹就能用。','最近在找实习的同学可以看看 BossIntern。支持牛客实习、BOSS 多城市沟通和外企在华岗位，使用说明在插件右上角。'],
  weibo:['#找实习# 分享开源插件 BossIntern，按城市筛岗位、管理多份简历、批量整理求职邮件。','找实习和全职都能用的开源工作台 BossIntern，支持 BOSS 多城市沟通和外企在华岗位筛选。#开源项目#']
 }
 const draft=get('shareDraft'),go=get('shareGo'),hint=get('shareHint'),tabs=get('shareTabs')
 const index={red:0,chat:0,weibo:0},saved={}
 let current='red'
 function draw(){
  draft.value=saved[current]??(versions[current][index[current]]+'\n\n'+repo)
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
