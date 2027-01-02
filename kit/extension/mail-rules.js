// Only public post content. No comments, private messages, or inferred addresses.
function readRecruitPost(search){
 const visible=e=>e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'
 if(location.origin!=='https://www.xiaohongshu.com')return {blocked:true}
 if([...document.querySelectorAll('.login-container,.login-modal,#captcha-container,[class*="captcha"]')].some(visible)||/安全验证|请完成验证|访问频繁|登录后查看|登录后搜索/.test(document.body.innerText.slice(0,700)))return {blocked:true}
 if(search){
  const links=[...document.querySelectorAll('a[href]')].filter(visible).map(a=>a.href).filter(h=>/^https:\/\/www\.xiaohongshu\.com\/(?:explore|search_result)\/[a-f0-9]{24}(?:\?|$)/i.test(h))
  return {links,empty:/没有找到相关|暂无搜索结果/.test(document.body.innerText)}
 }
 const root=[...document.querySelectorAll('#noteContainer,.note-container,article')].find(visible)||document
 const get=q=>[...root.querySelectorAll(q)].find(visible)?.innerText?.trim()||''
 const desc=get('#detail-desc,.note-content .desc')
 return {title:get('#detail-title,.note-content .title').slice(0,130),body:desc.slice(0,6000),date:get('.bottom-container .date,.note-content .date,.note-detail .date,.note-container .date').slice(0,60),path:location.pathname}
}
function mailAge(raw,now=new Date()){
 const t=raw.normalize('NFKC'),ago=t.match(/(\d+)\s*天前/)
 if(ago)return +ago[1]
 if(/刚刚|今天|分钟前|小时前/.test(t))return 0
 if(/昨天/.test(t))return 1
 if(/前天/.test(t))return 2
 const m=t.match(/(?:(20\d\d)[年/.-])?(\d{1,2})[月/.-](\d{1,2})/)
 if(!m)return null
 const day=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())
 let y=+(m[1]||now.getFullYear()),d=Date.UTC(y,+m[2]-1,+m[3])
 if(!m[1]&&d>day)d=Date.UTC(--y,+m[2]-1,+m[3])
 if(d>day||new Date(d).getUTCMonth()!==+m[2]-1)return null
 return (day-d)/86400000
}
function recruitLead(post,filter){
 const text=(post.title+'\n'+post.body).normalize('NFKC').replace(/[ \t]*(?:@|\[at\]|\(at\)|【at】)[ \t]*/gi,'@').replace(/[ \t]*(?:\[dot\]|\(dot\)|【dot】)[ \t]*/gi,'.')
 const slim=s=>s.toLowerCase().replace(/\s/g,'')
 if(!slim(text).includes(slim(filter.role))||filter.city&&!slim(text).includes(slim(filter.city)))return null
 if(filter.intern?!/实习|intern/i.test(text):!/全职|社招|校招|应届|正式岗/.test(text))return null
 if(/已招满|停止接收|暂停招聘|已截止|已停招|已结束|已关闭|已招到|已找到|已满员|收费内推|付费内推|仅限网申|仅接受网申|乐有家|劳务派遣/.test(text))return null
 const age=mailAge(post.date)
 if(age!==null&&age>filter.days)return null
 const hits=[...text.matchAll(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi)]
 const first=hits[0],before=first?text.slice(Math.max(0,first.index-45),first.index):''
 const explicit=/(?:简历(?:请)?(?:投递|发送|发至|投至|投到|发送至|投递至|接收邮箱|邮箱)|投递(?:简历)?(?:方式|邮箱|地址|至|到)?|招聘邮箱|应聘邮箱|发送简历至|投简历到|简历请发到|简历请发至|简历请发|简历发到|简历投递邮箱)[：:\s→👇]*$/i.test(before)
 const reason=!hits.length?'无正文邮箱':age===null?'日期待核实':hits.length!==1?'多个邮箱':!explicit||/咨询|勿投|不要投|投诉|客服|不收简历|内推码|付费|求职经验|求捞|求职分享/.test(text)?'用途待核实':/截止|截至|标题格式|邮件名|命名|邮件主题|简历标题|投递格式/.test(text)?'有额外要求':!slim(post.title).includes(slim(filter.role))?'岗位标题待核实':''
 return {title:post.title||filter.role,age,date:post.date,reason,to:reason?'':first[0].toLowerCase(),evidence:reason?'':before.trim().slice(-25)}
}
