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
 let revision=0
 const input=$('configImport'),status=$('importStatus')
 let retry=null
 function report(message,action=null){
  retry=action
  for(const box of [status,$('ncImportNotice'),$('setupResult')]){
   box.textContent=message
   if(action){
    const button=document.createElement('button')
    button.type='button';button.textContent='授权接口并继续'
    button.onclick=()=>{if(retry===action)action()}
    box.append(button)
   }
  }
 }
 async function importConfig(files,automatic=false){
  if(!files?.length)return
  const version=++revision
  report(automatic?"正在读取配置…":"")
  try{
   if(files.length!==1)throw Error('请一次拖入一个配置文件')
   const file=files[0]
   if(!/\.(json|env|txt)$/i.test(file.name))throw Error('请使用 JSON、.env 或 TXT 配置文件')
   if(file.size>65536)throw Error('配置文件不能超过 64 KB')
   const {key,root,model}=parseModelFile(await file.text())
   await modelReady
   if(version!==revision)return
   const i=presets.findIndex(a=>a[0]===root)
   const provider=i<0?2:i,name=model||presets[i]?.[1]||''
   if(automatic){
    if(!name)throw Error('配置文件缺少模型名，请补充 model')
    const host=new URL(apiTarget(root))
    const permission={origins:[host.origin.replace(/:\d+$/,'')+'/*']}
    const test=async force=>{
     if(version!==revision)return
     try{
      report('正在测试 '+host.hostname+' · '+name+'…')
      if(force||!await chrome.permissions.contains(permission)){
       if(version!==revision)return
       let granted=false
       try{granted=await chrome.permissions.request(permission)}catch{}
       if(version!==revision)return
       if(!granted){report('需要 Chrome 允许访问 '+host.hostname+'。',()=>test(true));return}
      }
      if(version!==revision)return
      const active=await chrome.storage.session.get(['modelAuth','ncAutoModel'])
      const verified=active.modelAuth?.[root]===key&&active.ncAutoModel?.[0]===root&&active.ncAutoModel?.[1]===name&&val('apiRoot')===root&&val('modelName')===name&&val('apiSecret')===key&&$('ncAI').checked
      if(verified){report('当前配置已启用 · '+name);if($('ncDialog').open)$('ncDialog').close();return}
      if(version!==revision)return
      await askModel(root,key,name,'只回复 OK')
      if(version!==revision)return
      const previous=await chrome.storage.session.get(['modelAuth','ncAutoModel'])
      if(version!==revision)return
      await chrome.storage.session.set({modelAuth:{[root]:key},ncAutoModel:[root,name]})
      try{await chrome.storage.local.set({modelSettings:[provider,root,name]})}
      catch(err){await chrome.storage.session.set({modelAuth:previous.modelAuth||{},ncAutoModel:previous.ncAutoModel||null});throw err}
      if(version!==revision)return
      $('provider').selectedIndex=provider
      $('apiRoot').value=root;$('apiSecret').value=key;$('modelName').value=name
      invalidateMail()
      input.dispatchEvent(new Event('api-auto-ready'))
      report('已连接 '+name+' · 配置已保存，牛客 AI 筛选已开启。')
      if($('ncDialog').open)$('ncDialog').close()
     }catch(e){if(version===revision)report('自动配置失败 · '+(e.message.startsWith('模型接口 HTTP')?e.message:'请检查网络、模型和接口配置')+'。请重新拖入。')}
    }
    return test(false)
   }
   $('provider').selectedIndex=i<0?2:i
   $('apiRoot').value=root;$('apiSecret').value=key;$('modelName').value=model||presets[i]?.[1]||''
   input.dispatchEvent(new Event('api-imported'))
   status.textContent='已导入 '+new URL(root).origin+' · '+(val('modelName')||'请填写模型名')+'。核对地址后点击'+($('ncDialog').open?'「测试并保存」':'「测试连接」')+'。'
  }catch(e){if(version===revision)report(e instanceof SyntaxError?'JSON 格式错误，请检查配置文件':e.message)}
 }
 input.onchange=()=>{const files=Array.from(input.files);input.value='';return importConfig(files,true)}
 for(const id of ['ncPanel','sharedConfig','quickApi']){
  const zone=$(id),btn=$(id==='ncPanel'?'ncSetup':id==='quickApi'?id:'chooseApi')
  const clear=()=>btn.classList.remove('apiHover')
  for(const event of ['dragenter','dragover'])zone.addEventListener(event,e=>{
   if(!Array.from(e.dataTransfer?.types||[]).includes('Files'))return
   e.preventDefault()
   e.dataTransfer.dropEffect=btn.disabled?'none':'copy'
   if(!btn.disabled)btn.classList.add('apiHover')
  })
  zone.addEventListener('dragleave',e=>{if(!zone.contains(e.relatedTarget))clear()})
  zone.addEventListener('drop',e=>{
   if(!e.dataTransfer?.files.length)return
   e.preventDefault();e.stopPropagation();clear()
   if(btn.disabled)return

   importConfig(Array.from(e.dataTransfer.files),true)
  })
 }
 for(const id of ['apiRoot','apiSecret','provider','modelName'])$(id).addEventListener('input',()=>{revision++;report('')})
 $('forgetApi').onclick=async()=>{
  revision++
  $('apiSecret').value=''
  report('');await chrome.storage.session.remove(['modelAuth','ncAutoModel'])
  $('importStatus').textContent='已清除保存的会话密钥'
 }
}
