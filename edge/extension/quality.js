  const normalize = x => String(x??'').normalize('NFKC').toLowerCase().replace(/[\s\u200b-\u200d·_—()【】/／-]/g,'');
  function manualDataReason(rawTitle,description=''){
    const clean=x=>normalize(x).replace(/[釆採]/g,'采').replace(/實習/g,'实习');
    const t=clean(rawTitle),d=clean(description);
    const engineering=/(?:采集|标注|数采|采数|录入)(?:与处理|及处理)?(?:系统|平台|工具|框架|软件|算法|管道|链路|服务|sdk|开发|研发|自动化)|(?:爬虫|自动化|分布式|埋点|后端|系统|平台|工具)(?:数据)?采集/;
    const titleRisk=/数据采集|采集员|采集专员|采集实习|采集工程师|数采实习|数采员|采数员|采集操作|采集与标注|数据收集|数据录入|录入员|数据审核员|数据质检员|数据标注|视频标注|图像标注|文本标注|语音标注|标注员|纯标注|打标员|遥操作员|机器人操作员|众包标注/;
    const technical=/开发.{0,12}(?:采集|标注)(?:工具|系统|平台|服务|软件)|(?:采集|标注)(?:工具|系统|平台|软件).{0,8}(?:开发|研发|设计)|开发.{0,6}爬虫|编写.{0,6}(?:脚本|代码)|数据管道|分布式采集|多传感器.{0,20}(?:标定|同步)|特征工程|埋点设计/;
    if(titleRisk.test(t)&&!engineering.test(t)&&!(description&&technical.test(d)))return '人工采集、标注或录入';
    if(!d)return '';
    const manual=/遥操作设备.{0,12}(?:机器狗|机械臂|机器人)|(?:遥控|操控|操作).{0,10}机器狗.{0,50}采集|手动录入|逐帧.{0,22}(?:标|回看)|(?:操作|操控|引导).{0,18}(?:机器人|机械臂|采集设备).{0,30}(?:抓取|采集|摆放|演示|模拟)|(?:真机遥操作|遥操作设备|遥操作机器人).{0,15}采集|(?:无需编程|无需代码|零基础即可|无需技术).{0,18}(?:采集|标注)|(?:手工|人工|手动|按要求|按照规范|按规范|根据标准|按标准).{0,20}(?:数据录入|标注|打标|拉框|采集数据)|(?:数据录入|标注|采集).{0,10}(?:计件|按件计酬)|(?:采集回来的数据|标注结果).{0,8}(?:复核质检|人工审核)|数据录入信息收集|(?:每日|每天).{0,22}(?:浏览|复制|整理).{0,50}(?:录入|填入|摘录)/;
    if(manual.test(d)&&!technical.test(d))return '职责以人工采集、标注或录入为主';
    return '';
  }
  // Offline ranking, one contribution per signal family. No employer-name bonuses.
  function jobFit(rawTitle,description=''){
    const t=normalize(rawTitle);
    const all=normalize(description).replace(/[釆採]/g,'采').split(/去app与boss|工作地址|职位发布者/)[0];
    const body=all.replace(/(?:接受无|无需|要求有?|有无)?(?:数据开发|数据分析|数仓开发|数据平台开发|数据挖掘)经验/g,'').replace(/^.{0,160}?(?:岗位职责|职位职责|工作职责|工作内容|你要做什么|核心职责|职位描述)[:：]?/,'');
    const d=body.split(/任职要求|任职资格|岗位要求|职位要求|技能要求|工作要求[:：]|加分项|我们希望你/)[0]||body;
    const reject=reason=>({score:0,tier:'排除',signals:reason,reason});
    if(/环境检测实验室|化学分析员|化学检验|生物分析实习|实验室分析|研发实习化学|样品检测/.test(t)||/实验室研发工作.{0,10}化学|负责生物分析样品管理|完成样品检测工作|负责.{0,6}理化检测/.test(d))return reject('实验室检测或化学研发');
    const manual=manualDataReason(rawTitle,description);
    if(manual)return reject(manual);
    if(/(?:基地数据审核|数据审核实习|数据审核专员|图片审核员|视频审核员|内容审核员)/.test(t)&&!/系统|平台|工具|开发/.test(t))return reject('人工审核或质检');
    if(!all)return {score:null,tier:'待看详情',signals:'',reason:''};
    if(/偏文职|包教包会|重复类工作稳定|负责基地数据审核|(?:数据审核|核查).{0,20}基本的电脑操作/.test(d))return reject('人工审核或文职');
    if(/日常读帖|(?:公众号|社媒账号).{0,45}(?:排版编辑|文案撰写|素材归档)|招投标业务合同整理/.test(d))return reject('文案、素材或合同整理');
    if(/传话人.{0,5}执行者|报表更新.{0,25}日常巡检/.test(all))return {score:30,tier:'低匹配',signals:'报表巡检与需求转交',reason:'低匹配或偏事务'};
    let score=40;
    const signs=[];
    const add=(yes,n,label)=>{if(yes){score+=n;signs.push(label+(n>0?'+':'')+n)}};
    add(/数据分析|分析师|数仓|数据(?:开发|工程|平台|系统|治理|科学|产品)|bi分析|商业分析|业务分析|分析咨询|策略分析|风控分析|agent|智能体|ai产品|产品经理|产品实习|大模型|ai应用|后端|开发|可视化|商分|数据挖掘/.test(t),10,'目标方向');
    add(/数据仓库|数仓|数据管道|etl|指标体系|数据建模|数据模型|埋点|特征构建|数据链路|数据架构|数据分层|数据治理|数据平台|数据标准管理|多传感器|实时计算|自动化|可视化|看板.{0,8}(?:开发|搭建|设计)|(?:开发|搭建|设计).{0,8}看板|数据集.{0,8}(?:建设|构建|处理)|构建.{0,15}数据集/.test(d),22,'数据工程');
    add(/(?:平台|系统|工具|接口|后端|软件|产品|服务|功能|脚本|模块|流程).{0,12}(?:开发|研发|编写|实现|设计)|(?:开发|研发|编写|设计).{0,10}(?:平台|工具|系统|脚本|接口|服务|模块)|数据开发|爬虫|api开发|技术方案/.test(d),20,'工程实现');
    add(/agent|智能体|大模型|llm|知识库建设|rag\b|模型评测|模型评估|预训练|模型迭代|模型训练|模型微调|模型推理|多模态数据|智能化场景|生成模型|提示词/.test(d),20,'AI应用');
    add(/归因|归因分析|异动|漏斗|下钻|留存|建模|实验设计|ab测试|ab实验|统计分析|专题分析|指标建设|预测|模型搭建|量化分析|因果推断|用户行为|特征工程|分析.{0,7}(?:驱动|决策|策略|洞察|原因)|挖掘问题原因|指标异常|经营指标.{0,45}策略制定|交易行为进行分析|分析解决方案|策略优化|风险分析|数据挖掘/.test(d),20,'分析方法');
    add(/需求(?:调研|分析|挖掘|文档)|产品(?:设计|迭代|方案|规划|原型)|原型设计|产品需求|用户研究|用户调研|产品优化|功能设计|prd|业务流程优化/.test(d),16,'产品设计');
    add(/sql|python|pandas|spark|flink|powerbi|tableau|hive|clickhouse|kafka/.test(d),12,'技术工具');
    add(/台账登记|合同整理|流程审批|信息收集.{0,8}整理.{0,5}归档|数据填报审核|日常支出审批|传话人|日常审核与校验|查价.{0,4}比价|竞品比价|日常巡检|数据维护等工作|报表更新|品牌审核标准/.test(d),-22,'事务执行');
    add(/周报.{0,6}月报.{0,10}(?:更新|整理)|上级.{0,8}(?:日常工作|各项数据需求)|基础数据清洗.{0,10}上级|日常读帖|素材整理|图片处理|报表填充|数据填充/.test(d),-18,'报表或素材整理');
    if(!signs.length)signs.push('职责证据不足');
    if(!d||/^(?:接受无|无需|要求有?)?.{0,12}经验$/.test(all)){score=Math.min(score,50);signs.push('职责信息不完整')}
    score=Math.max(0,Math.min(100,score));
    const tier=score>=80?'优先':score>=60?'匹配':score>=35?'待复核':'低匹配';
    return {score,tier,signals:signs.join('、'),reason:score>=60?'':score>=35?'职责待复核':'低匹配或偏事务'};
  }
  function activity(text=''){
    const t=String(text).normalize('NFKC').replace(/\s+/g,'');
    if(/离线|不在线|未在线/.test(t))return '未知';
    if(/当前在线|正在在线|^在线$/.test(t))return '在线';
    if(/今日活跃|今天活跃|刚刚在线|刚刚活跃|\d+分钟前活跃/.test(t))return '今日';
    const hours=Number(t.match(/(\d+)小时前活跃/)?.[1]);
    if(hours>=0)return hours<24?'今日':hours<=72?'近3天':hours<=168?'近7天':'更早';
    if(/昨日活跃|昨天活跃|(?:^|[^0-9])3天内活跃|三天内活跃/.test(t))return '近3天';
    if(/本周活跃|一周内活跃|(?:^|[^0-9])7天内活跃|近7天活跃/.test(t))return '近7天';
    const days=Number(t.match(/(\d+)天前活跃/)?.[1]);
    if(days>=0)return days===0?'今日':days<=3?'近3天':days<=7?'近7天':'更早';
    if(/月内活跃|本月活跃|两周内活跃|半月内活跃|近一个月活跃|周前活跃|月前活跃|长期未活跃|30天内活跃/.test(t))return '更早';
    return '未知';
  }
  function activityReason(label,cfg){
    if(!cfg.activityLimit||cfg.activityLimit==='all')return '';
    if(label==='未知')return cfg.skipUnknown?'活跃度未知':'';
    return ['在线','今日','近3天','近7天','更早'].indexOf(label)>Number(cfg.activityLimit)?'招聘者活跃度不符':'';
  }
