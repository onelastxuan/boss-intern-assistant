// A single mail draft and attachment are shared with Settings.
let mailRead=0
async function refreshMailDesk(){
 const seq=++mailRead,slot=val('slotType')
 const hits=val('addresses').toLowerCase().match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi)||[]
 const unique=[...new Set(hits)]
 const data=await chrome.storage.local.get(['filename:'+slot,...unique.map(x=>'sent:'+x)])
 if(seq!==mailRead)return
 const prior=unique.filter(x=>data['sent:'+x]).length
 $('mailCount').textContent=unique.length-prior
 $('mailDup').textContent=hits.length-unique.length
 $('mailPrior').textContent=prior
 $('mailFile').textContent=(data['filename:'+slot]||'未选 PDF')+' · '+(val('email')||'未填发件邮箱')
 $('hint-mail').textContent=unique.length?'待投 '+(unique.length-prior)+' 封 · 核对名单':'自动找邮箱、去重、批量发送'

}
for(const id of ['addresses','slotType','email','resumePDF'])$(id).addEventListener('input',refreshMailDesk)
$('mailCheck').onclick=async()=>{
 const button=$('mailCheck');button.disabled=true
 try{
  const r=await chrome.runtime.sendNativeMessage('cn.internkit.mail',{check:true})
  $('mailState').textContent=!r?.from?'未读取到发件账户，请运行 setup.cmd':r.from.toLowerCase()===val('email').toLowerCase()?'组件已连接，发件地址一致。尚未测试投递。':'组件账户为 '+r.from+'，请核对上方发件邮箱。'
 }catch{$('mailState').textContent='邮件组件未连接。请在 Windows 运行 setup.cmd，或先导出 EML 草稿。'}
 finally{button.disabled=false}
}
$('mailImport').onclick=()=>$('mailSource').click()
async function loadMailFiles(files){
 if(!files.length)return
 try{
  if(files.some(f=>!/\.(txt|md)$/i.test(f.name))||files.reduce((n,f)=>n+f.size,0)>1048576)throw Error('请使用总计不超过 1 MB 的 TXT 或 Markdown 文件。')
  const text=(await Promise.all(files.map(f=>f.text()))).join('\n')
  if(!/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(text))throw Error('文件里没有识别到邮箱。')
  $('addresses').value=[val('addresses'),text.trim()].filter(Boolean).join('\n')
  $('addresses').dispatchEvent(new Event('input',{bubbles:true}))
  $('mailImportInfo').textContent='已追加 '+files.length+' 个文件。请删除非招聘地址并核对岗位，再预览。'
 }catch(e){$('mailImportInfo').textContent=e.message}
}
$('mailSource').onchange=()=>{const list=Array.from($('mailSource').files);$('mailSource').value='';return loadMailFiles(list)}
$('mailInput').ondragover=e=>{if(Array.from(e.dataTransfer.types).includes('Files'))e.preventDefault()}
$('mailInput').ondrop=e=>{if(e.dataTransfer.files.length){e.preventDefault();loadMailFiles(Array.from(e.dataTransfer.files))}}
chrome.storage.onChanged.addListener((changes,area)=>{
 if(area==='local'&&Object.keys(changes).some(k=>/^(filename:|sent:)/.test(k)))refreshMailDesk()
})
deskReady.then(refreshMailDesk).catch(showError)
