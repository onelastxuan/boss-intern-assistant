const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
test('feedback starts collapsed and copies only group number',async()=>{
 const html=fs.readFileSync('feedback.fragment.html','utf8')
 assert.match(html,/<details class="qq-feedback">/)
 const button={},status={},span={textContent:html.match(/<span>(\d+)<\/span>/)[1]}
 let copied=''
 const panel={addEventListener(){},querySelector:s=>s==='button'?button:s==='span'?span:status}
 const navigator={clipboard:{writeText:async text=>{copied=text}}}
 vm.runInNewContext(fs.readFileSync('kit/extension/feedback.js','utf8'),{navigator,document:{querySelector:()=>panel}})
 await button.onclick()
 assert.equal(copied,'738292297')
 navigator.clipboard=null
 await button.onclick()
 assert.match(status.textContent,/手动复制/)
})
test('quick guide sits beside feedback and has six short sections',()=>{
 const html=fs.readFileSync('feedback.fragment.html','utf8')
 assert.match(html,/popovertarget="quick-guide">使用说明<\/button>\s*<details class="qq-feedback">/)
 assert.match(html,/id="quick-guide" popover="auto"/)
 assert.match(html,/popovertargetaction="hide"/)
 assert.equal(html.match(/<dt>/g).length,6)
})
test('prompter link opens the public repository independently',()=>{
 const html=fs.readFileSync('feedback.fragment.html','utf8')
 assert.ok(html.includes('href="https://github.com/onelastxuan/ai-teleprompter" target="_blank" rel="noopener noreferrer"'))
})
