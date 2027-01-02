// popup.js
// 负责：读写用户配置（chrome.storage.local）、控制 content script 的启停、
// 展示实时进度日志。

const JOB_PAGE_PREFIX = 'https://www.zhipin.com/web/geek/job';
const STORAGE_KEY_CONFIG = 'ba_config';

const els = {
  hint: document.getElementById('not-on-page-hint'),
  form: document.getElementById('config-form'),
  keywords: document.getElementById('keywords'),
  excludeKeywords: document.getElementById('excludeKeywords'),
  excludeCompanies: document.getElementById('excludeCompanies'),
  salaryMin: document.getElementById('salaryMin'),
  salaryMax: document.getElementById('salaryMax'),
  jobType: document.getElementById('jobType'),
  experience: document.getElementById('experience'),
  degree: document.getElementById('degree'),
  greeting: document.getElementById('greeting'),
  maxApplications: document.getElementById('maxApplications'),
  minDelay: document.getElementById('minDelay'),
  maxDelay: document.getElementById('maxDelay'),
  startBtn: document.getElementById('start-btn'),
  stopBtn: document.getElementById('stop-btn'),
  statusBadge: document.getElementById('status-badge'),
  appliedCount: document.getElementById('applied-count'),
  skippedCount: document.getElementById('skipped-count'),
  errorCount: document.getElementById('error-count'),
  logPanel: document.getElementById('log-panel')
};

const DEFAULT_GREETING = '您好，我对这个岗位很感兴趣，我的经历和岗位要求比较契合，期待能和您聊聊，谢谢！';

