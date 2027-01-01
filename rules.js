'use strict'
const cleanTerm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/\s/g,'')
function positionKind(title,meta=''){
 const t=cleanTerm(title),s=cleanTerm(meta)
 if(/兼职|小时工|非实习勿投/.test(t))return 'unknown'
 if(/非实习|不招实习/.test(t))return 'full'
 const intern=/实习|\bintern(ship)?\b/i.test(t)||/实习|\d天\/周|元\/天/.test(s)
 const full=/全职|正式岗|社招|full[- ]?time/i.test(t)||/全职|社招|年终奖.{0,4}\d+薪|\d+薪|\d+[-~至]\d+年|\d+[-~至]\d+k\b/i.test(s)
 if(/实习转正|实习生.*转正/.test(t))return 'intern'
 return intern===full?'unknown':intern?'intern':'full'
}
const defaults='网红,达人营销,达人运营,达人商务,红人,KOL,KOC,Influencer,直播带货,主播,广告投放,效果投放,投流,媒介投放,市场营销,销售,电销,KA顾问,客户经理,商务拓展,电话客服,猎头,地推,房产经纪,置业顾问,数据标注,图像标注,文本标注,语音标注,数据录入,外包,劳务派遣,乐有家'
function terms(s){return [...new Set(s.split(/[,，、;；|｜\n]+/).map(x=>x.trim()).filter(Boolean))]}
function initialReason(j,cfg){
 if(!cfg||!['intern','full'].includes(cfg.mode))return '未设置方向'
 if(j.flag)return '风险词 · '+j.flag
 const title=cleanTerm(j.title),co=cleanTerm(j.company)
 const hit=terms(cfg.deny).find(w=>title.includes(cleanTerm(w))||co.includes(cleanTerm(w)))
 if(hit)return '黑名单 · '+hit
 if(j.kind!==cfg.mode)return j.kind==='unknown'?'类型待核实':'其他方向'
 const cities=terms(cfg.cities||'');if(cities.length&&!cities.some(c=>cleanTerm(j.city).includes(cleanTerm(c).replace(/市$/,''))&&cleanTerm(c).replace(/市$/,'')))return j.city?'城市不符':'城市待核实'
 const allow=terms(cfg.allow)
 return allow.length&&!allow.some(w=>title.replace(/[·•_\-—()【】]/g,'').includes(cleanTerm(w).replace(/[·•_\-—()【】]/g,''))&&cleanTerm(w).replace(/[·•_\-—()【】]/g,''))?'未命中白名单':''
}

function reason(j,cfg){
 return j.review||initialReason(j,cfg)||assess(j,cfg,j.jd||'').why
}
