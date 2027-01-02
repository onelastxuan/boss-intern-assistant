// content.js
// 运行在 BOSS 直聘职位搜索页 (https://www.zhipin.com/web/geek/job*) 上，
// 负责实际的"搜索匹配职位 -> 打招呼 -> 投递"自动化流程。
//
// 设计要点：
// - 完全基于当前已登录的页面 DOM 操作，不读取、不上传任何账号 / Cookie 信息。
// - 状态保存在本脚本内的一个模块级对象里，独立于 popup 是否打开，
//   进度通过 chrome.runtime.sendMessage 上报给 background，
//   popup 打开时向 background 拉取最新状态即可，即使中途关闭 popup 也不会丢进度。
// - 所有涉及"下一步"的地方都做了轮询等待（waitFor），并且每一步都会检查
//   是否被用户点了"停止"，保证可以及时中断。

(function () {
  const SEL = window.__BOSS_SELECTORS__ || (typeof BOSS_SELECTORS !== 'undefined' ? BOSS_SELECTORS : null);

  const state = {
    running: false,
    appliedCount: 0,
    skippedCount: 0,
    errorCount: 0,
    log: [],
    config: null,
    stopRequested: false
  };

  

  function log(message, level = 'info') {
    const entry = { time: new Date().toLocaleTimeString('zh-CN', { hour12: false }), message, level };
    state.log.push(entry);
    if (state.log.length > 300) state.log.shift();
    reportProgress();
    // eslint-disable-next-line no-console
    console.log(`[BOSS自动投递] ${entry.time} ${message}`);
  }

  function reportProgress() {
    chrome.runtime.sendMessage({
      type: 'BA_PROGRESS',
      payload: {
        paused:state.paused, activity:state.activity, running: state.running, remaining: state.remaining, found:state.found, scanning:state.scanning, summary:state.summary, reasons:state.reasons,
        appliedCount: state.appliedCount,
        skippedCount: state.skippedCount,
        errorCount: state.errorCount,
        log: state.log.slice(-50)
      }
    }).catch(() => {});
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function randomDelay(minMs, maxMs) {
    const lo = Math.max(300, minMs || 3000);
    const hi = Math.max(lo, maxMs || 8000);
    return lo + Math.random() * (hi - lo);
  }

  async function waitFor(conditionFn, { timeout = 8000, interval = 200 } = {}) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      if (state.stopRequested) return null;
      const result = conditionFn();
      if (result) return result;
      await sleep(interval);
    }
    return null;
  }

  function queryFirst(root, selectors) {
    for (const sel of selectors) {
      const el = root.querySelector(sel);
      if (el) return el;
    }
    return null;
  }

  function queryAllFirst(root, selectors) {
    for (const sel of selectors) {
      const els = root.querySelectorAll(sel);
      if (els && els.length > 0) return Array.from(els);
    }
    return [];
  }

  function findByText(root, tagSelector, textIncludesList) {
    const candidates = Array.from(root.querySelectorAll(tagSelector));
    return candidates.find((el) => {
      const t = (el.textContent || '').trim();
      return textIncludesList.some((needle) => t.includes(needle));
    }) || null;
  }

  function getJobCards() {
    const container = queryFirst(document, SEL.jobListContainer) || document.body;
    return queryAllFirst(container, SEL.jobCard);
  }

  function buildJobId(href, title, company, salary) {
    // 职位详情链接通常带有 lid / securityId 等每次搜索都会变化的追踪参数，
    // 必须只取路径部分作为稳定 ID，否则同一个职位每次搜索都会被当成"新职位"，
    // 导致重复打招呼。
    if (href) {
      try {
        const url = new URL(href, window.location.href);
        if (url.pathname && url.pathname !== '/') return url.pathname;
      } catch (e) {
        // 不是合法 URL，走兜底方案
      }
    }
    return `${title}__${company}__${salary}`;
  }

  function extractJobInfo(card) {
    const titleEl = queryFirst(card, SEL.jobTitle);
    const companyEl = queryFirst(card, [".company-name",".company-text .name",".boss-name"]);
    const salaryEl = queryFirst(card, SEL.jobSalary);
    const tagsEls = queryAllFirst(card, SEL.jobTags);
    const linkEl = card.querySelector('a[href]');

    const shortTitle=titleEl?.textContent.trim()||'';
    const fullTitle=titleEl?.getAttribute('title')?.trim()||'';
    const title = /(?:…|\.{3})$/.test(shortTitle)&&fullTitle.startsWith(shortTitle.replace(/(?:…|\.{3})+$/,'')) ? fullTitle : shortTitle;
    const company = companyEl ? companyEl.textContent.trim() : '';
    const salary = [salaryEl?.innerText,salaryEl?.textContent,salaryEl?.getAttribute('aria-label'),salaryEl?.getAttribute('title'),card.innerText]
      .map(InternRules.dailySalary).find(Boolean)||salaryEl?.textContent.trim()||'';
    const tagsText = tagsEls.map((el) => el.textContent.trim()).join(' ');
    const href = linkEl ? linkEl.getAttribute('href') : '';

    const jobId = buildJobId(href, title, company, salary);

    return { jobId, title, company, salary, tagsText };
  }

  function isCardAlreadyChatted(card) {
    const text = card.textContent || '';
    return SEL.alreadyChattedTextHints.some((hint) => text.includes(hint));
  }



  // Prefer selected labels. Collapsed menus require matching count and filter codes.
  function selectedFilters(){
    const groups=[...document.querySelectorAll('.filter-condition .is-select')].filter(visible);
    function exact(label,expected,param,codes){
      const group=groups.find(g=>g.querySelector('.placeholder-text')?.textContent.trim()===label);
      if(!group)return false;
      const labels=new Set([...group.querySelectorAll('.active,[aria-selected=true],.checked')].map(x=>x.textContent.trim()).filter(Boolean));
      const count=Number(group.querySelector('.current-select')?.innerText.normalize('NFKC').match(/\((\d+)\)/)?.[1]||0);
      return InternRules.confirmed([...labels],count,new URL(location.href).searchParams.get(param),expected,codes);
    }
    return {intern:exact('求职类型',['实习'],'jobType',['1902']),industry:exact('公司行业',Object.keys(InternRules.industries),'industry',Object.values(InternRules.industries)),scale:exact('公司规模',['500-999人','1000-9999人','10000人以上'],'scale',['304','305','306'])};
  }
  function eligible(title,company,area,text,config,salary){
    return InternRules.check({title,company,area,text,salary,filters:selectedFilters()},config);
  }
  const visible=e=>e.isConnected&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
  function controls(pattern){
    const all=[...document.querySelectorAll('button,a,span,div,[role=button]')].filter(e=>pattern.test(e.textContent.trim())&&visible(e));
    return all.filter(e=>!all.some(f=>f!==e&&e.contains(f)));
  }
  function checkDetail(card,info){
    if(!card.isConnected||!card.closest('.active')||state.stopRequested)return false;
    const t=document.body.innerText.replace(/\s/g,'');
    const title=info.title.replace(/\s/g,''),company=info.company.replace(/\s/g,'');
    const head=t.split('职位描述')[0],tail=t.slice(head.length).split('工作地址')[0];
    return head.includes(title) && head.split(title).pop().length<180 && (head.split(title).length>=3 || /(?:…|\.{3})$/.test(card.querySelector('.job-name,.job-title')?.textContent.trim()||'') && title.length>0 && !/(?:…|\.{3})$/.test(title)) &&
      tail.includes(company+'·');
  }

  function detailReason(card,info,config,record){
    if(!checkDetail(card,info))return '详情已切换';
    const current=extractJobInfo(card);
    if(current.title!==info.title||current.company!==info.company)return '卡片已切换';
    const description=document.body.innerText.split('职位描述')[1]?.split(/工作地址|工作地点|职位发布者/)[0];
    const meta='.company-info,.company-tag-list,.company-tags,.company-info-box,.company-desc,.company-detail,.job-company,.company-scale,.company-industry,.job-company-info,.company-card,.company-intro,.company-tag';
    const parts=[card,...document.querySelectorAll('.job-detail-box,.job-detail-container,.job-detail,.job-detail-body,.job-detail-card')].filter(e=>visible(e)&& (e===card||(!e.contains(card)&&e.innerText.includes(info.company))));
    const companyInfo=parts.flatMap(el=>[...el.querySelectorAll(meta)].filter(visible).flatMap(m=>[m.innerText,...[...m.querySelectorAll('li,span,p,a')].filter(visible).map(n=>n.innerText)])).join(' ');
    const filters=selectedFilters();
    return InternRules.check({...current,area:card.querySelector('.company-location,.job-area')?.innerText.trim(),text:card.innerText,filters},config,{description,companyInfo},record);

  }
  const discoveries=new Map();
  async function saveReport(){
    if(!discoveries.size)return;
    const report={time:Date.now(),rows:[...discoveries.values()],reasons:state.reasons};
    try{await bossStore.set({ba_last_report:report})}catch{log('本地报告保存失败，请在离开前导出','warn')}
  }
  // BOSS rewrites encoded commas in multi-select filters after rendering.
  function searchIdentity(href){
    const url=new URL(href)
    url.searchParams.sort()
    return url.href
  }
  async function explore(visit){
    const page=searchIdentity(location.href);
    // A preceding preview may have left a virtualized list at its bottom.
    if(visit && discoveries.size){
      let parent=getJobCards().filter(visible)[0]?.parentElement;
      while(parent&&parent!==document.body&&!(parent.scrollHeight>parent.clientHeight+2&&/auto|scroll|overlay/.test(getComputedStyle(parent).overflowY)))parent=parent.parentElement;
      const list=parent&&parent!==document.body?parent:document.scrollingElement;
      if(list?.scrollTop){list.scrollTo({top:0,behavior:'instant'});await sleep(800)}
    }
    discoveries.clear();
    let stalls=0;
    for(let step=0;step<400;step++){
      if(state.stopRequested)return '已手动停止';
      if(page!==searchIdentity(location.href))return '页面已切换';
      if(/安全验证|验证码|操作频繁|操作过于频繁|请求过于频繁|访问频繁|访问过于频繁|达到上限/.test(document.body.innerText))return '请检查平台提示';
      const cards=getJobCards().filter(visible);
      const before=discoveries.size;
      for(const card of cards){
        const {title,company,salary}=extractJobInfo(card);
        if(state.stopRequested)return "已手动停止";
        if(page!==searchIdentity(location.href))return "页面已切换";
        if(card.isConnected===false)continue;
        if(!title||!company)continue;
        const link=card.querySelector('a[href*="/job_detail/"]');
        let href='';
        if(link){
          const u=new URL(link.href,location.href);
          if(u.origin===location.origin&&u.pathname.startsWith('/job_detail/'))href=u.origin+u.pathname;
        }
        const area=card.querySelector('.company-location,.job-area')?.innerText.trim()||'';
        const identity=href||JSON.stringify([company,title,salary,area]);
        if(discoveries.has(identity))continue;
        discoveries.set(identity,{title,company,salary,area,href});
        state.found=discoveries.size;
        if(visit){
          const stop=await visit(card,discoveries.get(identity));
          if(discoveries.size%25===0)await saveReport();
          if(stop)return stop;
        }
        if(discoveries.size===300)break;
      }
      state.found=discoveries.size;
      if(before!==state.found)log('已探索 '+state.found+' / 300 个不同职位');
      if(state.found===300)return '达到探索目标';
      if(state.stopRequested)return '已手动停止';
      if(page!==searchIdentity(location.href))return '页面已切换';
      let box=cards[0]?.parentElement;
      while(box&&box!==document.body&&!(box.scrollHeight>box.clientHeight+2&&/auto|scroll|overlay/.test(getComputedStyle(box).overflowY)))box=box.parentElement;
      if(!box||box===document.body)box=document.scrollingElement;
      const top=box.scrollTop;
      if(cards.length)box.scrollBy({top:Math.max(100,box.clientHeight*0.85),behavior:'instant'});
      stalls=(before===state.found&&box.scrollTop===top)?stalls+1:0;
      if(stalls===1)log('等待列表加载新职位…');
      if(stalls>=10)return !cards.length?'没有识别到职位卡片':!state.found?'未识别到职位名或公司名':'列表到底或连续 10 次没有新职位';
      await sleep(1100);
    }
    return '已到滚动次数上限';
  }
  async function scanJobs(config){
    Object.assign(state,{running:true,scanning:true,summary:"",reasons:{},appliedCount:0,skippedCount:0,errorCount:0,stopRequested:false,log:[],remaining:null,found:0});
    log('开始下滑，仅浏览，不投递');
    try{
      const reason=await navigator.locks.request('ba-current-page',{ifAvailable:true},lock=>lock?batch(config,true):'其他标签页正在运行');
      const passed=[...discoveries.values()].filter(x=>x.reason==='通过').length;state.summary=reason+' · 通过 '+passed+' / '+discoveries.size;log(state.summary);
    }catch(e){state.summary='探索中止：'+e.message;log(state.summary,'error')}
    finally{state.paused=false;await saveReport();state.running=false;state.scanning=false;reportProgress()}
  }

  function quotaNotice(){
    const match=document.body.innerText.replace(/\s/g,'').match(/您今天已与(\d+)位BOSS沟通[,，]还剩(\d+)次沟通机会哦?[！!。]?/);
    if(!match)return null;
    const buttons=controls(/^好$/).filter(btn=>{
      for(let node=btn.parentElement;node&&node!==document.body;node=node.parentElement){
        const text=node.innerText?.replace(/\s/g,'');
        if(text===match[0]+'好'||text==='温馨提示'+match[0]+'好')return true;
      }
      return false;
    });
    return {left:Number(match[2]),button:buttons.length===1?buttons[0]:null};
  }
  async function batch(config,preview=false){
    config={...config,previewOnly:preview===true};
    state.paused=false;
    state.activity={};
    let faults=0;
    const cap=Math.min(120,Math.max(1,Math.floor(Number(config.dailyCap)||120)));
    const daily=InternRules.ledger((await bossStore.get('ba_daily')).ba_daily);
    if(!preview && daily.attempts>=(daily.platformLimit??Infinity))return '已达平台提示的剩余沟通额度';
    if(!preview && daily.attempts>=cap)return '已达今日尝试上限';
    async function handleQuota(notice){
      daily.platformLimit=Math.min(daily.platformLimit??Infinity,daily.attempts+notice.left);
      await bossStore.set({ba_daily:daily});
      if(!notice.left)return '平台沟通次数已用完';
      const auto=config.autoQuota&&notice.button;
      log('BOSS 剩余 '+notice.left+' 次沟通机会 · '+(auto?'正在关闭额度提醒':'请在 BOSS 页点击「好」，等待最多 90 秒'));
      if(state.stopRequested||/验证码|安全验证|频繁|达到上限/.test(document.body.innerText))return '请检查平台提示';
      if(auto&&notice.button.isConnected&&visible(notice.button))notice.button.click();
      if(!await waitFor(()=>!quotaNotice(),{timeout:auto?4000:90000,interval:300}))return '额度提醒未关闭，请核实当前岗位';
      return '';
    }
    async function pausePoint(){
      while(state.paused&&!state.stopRequested)await sleep(250);
      return state.stopRequested;
    }
    function recruiter(card,company){
      const roots=[card,...(document.querySelectorAll?.('.job-detail-box,.job-detail-container,.job-detail,.job-detail-card,.job-detail-body')||[])].filter(el=>el===card||(visible(el)&&!el.contains(card)&&el.innerText.includes(company)));
      for(const root of roots){
        for(const tag of root.querySelectorAll?.('.boss-online,.boss-active-time,.boss-info .time,.job-boss-info .time,.boss-info .online,.job-boss-info .online,.boss-info-attr,.boss-active,.active-time,.boss-info,.job-boss-info,.boss-name')||[]){
          if(!visible(tag))continue;
          for(const text of [tag.innerText,tag.title,...(tag.innerText||'').split(/\s+/)]){
            const label=InternRules.activity(text);
            if(label!=='未知')return label;
          }
        }
      }
      return '未知';
    }
    const page=searchIdentity(location.href);
    if(!preview)log('自动下滑筛选最多 300 个不同职位，按本次上限沟通');
    const limit=Math.min(200,Math.max(1,Number(config.maxApplications)||1));
    if(typeof RemoteConfigSync!=='undefined')await RemoteConfigSync.loadConfig().catch(()=>{});
    const [storedResume,storedAi]=await Promise.all([
      chrome.storage.local.get('biBossResumeImg').catch(()=>({})),
      chrome.storage.local.get('biAiJudge').catch(()=>({}))
    ]);
    const rData=storedResume?.biBossResumeImg;
    const resumeTerms=[...new Set([
      ...(Array.isArray(config.resumeTerms)?config.resumeTerms:[]),
      ...(Array.isArray(rData?.resumeTerms)?rData.resumeTerms:[]),
      ...(Array.isArray(rData?.profiles)?rData.profiles.flatMap(p=>Array.isArray(p.resumeTerms)?p.resumeTerms:String(p.keywords||'').split(/[,，、\s]+/)):[])
    ].map(x=>String(x||'').trim()).filter(x=>x.length>=2))].slice(0,60);
    if(resumeTerms.length)config={...config,resumeTerms};
    const aiMode=storedAi?.biAiJudge?.mode==='full'?'full':'grey';
    const key='internBatch200',attempts=(await bossStore.get(key))[key]||[];
    let count=0; state.remaining=limit;
    return explore(async (card,record)=>{
      if(await pausePoint())return '已手动停止';
      if(!preview){
        if(count>=limit)return '已达到本次尝试上限 '+limit;
        const notice=quotaNotice();
        if(notice){const reason=await handleQuota(notice);if(reason)return reason}
        if(daily.attempts>=(daily.platformLimit??Infinity))return '已达平台提示的剩余沟通额度';
      }
      if(!preview && daily.date!==InternRules.today())return '日期变更，请重新开始';
      if(state.stopRequested)return '已手动停止';
      if(/安全验证|验证码|达到上限|操作频繁|操作过于频繁|请求过于频繁|访问频繁|访问过于频繁/.test(document.body.innerText))return '请检查平台提示';
      if(!card.isConnected||searchIdentity(location.href)!==page)return '列表有变化，已停止';
      const info=extractJobInfo(card), id=info.company+'|'+info.title;
      const skip=reason=>{if(record)record.reason=reason;state.skippedCount++;state.reasons[reason]=(state.reasons[reason]||0)+1;log('跳过 '+id+'：'+reason)};
      const initialFit=InternRules.jobFit(info.title);
      if(record&&initialFit.reason)Object.assign(record,{fitScore:initialFit.score,fitTier:initialFit.tier,fitSignals:initialFit.signals});
      const reason=eligible(info.title,info.company,card.querySelector('.company-location,.job-area')?.innerText.trim()||'',card.innerText,config,info.salary);
      if(reason){skip(reason);return}
      if(attempts.includes(id)||isCardAlreadyChatted(card)){skip('已尝试或已沟通');return}
      log('核对 '+id);
      if(!card.closest('.active'))card.click();
      if(!await waitFor(()=>checkDetail(card,info),{timeout:10000})){if(state.stopRequested)return '已手动停止';skip('详情10秒超时，已自动换下一岗');if(++faults>=5){state.errorCount++;return '连续5次详情或按钮异常，已停止'}return}
      let rejection=detailReason(card,info,config,record);
      const isGrey=Boolean(rejection&&/职责待复核|低匹配或偏事务/.test(rejection));
      const needFullL3=!rejection&&aiMode==='full'&&(record?.fitScore??70)<85;
      if(isGrey||needFullL3){
        const jdText=(document.body.innerText.split('职位描述')[1]||'').split(/工作地址|工作地点|职位发布者/)[0].slice(0,550);
        const aiRes=await chrome.runtime.sendMessage({type:'BI_AI_JUDGE_JOB',title:info.title,company:info.company,query:config.query||'',resumeTerms:config.resumeTerms||[],jd:jdText}).catch(()=>null);
        if(aiRes&&!aiRes.skipped){
          if(isGrey&&aiRes.pass===true){
            log('🤖 L3语义捞回('+ (aiRes.tag||'隐性好岗') +') '+id+'：'+(aiRes.reason||'匹配度达标'),'success');
            if(record){record.fitScore=Math.max(record.fitScore||60,aiRes.score||74);record.fitTier='L3:'+ (aiRes.tag||'语义通过')}
            rejection='';
          }else if(needFullL3&&aiRes.pass===false){
            rejection='L3拦截('+(aiRes.tag||'挂羊头卖狗肉')+')：'+(aiRes.reason||'职责不符');
            if(record){record.fitScore=Math.min(record.fitScore||50,aiRes.score||35);record.fitTier='L3拦截'}
          }
        }
      }
      if(rejection){faults=0;skip(rejection);return}
      const label=recruiter(card,info.company);
      record.activity=label;
      state.activity[label]=(state.activity[label]||0)+1;
      const inactive=InternRules.activityReason(label,config);
      if(inactive){faults=0;skip(inactive);return}
      if(controls(/^继续沟通$|^继续聊$/).length){faults=0;skip('已有会话');return}
      const buttons=controls(/^立即沟通$/);
      if(buttons.length!==1){skip('没有唯一的立即沟通按钮');if(++faults>=5){state.errorCount++;return '连续5次详情或按钮异常，已停止'}return}
      faults=0;
      if(record)record.reason='通过';
      if(preview){log('通过 '+id,'success');return}
      if(await pausePoint())return '已手动停止';
      if(!preview){
        if(count>=limit)return '已达到本次尝试上限 '+limit;
        const notice=quotaNotice();
        if(notice){const reason=await handleQuota(notice);if(reason)return reason}
        if(daily.attempts>=(daily.platformLimit??Infinity))return '已达平台提示的剩余沟通额度';
      }
      if(daily.date!==InternRules.today())return '日期变更，请重新开始';
      const btn=buttons[0];
      if(/安全验证|验证码|达到上限|操作频繁|操作过于频繁|请求过于频繁|访问频繁|访问过于频繁/.test(document.body.innerText))return '请检查平台提示';
      if(state.stopRequested)return '已手动停止';
      if(searchIdentity(location.href)!==page)return '页面已切换';
      if(!visible(btn)||detailReason(card,info,config)){skip('职位详情发生变化');return}
      const snap={company:info.company,title:info.title,city:record?.area||'',url:record?.href||'',
       jd:(document.body.innerText.split('职位描述')[1]||'').split(/工作地址|工作地点|职位发布者/)[0].slice(0,1500)}
      const track=step=>typeof bossStore==='undefined'||!bossStore.record?true:bossStore.record(snap,step)
      if(!await track('reserve')){skip('跨渠道已有记录');return}
      if(!(await chrome.runtime.sendMessage({type:'BI_DAILY_SLOT',channel:'boss'}).catch(()=>false))){await track('cancel');return '本平台今日额度已满或计数不可用'}
      attempts.push(id);daily.attempts++;await bossStore.set({[key]:attempts,ba_daily:daily});
      if(state.stopRequested||state.paused||!visible(btn)||detailReason(card,info,config)||searchIdentity(location.href)!==page||btn.innerText.trim()!=='立即沟通'){
        await track('cancel');attempts.pop();daily.attempts--;await bossStore.set({[key]:attempts,ba_daily:daily});
        if(state.stopRequested)return '已手动停止';
        if(searchIdentity(location.href)!==page)return '页面已切换';
        skip('沟通按钮或职位已变化');return;
      }
      count++;state.remaining=limit-count;
      const relayStart=Date.now();
      await chrome.runtime.sendMessage({type:'BI_BOSS_PREPARE_CHAT',company:info.company,title:info.title,score:record?.fitScore??0,returnUrl:location.href,snap,config,remaining:Math.max(0,limit-count),cityToken:state.cityToken||'',cityUrl:state.cityUrl||''}).catch(()=>{});
      btn.click();reportProgress();
      const sent=()=>/已向BOSS发送消息|已发送消息|已成功向BOSS发送/.test(document.body.innerText)||controls(/^继续沟通$|^继续聊$/).length>0;
      let relayed=false;
      const checkRelay=async()=>{
        const r=await chrome.runtime.sendMessage({type:'BI_BOSS_CHECK_RELAY',company:info.company,title:info.title,since:relayStart}).catch(()=>null);
        if(r?.done&&r.ok){relayed=true;return true}
        return false;
      };
      const response=await waitFor(async()=>quotaNotice()||sent()||(await checkRelay()),{timeout:22000});
      let ok=response===true;
      if(response&&!ok){
        const confirmed=sent();
        const problem=await handleQuota(response);
        if(problem){state.errorCount++;return id+'：'+problem+'，请核实聊天记录'}
        ok=confirmed||await waitFor(async()=>sent()||(await checkRelay()),{timeout:12000});
      }
      if(!ok){
        if(record)record.reason='待核对 · 未见回执'
        state.errorCount++
        log(id+'：未见确认，保留待核对，不重复联系')
        if(state.stopRequested)return '已手动停止'
        if(searchIdentity(location.href)!==page)return '页面已切换'
        if(/安全验证|请先登录|验证码|达到上限|操作频繁|访问频繁/.test(document.body.innerText))return '请检查平台提示'
        if(count>=limit)return '已达到本次尝试上限 '+limit
        for(let ms=randomDelay(config.minDelayMs,config.maxDelayMs);ms>0&&!state.stopRequested;ms-=250)await sleep(Math.min(250,ms))
        return
      }
      await track('confirmed');daily.confirmed++;await bossStore.set({ba_daily:daily});
      if(record)record.reason='已确认沟通';state.appliedCount++;log('已确认沟通 '+id+(relayed?'（已接力发图）':''),'success');
      const stay=controls(/^留在此页$/);
      if(stay.length>=1){stay[0].click();await sleep(400);}else{log('已确认沟通，弹窗已自动关闭或无留在此页按钮，继续下一岗')}
      if(!relayed){
        const imgRes=await chrome.runtime.sendMessage({type:'BI_BOSS_SEND_IMAGE',company:info.company,title:info.title,score:record?.fitScore??0}).catch(()=>null);
        if(imgRes&&!imgRes.skipped){log('图片简历 · '+(imgRes.ok?'已自动附发':(imgRes.reason||'已跳过')),imgRes.ok?'success':'info')}
      }
      // stay button handled above
      if(daily.attempts>=(daily.platformLimit??Infinity))return '已达平台提示的剩余沟通额度';
      if(daily.attempts>=cap)return '已达今日尝试上限';
      if(count>=limit)return '本批已达上限 '+limit+' 次，建议换个新关键词继续投下一批';
      for(let ms=randomDelay(config.minDelayMs,config.maxDelayMs);ms>0&&!state.stopRequested;ms-=250)await sleep(Math.min(250,ms));
    });
  }
  async function runAutomation(config){
    Object.assign(state,{running:true,summary:"",found:0,reasons:{},remaining:null,stopRequested:false,log:[],appliedCount:0,skippedCount:0,errorCount:0});
    try{state.summary=await navigator.locks.request('ba-current-page',{ifAvailable:true},lock=>lock?batch(config):'其他标签页已在运行')}
    catch(e){state.errorCount++;state.summary='停止：'+e.message;log(state.summary,'error')}
    finally{state.paused=false;await saveReport();state.running=false;log(state.summary+'，已确认沟通 '+state.appliedCount+'，跳过 '+state.skippedCount+'，异常 '+state.errorCount)}
  }
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if(message.type==='BA_REPORT'){sendResponse(state.running?[...discoveries.values()]:null);return true}
    if(message.type==='BA_RESULTS'){sendResponse([...discoveries.values()]);return true}
    if(message.type==='BA_SCAN'){
      if(state.running){sendResponse({ok:false});return true}
      scanJobs(message.config);sendResponse({ok:true});return true;
    }
    if (message.type === 'BA_START') {
      if (state.running) {
        sendResponse({ ok: false, reason: '任务已在运行中' });
        return true;
      }
      runAutomation(message.config);
      sendResponse({ ok: true });
      return true;
    }
    if(message.type==='BA_PAUSE'){
      if(state.running&&!state.stopRequested){state.paused=!state.paused;log(state.paused?'已请求暂停，当前操作完成后等待':'已继续')}
      sendResponse({paused:state.paused});return true;
    }
    if (message.type === 'BA_STOP') {
      state.stopRequested = true;
      chrome.runtime.sendMessage({type:'BI_BOSS_CLEAR_RESUME'}).catch(()=>{});
      log('收到停止指令，正在结束当前任务...', 'warn');
      sendResponse({ ok: true });
      return true;
    }
    if(message.type==='BA_RESET'){
      if(state.running){sendResponse({ok:false});return true}
      Object.assign(state,{activity:{},summary:"",reasons:{},appliedCount:0,skippedCount:0,errorCount:0,remaining:null,log:[]});
      log('本次统计已重置，历史去重记录已保留');
      sendResponse({ok:true});return true;
    }
    if (message.type === 'BA_GET_STATE') {
      sendResponse({
        paused:state.paused, activity:state.activity, running: state.running, remaining: state.remaining, found:state.found, scanning:state.scanning, summary:state.summary, reasons:state.reasons,
        appliedCount: state.appliedCount,
        skippedCount: state.skippedCount,
        errorCount: state.errorCount,
        log: state.log.slice(-50)
      });
      return true;
    }
    return false;
  });

  // Only affect internship searches. Restore the original list on other routes.
  let showAll=false, lastSearch='', badge;
  const style=document.createElement('style');
  style.textContent='[data-boss-intern-skip]{display:none!important}';
  document.head.append(style);
  function filterList(){
    const url=new URL(location.href);
    if(lastSearch!==url.search){lastSearch=url.search;showAll=false}
    const active=url.searchParams.get('jobType')!=='1901'&&(['1902','4'].includes(url.searchParams.get('jobType'))||selectedFilters().intern);
    if(!active){
      document.querySelectorAll('[data-boss-intern-skip]').forEach(c=>c.removeAttribute('data-boss-intern-skip'));
      badge?.remove();
      return;
    }
    const cards=getJobCards();
    let skipped=0;
    for(const c of cards){
      const reason=InternRules.internReason('',c.textContent)||InternRules.manualDataReason(c.querySelector('.job-name,.job-title')?.textContent||'');
      if(reason)skipped++;
      c.toggleAttribute('data-boss-intern-skip',!!reason&&!showAll);
    }
    if(!badge){
      badge=document.createElement('button');
      badge.type='button';
      badge.style.cssText='position:fixed;bottom:18px;left:16px;z-index:99999;background:#006962;color:white;border:0;border-radius:8px;padding:10px;cursor:pointer';
      badge.onclick=()=>{showAll=!showAll;filterList()};
    }
    if(!badge.isConnected)document.body.append(badge);
    const label=showAll?'恢复仅看实习 · 待排除 '+skipped:'仅看实习 · 已隐藏 '+skipped+' 条 · 显示全部';
    if(badge.textContent!==label)badge.textContent=label;
  }
  let pending=false;
  function scheduleList(){
    if(pending)return;
    pending=true;
    setTimeout(()=>{pending=false;filterList()},180);
  }
  chrome.runtime.sendMessage({type:'BI_BOSS_CLAIM_RESUME'}).then(async resume=>{
    if(!resume?.config||resume.cityToken||state.running)return
    if(/安全验证|验证码|操作频繁|操作过于频繁|请求过于频繁|访问频繁|访问过于频繁|达到上限|登录后查看/.test(document.body.innerText))return
    state.cityToken=resume.cityToken||''
    state.cityUrl=resume.cityUrl||''
    await sleep(1200)
    await runAutomation(resume.config)
    if(resume.cityToken){
      let reason=state.summary,count=state.appliedCount
      if(/安全验证|验证码|操作频繁|操作过于频繁|请求过于频繁|访问频繁|访问过于频繁|达到上限|登录后查看/.test(document.body.innerText))reason='请检查平台提示'
      await chrome.runtime.sendMessage({type:'BA_CITY_DONE',token:resume.cityToken,count,reason}).catch(()=>{})
    }
  }).catch(()=>{})
  window.addEventListener('pageshow',async event=>{
    if(!event.persisted||!state.cityToken)return
    const q=await chrome.runtime.sendMessage({type:'BA_CITY_RESTORED',token:state.cityToken}).catch(()=>null)
    if(q?.reload)location.reload()
  })
  chrome.runtime.sendMessage({type:'BA_CITY_READY'}).then(async job=>{
    if(!job?.token)return
    state.cityToken=job.token;state.cityUrl=job.url||''
    let reason='本页已在运行',count=0
    if(!state.running){
      const target=new URL(job.url),here=new URL(location.href)
      const paramMismatch=[...target.searchParams].some(([k,v])=>{
        const got=here.searchParams.get(k)
        if(k==='city'&&v==='100010000')return got!==null&&got!==''&&got!=='100010000'
        return got!==v
      })
      if(here.pathname!==target.pathname||paramMismatch)reason='城市条件已变化'
      else if(/安全验证|验证码|操作频繁|操作过于频繁|请求过于频繁|访问频繁|访问过于频繁|达到上限|登录后查看/.test(document.body.innerText))reason='请检查平台提示'
      else{
        await runAutomation(job.config)
        reason=state.summary;count=state.appliedCount
        if(/安全验证|验证码|操作频繁|操作过于频繁|请求过于频繁|访问频繁|访问过于频繁|达到上限|登录后查看/.test(document.body.innerText))reason='请检查平台提示'
        else if(reason==='没有识别到职位卡片'&&(/暂无相关职位|暂无符合条件|没有找到相关职位|暂时没有符合/.test(document.body.innerText)||
          (getJobCards().length>0&&getJobCards().every(card=>card.hasAttribute('data-boss-intern-skip')))))reason='已确认无职位'
      }
    }
    await chrome.runtime.sendMessage({type:'BA_CITY_DONE',token:job.token,count,reason})
  }).catch(()=>{})
  new MutationObserver(scheduleList).observe(document.body,{childList:true,subtree:true,characterData:true});
  window.addEventListener('popstate',scheduleList);
  scheduleList();
})();