const directions={
 auto:/数据分析|分析师|数仓|数据开发|数据工程|商业分析|产品经理|产品实习|技术产品|产品助理|产品策划|AI产品|智能产品|算法|开发|后端|前端|软件工程|研发工程|人工智能|智能体|大模型|机器学习|深度学习|自然语言|计算机视觉|模型评测|量化|投研|策略分析|风控分析|金融工程|agent|llm|aigc|ai应用|python|data.?scien|product.?manager/i,
 ai:/智能体|agent|大模型|算法|机器学习|人工智能|ai应用|ai开发|ai工程|ai研发|检索增强|模型评测|计算机视觉|深度学习|自然语言|llm|rag|nlp|aigc/i,
 data:/数据分析|数据科学|数据工程|数据开发|数据挖掘|数仓|商业分析|业务分析|经营分析|策略分析|风控分析|用户分析|商分|数分|bi分析|数据平台|dataanalyst|datascien/i,
 product:/产品经理|产品实习|产品助理|产品策划|产品设计|技术产品|产品专员|智能产品|ai产品|产品运营|productmanager/i,
 dev:/后端|服务端|后台开发|软件开发|全栈|java开发|python开发|go开发|平台开发|backend|server.?side/i,
 finance:/量化|证券研究|投研|金融工程|风控|因子研究|投资分析|投资研究|衍生品|交易策略|quant/i
}
function evidence(raw){
 const t=String(raw||'').normalize('NFKC').replace(/(\d)\s*[-~–—至]\s*(\d)/g,'$1-$2').replace(/(\d)\s+人/g,'$1人')
 const size=t.match(/(\d{1,6})(?:[-~–—至](\d{1,6}))?(?:人|名员工)(以上|以下)?/)
 const stage=t.match(/不需要融资|未融资|已上市|上市公司|天使轮|战略融资|[a-f]\+?轮/i)?.[0]||''
 const industry=t.match(/化妆品|美妆|护肤|房产中介|房地产经纪|保险代理|互联网|人工智能|计算机软件|电子商务|证券|基金|量化|银行|半导体|企业服务|游戏|金融科技|信息安全|智能硬件|软件服务/)?.[0]||''
 return {size:size?.[0]||'',lower:size?(size[3]==='以下'?0:+size[1]):null,stage,industry,active:activity(raw)}
}
function assess(j,c,detail=''){
 const t=normalize(j.title),co=normalize(j.company),d=normalize(detail)
 const major=c.role||'auto',level=c.level||'balanced'
 const top=j.tag==='重点企业'||/幻方量化|九坤投资|中金公司|深度求索|字节跳动|滴滴出行|上海人工智能实验室|英伟达/.test(co)
 const known=/^(得物app|得物|叠纸游戏|水滴公司|携程集团|哔哩哔哩|bilibili|美图公司|安克创新|米哈游)$/.test(co)||/不需要融资|已上市|上市公司|战略融资|[b-f]\+?轮/i.test(j.stage||'')
 const small=j.lower!=null&&j.lower<100
 const grade=top?'S':j.lower>=1000||known&&!small?'A':j.lower>=100||/天使轮|a\+?轮/i.test(j.stage||'')&&!small?'B':'C'
 const profile=major==='auto'?['finance','product',...Object.keys(specialties)].find(k=>directions[k].test(t)):major
 const skill=skillEvidence[profile]?.test(d.split(/岗位要求|任职要求|任职资格|加分项/)[0])
 const fit=jobFit(j.title,detail)
 if(profile==='life'&&fit.reason==='实验室检测或化学研发')Object.assign(fit,{reason:'',score:detail?45:null,signals:'专业实验岗'})
 if(skill&&fit.score!==0){fit.score=Math.max(78,fit.score||0);fit.signals='命中专业职责 · '+fit.signals}
 const hit=directions[major]?.test(t)||major==="auto"&&!!profile
 const score=fit.score==null?null:Math.min(100,fit.score+(/量化|投研|算法/.test(t)&&/回测|因子|模型|算法|投资研究/.test(d)?20:0))
 const verdict=why=>({why,grade,score,signals:fit.signals||'待详情复核'})
 if(level!=='wide'){
  const low=routineWork(j,d,profile)
  if(low)return verdict(low)
 }
 if(/化妆品|美妆|护肤|彩妆|美容院|网红|达人投放|达人招募|带货|广告投放|信息流投放|海外红人|媒介采买|房产中介|置业顾问|商务拓展|ka顾问|销售顾问|保险代理|直播运营|电商运营|电话客服|人力派遣|课程顾问|拉新专员/.test(t+' '+co+' '+(j.industry||'')))return verdict('行业或岗位方向不符')
 if(/(?:负责|主要|日常|参与).{0,16}(?:化妆品|护肤品|美妆产品|达人建联|拓展达人|电话销售|电话邀约|线下地推|直播带货|广告投放|手工标注|人工标注|邀约客户|陌生拜访|销售获客)/.test(d))return verdict('职责偏营销、销售或人工标注')
 if(fit.score===0)return verdict(fit.reason)
 if(major!=='any'&&!hit&&!(major==='auto'&&(terms(c.allow).length||level==='wide')))return verdict('岗位方向不符')
 if(c.industry&&terms(c.industry).length&&!terms(c.industry).some(w=>cleanTerm(j.industry).includes(cleanTerm(w))))return verdict(j.industry?'行业不符':'行业待核实')
 if(+c.size&&(j.lower==null||j.lower<+c.size))return verdict(j.lower==null?'规模待核实':'企业规模不足')
 if(c.finance&&(!j.stage||j.stage==='未融资'))return verdict(j.stage?'未融资':'融资待核实')
 if(level!=='wide'&&!top&&(small||j.stage==='未融资'))return verdict(small?'企业不足百人':'未融资')
 if(level==='strict'&&!['S','A'].includes(grade))return verdict('未达精选企业门槛')
 // Missing company evidence alone does not disqualify a balanced match.
 if(c.mode==='intern'&&(+c.low||+c.high)){
  const match=cleanTerm(j.pay).match(/^(\d+)(?:[-~至–—](\d+))?元\/[天日]/)
  if(!match)return verdict('日薪待核实')
  if(+c.high&&+c.low>+c.high||+(match[2]||match[1])<+c.low||+c.high&&+match[1]>+c.high)return verdict('日薪不符')
 }
 if(j.site==='boss'&&+c.active&&j.active&&j.active!=='未知'&&activityReason(j.active,{activityLimit:c.active}))return verdict('招聘方活跃度不符')
 if(score!==null&&score<(+c.score||({wide:35,balanced:60,strict:75})[level]))return verdict('职责匹配分不足')
 return verdict('')
}
const specialties={
 strategy:/战略分析|战略研究|商业分析|经营分析|行业研究|管理咨询|策略分析/,
 accounting:/财务|会计|审计|税务|核算|预算|财分|fp&a/,
 people:/人力资源|组织发展|薪酬|绩效|人才发展|员工关系|招聘|hrbp|人事|hr实习/,
 design:/设计|交互|视觉|插画|原画|动画|动效|用户体验|美术|建模师/,
 edu:/教研|教学|课程研发|课程设计|教育研究|教师|学科研究|教育产品/,
 legal:/法务|法律|合规|律所|律师|知识产权|专利|风控法务/,
 supply:/供应链|采购|物流|生产计划|需求计划|物料计划|仓储规划|质量管理/,
 media:/市场研究|市场分析|用户研究|品牌策划|品牌策略|内容策划|用户运营|产品运营|新媒体运营|传播策划|市场调研/,
 engineering:/机械|自动化|电气|电子工程|嵌入式|硬件|电路|芯片|半导体|工业工程|工艺工程|结构工程|建筑设计|土木工程|工程造价/,
 life:/医学|临床|药学|生物|化学|材料研发|医药|实验室|化验|制药|食品研发|环境检测/
}
Object.assign(directions,specialties)
const skillEvidence={
 strategy:/行业研究|竞品分析|商业模型|战略规划|行业分析|市场规模|战略分析/,
 finance:/估值模型|财务建模|投资研究|尽职调查|量化研究|因子分析|回测/,
 product:/产品设计|需求分析|用户研究|产品迭代|原型设计|产品需求/,
 accounting:/财务分析|预算编制|审计底稿|成本分析|财务模型|税务筹划|报表分析|会计准则|内控测试|核算分析/,
 people:/人才画像|人才盘点|招聘策略|组织诊断|薪酬分析|面试评估|人效分析|绩效体系|招聘漏斗|人才地图/,
 design:/交互设计|用户体验|原型|设计系统|视觉设计|figma|动效设计|三维建模|独立设计|创意设计/,
 edu:/课程设计|教材研发|学情分析|教学设计|学科研究|课程研发|教案设计|独立授课/,
 legal:/法律检索|法律研究|合同审查|审查合同|法律文书|法律意见|尽职调查|合规审查|案例研究|专利分析/,
 supply:/需求预测|库存优化|供应商评估|采购分析|生产计划|成本分析|物流规划|库存分析|供应链分析/,
 media:/用户研究|用户画像|市场调研|市场研究|品牌策略|竞品分析|内容策划|传播方案|数据复盘|策划选题/,
 engineering:/电路设计|器件选型|机械设计|工艺优化|结构设计|仿真|测试方案|嵌入式开发|图纸设计|工程量计算|cad/,
 life:/实验设计|试验方案|临床研究|文献检索|实验方案|研究方案|数据分析|检测方法|细胞培养|样品分析/
}
const chores=[
 ['财会票据录单',/贴票|粘贴发票|发票扫描|发票录入|凭证装订|装订凭证|整理票据|票据整理|报销单录入/],
 ['人事批量邀约',/批量打招呼|简历下载|批量邀约|电话邀约面试|招聘邀约|打电话约面|人头提成|邀约到面/],
 ['美工重复加工',/批量抠图|批量修图|批量套版|图片搬运|批量切图|套模板出图|机械套版|批量换背景/],
 ['教学辅助杂务',/到课提醒|学员签到|作业打卡|纯批改作业|群内催交作业|跟进打卡/],
 ['档案与行政跑腿',/卷宗装订|整理卷宗|卷宗扫描|文件扫描|合同扫描|复印装订|档案录入|跑腿送件|收发快递|前台接待/],
 ['仓配与流水线',/仓库打包|快递分拣|拣货打包|贴标签|流水线操作|流水线装配|搬运货物|仓库理货|扫码入库/],
 ['内容搬运与拉新',/伪原创|洗稿搬运|批量发帖|批量私信|转发拉群|加群引流|刷单|日常搬运|评论区引流|私域拉群|群发广告/],
 ['重复录入与审核',/纯录入|数据搬运|批量录单|资料录入|手工录单|文字录入|图片审核|语音转写|表格誊抄|工单录入|人工打标/]
]
function routineWork(j,d,major){
 const hard=/电话招生|招生销售|招生顾问|课程销售|续费转化|续班销售|贷款电销|房产销售|保险销售|信用卡推广|门店导购|售楼顾问|驻店促销|纯佣金|按拉新人数|拉人头|先交押金|付费上岗|培训贷款|每日拨打\d+|每天拨打\d+|电话外呼|陌生电访|日均外呼|按到面人数|按入职人数|邀约量考核|电话邀约客户/
 const title=normalize(j.title)
 const duties=d.split(/任职要求|任职资格|加分项|岗位要求/)[0].replace(/(?:不涉及|无须|无需|不含|不做|没有)(?:任何)?(?:电话销售|电话招生|电话外呼|销售|招生销售|课程销售|拉新|电话邀约客户)/g,'')
 if(hard.test(title+' '+duties))return '销售转化、外呼或收费风险'
 const signal=skillEvidence[major]?.test(duties)||/设计系统|自动化开发|模型训练|算法研发|平台研发|开发工具|流程自动化|系统开发|图像算法/.test(duties)
 for(const [label,re] of chores){
  if(re.test(title)&&!/(算法|系统|工具|平台|自动化)(研发|开发|设计|工程师)/.test(title))return label
  if(!signal&&re.test(duties)&&(/主要|日常|负责|每日|纯|批量|仅需|计件|无需经验/.test(duties)||duties.length<90))return label
 }
 return ''
}
