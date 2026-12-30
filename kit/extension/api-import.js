function parseModelFile(raw){
 const text=raw.replace(/^\uFEFF/,'').trim()
 const pairs=text.startsWith('{')?Object.entries(JSON.parse(text)):text.split(/\r?\n/).map(line=>line.match(/^\s*(?:export\s+)?([a-zA-Z_]+)\s*=\s*(.+?)\s*$/)).filter(Boolean).map(m=>[m[1],m[2].replace(/^(['"])(.*)\1$/,'$2')])
 const data=new Map(pairs.filter(([,v])=>typeof v==='string').map(([k,v])=>[k.replace(/_/g,'').toLowerCase(),v.trim()]))
 const groups=['deepseek','dashscope','openai','kimi','moonshot','gemini','anthropic',''].filter(p=>data.has(p+'apikey'))
 if(groups.length!==1)throw Error('请在文件中仅保留一个服务的 API Key')
 const p=groups[0],key=data.get(p+'apikey')
 const defaults={deepseek:'https://api.deepseek.com/v1',dashscope:'https://dashscope.aliyuncs.com/compatible-mode/v1',openai:'https://api.openai.com/v1',kimi:'https://api.moonshot.cn/v1',moonshot:'https://api.moonshot.cn/v1',gemini:'https://generativelanguage.googleapis.com/v1beta/openai',anthropic:'https://api.anthropic.com/v1'}
 const root=data.get(p+'baseurl')||data.get('baseurl')||data.get('apiroot')||defaults[p]
 const model=data.get(p+'model')||data.get('model')||data.get('modelname')||''
 if(!key||!root||/\s/.test(key))throw Error('请核对 API Key 和 base_url')
 apiTarget(root)
 return {key,root,model}
}
if(typeof document!=='undefined'){
 $('chooseApi').onclick=()=>$('configImport').click()
 $('configImport').onchange=async()=>{
  const file=$('configImport').files[0];$('configImport').value=''
  if(!file)return
  try{
   if(file.size>65536)throw Error('配置文件过大')
   const {key,root,model}=parseModelFile(await file.text())
   const i=presets.findIndex(a=>a[0]===root)
   $('provider').selectedIndex=i<0?2:i
   $('apiRoot').value=root;$('apiSecret').value=key;$('modelName').value=model||presets[i]?.[1]||''
   $('importStatus').textContent='已填入 '+new URL(root).origin+' · '+(val('modelName')||'请填写模型名')+'。核对地址后点击测试连接。'
  }catch(e){$('importStatus').textContent=e instanceof SyntaxError?'JSON 格式错误':e.message}
 }
 $('forgetApi').onclick=async()=>{
  $('apiSecret').value=''
  await chrome.storage.session.remove('modelAuth')
  $('importStatus').textContent='已清除保存的会话密钥'
 }
}
