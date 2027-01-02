const fs=require('node:fs')
process.chdir(__dirname)
const m=JSON.parse(fs.readFileSync('kit/extension/manifest.json','utf8'))
const file='PRIVACY.md',s=fs.readFileSync(file,'utf8')
const start='<!-- manifest:start -->',end='<!-- manifest:end -->'
if(s.split(start).length!==2||s.split(end).length!==2||s.indexOf(start)>s.indexOf(end))throw Error('Invalid privacy markers')
const list=a=>a?.length?a.map(v=>'\x60'+v+'\x60').join(', '):'None'
const block=[
 start,'**Extension manifest version '+m.version+'** (multi-platform edition)',
 '',
 '- Required permissions — '+list(m.permissions),
 '- Optional permissions — '+list(m.optional_permissions),
 '- Required website access — '+list(m.host_permissions),
 '- Optional website access — '+list(m.optional_host_permissions),
 '- Automatic page scripts — '+list([...new Set((m.content_scripts||[]).flatMap(c=>c.matches))]),
 '',end
].join(s.includes('\r\n')?'\r\n':'\n')
const next=s.slice(0,s.indexOf(start))+block+s.slice(s.indexOf(end)+end.length)
if(s!==next){
 if(!process.argv.includes('--write'))throw Error('Run node sync-privacy.cjs --write')
 fs.writeFileSync(file,next)
}
console.log('Privacy manifest',m.version)