function splitList(value) {
  return (value || '')
    .split(/[,，、;；\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function readConfigFromForm() {
  return {
    activityLimit:document.getElementById('activityLimit').value,
    autoQuota:localStorage.getItem('autoQuota')==='yes',
    skipUnknown:document.getElementById('skipUnknown').checked,
    dailyCap:Number(document.getElementById('dailyCap').value)||100,
    techBlacklistVersion:2, directionEdited:true, matchRevision: 2, rulesVersion: 7, capRevision: 1, cities:savedCities.slice(), query: document.getElementById("query").value,
    keywords: splitList(els.keywords.value),
    excludeKeywords: splitList(els.excludeKeywords.value),
    excludeCompanies: splitList(els.excludeCompanies.value),
    dailyMin: Number(els.salaryMin.value) || 0,
    dailyMax: Number(els.salaryMax.value) || 0,
    jobType: globalThis.jobMode==='full'?'全职':'实习',
    experience: els.experience.value,
    degree: '', excludeUnfunded:true,
    greeting: els.greeting.value.trim() || DEFAULT_GREETING,
    maxApplications: Math.min(200, Math.max(1, Number(els.maxApplications.value) || 150)),
    minDelayMs: Math.max(1000, (Number(els.minDelay.value) || 3) * 1000),
    maxDelayMs: Math.max(1000, (Number(els.maxDelay.value) || 8) * 1000)
  };
}

function writeConfigToForm(config) {
  setCities(config.cities??initialCities);
  document.getElementById('activityLimit').value=config.activityLimit??'3';
  document.getElementById('skipUnknown').checked=config.skipUnknown===true;
  document.getElementById('dailyCap').value=Math.min(150,config.dailyCap??150);
  document.getElementById('query').value=config.query??'';
  els.keywords.value = (config.keywords || []).join(', ');
  els.excludeKeywords.value = (config.excludeKeywords || []).join(', ');
  els.excludeCompanies.value = (config.excludeCompanies || []).join(', ');
  els.salaryMin.value = config.dailyMin || '';
  els.salaryMax.value = config.dailyMax || '';
  els.jobType.value = config.jobType || '';
  els.experience.value = config.experience || '';
  els.degree.value = '';
  els.greeting.value = config.greeting || DEFAULT_GREETING;
  els.maxApplications.value = config.maxApplications || 150;
  els.minDelay.value = (config.minDelayMs || 3000) / 1000;
  els.maxDelay.value = (config.maxDelayMs || 8000) / 1000;
}

const quotaChoice=document.getElementById('autoQuota')
quotaChoice.checked=localStorage.getItem('autoQuota')==='yes'
quotaChoice.onchange=()=>localStorage.setItem('autoQuota',quotaChoice.checked?'yes':'no')
window.addEventListener('storage',e=>{if(e.key==='autoQuota')quotaChoice.checked=e.newValue==='yes'})
async function loadSavedConfig() {
  const data = await chrome.storage.local.get([STORAGE_KEY_CONFIG,'ba_cap_601','ba_personal150']);
  const old=data[STORAGE_KEY_CONFIG]||{};
  const cfg=InternRules.migrate(old);
  if(!old.rulesVersion){cfg.keywords=old.keywords??(old.query?[old.query]:[]);cfg.query=old.query??''}
  if(!old.directionEdited&&cfg.query==='数据分析'&&!localStorage.getItem('quickMajor')&&JSON.stringify(cfg.keywords)===JSON.stringify(InternRules.defaults.keywords)){cfg.query='';cfg.keywords=[]}
  if(!data.ba_cap_601){
    cfg.dailyCap=150;
    await chrome.storage.local.set({[STORAGE_KEY_CONFIG]:cfg,ba_cap_601:true});
  }
  if(cfg!==old)await chrome.storage.local.set({[STORAGE_KEY_CONFIG]:cfg,ba_before_match_517:old});
  if(globalThis.localBossNationwide!==undefined&&!data.ba_personal150){
    cfg.dailyCap=150;cfg.maxApplications=150
    await chrome.storage.local.set({[STORAGE_KEY_CONFIG]:cfg,ba_personal150:true,baCityCap:''})
  }
  writeConfigToForm(cfg);
}

async function saveConfig(config) {
  await chrome.storage.local.set({ [STORAGE_KEY_CONFIG]: config });
}

async function getActiveJobTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && tab.url && tab.url.startsWith(JOB_PAGE_PREFIX)) return tab;
  return null;
}

let savedDay;
function drawDaily(){
  const day=InternRules.ledger(savedDay),cap=Math.min(day.platformLimit??Infinity,readConfigFromForm().dailyCap);
  const counts={tries:day.attempts,successes:day.confirmed,pending:day.attempts-day.confirmed,quota:Math.max(0,cap-day.attempts)};
  for(const [id,n] of Object.entries(counts))document.getElementById(id).textContent=n;
  const bar=document.getElementById('usage');bar.max=cap;bar.value=day.attempts;
}
function renderState(state) {
  if (!state) return;
  const pause=document.getElementById('pause');
  pause.disabled=!state.running;pause.textContent=state.paused?'继续':'暂停';
  const activity=Object.entries(state.activity||{}).map(([k,v])=>k+' '+v);
  document.getElementById('activityBreakdown').textContent='本次活跃度 · '+(activity.join(' / ')||'暂无符合基本条件的职位');
  document.getElementById('topReasons').textContent=Object.entries(state.reasons||{}).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,v])=>k+' × '+v).join(' · ');
  document.getElementById('scan').disabled=!!state.running;
  document.getElementById('found').textContent=state.found||0;
  if(document.getElementById('results').open && !state.running)showJobs();
  document.getElementById('remaining').textContent=state.remaining ?? '—';
  document.getElementById('reset').disabled=!!state.running;
  els.appliedCount.textContent = state.appliedCount || 0;
  els.skippedCount.textContent = state.skippedCount || 0;
  els.errorCount.textContent = state.errorCount || 0;

  els.startBtn.disabled = !!state.running;
  els.stopBtn.disabled = !state.running;

  els.statusBadge.textContent = state.paused ? '已暂停' : state.scanning ? '探索中' : state.running ? '筛选中' : state.summary ? '已结束' : '待开始';
  els.statusBadge.className = 'badge ' + (state.running ? 'running' : 'idle');

  const reasons=Object.entries(state.reasons||{}).sort((a,b)=>b[1]-a[1]).map(([r,n])=>r+' × '+n);
  document.getElementById('outcome').textContent=[state.summary||(state.running?'已检查 '+(state.found||0)+' / 300':''),reasons.join('，')].filter(Boolean).join(' · ');
  els.logPanel.innerHTML = '';
  (state.log || []).forEach((entry) => {
    const line = document.createElement('div');
    line.className = `log-line ${entry.level || 'info'}`;
    line.textContent = `[${entry.time}] ${entry.message}`;
    els.logPanel.appendChild(line);
  });
  els.logPanel.scrollTop = els.logPanel.scrollHeight;
}

async function refreshStateFromBackground() {
  const state = await chrome.runtime.sendMessage({ type: 'BA_GET_LATEST_STATE' }).catch(() => null);
  renderState(state);
}

