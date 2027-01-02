// Run from main with Node and GitHub CLI. Read-only unless --write is supplied.
const fs=require('node:fs'), {execFileSync}=require('node:child_process')
process.chdir(__dirname)
require('./sync-privacy.cjs')
const repo='onelastxuan/boss-intern-assistant'
const releases=JSON.parse(execFileSync('gh',['api','repos/'+repo+'/releases?per_page=100','--paginate','--slurp'],{encoding:'utf8',maxBuffer:32*1024*1024})).flat().filter(r=>!r.draft).map(r=>({...r,assets:r.assets.filter(a=>a.state==='uploaded').map(a=>a.name)}))
const read=p=>fs.readFileSync(p,'utf8')
const version=JSON.parse(read('edge/extension/manifest.json')).version
if(!/^\d+(\.\d+){2,3}$/.test(version))throw Error('Invalid Edge version')
const docs=new Map(['README.md','docs/personal.md','docs/desktop.md'].map(p=>[p,read(p)]))
function sync(desktop){
 const file=desktop?'docs/desktop.md':'docs/personal.md'
 const pattern=desktop?/^desktop-v(\d+\.\d+\.\d+)-preview$/:/^v(\d+\.\d+\.\d+)$/
 const available=releases.filter(r=>pattern.test(r.tag_name)&&(desktop||!r.prerelease))
 const get=r=>r.tag_name.match(pattern)[1]
 available.sort((a,b)=>get(b).localeCompare(get(a),'en',{numeric:true}))
 const r=available[0]
 if(!r)throw Error('Missing release for '+file)
 const v=get(r),asset=desktop?'BossIntern-Desktop-'+v+'-win64.zip':'BossIntern-v'+v+'.zip'
 if(!r.assets.includes(asset))throw Error('Review release assets: '+r.tag_name)
 for(const p of ['README.md',file]){
  let hit=0
  const next=docs.get(p).split('\n').map(l=>{
   if(!l.includes('/releases/download/'+(desktop?'desktop-v':'v')))return l
   hit++
   const old=l.match(/\/releases\/download\/(?:desktop-)?v(\d+\.\d+\.\d+)/)[1]
   if(v.localeCompare(old,'en',{numeric:true})<0)throw Error('Refusing downgrade')
   const updated=l.replaceAll(old,v)
   if(!updated.includes('https://github.com/'+repo+'/releases/download/'+r.tag_name+'/'+asset+')'))throw Error('Review link '+p)
   return updated
  }).join('\n')
  if(hit!==1)throw Error('Expected one download row: '+p)
  docs.set(p,next)
 }
 console.log(file,r.tag_name,asset)
}
sync(false);sync(true)
const index=docs.get('README.md')
if(!index.includes('<!-- edge-source -->'))throw Error('Missing source marker')
docs.set('README.md',index.replace(/<!-- edge-source -->.*/,'<!-- edge-source --> Edge 源码版本 **'+version+'**，商店可用版本请查 Edge 扩展管理页。'))
for(const p of ['edge/README.md','edge/PRIVACY.md','edge/PERMISSIONS.md']){
 if(!read(p).split('\n')[0].includes(version)){console.error('Review for '+version+': '+p);process.exitCode=1}
}
for(const [p,next] of docs)if(next!==read(p)){
 console.log('Outdated: '+p)
 if(process.argv.includes('--write'))fs.writeFileSync(p,next)
 else process.exitCode=1
}
console.log('Edge source',version)
