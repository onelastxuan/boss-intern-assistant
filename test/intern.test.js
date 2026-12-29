const {check,url,defaults}=require('../src/shared/intern')
const test=require('node:test'),assert=require('node:assert/strict')
const job={title:'AI 产品实习生',area:'上海·徐汇区',company:'示例科技',text:'实习 4天/周'}
const detail={description:'设计评测任务，分析销售额趋势',companyInfo:'互联网 500-999人'}
for(const [name,j,d,c,expected] of [
 ['上海500',{}, {},{},''],['北京万', {area:'北京市·海淀区',title:'Agent工程实习生'},{companyInfo:'移动互联网 10000人以上'}, {},''],
 ['北京千人',{area:'北京'}, {companyInfo:'互联网 1000-9999人'}, {},''],
 ['规模下限',{}, {companyInfo:'互联网 100-499人'}, {},'不足'],
 ['缺行业',{}, {companyInfo:'500-999人'}, {},'未确认互联网'],
 ['缺规模',{}, {companyInfo:'互联网'}, {},'未确认'],
 ['缺详情',{}, {description:''}, {},'缺少'],
 ['威海',{area:'威海'}, {},{},''],['深圳',{area:'深圳·南山区'}, {},{},''],['地点缺失',{area:''}, {},{},''],
 ['仅出勤天数',{title:'AI产品',text:'5天/周'}, {},{},'未确认'],
 ['空词表',{}, {},{keywords:[]},'职位名'],
 ['岗位不符',{title:'文员实习生'}, {},{},'职位名'],
 ['销售',{title:'AI产品销售实习生'}, {},{},'销售'],
 ['BD',{title:'BD数据分析实习生'}, {},{},'销售'],
 ['隐性销售',{}, {description:'开发潜在客户，完成签单'}, {},''],
 ['指标',{}, {description:'独立承担销售指标'}, {},''],
 ['自定义禁止词',{}, {},{excludeKeywords:['评测']},''],
 ['公司禁用',{}, {},{excludeCompanies:['示例']},'排除'],
 ['详情伪装',{}, {description:'完成业绩指标'}, {},'']
])test(name,()=>{const result=check({...job,...j},{...defaults,...c},{...detail,...d});expected?assert.ok(result.startsWith(expected),result):assert.equal(result,'')})
test('两地预填',()=>{for(const city of ['北京','上海']){
 const p=new URL(url(city,'数据分析')).searchParams
 assert.deepEqual(Object.fromEntries(p),{city:city==='北京'?'101010100':'101020100',jobType:'1902',stage:'802,803,804,805,806,807,808',industry:'100020,100028,100005',scale:'304,305,306',query:'数据分析'})
}})
test('旧版关键词仅替换一次，保留个人排除词和黑名单',()=>{
 const {migrate}=require('../src/shared/intern')
 const old={rulesVersion:5,keywords:['销售'],excludeKeywords:['房产'],excludeCompanies:['甲']}
 const cfg=migrate(old)
 assert.ok(cfg.keywords.includes('BI')&&!cfg.keywords.includes('销售'))
 assert.ok(cfg.excludeKeywords.includes('房产'))
 assert.deepEqual(cfg.excludeCompanies,['甲'])
 cfg.keywords=['用户自定义'];assert.equal(migrate(cfg),cfg)
})
test('三版简历目标岗位及销售混入',()=>{
 for(const title of ['AI Agent 应用开发实习生','产品实习生-AI方向（北京）','AI 数据开发实习生','Text-to-SQL 实习生','FDE实习生','商业智能实习生','大模型评测实习生'])assert.equal(check({...job,title},defaults,detail),'',title)
 for(const title of ['AI产品商务拓展实习生','AI应用电话销售实习生','Agent数据标注实习生','产品经理实习生-渠道经理'])assert.ok(check({...job,title},defaults,detail),title)
})

