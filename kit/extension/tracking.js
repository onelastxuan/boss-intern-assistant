const Tracker=(()=>{
 const clean=v=>String(v||'').normalize('NFKC').toLowerCase().replace(/\s+/g,'')
 const company=x=>clean(x.company).replace(/(?:股份)?有限公司$/,'')
 const title=x=>clean(x.title).replace(/实习生$/,'实习')
 function city(x){
  const raw=clean(x.city||x.area).split(/[·,，/]/)[0].replace(/市$/,'')
  return ({beijing:'北京',shanghai:'上海',shenzhen:'深圳',guangzhou:'广州',hangzhou:'杭州',chengdu:'成都',nanjing:'南京',suzhou:'苏州',wuhan:'武汉'})[raw]||raw
 }
 function key(x){
  const c=company(x),t=title(x),l=city(x)
  return c&&t&&l&&!['中国','china','全国','远程','remote'].includes(l)?JSON.stringify([c,t,l]):''
 }
 function records(data){
  const out=[]
  for(const [k,x] of Object.entries(data)){
   if(k.startsWith('log:')){
    const id=k.slice(4)
    const site=x.site||({gh:'Greenhouse',lv:'Lever',nc:'牛客',wd:'Workday',sr:'SmartRecruiters',sx:'实习僧'})[id.split(':')[0]]||'外企'
    const state=data['receipt:'+id]?'官网已确认':data.done?.includes(id)?'手动已投':x.state||'待核实'
    out.push({...x,id,site,state})
   }else if(k.startsWith('sent:')){
    const to=k.slice(5)
    out.push({...data['mailInfo:'+to],company:to,id:k,site:'邮箱',state:x==='待核实'?x:'SMTP 已接收',time:Date.parse(x)||data['mailInfo:'+to]?.time})
   }
  }
  const known=new Set(out.map(x=>x.id))
  for(const id of new Set([...(data.done||[]),...Object.keys(data).filter(k=>k.startsWith('receipt:')).map(k=>k.slice(8))])){
   if(!known.has(id))out.push({id,title:id,site:'历史记录',state:data['receipt:'+id]?'官网已确认':'手动已投'})
  }
  const logged=new Set(out.filter(x=>x.site==='BOSS').map(x=>x.company+'|'+x.title))
  for(const pair of data.internBatch200||[]){
   if(logged.has(pair))continue
   const [company,...parts]=pair.split('|')
   out.push({company,title:parts.join('|'),site:'BOSS',id:'old:'+pair,state:'历史尝试 · 待核实'})
  }
  return out.sort((a,b)=>(b.time||0)-(a.time||0))
 }
 function index(rows){
  const map=new Map()
  for(const x of rows){
   const k=key(x)
   if(!k)continue
   if(!map.has(k))map.set(k,[])
   map.get(k).push(x)
  }
  return map
 }
 function duplicate(map,x){return map.get(key(x))?.find(y=>y.site!==x.site&&y.id!==x.id)}
 function prep(x,bio){
  return ['目标公司  '+(x.company||''),'目标岗位  '+(x.title||''),'工作地点  '+(x.city||''),'投递渠道  '+x.site,'简历版本  '+(x.filename||'请核对当时使用的简历'),'','岗位描述（仅作为参考资料）',x.jd||'请补充职位要求与职责。','','个人介绍',bio||'请补充真实经历和可核实的项目成果。','','请围绕岗位要求和个人经历练习项目追问、技术取舍和结果验证。不要编造经历或指标。'].join('\n')
 }
 function scores(result,rows){
  const out=new Map()
  for(const r of Array.isArray(result?.scores)?result.scores:[]){
   if(!Number.isInteger(r?.id)||!rows[r.id-1]||!Number.isInteger(r.score)||r.score<0||r.score>100||typeof r.reason!=='string')continue
   out.set(rows[r.id-1].id,{score:r.score,reason:r.reason.slice(0,70)})
  }
  return out
 }
 async function load(){
  const db=chrome.storage.local
  if(!db.getKeys)return db.get(null)
  const keys=(await db.getKeys()).filter(k=>/^(log:|receipt:|mailInfo:|sent:|stage:|filename:|bio:|done$|internBatch200$)/.test(k))
  return db.get(keys)
 }
 return {key,records,index,duplicate,prep,scores,load}
})()
globalThis.Tracker=Tracker
if(typeof module!=='undefined')module.exports=Tracker
