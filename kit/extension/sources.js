const cvs={
 algorithm:['算法与大模型',''],quant:['量化研究',''],operations:['运营与增长',''],finance:['金融与投研',''],accounting:['财务与审计',''],design:['设计',''],market:['市场与品牌',''],hardware:['硬件与嵌入式',''],legal:['法务',''],hr:['人力资源',''],
 dev:['AI Agent 开发','AI_Agent_Development_Intern_EN.pdf'],
 product:['AI 产品经理','AI_Product_Management_Intern_EN.pdf'],
 data:['Data Agent 数据智能','Data_Agent_Intern_EN.pdf']
}
function pickCV(title){
 const t=clean(title).replace(/[_-]/g,' ')
 if(/产品|產品|\bproduct\b(?!\s+(engineer|developer|data))|\bpm\b/i.test(t))return 'product'
 if(/数据|量化|数仓|商业分析|策略分析|\b(data|analytics?|analyst|bi|sql|quantitative|statistics|business intelligence|insights?)\b/i.test(t))return 'data'
 if(/开发|算法|机器学习|智能体|模型|工程师|\b(ai|ml|llm|agent|engineering|engineer|developer|python|software|research|rag|machine learning)\b/i.test(t))return 'dev'
 return ''
}
function jobLink(u){
 return /^https:\/\/(?:job-boards\.greenhouse\.io\/[\w-]+\/jobs\/\d+|jobs\.lever\.co\/[\w-]+\/[a-f0-9-]{36}\/apply)\/?(?:[?#].*)?$/i.test(u)
}
function posting(site,c,x){
 const gh=site==='Greenhouse',cat=x.categories||{}
 const city=clean(gh?x.location?.name:cat.location)||(!gh&&/^(CN|China)$/i.test(x.country)?'China':'')
 const locations=gh?[city]:[city,...(Array.isArray(cat.allLocations)?cat.allLocations:[])]
 const country=gh?'':clean(x.country)
 const id=String(x.id)
 if(!/^[\w-]+$/.test(c)||!(gh?/^\d+$/:/^[a-f0-9-]{36}$/i).test(id))return null
 if(!locations.every(l=>l&&mainland(l,country)&&clean(l).split(/\s*(?:[;；|/、]|\s+or\s+)\s*/i).every(v=>mainland(v)||(!gh&&country&&locations.length===1&&v===city&&mainland(v,country))||/^(remote|hybrid|on.site)$/i.test(v))))return null
 const url=gh?'https://job-boards.greenhouse.io/'+c+'/jobs/'+id:'https://jobs.lever.co/'+c+'/'+id+'/apply'
 const title=clean(gh?x.title:x.text).replace(/_+/g,' ')
 if(globalThis.jobMode!=='full'&&/^(?:full[ -]?time|permanent)$/i.test(cat.commitment||'')&&!/实习|\bintern(ship)?\b/i.test(title))return null
 const jd=String(x.descriptionPlain||x.content||'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/<[^>]*>/g,' ').replace(/&nbsp;|\s+/g,' ').trim().slice(0,1500)
 const j={site,jd,id:(gh?'gh:':'lv:')+c+':'+id,title,company:clean(x.company_name)||c,city,country,type:gh?clean(x.metadata?.find?.(m=>/^(employment type|job type)$/i.test(m.name))?.value):clean(cat.commitment),url}
 return eligible(j)?j:null
}
async function fetchBoard(site,c){
 if(!/^[\w-]+$/.test(c))throw Error('请填写企业标识')
 const gh=site==='Greenhouse'
 const endpoint=gh?'https://boards-api.greenhouse.io/v1/boards/'+c+'/jobs':'https://api.lever.co/v0/postings/'+c+'?mode=json'
 const d=await (await get(endpoint)).json()
 const list=gh?d.jobs:d
 if(!Array.isArray(list))throw Error('职位列表格式异常')
 return {count:list.length,rows:list.map(x=>posting(site,c,x)).filter(Boolean)}
}



function leverState(text){
 if(/^Application submitted!$/i.test(text.trim()))return 'confirmed'
 if(/analyzing resume/i.test(text))return 'processing'
 if(/success!/i.test(text))return 'attached'
 return 'unknown'
}



function sameApplication(entry,url){
 if(!entry||entry.origin!==url.origin)return false
 if(!entry.cv)return true
 return entry.path===url.pathname||(url.hostname==='job-boards.greenhouse.io'&&url.pathname===entry.path+'/confirmation')||(url.hostname==='jobs.lever.co'&&entry.path.endsWith('/apply')&&url.pathname===entry.path.slice(0,-6)+'/thanks')
}



function isOpenJob(id,entries,tabs){
 const ids=new Set(tabs.map(t=>'apply:'+t.id))
 return Object.entries(entries).some(([k,v])=>ids.has(k)&&v?.id===id)
}



const bundledCV=false
function validPDF(bytes){
 return bytes.length>=5&&bytes.length<=1800000&&String.fromCharCode(...bytes.subarray(0,5))==='%PDF-'
}



function currentListing(j,live){
 return live.has(j.id)&&live.get(j.id)===j.title
}