const {confirmed,csv,migrate}=require('../src/shared/intern')
const site={industry:true,scale:true,intern:true}
const screen=(title,text,filters=site,companyInfo='',description='分析数据')=>check({...job,title,text,filters},defaults,{description,companyInfo})
test('出勤加月数可确认实习',()=>assert.equal(screen('产品经理','5天/周 3个月',{...site,intern:false}),''))
test('页面已筛选且公司不再展示规模',()=>assert.equal(screen('大模型算法实习生','本科'),''))
test('可匹配夹在词中的实习生',()=>assert.equal(screen('数据实习生-分析','本科'),''))
test('职位明确小公司优先',()=>assert.match(screen('数据分析实习生','',site,'100-499人'),/不足/))
test('明确非互联网不能被已选条件覆盖',()=>assert.match(screen('数据分析实习生','',site,'银行 1000-9999人'),/非互联网/))
test('排除全职',()=>assert.match(screen('产品经理','全职 5天/周 3个月'),/全职/))
test('正文销售不拦截',()=>assert.equal(screen('AI产品实习生','',site,'','客户开发和签单'),''))
test('不把标注算作销售',()=>assert.match(screen('大模型数据标注实习生',''),/标注/))
test('收起菜单时同时核对数量和网址',()=>{const ok=(n,v)=>confirmed([],n,v,[],['304','305','306']);assert.ok(ok(3,'304,305,306'));assert.ok(!ok(2,'304,305,306'));assert.ok(!ok(3,'303,304,305'));assert.ok(!ok(0,'304'))})
test('页面文字优先',()=>assert.ok(!confirmed(['全职'],1,'1902',['实习'],['1902'])))
test('导出CSV包含原因并防公式',()=>{const out=csv([{reason:'不足500人',title:'=1+1',company:'甲,乙'}]);assert.ok(out.includes('不足500人')&&out.includes("'=1+1")&&out.includes('甲,乙'))})
test('保留自定义词表并升级默认词表',()=>{const old={rulesVersion:6,keywords:['自选词']};assert.deepEqual(migrate(old).keywords,old.keywords);assert.ok(defaults.keywords.includes('模型'))})

test('实习代码与折叠菜单',()=>{
 assert.ok(confirmed([],1,'1902',['实习'],['1902']))
 assert.ok(!confirmed([],1,'4',['实习'],['1902']))
 assert.ok(!confirmed([],0,'1902',['实习'],['1902']))
})

test('已勾实习也要核对岗位',()=>assert.match(screen('数据分析','本科 经验不限'),/未确认/))
test('已勾实习也排除经验岗',()=>assert.match(screen('数据分析','本科 3-5年'),/经验/))
test('正文不触发否定词',()=>assert.equal(screen('数据分析实习生','本科',site,'','其他岗位不接受实习'),''))

const sense=(title,companyInfo='',text='300-400元/天 5天/周 3个月 本科',cfg=defaults)=>check({...job,title,company:'商汤科技',text},cfg,{description:'研究记忆机制',companyInfo})
test('商汤 Agent Memory 截图岗位',()=>assert.equal(sense('Agent Memory 方向探索…'),''))
test('商汤仍排除全职',()=>assert.ok(sense('Agent Memory','','全职')))
test('商汤仍尊重排除名单',()=>assert.ok(sense('Agent Memory',undefined,undefined,{...defaults,excludeCompanies:['商汤']})))
test('商汤仍排除销售',()=>assert.ok(sense('Agent销售实习生')))
test('商汤仍排除规模冲突',()=>assert.ok(sense('Agent Memory','互联网 100-499人')))
test('扩展研究岗',()=>assert.equal(screen('多模态强化学习','5天/周 3个月 本科'),''))

test('短词识别新方向',()=>{for(const t of ['AI安全','Agent Memory 方向探索','数据洞察','模型安全','产品创新','ChatBI'])assert.equal(screen(t,'5天/周 3个月'),'')})
test('不误中英文内部字母',()=>assert.match(screen('Training','5天/周 3个月'),/未命中/))

test('标题中间和末尾的HR也排除',()=>{for(const title of ['数据HR实习生','AI产品实习生-HR','产品招聘实习生']) assert.ok(screen(title,''))})
test('自定义只看标题',()=>{
 const cfg={...defaults,excludeKeywords:['HR','评测','销售']}
 assert.equal(check({...job,text:'5天/周 3个月 HR',company:'销售科技'},cfg,{...detail,description:'与HR对接，分析销售指标和评测'}),'')
 assert.match(check({...job,title:'AI评测实习生'},cfg,detail),/排除/)
})

test('保留页面城市代码',()=>assert.equal(new URL(url('101280600','数据分析')).searchParams.get('city'),'101280600'))

for(const [salary,dailyMin,dailyMax,ok] of [
 ['200-300元/天',250,400,true],['200-300元/天',301,0,false],['300元/天',0,299,false],
 ['300元/天',300,300,true],['面议',200,0,false],['面议',0,0,true],['15-20K',200,0,false],['250～350元/天',0,250,true]
])test('日薪 '+[salary,dailyMin,dailyMax],()=>assert.equal(check({...job,salary},{...defaults,dailyMin,dailyMax},detail)==='',ok))

