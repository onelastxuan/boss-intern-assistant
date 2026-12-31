const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
test('feedback starts collapsed and copies only group number',async()=>{
 const html=fs.readFileSync('feedback.fragment.html','utf8')
 assert.match(html,/<details class="qq-feedback">/)
 const button={},status={},span={textContent:html.match(/<span>(\d+)<\/span>/)[1]}
 let copied=''
 const panel={addEventListener(){},querySelector:s=>s==='button'?button:s==='span'?span:status}
 const navigator={clipboard:{writeText:async text=>{copied=text}}}
 vm.runInNewContext(fs.readFileSync('kit/extension/feedback.js','utf8'),{navigator,document:{querySelector:()=>panel,getElementById:()=>({})}})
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
 assert.match(value,/不投递、不发信/)
 const els={copySetup:{},setupResult:{},setupDetails:{},setupText:{value,focus(){},select(){this.selected=true}}}
 let copied
 const navigator={clipboard:{writeText:async s=>{copied=s}}}
 const document={querySelector:()=>({addEventListener(){},querySelector:()=>({})}),getElementById:k=>els[k]}
 vm.runInNewContext(fs.readFileSync('kit/extension/feedback.js','utf8'),{navigator,document})
 await els.copySetup.onclick()
 assert.equal(copied,value)
 navigator.clipboard=null
 await els.copySetup.onclick()
 assert.ok(els.setupDetails.open&&els.setupText.selected)
})
