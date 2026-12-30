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
