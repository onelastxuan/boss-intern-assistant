const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
function fixture(fail=false){
 const buttons=['red','chat','weibo'].map(s=>({dataset:{social:s},setAttribute(){}}))
 const nodes={shareTabs:{children:buttons}},get=id=>nodes[id]??={}
 const links=[],copied=[]
 vm.runInNewContext(fs.readFileSync('kit/extension/share.js','utf8'),{
  document:{getElementById:get},navigator:{clipboard:{writeText:async s=>{if(fail)throw Error();copied.push(s)}}},
  chrome:{tabs:{create:async t=>links.push(new URL(t.url))}},URL,setTimeout(){},window:{prompt:(label,value)=>copied.push(value)}
 })
 return {buttons,get,links,copied}
}
const repo='https://github.com/onelastxuan/boss-intern-assistant'
const footer='项目名称：BossIntern\nGitHub 搜索：boss-intern-assistant'
const noUrl=text=>{assert.ok(text.endsWith(footer));assert.doesNotMatch(text,/(?:https?:\/\/|www\.|github\.com)/i)}
test('project link copies on one click with fallback',async()=>{
 for(const blocked of [true,false]){
  const a=fixture(blocked);await a.get('shareLink').onclick()
  assert.deepEqual(a.copied,[repo]);assert.equal(a.links.length,0)
 }
})
test('draft changes locally and copies before opening creator',async()=>{
 const a=fixture(),d=a.get('shareDraft'),first=d.value
 a.get('shareNext').onclick();assert.notEqual(d.value,first)
 noUrl(d.value);d.value='修改后的正文'
 await a.get('shareGo').onclick()
 assert.deepEqual(a.copied,[d.value]);assert.equal(a.links[0].hostname,'creator.xiaohongshu.com')
 a.buttons[1].onclick();await a.get('shareGo').onclick();assert.equal(a.links.length,1)
 a.buttons[0].onclick();assert.equal(d.value,'修改后的正文')
})
test('all six default drafts and regenerated versions share only plain text',async()=>{
 const a=fixture(),d=a.get('shareDraft')
 for(let i=0;i<a.buttons.length;i++){
  a.buttons[i].onclick()
  const first=d.value
  for(let j=0;j<2;j++){
   noUrl(d.value)
   if(j)assert.notEqual(d.value,first)
   await a.get('shareCopy').onclick()
   assert.equal(a.copied.at(-1),d.value)
   await a.get('shareGo').onclick()
   if(i===0)assert.equal(a.links.at(-1).hostname,'creator.xiaohongshu.com')
   if(i===1)assert.equal(a.copied.at(-1),d.value)
   if(i===2){
    const u=a.links.at(-1)
    assert.equal(u.hostname,'service.weibo.com')
    assert.equal(u.searchParams.get('title'),d.value)
    assert.equal(u.searchParams.has('url'),false)
   }
   a.get('shareNext').onclick()
  }
  assert.equal(d.value,first)
 }
})
test('weibo composer only receives project URL if explicitly added by user',async()=>{
 const a=fixture();a.buttons[2].onclick();a.get('shareDraft').value+='\n'+repo
 await a.get('shareGo').onclick()
 const u=a.links[0];assert.equal(u.hostname,'service.weibo.com')
 assert.equal(u.searchParams.get('url'),repo);assert.ok(!u.searchParams.get('title').includes(repo))
})
test('shared header puts sharing beside QQ and keeps the project link inside the panel',()=>{
 const header=fs.readFileSync('feedback.fragment.html','utf8')
 assert.match(header,/Boss Intern 提词器[\s\S]*使用说明[\s\S]*反馈 QQ 群[\s\S]*分享我们/)
 assert.ok(!fs.readFileSync('kit/extension/index.html','utf8').includes('shareTools'))
 assert.match(fs.readFileSync('share.fragment.html','utf8'),/id="sharePanel"[\s\S]*id="shareLink"/)
})