const {dailySalary}=require('../src/shared/intern')
test('武汉页面卡片日薪',()=>{
 assert.equal(dailySalary('电控项目经理\n-元/天\n4天/周'),'200-300元/天')
 assert.equal(dailySalary('-元/天'),'100-110元/天')
 assert.equal(dailySalary('-元/天'),'130-170元/天')
})
test('特殊字符日薪参与筛选和详情复核',()=>{
 const j={...job,salary:'-元/天'}
 for(const d of [undefined,detail]){
 assert.equal(check(j,{...defaults,dailyMin:110},d),'')
 assert.equal(check(j,{...defaults,dailyMin:111},d),'日薪不符合 -元/天')
 }
})

test('无城市一键配置保留全部站内条件',()=>{
 for(const city of ['',null,undefined,false])assert.deepEqual(Object.fromEntries(new URL(url(city,'数据分析')).searchParams),{jobType:'1902',stage:'802,803,804,805,806,807,808',industry:'100020,100028,100005',scale:'304,305,306',query:'数据分析'})
})

test('取消学历限制并保留融资筛选',()=>{
 assert.equal(screen('数据分析实习生','本科',site,'不需要融资'),'')
 assert.equal(screen('数据分析实习生','本科',site,'互联网 未融资'),'公司未融资')
 for(const d of ['硕士','博士','大专','高中','学历不限',''])assert.equal(screen('数据分析实习生','5天/周 3个月 '+d),'')
 assert.equal(screen('数据分析实习生（仅限硕士）','硕士'),'')
})
test('多方向旧配置修复一次，仍尊重手动排除和公司名单',()=>{
 const old={rulesVersion:7,keywords:['数据分析','AI产品','算法','FDE','后端开发','数据运营'],excludeKeywords:['工程','助理','专员'],excludeCompanies:['字节']}
 const cfg=migrate(old)
 for(const title of ['产品实习生','算法工程师实习生','助理数据分析师实习生','LLM后训练实习生'])assert.equal(check({...job,title},cfg,detail),'',title)
 for(const title of ['销售产品实习生','HR产品实习生','电气工程实习生'])assert.ok(check({...job,title},cfg,detail))
 assert.ok(check({...job,title:'算法实习生',company:'字节跳动'},cfg,detail))
 cfg.excludeKeywords.push('工程')
 assert.ok(migrate(cfg).excludeKeywords.includes('工程'))
})
test('三行业支持单选、多选和折叠显示，保持规模限制',()=>{
 const {industries,confirmed}=require('../src/shared/intern')
 const labels=Object.keys(industries),codes=Object.values(industries)
 for(const name of ['互联网','人工智能','大数据']){
   assert.equal(check(job,defaults,{...detail,companyInfo:name+' 500-999人'}),'')
   assert.match(check(job,defaults,{...detail,companyInfo:name+' 100-499人'}),/不足/)
   assert.ok(confirmed([name],1,'',labels,codes))
 }
 assert.ok(confirmed([],3,'100020,100028,100005',labels,codes))
 assert.ok(!confirmed(['大数据','餐饮'],2,'',labels,codes))
})
test('空词表仅预筛跳过包含词，保留其他限制',()=>{
 const cfg={...defaults,keywords:[],previewOnly:true}
 const run=(title,patch={},meta=detail)=>check({...job,title},{...cfg,...patch},meta)
 assert.equal(run('采购实习生'),'')
 assert.match(run('采购实习生',{previewOnly:false}),/职位名/)
 assert.match(run('采购实习生',{keywords:['算法']}),/职位名/)
 assert.match(run('销售实习生'),/销售/)
 assert.match(run('采购实习生',{excludeKeywords:['采购']}),/排除/)
 assert.match(run('采购实习生',{}, {...detail,companyInfo:'人工智能 100-499人'}),/不足/)
})
test('补入报告中的岗位别名，保留空词表和手动删除',()=>{
 const old={rulesVersion:7,matchRevision:1,keywords:['数据分析','算法','AI产品','后端开发','FDE']}
 const cfg=migrate(old)
 for(const title of ['大数据架构研发实习生','中台开发实习生（python）','SRE实习生','数据实习生','移动端开发实习生','可观测平台研发实习生'])assert.equal(check({...job,title},cfg,detail),'',title)
 for(const title of ['数据实习生-销售','用户运营实习生','HR实习生','短视频剪辑实习生'])assert.ok(check({...job,title},cfg,detail))
 cfg.keywords=cfg.keywords.filter(w=>w!=='SRE')
 assert.equal(migrate(cfg),cfg)
 assert.deepEqual(migrate({...old,keywords:[]}).keywords,[])
})
