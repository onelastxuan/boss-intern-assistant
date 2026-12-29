const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs')
const src=fs.readFileSync('src/content/content.js','utf8')
async function simulate(end,stop){
 const discoveries=new Map(),state={},location=new URL('https://www.zhipin.com/web/geek/job')
 let n=0
 const box={scrollTop:0,clientHeight:500,scrollBy(){if(n<end){n++;this.scrollTop+=400}}}
 const mocks={discoveries,state,location,document:{body:{innerText:''},scrollingElement:box},visible:()=>true,extractJobInfo:x=>x,log(){},sleep:async()=>{if(n===stop)state.stopRequested=true},getJobCards:()=>Array.from({length:15},(_,i)=>({title:'job',company:'org',querySelector:s=>s.startsWith('a[')?{href:'/job_detail/'+(14*n+i)+'.html?lid='+n}:null}))}
 const scan=Function(...Object.keys(mocks),'return '+src.slice(src.indexOf('async function explore'),src.indexOf('async function scanJobs')))(...Object.values(mocks))
 await scan();return discoveries.size
}
test('15 cards per load with overlaps and changed tracking IDs',async()=>assert.equal(await simulate(40),300))
test('end of list',async()=>assert.equal(await simulate(2),43))
test('manual stop',async()=>assert.equal(await simulate(1,1),15))

