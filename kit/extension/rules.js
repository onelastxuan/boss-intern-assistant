const clean=s=>String(s??'').normalize('NFKC').trim()
const mainlandCities=["七台河", "三亚", "三明", "三沙", "三门峡", "上海", "上饶", "东莞", "东营", "中卫", "中山", "临夏回族自治州", "临汾", "临沂", "临沧", "丹东", "丽水", "丽江", "义乌", "乌兰察布", "乌海", "乌鲁木齐", "乐山", "九江", "云南", "云浮", "亳州", "伊春", "伊犁哈萨克自治州", "佛山", "佳木斯", "保定", "保山", "信阳", "儋州", "克孜勒苏柯尔克孜自治州", "克拉玛依", "六安", "六盘水", "兰州", "兴安盟", "内江", "内蒙古", "凉山彝族自治州", "包头", "北京", "北海", "十堰", "南京", "南充", "南宁", "南平", "南昌", "南通", "南阳", "博尔塔拉蒙古自治州", "厦门", "双鸭山", "台州", "合肥", "吉安", "吉林", "吐鲁番", "吕梁", "吴忠", "周口", "呼伦贝尔", "呼和浩特", "和田", "咸宁", "咸阳", "哈密", "哈尔滨", "唐山", "商丘", "商洛", "喀什", "嘉兴", "嘉峪关", "四川", "四平", "固原", "塔城", "大兴安岭", "大同", "大庆", "大理白族自治州", "大连", "天水", "天津", "太仓", "太原", "威海", "娄底", "孝感", "宁夏", "宁德", "宁波", "安庆", "安康", "安徽", "安阳", "安顺", "定西", "宜宾", "宜昌", "宜春", "宝鸡", "宣城", "宿州", "宿迁", "山东", "山南", "山西", "岳阳", "崇左", "巴中", "巴彦淖尔", "巴音郭楞蒙古自治州", "常州", "常德", "常熟", "平凉", "平顶山", "广东", "广元", "广安", "广州", "广西", "庆阳", "廊坊", "延安", "延边朝鲜族自治州", "开封", "张家口", "张家港", "张家界", "张掖", "徐州", "德宏傣族景颇族自治州", "德州", "德阳", "忻州", "怀化", "怒江傈僳族自治州", "恩施土家族苗族自治州", "惠州", "成都", "扬州", "承德", "抚州", "抚顺", "拉萨", "揭阳", "攀枝花", "文山壮族苗族自治州", "新乡", "新余", "新疆", "无锡", "日喀则", "日照", "昆山", "昆明", "昌吉回族自治州", "昌都", "昭通", "晋中", "晋城", "普洱", "景德镇", "曲靖", "朔州", "朝阳", "本溪", "来宾", "杭州", "松原", "林芝", "果洛藏族自治州", "枣庄", "柳州", "株洲", "桂林", "梅州", "梧州", "楚雄彝族自治州", "榆林", "武威", "武汉", "毕节", "永州", "汉中", "汕头", "汕尾", "江苏", "江西", "江门", "江阴", "池州", "沈阳", "沧州", "河北", "河南", "河池", "河源", "泉州", "泰安", "泰州", "泸州", "洛阳", "济南", "济宁", "浙江", "浦东", "海东", "海北藏族自治州", "海南", "海南藏族自治州", "海口", "海淀", "海西蒙古族藏族自治州", "淄博", "淮北", "淮南", "淮安", "深圳", "清远", "温州", "渭南", "湖北", "湖南", "湖州", "湘潭", "湘西土家族苗族自治州", "湛江", "滁州", "滨州", "漯河", "漳州", "潍坊", "潮州", "濮阳", "烟台", "焦作", "牡丹江", "玉林", "玉树藏族自治州", "玉溪", "珠海", "琼海", "甘南藏族自治州", "甘孜藏族自治州", "甘肃", "白城", "白山", "白银", "百色", "益阳", "盐城", "盘锦", "眉山", "石嘴山", "石家庄", "石河子", "福州", "福建", "秦皇岛", "红河哈尼族彝族自治州", "绍兴", "绥化", "绵阳", "聊城", "肇庆", "自贡", "舟山", "芜湖", "苏州", "茂名", "荆州", "荆门", "莆田", "菏泽", "萍乡", "营口", "葫芦岛", "蚌埠", "衡水", "衡阳", "衢州", "襄阳", "西双版纳傣族自治州", "西宁", "西安", "西藏", "许昌", "贵州", "贵港", "贵阳", "贺州", "资阳", "赣州", "赤峰", "辽宁", "辽源", "辽阳", "达州", "运城", "连云港", "迪庆藏族自治州", "通化", "通辽", "遂宁", "遵义", "邢台", "那曲", "邯郸", "邵阳", "郑州", "郴州", "鄂尔多斯", "鄂州", "酒泉", "重庆", "金华", "金昌", "钦州", "铁岭", "铜仁", "铜川", "铜陵", "银川", "锡林郭勒盟", "锦州", "镇江", "长春", "长沙", "长治", "阜新", "阜阳", "防城港", "阳江", "阳泉", "阿克苏", "阿勒泰", "阿坝藏族羌族自治州", "阿拉善盟", "阿里", "陇南", "陕西", "随州", "雄安", "雅安", "青岛", "青海", "鞍山", "韶关", "马鞍山", "驻马店", "鸡西", "鹤壁", "鹤岗", "鹰潭", "黄冈", "黄南藏族自治州", "黄山", "黄石", "黑河", "黑龙江", "黔东南苗族侗族自治州", "黔南布依族苗族自治州", "黔西南布依族苗族自治州", "齐齐哈尔", "龙岩"]
const abroad=/港澳|香港|澳[门門]|台湾|台灣|台北|台中|台南|臺[灣北中南]|高雄|新竹|桃[园園]|新北|海外|国外|新加坡|日本|美国|韩国|英国|加拿大|印度|澳大利亚|hong[ -]?kong|maca[ou]|taiwan|taipei|hsinchu|kaohsiung|singapore|japan|korea|united states|india\b|australia|malaysia|canada|germany|thailand|london|越南|马来西亚|泰国|\b(?:HK|MO|TW|USA|UK|US|SG|APAC)\b/i
function mainland(location,country=''){
 const l=clean(location),c=clean(country).toLowerCase()
 if(/(?:^|[,，;；/、])\s*(?:东京|首尔|伦敦|纽约|悉尼|曼谷|吉隆坡|越南|日本|法国)/i.test(l))return false
 if(abroad.test(l+' '+c)||/greater china|大中华|\d+ locations|多个地点/i.test(l))return false
 if(c)return ['cn','chn','china','中国','中国大陆','mainland china'].includes(c)
 return /中国大陆|中国内地|^中国$|\b(?:china|cn|beijing|shanghai|guangzhou|shenzhen|hangzhou|suzhou|dalian|chengdu|wuhan|nanjing|tianjin|changsha|xian|xi.an|wuxi|xiamen|dongguan|foshan|ningbo|qingdao|hefei|chongqing|zhuhai|jinan|kunshan|shenyang|changchun|fuzhou)\b/i.test(l)||mainlandCities.some(city=>l.startsWith(city))
}
function eligible(j,mode=globalThis.jobMode){
 if(!j.title||!mainland(j.city,j.country)||/香港|台湾|澳门|Hong Kong|Taiwan|Macau|Taipei/i.test(j.title))return false
 if(mode==='full'){
  const text=(j.title+' '+(j.type||'')).replace(/不招实习生?|非实习/g,'')
  if(/实习|實習|兼职|临时工|\bintern(?:s|ships?)?\b|co[- ]op|part[- ]?time|contract|temporary|freelance|apprentice/i.test(text))return false
  return /全职|正式岗|社招|校招|应届生|full[ -]?time|permanent|new grad(?:uate)?\b|graduate program/i.test(text)
 }
 if(/非实习|不招实习|兼职|社招|internship manager|intern recruiter|非實習/i.test(j.title))return false
 return /实习|實習|\bintern(?:s|ships?|[- ]student)?\b|\bco-op\b/i.test(j.title)||/^(internship|intern|实习)$/i.test(j.type||'')
}
function matches(j,f){
 const key=s=>clean(s).toLowerCase().replace(/[\s_-]/g,'')
 const words=s=>s.split(/[，,、;；\n]+/).map(key).filter(Boolean)
 const title=key(j.title),inc=words(f.inc)
 if(!eligible(j)||inc.length&&!inc.some(k=>title.includes(k))||words(f.exc).some(k=>title.includes(k))||words(f.ban).some(k=>key(j.company).includes(k)))return false
 if(f.degree&&/硕士|博士|大专/.test(j.degree||'')&&!/本科/.test(j.degree))return false
 if(globalThis.jobMode!=="full"&&(f.min||f.max)){
  const m=clean(j.pay).match(/^(\d+)(?:\s*[-~–至]\s*(\d+))?\s*元?\s*\/\s*[天日]/)
  if(!m)return f.unknown
  if(+(m[2]||m[1])<f.min||f.max&&+m[1]>f.max)return false
 }
 return true
}
function fromSR(x){
 const l=x.location||{}
 return {site:'SmartRecruiters',id:'sr:'+x.id,title:x.name,company:x.company?.name,city:l.fullLocation||[l.city,l.region].filter(Boolean).join(', '),country:l.country,type:x.typeOfEmployment?.label,ref:x.ref}
}
function fromSX(x){
 return {site:'实习僧',id:'sx:'+x.intern_id,uuid:x.intern_id,title:x.name,city:x.city,company:x.company_name,type:'实习',degree:['','大专','本科','硕士','博士'][x.degree],pay:+x.minsalary?x.minsalary+'-'+(x.maxsalary||x.minsalary)+'元/天':''}
}
function readPage(doc=document,base=location.href){
 const host=new URL(base).hostname
 const link=a=>new URL(a.getAttribute('href'),base)
 const txt=(r,q)=>r.querySelector(q)?.textContent.trim()||''
 if(host==='www.nowcoder.com')return [...doc.querySelectorAll('.job-card-item')].flatMap(r=>{
  const a=r.querySelector('a[href*="/jobs/detail/"]')
  if(!a)return []
  const u=link(a),tags=[...a.querySelectorAll('.job-info-item')].map(e=>e.textContent.trim())
  const idx=tags.findIndex(t=>/[1-7]天\s*\/周/.test(t))
  const city=idx>0?tags[idx-1]:tags.find(t=>/^[\u4e00-\u9fa5]{2,6}$/.test(t)&&!/(投递|简历|在线|转正|应届|实习|经验|工作|居家|学历|本科|硕士|博士|大专|反馈|直达|补贴|薪资|优先|不限)/.test(t))||''
  return [{site:'牛客',external:/直达官网|官网投递|跳转官网/.test(r.textContent),id:'nc:'+u.pathname,title:txt(a,'.job-name'),city,type:idx>=0&&tags.some(t=>/个月/.test(t))?'实习':'',company:txt(r,'.company-name'),degree:tags.find(t=>/本科|硕士|博士|大专/.test(t)),pay:txt(a,'.job-salary'),url:u.href}]
 })
 const sr=host.endsWith('smartrecruiters.com')
 return [...doc.querySelectorAll(sr?'a[href*="jobs.smartrecruiters.com/"]':'a[data-automation-id="jobTitle"],a[href*="/job/"]')].flatMap(a=>{
  const u=link(a),r=a.closest('li,tr,article,[data-automation-id="jobTile"]')||a.parentElement.parentElement
  const city=txt(r,'[data-automation-id="locations"] dd')||txt(r,'[itemprop="jobLocation"],.job-location,.location,[data-automation-id="locations"] dd,[data-automation-id="locations"]')||txt(r,'dd')
  if(!city||!a.getAttribute('href'))return []
  return [{site:sr?'SmartRecruiters':'Workday',id:sr?'sr:'+u.pathname.split('/')[2]?.split('-')[0]:'wd:'+u.hostname+u.pathname,title:a.textContent.trim(),city,company:sr?u.pathname.split('/')[1]:host.split('.')[0],url:u.href}]
 })
}

