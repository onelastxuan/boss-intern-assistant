const fs=require('node:fs'),assert=require('node:assert/strict')
const {version}=require('./package.json')
const read=f=>fs.readFileSync(f,'utf8')
for(const code of ['CN','Global']){
 const global=code==='Global',name=global?'国际版':'国内版'
 const base='dist/'+code,dir=base+'/extension/'
 fs.mkdirSync(dir,{recursive:true})
 for(const f of fs.readdirSync('kit/extension'))if(f!=='src')fs.cpSync('kit/extension/'+f,dir+f,{recursive:true})
 fs.cpSync('src',dir+'src',{recursive:true})
 for(const f of ['mail.cmd','mail.ps1','setup.cmd','setup.ps1'])fs.copyFileSync('kit/'+f,base+'/'+f)
 fs.copyFileSync('README.md',base+'/README.md')
 fs.copyFileSync('LICENSE',base+'/LICENSE')
 const m=JSON.parse(read(dir+'manifest.json'))
 m.version=version;m.name='BossIntern · '+name
 const local=h=>/^https:\/\/(www\.zhipin\.com|www\.nowcoder\.com|open\.shixiseng\.com)\//.test(h)
 if(!global){
  m.host_permissions=m.host_permissions.filter(local)
  for(const c of m.content_scripts)c.matches=c.matches.filter(local)
 }
 const boss=m.content_scripts.find(c=>c.matches[0].includes('zhipin'))
 boss.js.unshift('boss-store.js')
 fs.writeFileSync(dir+'manifest.json',JSON.stringify(m,null,2))
 fs.writeFileSync(dir+'edition.js','const international='+global+';')
 function edit(f,from,to){
  const body=read(dir+f);assert(body.includes(from),from)
  fs.writeFileSync(dir+f,body.replaceAll(from,to))
 }
 edit('src/content/content.js','chrome.storage.local.','bossStore.')
 edit('src/popup/popup.html','多城市实习筛选 · '+require('./manifest.json').version,'BossIntern · '+name+' '+version)
 edit('src/popup/popup.html','<main>','<main><button id="desk" style="width:100%;padding:10px;background:#11665d;color:white">打开工作台 · 简历 / 渠道 / 邮件</button>')
 fs.appendFileSync(dir+'src/popup/popup.js',"\ndocument.getElementById('desk').onclick=()=>chrome.runtime.openOptionsPage()\n")
 edit('index.html','通用版 1.1',name+' '+version)
 for(const page of ['index.html','src/popup/popup.html']){
  edit(page,'</main>','</main>'+read('feedback.fragment.html'))
  edit(page,'<title>','<link rel="stylesheet" href="/feedback.css"><title>')
 }
 for(const f of [m.action.default_popup,m.background.service_worker,...m.content_scripts.flatMap(c=>c.js)])assert(fs.existsSync(dir+f))
}
