const cityIndex=new Map(bossCities.map(row=>[row[0],row]))
const initialCities=['101020100','101010100']
function validCities(list){
 if(!Array.isArray(list)||list.some(code=>!cityIndex.has(code)))throw Error('无效城市')
 return [...new Set(list)]
}
function findCities(query,chosen){
 const term=query.trim().toLowerCase().replace(/市$/,'')
 return bossCities.filter(([code,name,pinyin,province])=>!chosen.includes(code)&&(!term||[name,pinyin,province].some(x=>x.toLowerCase().includes(term))))
}
let savedCities=initialCities.slice(),undoList=null
const cityEl=id=>document.getElementById(id)
function setCities(list){
 savedCities=validCities(list);undoList=null;renderCities()
}
function cityButton(text,cls,label,fn){
 const b=document.createElement('button')
 b.type='button';b.className=cls;b.textContent=text;b.title=label;b.setAttribute('aria-label',label);b.onclick=fn
 return b
}
async function searchCities(codes){
 if(!codes.length)return
 if(codes.length>8&&!confirm('即将打开 '+codes.length+' 个城市搜索页，继续吗？'))return
 const cfg=readConfigFromForm()
 await saveConfig(cfg)
 for(const code of codes)await chrome.tabs.create({url:InternRules.url(code,cfg.query,cfg.jobType,window.bossWebFilters),active:false})
 cityEl('cityInfo').textContent='已在后台打开 '+codes.length+' 个搜索页'
}
async function changeCities(list){
 const prior=savedCities
 savedCities=validCities(list)
 undoList=prior
 renderCities()
 try{await saveConfig(readConfigFromForm())}
 catch{setCities(prior);cityEl('cityInfo').textContent='保存失败，请重试'}
}
function cityOptions(){
 const list=cityEl('cityOptions'),query=cityEl('cityFilter').value
 const found=findCities(query,savedCities)
 list.replaceChildren()
 for(const [code,name,,province] of found){
  list.append(cityButton('+ '+name,'cityOption','添加'+province+' '+name,()=>{
   cityEl('cityFilter').value=''
   changeCities([...savedCities,code])
   cityEl('cityFilter').focus()
  }))
 }
 if(!found.length)list.textContent='没有可添加的城市，请换个关键词'
}
function renderCities(){
 const target=cityEl('cityCards')
 target.replaceChildren()
 for(const code of savedCities){
  const name=cityIndex.get(code)[1],card=document.createElement('div')
  card.className='cityCard'
  card.append(cityButton(name,'cityName','搜索'+name,()=>searchCities([code])),
   cityButton('×','cityDelete','移除'+name,()=>changeCities(savedCities.filter(x=>x!==code))))
  target.append(card)
 }
 const add=cityButton('＋ 添加城市','cityAdd','添加城市',()=>{
  const panel=cityEl('cityPicker');panel.hidden=!panel.hidden
  add.setAttribute('aria-expanded',String(!panel.hidden))
  if(!panel.hidden){cityOptions();cityEl('cityFilter').focus()}
 })
 add.setAttribute('aria-expanded',String(!cityEl('cityPicker').hidden))
 target.append(add)
 cityEl('cityUndo').hidden=!undoList
 cityEl('cityInfo').textContent=savedCities.length?'已添加 '+savedCities.length+' 个城市':'添加一个常用城市'
 cityEl('cityAll').disabled=!savedCities.length
 if(!cityEl('cityPicker').hidden)cityOptions()
}
function initCities(){
 cityEl('cityUndo').onclick=()=>{if(undoList){setCities(undoList);saveConfig(readConfigFromForm())}}
 cityEl('cityAll').onclick=()=>searchCities(savedCities.slice())
 cityEl('cityFilter').oninput=cityOptions
 cityEl('cityFilter').onkeydown=e=>{
  if(e.key==='Enter'){e.preventDefault();cityEl('cityOptions').querySelector('button')?.click()}
  if(e.key==='Escape'){e.preventDefault();cityEl('cityClose').click()}
 }
 cityEl('cityClose').onclick=()=>{cityEl('cityPicker').hidden=true;renderCities()}
}