async function showJobs(){
  const tab=await getActiveJobTab();
  if(!tab)return;
  const jobs=await chrome.tabs.sendMessage(tab.id,{type:'BA_RESULTS'}).catch(()=>[]);
  const list=document.getElementById('jobs');
  list.replaceChildren();
  for(const job of (jobs||[]).sort((a,b)=>Number(b.reason==="通过")-Number(a.reason==="通过")||(b.fitScore??-1)-(a.fitScore??-1))){
    const row=document.createElement(job.href?'a':'div');
    if(job.href){row.href=job.href;row.target='_blank';row.rel='noopener'}
    row.style.color=job.reason==="通过"?"#00775b":"#6b7280";row.textContent=[job.fitScore!=null?job.fitTier+" "+job.fitScore+"分":"",job.reason||"待核对",job.title,job.company,job.area,job.salary,job.activity&&'活跃度 '+job.activity,job.fitSignals].filter(Boolean).join(' · ');
    list.append(row);
  }
}
async function exportReport(){
  const tab=await getActiveJobTab();
  const live=tab&&await chrome.tabs.sendMessage(tab.id,{type:'BA_REPORT'}).catch(()=>null);
  const report=live?{rows:live,time:Date.now()}:(await chrome.storage.local.get('ba_last_report')).ba_last_report;
  if(!report?.rows.length)return alert('尚无可导出的记录');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([InternRules.csv(report.rows)],{type:'text/csv;charset=utf-8'}));
  a.download='BOSS筛选-'+new Date(report.time).toISOString().replace(/[:.]/g,'-')+'.csv';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
}
async function init() {
  document.getElementById('exportReport').onclick=exportReport;
  document.getElementById('results').ontoggle=e=>{if(e.target.open)showJobs()};
  document.getElementById('scan').onclick=async()=>{
    const tab=await getActiveJobTab();
    if(!tab)return;
    document.getElementById('results').open=false;
    const config=readConfigFromForm();
    if(!els.salaryMin.reportValidity()||!els.salaryMax.reportValidity())return;
    if(config.jobType!=="全职"&&config.dailyMax && config.dailyMin>config.dailyMax)return alert('最低日薪不能高于最高日薪');

    await saveConfig(config);
    const r=await chrome.tabs.sendMessage(tab.id,{type:'BA_SCAN',config}).catch(()=>null);
    if(!r?.ok)alert('请先停止当前任务或刷新 BOSS 职位页面');
  };
  initCities();
  await loadSavedConfig();
  savedDay=(await chrome.storage.local.get('ba_daily')).ba_daily;
  drawDaily();
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area==='local'&&changes.ba_daily){savedDay=changes.ba_daily.newValue;drawDaily()}
  });
  document.getElementById('dailyCap').oninput=drawDaily;
  document.getElementById('pause').onclick=async()=>{
    const tab=await getActiveJobTab();
    if(tab)await chrome.tabs.sendMessage(tab.id,{type:'BA_PAUSE'}).catch(()=>alert('请刷新职位页'));
  };
  for(const el of [els.salaryMin,els.salaryMax])el.addEventListener('input',()=>{
    if(els.salaryMin.validity.valid&&els.salaryMax.validity.valid)saveConfig(readConfigFromForm());
  });
  const file=document.getElementById('configFile');
  document.getElementById('exportConfig').onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify({bossPreset:1,config:readConfigFromForm()},null,2)],{type:'application/json'}));
    a.download='BOSS-筛选配置.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
  };
  document.getElementById('importConfig').onclick=()=>file.click();
  file.onchange=async()=>{
    const src=file.files[0];file.value='';
    if(!src)return;
    try{
      if(src.size>200000)throw Error();
      const data=JSON.parse(await src.text()),cfg=data.config;
      if(data.bossPreset!==1||!cfg)throw Error();
      cfg.activityLimit??='3';cfg.skipUnknown??=false;cfg.dailyCap??=100;
      if(!['all','0','1','2','3'].includes(cfg.activityLimit)||!Number.isInteger(cfg.dailyCap)||cfg.dailyCap<1||cfg.dailyCap>150)throw Error();
      cfg.cities=validCities(cfg.cities===undefined?savedCities:cfg.cities);cfg.degree='';cfg.excludeUnfunded=true;
      for(const [k,v] of Object.entries(readConfigFromForm())){
        if(Array.isArray(v)?!Array.isArray(cfg[k])||cfg[k].some(w=>typeof w!=='string'):typeof cfg[k]!==typeof v)throw Error();
        if(typeof v==='number'&&(!Number.isFinite(cfg[k])||cfg[k]<0))throw Error();
      }
      if(cfg.dailyMax&&cfg.dailyMin>cfg.dailyMax||cfg.maxApplications>200||cfg.maxApplications<1||cfg.minDelayMs<1000||cfg.maxDelayMs<cfg.minDelayMs)throw Error();
      writeConfigToForm(cfg);drawDaily();await saveConfig(readConfigFromForm());alert('已导入，请核对条件后预览。');
    }catch{alert('配置无效，请选择本插件导出的 JSON 文件。')}
  };
  document.getElementById('here').onclick=()=>searchCities(['']);
  document.getElementById('preset').onclick=async()=>{
    els.keywords.value=InternRules.defaults.keywords.join(', ');
    els.excludeKeywords.value=[...new Set([...InternRules.defaults.excludeKeywords,...splitList(els.excludeKeywords.value)])].join(', ');
    await saveConfig(readConfigFromForm());
  };
  els.form.onsubmit=e=>e.preventDefault();

  const tab = await getActiveJobTab();
  els.hint.classList.toggle('hidden', !!tab);
  els.startBtn.disabled = !tab;



  if (tab) {
    const liveState = await chrome.tabs.sendMessage(tab.id, { type: 'BA_GET_STATE' }).catch(() => null);
    if (liveState) renderState(liveState);
    else document.getElementById('outcome').textContent='请刷新 BOSS 职位页以加载新版插件';
  }

  chrome.runtime.onMessage.addListener((message,sender) => {
    if(sender.tab && sender.tab.id!==tab?.id)return;
    if (message.type === 'BA_PROGRESS') {
      renderState(message.payload);
    }
  });

  els.startBtn.addEventListener('click', async () => {
    const activeTab = await getActiveJobTab();
    if (!activeTab) {
      els.hint.classList.remove('hidden');
      return;
    }
    const config = readConfigFromForm();
    if(!els.salaryMin.reportValidity()||!els.salaryMax.reportValidity())return;
    if(config.jobType!=="全职"&&config.dailyMax && config.dailyMin>config.dailyMax)return alert('最低日薪不能高于最高日薪');
    if(!document.getElementById('dailyCap').reportValidity())return;
    if(!config.keywords.length)return alert('自动投递至少需要一个岗位关键词，留空时可使用预筛选');
    await saveConfig(config);

    const response = await chrome.tabs.sendMessage(activeTab.id, { type: 'BA_START', config }).catch((e) => ({
      ok: false,
      reason: e.message
    }));

    if (!response || !response.ok) {
      alert('启动失败：' + (response ? response.reason : '无法连接到页面，请刷新 BOSS 直聘页面后重试'));
      return;
    }
    renderState(await chrome.tabs.sendMessage(activeTab.id,{type:'BA_GET_STATE'}).catch(()=>null));
  });

  document.getElementById('reset').onclick=async()=>{
    const tab=await getActiveJobTab();
    if(tab)await chrome.tabs.sendMessage(tab.id,{type:'BA_RESET'}).catch(()=>alert('请刷新职位页'));
  };
  els.stopBtn.addEventListener('click', async () => {
    const activeTab = await getActiveJobTab();
    if (!activeTab) return;
    await chrome.tabs.sendMessage(activeTab.id, { type: 'BA_STOP' }).catch(() => {});
    els.stopBtn.disabled = true;
  });

  els.form.addEventListener('change', async () => {
    await saveConfig(readConfigFromForm());
  });
}

window.bossReady=init();


document.getElementById('desk').onclick=()=>{localStorage.setItem('bossInternOpenHome',String(Date.now()));return chrome.runtime.openOptionsPage()}

for(const route of ['sx','mail'])document.getElementById(route+'Shortcut').onclick=async()=>{
 const base=chrome.runtime.getURL('index.html')
 const tab=(await chrome.tabs.query({currentWindow:true})).find(t=>t.url?.split('#')[0]===base)
 if(tab)await chrome.tabs.update(tab.id,{active:true,url:base+'#'+route})
 else await chrome.tabs.create({url:base+'#'+route})
}

