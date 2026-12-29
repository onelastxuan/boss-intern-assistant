function apiTarget(root){
 const u=new URL(root)
 if(u.username||u.password||u.hash||u.search||!(u.protocol==='https:'||u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)))throw Error('请使用 HTTPS 或本机兼容地址')
 return u.href.replace(/\/+$/,'').replace(/\/chat\/completions$/,'')+'/chat/completions'
}
async function askModel(root,key,model,prompt){
 const response=await fetch(apiTarget(root),{method:'POST',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(60000),headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},body:JSON.stringify({model,messages:[{role:'user',content:prompt}],stream:false})})
 if(!response.ok)throw Error('模型接口 HTTP '+response.status+'，请检查地址、模型名、余额与密钥')
 const text=(await response.json()).choices?.[0]?.message?.content
 if(!text?.trim())throw Error('未返回文本')
 return text.trim()
}
function contacts(text){
 return {email:text.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i)?.[0],phone:text.match(/(?<!\d)1[3-9](?:[ -]?\d){9}(?!\d)/)?.[0]?.replace(/\D/g,'')}
}
function mailRows(text,role){
 const seen=new Set(),out=[]
 for(const line of text.split(/\r?\n/)){
  const hits=line.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi)||[]
  for(const address of hits){
   const to=address.toLowerCase()
   if(seen.has(to))continue
   const title=hits.length===1&&line.trim().startsWith(address)?line.trim().slice(address.length).trim()||role:role
   if(!title||title.length>90||/[\r\n]/.test(title))throw Error('请检查岗位名称或填写默认岗位')
   seen.add(to);out.push({to,title})
  }
 }
 if(!out.length)throw Error('未识别到邮箱')
 return out
}
if(typeof module!=='undefined')module.exports={apiTarget,askModel,contacts,mailRows}
