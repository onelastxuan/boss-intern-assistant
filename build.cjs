const fs=require('node:fs'),assert=require('node:assert/strict')
const {version}=require('./package.json')
const read=f=>fs.readFileSync(f,'utf8')
{
 const code='Unified',name='聚合版'
 const base='dist/'+code,dir=base+'/extension/'
 fs.mkdirSync(dir,{recursive:true})
 for(const f of fs.readdirSync('kit/extension'))if(f!=='src')fs.cpSync('kit/extension/'+f,dir+f,{recursive:true})
 fs.cpSync('src',dir+'src',{recursive:true})
 for(const f of ['mail.cmd','mail.ps1','setup.cmd','setup.ps1'])fs.copyFileSync('kit/'+f,base+'/'+f)
 fs.cpSync('docs/feature-images',base+'/docs/feature-images',{recursive:true})
 fs.copyFileSync('README.md',base+'/README.md')
 fs.copyFileSync('LICENSE',base+'/LICENSE')
 const m=JSON.parse(read(dir+'manifest.json'))
 m.version=version;m.name='BossIntern · '+name
 const boss=m.content_scripts.find(c=>c.matches[0].includes('zhipin'))
 boss.js.unshift('boss-store.js')
 if(!boss.js.includes('overlay.js'))boss.js.push('overlay.js')
 const nc=m.content_scripts.find(c=>c.matches.some(u=>u.includes('nowcoder')))
 if(nc&&!nc.js.includes('overlay.js'))nc.js.push('overlay.js')
 fs.writeFileSync(dir+'manifest.json',JSON.stringify(m,null,2))
 fs.writeFileSync(dir+'edition.js','const international=true;')
 function edit(f,from,to){
  const body=read(dir+f);assert(body.includes(from),from)
  fs.writeFileSync(dir+f,body.replaceAll(from,to))
 }
 if(!read(dir+'src/popup/popup.js').includes('window.bossReady=init();'))edit('src/popup/popup.js','init();','window.bossReady=init();')
 if(!read(dir+'src/content/content.js').includes('bossStore.')||read(dir+'src/content/content.js').includes('chrome.storage.local.'))edit('src/content/content.js','chrome.storage.local.','bossStore.')
 edit('src/popup/popup.html','多城市实习筛选 · '+require('./manifest.json').version,'BossIntern · '+name+' '+version)
 edit('src/popup/popup.html','<main>','<main><div class="launch"><button id="desk" type="button"><svg viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="7" width="22" height="18" rx="4"/><path d="M5 13h22M13 13v12"/></svg><span><strong>打开求职工作台</strong><small>BOSS 直聘 · 牛客 · 外企 · 简历</small></span><i aria-hidden="true">›</i></button></div>')
 if(!read(dir+'src/popup/popup.js').includes('chrome.runtime.openOptionsPage()'))fs.appendFileSync(dir+'src/popup/popup.js',"\ndocument.getElementById('desk').onclick=()=>{localStorage.setItem('bossInternOpenHome',String(Date.now()));return chrome.runtime.openOptionsPage()}\n")
 edit('src/popup/popup.html','<section id="fastArea">','<section id="fastArea"><div id="fastSummary"></div><div id="channelPicker" class="channel-picker" role="group" aria-label="选择主力投递渠道"><span class="channel-title">主力渠道（可单选或同时选）</span><div class="channel-options"><label class="channel-chip"><input type="checkbox" id="pickBoss" checked> BOSS 直聘</label><label class="channel-chip"><input type="checkbox" id="pickNC"> 牛客</label></div></div>')
 edit('src/popup/popup.html','<div id="cityStatus"','<div class="actions"><button type="button" id="resumeCurrentPage" class="secondary-exp">▶ 在当前页面继续投递</button><button type="button" id="foreignQuickRun" class="secondary-exp">🌐 外企一键投递（实验性）</button></div><div id="cityStatus"')
 edit('src/popup/popup.html','<form id="config-form">','<details id="prefsFold"><summary>投递设置 · 城市、关键词与上限</summary><form id="config-form">')
 edit('src/popup/popup.html','</form>','</form></details>')
 edit('src/popup/popup.html','</body>','<script src="/fast-start.js"></script></body>')
 edit('index.html','通用版 1.1',name+' '+version)
 for(const page of ['index.html','src/popup/popup.html']){
  edit(page,'<header>','<link rel="stylesheet" href="/studio.css"><header>')
  edit(page,'</header>','</header>'+read('share.fragment.html')+'<script src="/role.js"></script>')
  edit(page,'</header>',read('feedback.fragment.html')+'</header>')
  edit(page,'<title>','<link rel="stylesheet" href="/feedback.css"><title>')
 }
 for(const f of [m.action.default_popup,m.background.service_worker,...m.content_scripts.flatMap(c=>c.js)])assert(fs.existsSync(dir+f))
}
