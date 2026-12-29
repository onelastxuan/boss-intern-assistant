const bossStore=(()=>{
 async function call(message){
  const r=await chrome.runtime.sendMessage({type:'BOSS_LOCAL',...message})
  if(!r?.ok)throw Error('无法保存或读取 BOSS 记录，已停止')
  return r.value
 }
 return {get:key=>call({op:'get',key}),set:data=>call({op:'set',data})}
})()
