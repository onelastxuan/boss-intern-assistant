const modelChoices=[['Kimi','https://api.moonshot.cn/v1','kimi-k2.5']]
const modeBox=document.getElementById('network')
const networkState=document.getElementById('networkState')
const links=document.getElementById('links')
const linkList=[['牛客','https://www.nowcoder.com/jobs/intern/center'],['实习僧','https://www.shixiseng.com/'],['QQ 邮箱','https://mail.qq.com/'],['163 邮箱','https://mail.163.com/']]
if(international){
 modelChoices.push(['OpenAI GPT','https://api.openai.com/v1','gpt-4.1-mini'],['Claude','https://api.anthropic.com/v1','claude-sonnet-4-6'],['Gemini','https://generativelanguage.googleapis.com/v1beta/openai','gemini-2.5-flash'])
 linkList.push(['LinkedIn 实习搜索','https://www.linkedin.com/jobs/search/?keywords=intern'],['Gmail','https://mail.google.com/'])
}
document.getElementById('editionTitle').textContent='求职工作台 · '+'渠道与资料'
document.getElementById('helpMode').textContent=international?'沿用浏览器网络。自动模式查新时检测 Greenhouse，失败只查国内。LinkedIn 为手动入口。':'仅查国内招聘源。先选城市，再预览岗位。邮箱可导出草稿或配置邮件组件。'
for(const [label,url] of linkList){
 const a=document.createElement('a');if(/实习|牛客/.test(label))a.className='internOnly';a.textContent=label;a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.style.marginRight='14px';links.append(a)
}
modeBox.value=international?(localStorage.getItem('channelMode')||'auto'):'cn'
modeBox.onchange=()=>{localStorage.setItem('channelMode',modeBox.value);networkState.textContent='下次查新生效'}
async function useOverseas(force=false){
 if(!international||(!force&&modeBox.value==='cn'))return false
 if(!force&&modeBox.value==='global')return true
 networkState.textContent='检测中…'
 try{
  const r=await fetch('https://boards-api.greenhouse.io/v1/boards/worldquant/jobs',{credentials:'omit',redirect:'error',signal:AbortSignal.timeout(4500)})
  if(!r.ok||!Array.isArray((await r.json()).jobs))throw Error()
  networkState.textContent='Greenhouse 可用';return true
 }catch{networkState.textContent='Greenhouse 不可用，自动模式仅查国内';return false}
}
document.getElementById('probe').onclick=()=>useOverseas(true)
document.addEventListener('DOMContentLoaded',()=>{
 if(!localStorage.getItem('guideSeen')){
  const guide=document.createElement('section')
  guide.style.cssText='background:#e5f6f1;padding:12px;border-radius:10px;margin:12px 0'
  guide.textContent='第一次使用？先选实习或全职，再选上方渠道。投外企可先到「简历 / API / 邮件」导入 PDF。只用 BOSS 无需配置 API。'
  const ok=document.createElement('button');ok.textContent='知道了'
  ok.onclick=()=>{guide.remove();localStorage.setItem('guideSeen','1')}
  guide.append(ok);links.before(guide)
 }
 if(international)return
 document.getElementById('status').textContent='点击一键查新，读取国内招聘源。'
 for(const id of ['channels','quick','batchRun','batchStop','wd','sites','companies','gh','lv']){
  const el=document.getElementById(id)
  if(el)(el.closest('label')||el).style.display='none'
 }
 for(const el of document.querySelectorAll('small'))if(/Workday|Greenhouse|Lever|招聘网址中域名/.test(el.textContent))el.hidden=true
})
