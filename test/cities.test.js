const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
function fixture(){
 const els={},urls=[],db={},alerts=[]
 function elem(){return {children:[],value:'',hidden:false,classList:{toggle(){}},setAttribute(){},addEventListener(){},focus(){},append(...xs){this.children.push(...xs)},replaceChildren(){this.children=[]},click(){return this.onclick()}}}
 const html=fs.readFileSync('src/popup/popup.html','utf8')
 for(const [,id] of html.matchAll(/id="([^"]+)"/g))els[id]=elem()
 els.cityPicker.hidden=true
 const c=vm.createContext({URL,URLSearchParams,console,confirm:()=>true,alert:m=>alerts.push(m),chrome:{tabs:{query:async()=>[],create:async t=>urls.push(t)},storage:{onChanged:{addListener(){}},local:{get:async()=>db,set:async o=>Object.assign(db,o)}},runtime:{onMessage:{addListener(){}}}},document:{createElement:elem,getElementById:id=>els[id]}})
 for(const f of ['shared/intern','popup/cities','popup/city-cards','popup/popup'])vm.runInContext(fs.readFileSync('src/'+f+'.js','utf8'),c)
 return {els,db,alerts,urls,c}
}
const ready=()=>new Promise(r=>setImmediate(r))
test('add by pinyin, remove, reload, undo; all search preserves query',async()=>{
 const {els:e,db,urls,c}=fixture();await ready()
 const cards=e.cityCards.children
 assert.equal(cards.length,3)
 cards.at(-1).click();e.cityFilter.value='guangzhou';e.cityFilter.oninput()
 assert.equal(e.cityOptions.children[0].textContent,'+ 广州')
 e.cityOptions.children[0].click();await ready()
 assert.equal(db.ba_config.cities.length,3)
 e.cityCards.children[0].children[1].click();await ready()
 assert.equal(db.ba_config.cities.length,2)
 e.cityUndo.click();await ready();assert.equal(db.ba_config.cities.length,3)
 e.cityCards.children[0].children[1].click();await ready();await c.loadSavedConfig()
 assert.equal(e.cityCards.children[0].children[0].textContent,'北京')
 e.query.value='AI 产品';await e.cityAll.click()
 assert.deepEqual(urls.map(t=>new URL(t.url).searchParams.get('city')),['101010100','101280100'])
 assert.ok(urls.every(t=>!t.active&&new URL(t.url).searchParams.get('query')==='AI 产品'))
})
test('empty selection persists; no-city search and old preset import',async()=>{
 const {els:e,db,c,alerts,urls}=fixture();await ready()
 await c.changeCities([]);await c.loadSavedConfig()
 assert.equal(e.cityAll.disabled,true)
 await e.here.click();assert.equal(new URL(urls[0].url).searchParams.has('city'),false)
 const config={...db.ba_config};delete config.cities
 e.configFile.files=[{text:async()=>JSON.stringify({bossPreset:1,config})}]
 await e.configFile.onchange()
 assert.match(alerts.at(-1),/已导入/)
 assert.equal(db.ba_config.cities.length,0)
 assert.throws(()=>c.validCities(['123']))
 assert.equal(c.validCities(['101010100','101010100']).length,1)
})
