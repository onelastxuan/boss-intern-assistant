const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
test('feedback starts collapsed and copies only group number',async()=>{
 const html=fs.readFileSync('feedback.fragment.html','utf8')
 assert.match(html,/<details class="qq-feedback">/)
 const button={},status={},span={textContent:html.match(/<span>(\d+)<\/span>/)[1]}
 let copied=''
 const panel={addEventListener(){},querySelector:s=>s==='button'?button:s==='span'?span:status}
 const navigator={clipboard:{writeText:async text=>{copied=text}}}
 vm.runInNewContext(fs.readFileSync('kit/extension/feedback.js','utf8'),{location:{pathname:"/"},window:{parent:{}},AbortController,setTimeout,clearTimeout,navigator,document:{querySelector:()=>panel,getElementById:k=>k==="toggleExtras"?null:{value:""}}})
 await button.onclick()
 assert.equal(copied,'738292297')
 navigator.clipboard=null
 await button.onclick()
 assert.match(status.textContent,/手动复制/)
})
test('quick guide sits beside feedback and has seven short sections',()=>{
 const html=fs.readFileSync('feedback.fragment.html','utf8')
 assert.match(html,/popovertarget="quick-guide">使用说明<\/button>\s*<details class="qq-feedback">/)
 assert.match(html,/id="quick-guide" popover="auto"/)
 assert.match(html,/popovertargetaction="hide"/)
 assert.equal(html.match(/<dt>/g).length,8)
})
test('prompter link opens the public repository independently',()=>{
 const html=fs.readFileSync('feedback.fragment.html','utf8')
 assert.ok(html.includes('href="https://github.com/onelastxuan/ai-teleprompter" target="_blank" rel="noopener noreferrer"'))
})
test('guide leads with a setup-only prompt, with manual fallback',async()=>{
 const html=fs.readFileSync('feedback.fragment.html','utf8')
 const value=html.match(/id="setupText"[^>]*>([^<]+)<\/textarea>/)[1]
 assert.ok(html.indexOf('让 AI 帮我配置')<html.indexOf('<dl>'))
 assert.match(value,/禁止沟通、投递、发信/)
 const els={copySetup:{},setupResult:{},setupDetails:{},setupText:{value,focus(){},select(){this.selected=true}}}
 let copied
 const navigator={clipboard:{writeText:async s=>{copied=s}}}
 const document={querySelector:()=>({addEventListener(){},querySelector:()=>({})}),getElementById:k=>els[k]}
 vm.runInNewContext(fs.readFileSync('kit/extension/feedback.js','utf8'),{location:{pathname:"/"},window:{parent:{}},AbortController,setTimeout,clearTimeout,navigator,document})
 await els.copySetup.onclick()
 assert.ok(copied.includes(value.trim()))
 assert.match(copied,/只允许设置和预览/)
 assert.match(els.setupResult.textContent,/本地备用/)
 navigator.clipboard=null
 await els.copySetup.onclick()
 assert.ok(els.setupDetails.open&&els.setupText.selected)
})
for(const pathname of ['/index.html','/src/popup/popup.html']){
 test('setup online and failure paths '+pathname,async()=>{
  const html=fs.readFileSync('kit/extension'+pathname,'utf8')
  const value=html.match(/id="setupText"[^>]*>([^<]+)<\/textarea>/)[1]
  const els={quickApi:{},copySetup:{},setupResult:{},setupText:{value}}
  const document={querySelector:()=>({addEventListener(){},querySelector:()=>({})}),getElementById:k=>els[k]}
  let copied,mode,options
  const navigator={clipboard:{writeText:async s=>{copied=s}}}
  const fetch=async(url,opts)=>{
   options=opts
   if(mode==='timeout')return new Promise((_,reject)=>opts.signal.addEventListener('abort',reject))
   return new Response(mode==='html'?'<html>error</html>':'BossIntern preview v1\n'+value+' ONLINE',{status:mode==='404'?404:200})
  }
  vm.runInNewContext(fs.readFileSync('kit/extension/feedback.js','utf8'),{location:{pathname},window:{parent:{}},AbortController,setTimeout:f=>setTimeout(f,10),clearTimeout,navigator,document,fetch})
  assert.equal(options,undefined)
  for(mode of ['online','html','404','timeout']){
   await els.copySetup.onclick()
   assert.equal(options.credentials,'omit')
   assert.equal(options.referrerPolicy,'no-referrer')
   assert.equal(copied.includes('ONLINE'),mode==='online')
   assert.ok(copied.replace(/\r\n/g,'\n').includes(value.trim().replace(/\r\n/g,'\n')))
   assert.equal(copied.match(/只允许设置和预览/g).length,2)
   assert.equal(els.copySetup.disabled,false)
  }
 })
}
