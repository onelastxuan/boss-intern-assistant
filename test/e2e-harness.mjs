import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const EXT_DIR = path.resolve(REPO_ROOT, 'kit', 'extension');

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

function findBrowser() {
  const candidates = [
    process.env.E2E_BROWSER,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('No Chromium/Chrome/Edge binary found. Set E2E_BROWSER.');
}

// 1x1 tiny PNG dataURL for fast deterministic image-send tests
const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

// Mock BOSS job search page: 2 realistic high-match internship cards,
// clicking "立即沟通" navigates in the SAME TAB to /web/geek/chat (simulating disabled default greeting)
const MOCK_BOSS_JOB_HTML = `<!doctype html>
<html lang="zh-CN">
<head><meta charset="utf-8"><title>BOSS直聘-实习搜索Mock</title></head>
<body>
  <div class="filter-condition">
    <div class="is-select"><span class="placeholder-text">求职类型</span><span class="current-select">(1)</span><span class="active">实习</span></div>
  </div>
  <ul class="job-list-box" style="display:flex;gap:12px;">
    <li class="job-card-wrapper" data-job="1">
      <a class="job-name" href="/job_detail/mock1.html" title="AI Agent开发实习生">AI Agent开发实习生</a>
      <span class="salary">250-300元/天</span>
      <span class="company-name">星辰智能科技</span>
      <span class="company-location">上海</span>
      <span class="company-tag-list">1000-9999人 人工智能</span>
      <span class="boss-active-time">今日活跃</span>
    </li>
    <li class="job-card-wrapper" data-job="2">
      <a class="job-name" href="/job_detail/mock2.html" title="Data Agent数据实习生">Data Agent数据实习生</a>
      <span class="salary">220-280元/天</span>
      <span class="company-name">云海数智</span>
      <span class="company-location">北京</span>
      <span class="company-tag-list">500-999人 互联网</span>
      <span class="boss-active-time">刚刚活跃</span>
    </li>
  </ul>
  <div class="job-detail-box" style="margin-top:20px;padding:12px;border:1px solid #ccc;">
    <h2 id="d-title">AI Agent开发实习生</h2>
    <div id="d-sub">AI Agent开发实习生</div>
    <div class="boss-info"><span class="boss-active-time" id="d-act">今日活跃</span></div>
    <div id="d-desc">职位描述：负责大模型 AI Agent、LangGraph、MCP 工具链与 Python 后端开发，支持实习 3-6 个月，本科及以上。</div>
    <div id="d-co">星辰智能科技·人工智能·1000-9999人</div>
    <div>工作地址：上海</div>
    <button id="d-btn" type="button">立即沟通</button>
  </div>
  <script>
    const jobs = {
      '1': {
        title: 'AI Agent开发实习生',
        co: '星辰智能科技',
        meta: '星辰智能科技·人工智能·1000-9999人',
        act: '今日活跃',
        desc: '职位描述：负责大模型 AI Agent、LangGraph、MCP 工具链与 Python 后端开发，支持实习 3-6 个月，本科及以上。'
      },
      '2': {
        title: 'Data Agent数据实习生',
        co: '云海数智',
        meta: '云海数智·互联网·500-999人',
        act: '刚刚活跃',
        desc: '职位描述：负责 Data Agent、Text2SQL、Python/SQL 数据分析与智能体评测，支持实习 3-6 个月，本科及以上。'
      }
    };
    let currentId = '1';
    function selectCard(id) {
      currentId = id;
      document.querySelectorAll('.job-card-wrapper').forEach(el => el.classList.toggle('active', el.dataset.job === id));
      const j = jobs[id];
      document.getElementById('d-title').textContent = j.title;
      document.getElementById('d-sub').textContent = j.title;
      document.getElementById('d-co').textContent = j.meta;
      document.getElementById('d-act').textContent = j.act;
      document.getElementById('d-desc').textContent = j.desc;
    }
    document.querySelectorAll('.job-card-wrapper').forEach(el => {
      el.addEventListener('click', (e) => { e.preventDefault(); selectCard(el.dataset.job); });
    });
    document.getElementById('d-btn').addEventListener('click', () => {
      const j = jobs[currentId];
      // Simulate BOSS same-tab redirect when default greeting is disabled
      location.href = 'https://www.zhipin.com/web/geek/chat?mockJob=' + encodeURIComponent(currentId) + '&co=' + encodeURIComponent(j.co);
    });
    selectCard('1');
  </script>
</body>
</html>`;

// Mock BOSS chat page: simulates 900ms WebSocket delivery lag for both text and image
const MOCK_BOSS_CHAT_HTML = `<!doctype html>
<html lang="zh-CN">
<head><meta charset="utf-8"><title>BOSS直聘-聊天Mock</title></head>
<body>
  <div class="friend-content">Mock HR</div>
  <div class="chat-conversation" id="conv"></div>
  <div id="chat-input" contenteditable="true" style="min-height:40px;border:1px solid #aaa;"></div>
  <button type="button" class="btn-send" id="send-btn">发送</button>
  <div aria-label="发送图片" class="btn-sendimg">
    <input type="file" id="img-input" accept="image/*" />
  </div>
  <script>
    const conv = document.getElementById('conv');
    const editor = document.getElementById('chat-input');
    window.__mockSent = { texts: [], files: [] };
    document.getElementById('send-btn').addEventListener('click', () => {
      const txt = (editor.innerText || editor.textContent || '').trim();
      if (!txt) return;
      window.__mockSent.texts.push(txt);
      const item = document.createElement('div');
      item.className = 'item-myself message-content';
      item.textContent = txt + ' (发送中...)';
      conv.appendChild(item);
      editor.textContent = '';
      setTimeout(() => { item.textContent = '送达 ' + txt; }, 700);
    });
    document.getElementById('img-input').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      window.__mockSent.files.push({ name: f.name, type: f.type, size: f.size });
      const item = document.createElement('div');
      item.className = 'item-myself message-content';
      item.textContent = '[图片:' + f.name + '] (上传中...)';
      conv.appendChild(item);
      setTimeout(() => { item.textContent = '送达 [图片:' + f.name + ']'; }, 800);
    });
  </script>
</body>
</html>`;

const MOCK_NC_DETAIL_HTML = `<!doctype html>
<html lang="zh-CN">
<head><meta charset="utf-8"><title>大模型算法实习生_星云智能实习_牛客网</title></head>
<body>
  <h1 class="job-title">大模型算法实习生</h1>
  <div>星云智能 · 上海 · 300-400元/天</div>
  <div>岗位职责：负责大模型 Agent 与 RAG 工程研发。</div>
  <button id="nc-apply" type="button">立即投递</button>
  <div id="nc-modal" role="dialog" style="display:none;border:1px solid #999;padding:10px;">
    <div>选择投递简历：resume_2028.pdf 预览 编辑</div>
    <button id="nc-confirm" type="button">投递简历</button>
  </div>
  <div id="nc-ok" style="display:none;">投递成功，已向星云智能提交申请</div>
  <script>
    document.getElementById('nc-apply').addEventListener('click', () => {
      document.getElementById('nc-modal').style.display = 'block';
    });
    document.getElementById('nc-confirm').addEventListener('click', () => {
      document.getElementById('nc-modal').style.display = 'none';
      document.getElementById('nc-apply').textContent = '已投递';
      document.getElementById('nc-ok').style.display = 'block';
    });
  </script>
</body>
</html>`;

const MOCK_SX_LIST_HTML = `<!doctype html>
<html lang="zh-CN">
<head><meta charset="utf-8"><title>AI实习 – 实习僧</title></head>
<body>
  <div class="intern-wrap">
    <div class="card-item">
      <a href="/intern/inn_mock001?pcm=pc_SearchList" title="\uE69A\uE52D应用开发实习生">\uE69A\uE52D应用开发实习生</a>
      <div>上海 | 4天/周 | 4个月</div>
      <a href="javascript:;">星辰数智科技</a>
      <div>人工智能 · 500-999人 · B轮</div>
    </div>
  </div>
</body>
</html>`;

const MOCK_SX_DETAIL_HTML = `<!doctype html>
<html lang="zh-CN">
<head><meta charset="utf-8"><title>AI应用开发实习生实习招聘-实习僧</title></head>
<body>
  <div class="com_intro"><span class="com-name">星辰数智科技</span></div>
  <h1>AI应用开发实习生</h1>
  <div class="btn_warp"><button type="button" class="resume_apply" id="sx-apply">投个简历</button></div>
  <div id="sx-modal" style="display:none;border:1px solid #999;padding:10px;">
    <div>选择投递简历</div>
    <div>在线简历 · 到岗时间：随时 · 实习时长：4个月 · 每周出勤：4天</div>
    <button type="button" id="sx-confirm">确认投递</button>
  </div>
  <div id="sx-ok" style="display:none;">简历投递成功！</div>
  <script>
    document.getElementById('sx-apply').addEventListener('click', () => {
      document.getElementById('sx-modal').style.display = 'block';
    });
    document.getElementById('sx-confirm').addEventListener('click', () => {
      document.getElementById('sx-modal').style.display = 'none';
      document.getElementById('sx-apply').textContent = '已投递';
      document.getElementById('sx-ok').style.display = 'block';
    });
  </script>
</body>
</html>`;

function assert(cond, msg) {
  if (!cond) throw new Error('ASSERTION FAILED: ' + msg);
}

async function runPiiAudit() {
  const pat = /申嘉伟|13[0-9]{9}|15[0-9]{9}|17[0-9]{9}|18[0-9]{9}|19[0-9]{9}|@qq\.com|@163\.com|哈工大|哈尔滨工业大学|local-boss|local-resumes/;
  const bad = [];
  function walk(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        if (ent.name === 'pdf') continue;
        walk(full);
      } else if (/\.(js|html|json|css|md|txt)$/i.test(ent.name)) {
        const text = fs.readFileSync(full, 'utf8');
        if (pat.test(text)) bad.push(path.relative(EXT_DIR, full));
      }
    }
  }
  walk(EXT_DIR);
  assert(bad.length === 0, 'PII/private strings found in public extension: ' + bad.join(', '));
  console.log('✅ [Case 1/8] Public Extension PII Audit: 0 hits');
}

async function runBrowserHarness() {
  const browserPath = findBrowser();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'bossintern-e2e-'));
  const proc = spawn(
    browserPath,
    [
      '--headless=new',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-networking',
      '--disable-sync',
      '--remote-debugging-pipe',
      '--enable-unsafe-extension-debugging',
      '--user-data-dir=' + profile,
      'about:blank',
    ],
    { windowsHide: true, stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] }
  );

  let seq = 0;
  let buf = '';
  const pending = new Map();
  const exceptions = [];
  const isolatedWorlds = new Map(); // sessionId -> contextId
  const chatRelayLog = [];

  function call(method, params = {}, sessionId) {
    return new Promise((resolve, reject) => {
      const id = ++seq;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error('CDP timeout: ' + method));
      }, 15000);
      pending.set(id, (msg) => {
        clearTimeout(timer);
        pending.delete(id);
        if (msg.error) reject(new Error(method + ': ' + msg.error.message));
        else resolve(msg.result);
      });
      proc.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
    });
  }

  proc.stdio[4].setEncoding('utf8').on('data', (chunk) => {
    const parts = (buf + chunk).split('\0');
    buf = parts.pop();
    for (const raw of parts) {
      if (!raw) continue;
      const msg = JSON.parse(raw);
      if (msg.id && pending.has(msg.id)) {
        pending.get(msg.id)(msg);
        continue;
      }
      if (msg.method === 'Runtime.executionContextCreated') {
        const ctx = msg.params.context;
        if (ctx.auxData?.type === 'isolated' && String(ctx.origin || '').startsWith('chrome-extension://')) {
          isolatedWorlds.set(msg.sessionId, ctx.id);
        }
      }
      if (msg.method === 'Runtime.exceptionThrown') {
        const desc = msg.params.exceptionDetails?.exception?.description || msg.params.exceptionDetails?.text || 'unknown';
        exceptions.push(desc.slice(0, 180));
      }
      if (msg.method === 'Fetch.requestPaused') {
        const url = msg.params.request?.url || '';
        let html = '<html><body>mock</body></html>';
        if (url.startsWith('https://www.zhipin.com/web/geek/job')) {
          html = MOCK_BOSS_JOB_HTML;
        } else if (url.startsWith('https://www.zhipin.com/web/geek/chat')) {
          chatRelayLog.push(url);
          html = MOCK_BOSS_CHAT_HTML;
        } else if (url.startsWith('https://www.nowcoder.com/jobs/detail/')) {
          html = MOCK_NC_DETAIL_HTML;
        } else if (url.startsWith('https://www.shixiseng.com/interns')) {
          html = MOCK_SX_LIST_HTML;
        } else if (url.startsWith('https://www.shixiseng.com/intern/inn_')) {
          html = MOCK_SX_DETAIL_HTML;
        }
        call(
          'Fetch.fulfillRequest',
          {
            requestId: msg.params.requestId,
            responseCode: 200,
            responseHeaders: [{ name: 'Content-Type', value: 'text/html; charset=utf-8' }],
            body: Buffer.from(html, 'utf8').toString('base64'),
          },
          msg.sessionId
        ).catch(() => {});
      }
    }
  });

  try {
    const { id: extId } = await call('Extensions.loadUnpacked', { path: EXT_DIR });
    assert(Boolean(extId), 'Failed to load unpacked extension');

    // --- Case 2: Popup UI, 30 Presets, PII Redact Toggle & Quota Refresh ---
    const popupTarget = await call('Target.createTarget', { url: `chrome-extension://${extId}/src/popup/popup.html` });
    const { sessionId: popupSid } = await call('Target.attachToTarget', { targetId: popupTarget.targetId, flatten: true });
    await call('Runtime.enable', {}, popupSid);
    await delay(1000);

    const popupCheck = await call(
      'Runtime.evaluate',
      {
        returnByValue: true,
        awaitPromise: true,
        expression: `(async () => {
          const redactChecked = !!document.getElementById('biImgRedact')?.checked;
          const presetCount = document.querySelectorAll('#qpMajor option').length;
          const reqMark = document.body.innerText.includes('必填');
          const hasCityRun = !!document.getElementById('cityRun');
          const defaultFiltersEmpty = Object.keys(window.bossWebFilters || {}).length === 0;
          const hasStallBtn = document.querySelectorAll('.bi-stall-bar').length >= 2 && document.querySelectorAll('.bi-reset-quota').length >= 2;
          const hasAiPanel = Boolean(document.getElementById('biAiJudgeBox') && document.getElementById('biAiEnabled') && document.getElementById('biAiMode') && document.getElementById('biAiTest'));
          // Test Case 5: InternRules regression for applied/embodied/RL algo & unfunded AI startups + junk blocking
          const cfg = { keywords: ['算法', '大模型', 'Agent', '具身', '强化学习', '数据'], excludeKeywords: ['外包', '销售'], excludeCompanies: [], jobType: '实习' };
          const goodCases = [
            { title: '具身智能模型算法实习生', company: '它石智航', text: '4天/周 4个月 硕士 未融资', jd: '职位描述：负责具身智能与多模态大模型算法研发与训练优化，使用 PyTorch 与仿真环境。' },
            { title: '强化学习控制算法工程师实习生', company: '上海赛索德智能科技', text: '4天/周 4个月 硕士 未融资', jd: '职位描述：负责强化学习与运动控制算法研发，基于 Isaac/MuJoCo 仿真平台调优策略。' },
            { title: '大模型应用算法实习生', company: '数坤网络科技', text: '4天/周 4个月 硕士', jd: '职位描述：负责 LLM/RAG 应用算法落地、微调与推理优化，熟悉 Python/PyTorch。' }
          ];
          const badCases = [
            { title: '数据标注员实习生', company: '某外包公司', text: '4天/周 3个月 劳务派遣', jd: '职位描述：无需编程，按要求进行图片拉框标注，计件结算。' },
            { title: '电话销售实习生', company: '某商贸公司', text: '5天/周 3个月', jd: '职位描述：负责电话外呼开发潜在客户，完成业绩指标。' }
          ];
          const goodResults = goodCases.map(c => {
            const rec = {};
            const r = InternRules.check({ title: c.title, company: c.company, text: c.text, salary: '300元/天' }, cfg, { description: c.jd, companyInfo: c.text }, rec);
            return { title: c.title, reason: r, score: rec.fitScore };
          });
          // Regression: searching query='算法' while keywords only has ['Agent'] must still match 算法 jobs
          const queryMatchRec = {};
          const queryMatchRes = InternRules.check(
            { title: '大模型评测算法实习生', company: '原点星辉', text: '4天/周 6个月 硕士', salary: '500-800元/天' },
            { query: '算法', keywords: ['Agent'], excludeKeywords: [], excludeCompanies: [], jobType: '实习' },
            { description: '职位描述：负责大模型评测与算法研发，熟悉 Python/PyTorch。', companyInfo: '硕士' },
            queryMatchRec
          );
          goodResults.push({ title: '大模型评测算法实习生(query=算法)', reason: queryMatchRes, score: queryMatchRec.fitScore });
          // Regression: universal non-tech tracks & L2 dynamic Resume×JD overlap for fresh users
          const universalCases = [
            { title: '小红书内容运营实习生', company: '某消费品牌', text: '4天/周 3个月 本科', jd: '职位描述：负责小红书与抖音内容运营、选题策划、KOL达人合作与转化率复盘。', cfg: { query: '新媒体', keywords: ['新媒体', '小红书运营', '内容运营'], excludeKeywords: ['外包'], excludeCompanies: [], jobType: '实习' } },
            { title: '财务BP实习生', company: '某互联网公司', text: '4天/周 4个月 本科', jd: '职位描述：协助业务线进行财务分析、预算管理、成本分析与月度经营分析，熟练使用 Excel/SAP。', cfg: { query: '财务BP', keywords: ['财务BP', '财务分析'], excludeKeywords: ['外包'], excludeCompanies: [], jobType: '实习' } },
            { title: '前端开发实习生(React)', company: '某科技公司', text: '4天/周 3个月 本科', jd: '职位描述：负责前端页面与组件开发，使用 React、TypeScript 与 Node.js 优化用户体验。', cfg: { query: '前端', keywords: ['前端', 'React'], excludeKeywords: ['外包', '前端'], excludeCompanies: [], jobType: '实习' } },
            { title: '法务合规实习生', company: '某科技集团', text: '4天/周 3个月 本科', jd: '职位描述：协助日常合同审查、法律研究、知识产权与数据保护合规管理。', cfg: { query: '法务', keywords: ['法务', '合规'], excludeKeywords: ['外包'], excludeCompanies: [], jobType: '实习' } },
            { title: '品牌市场策划实习生', company: '某快消巨头', text: '4天/周 3个月 本科', jd: '职位描述：协助新品整合营销方案策划、市场调研分析、媒介投放复盘与品牌传播执行。', cfg: { query: '市场策划', keywords: ['市场策划', '市场', '品牌'], excludeKeywords: ['外包'], excludeCompanies: [], jobType: '实习' } },
            { title: 'Java后端开发实习生（大厂直招非外包）', company: '某互联网大厂', text: '4天/周 3个月 本科', jd: '公司简介：集团核心研发直招，非外包非劳务派遣。岗位职责：参与核心微服务开发与高并发接口优化，不涉及任何销售或电销任务。任职要求：熟悉Java与Spring。', cfg: { query: '后端', keywords: ['后端', 'Java'], excludeKeywords: ['外包', '销售'], excludeCompanies: [], jobType: '实习' } },
            { title: 'ESG研究实习生', company: '某咨询机构', text: '4天/周 3个月 本科', jd: '职位描述：协助开展企业碳足迹核算、TCFD气候披露框架、GRI标准对标与可持续发展报告撰写。', cfg: { query: 'ESG', keywords: ['ESG'], resumeTerms: ['ESG', '碳足迹', 'TCFD', 'GRI', '可持续发展'], excludeKeywords: ['外包'], excludeCompanies: [], jobType: '实习' } },
            { title: '经营分析实习生', company: '某消费集团', text: '4天/周 3个月 本科', jd: '职位描述：搭建月度经营看板，跟进核心营收与利润波动，协同业务部门复盘增长。', cfg: { query: '经营分析', keywords: ['经营分析'], resumeTerms: ['商业分析'], excludeKeywords: ['外包'], excludeCompanies: [], jobType: '实习' } }
          ];
          const universalResults = universalCases.map(u => {
            const rec = {};
            const r = InternRules.check({ title: u.title, company: u.company, text: u.text, salary: '200元/天' }, u.cfg, { description: u.jd, companyInfo: u.text }, rec);
            return { title: u.title, reason: r, score: rec.fitScore, signals: rec.fitSignals };
          });
          const badResults = badCases.map(c => ({
            title: c.title,
            reason: InternRules.check({ title: c.title, company: c.company, text: c.text, salary: '150元/天' }, cfg, { description: c.jd, companyInfo: c.text }, {})
          }));
          // Pre-seed 2 routed resume profiles for Case 4 E2E test
          await chrome.storage.local.set({
            biBossResumeImg: {
              enabled: true,
              highOnly: false,
              redactPii: true,
              name: 'default.png',
              type: 'image/png',
              dataUrl: ${JSON.stringify(TINY_PNG)},
              size: 96,
              greeting: '您好，对贵司{岗位}方向很感兴趣，附上简历图请查阅',
              profiles: [
                { id: 'agent', label: 'AI Agent', keywords: 'agent,langgraph,mcp', name: 'agent_resume.png', type: 'image/png', dataUrl: ${JSON.stringify(TINY_PNG)}, size: 96, greeting: '专注AI Agent工程落地' },
                { id: 'data', label: 'Data Agent', keywords: 'data,sql,数据', name: 'data_resume.png', type: 'image/png', dataUrl: ${JSON.stringify(TINY_PNG)}, size: 96, greeting: '专注Data Agent与SQL分析' }
              ]
            }
          });
          return { redactChecked, presetCount, reqMark, hasCityRun, defaultFiltersEmpty, hasStallBtn, hasAiPanel, goodResults, universalResults, badResults };
        })()`,
      },
      popupSid
    );
    const pv = popupCheck.result.value;
    assert(pv.redactChecked === true, 'biImgRedact should be checked by default');
    assert(pv.presetCount >= 25, 'Expected >=25 presets, got ' + pv.presetCount);
    assert(pv.reqMark === true, 'Required field marker missing in popup');
    assert(pv.hasCityRun === true, '#cityRun button missing in popup');
    assert(pv.defaultFiltersEmpty === true, 'Default BOSS site filters should be empty (no industry/scale lock)');
    assert(pv.hasStallBtn === true, 'Stall rotate button missing');
    assert(pv.hasAiPanel === true, 'L3 AI Judge UI config panel missing in popup');
    for (const g of pv.goodResults) {
      assert(!g.reason && g.score >= 70, 'Good AI/algo role wrongly rejected: ' + JSON.stringify(g));
    }
    for (const u of pv.universalResults) {
      assert(!u.reason && u.score >= 60, 'Universal fresh-user role wrongly rejected: ' + JSON.stringify(u));
    }
    assert(pv.universalResults.some(u => u.title === 'ESG研究实习生' && String(u.signals || '').includes('BM25匹配')), 'L2 BM25 Resume×JD bonus missing: ' + JSON.stringify(pv.universalResults));
    assert(pv.universalResults.some(u => u.title === '经营分析实习生' && String(u.signals || '').includes('商业分析≈经营分析')), 'BM25 synonym expansion (商业分析≈经营分析) missing: ' + JSON.stringify(pv.universalResults));
    for (const b of pv.badResults) {
      assert(Boolean(b.reason), 'Junk role wrongly allowed: ' + JSON.stringify(b));
    }
    console.log(`✅ [Case 2/8] Popup UI, Controls & Default Filters OK (presets=${pv.presetCount}, cityRun=true, noLock=true)`);
    console.log(`✅ [Case 3/8] L1+L2 Universal Tracks & Resume×JD Overlap OK (ai=${pv.goodResults.map(g=>g.score).join(',')}, universal=${pv.universalResults.map(u=>u.score).join(',')}, junkBlocked=2/2)`);

    // --- Case 3: Concurrent navigator.locks Dedup & Quota Race Test ---
    const bossTarget = await call('Target.createTarget', { url: 'about:blank' });
    const { sessionId: bossSid } = await call('Target.attachToTarget', { targetId: bossTarget.targetId, flatten: true });
    await call('Runtime.enable', {}, bossSid);
    await call('Fetch.enable', { patterns: [{ urlPattern: 'https://www.zhipin.com/*' }] }, bossSid);
    await call('Page.navigate', { url: 'https://www.zhipin.com/web/geek/job?query=Agent&jobType=1902' }, bossSid);

    for (let i = 0; i < 20 && !isolatedWorlds.has(bossSid); i++) await delay(200);
    await delay(1000);
    const swTargets = (await call('Target.getTargets')).targetInfos.filter(t => t.type === 'service_worker');
    const worldId = isolatedWorlds.get(bossSid);
    assert(Boolean(worldId), 'Content script isolated world did not inject on BOSS mock page');

    const lockTest = await call(
      'Runtime.evaluate',
      {
        contextId: worldId,
        returnByValue: true,
        awaitPromise: true,
        expression: `(async () => {
          const job = { company: '并发测试公司', title: '并发测试岗', city: '上海', jd: 'test', url: 'https://www.zhipin.com/mock' };
          const ping = await Promise.race([
            chrome.runtime.sendMessage({ type: 'BOSS_LOCAL', op: 'get', key: 'ba_daily' }).catch(e=>({err:String(e)})),
            new Promise(r=>setTimeout(()=>r('ping_timeout'), 2500))
          ]);
          const one = () => Promise.race([
            bossStore.record(job, 'reserve').then(v => ({ ok: true, value: v })).catch(e => ({ err: String(e) })),
            new Promise(r => setTimeout(() => r({ timeout: true }), 2500))
          ]);
          const results = await Promise.all(Array.from({ length: 5 }, one));
          const wins = results.filter(r => r && r.ok && r.value === true).length;
          await Promise.race([bossStore.record(job, 'cancel').catch(()=>{}), new Promise(r=>setTimeout(r, 1500))]);
          return { wins, total: results.length, ping, sample: results[0] };
        })()`,
      },
      bossSid
    );
    if (lockTest.result.value.wins !== 1) console.log('DEBUG lockTest:', lockTest.result.value, 'SW:', swTargets);
    assert(lockTest.result.value.wins === 1, 'Expected exactly 1 lock winner, got ' + lockTest.result.value.wins);
    console.log('✅ [Case 4/8] navigator.locks Concurrent Dedup Mutex OK (1/5 won, 4/5 blocked)');

    // --- Case 4: Full E2E BOSS Same-Tab Redirect -> Image Send -> Delivery Receipt -> Auto-Return -> Continue 2nd Job ---
    await call(
      'Runtime.evaluate',
      {
        contextId: worldId,
        returnByValue: true,
        awaitPromise: true,
        expression: `(async () => {
          window.postMessage({ __unused: true }, '*');
          // Trigger BA_START via chrome.tabs.sendMessage from popup side
          return true;
        })()`,
      },
      bossSid
    );

    // Start automation from popup context targeting the mock BOSS tab
    await call(
      'Runtime.evaluate',
      {
        returnByValue: true,
        awaitPromise: true,
        expression: `(async () => {
          const tabs = await chrome.tabs.query({ url: 'https://www.zhipin.com/web/geek/job*' });
          const target = tabs[0];
          if (!target) throw new Error('Mock BOSS tab not found');
          const cfg = {
            query: 'Agent',
            keywords: ['agent', 'data', '实习'],
            excludeKeywords: [],
            excludeCompanies: [],
            maxApplications: 2,
            dailyCap: 150,
            minDelayMs: 300,
            maxDelayMs: 500,
            activityLimit: '本月',
            minScore: 60,
            previewOnly: false
          };
          await chrome.tabs.sendMessage(target.id, { type: 'BA_START', config: cfg });
          return target.id;
        })()`,
      },
      popupSid
    );

    // Wait up to 35s for both jobs to complete: job1 -> same-tab chat -> deliver -> return -> auto-resume -> job2 -> same-tab chat -> deliver -> return
    let finalState = null;
    for (let i = 0; i < 70; i++) {
      await delay(500);
      const check = await call(
        'Runtime.evaluate',
        {
          returnByValue: true,
          awaitPromise: true,
          expression: `(async () => {
            const d = await chrome.storage.local.get(null);
            const logs = Object.entries(d)
              .filter(([k]) => k.startsWith('log:boss:'))
              .map(([k, v]) => ({ key: k, state: v?.state }));
            const tabs = await chrome.tabs.query({ url: 'https://www.zhipin.com/*' });
            return { logs, daily: d.ba_daily, urls: tabs.map(t => t.url) };
          })()`,
        },
        popupSid
      );
      finalState = check.result.value;
      const confirmed = finalState.logs.filter((x) => x.state === '已确认沟通').length;
      const backOnJobPage = finalState.urls.some((u) => u.startsWith('https://www.zhipin.com/web/geek/job'));
      if (confirmed >= 2 && backOnJobPage) break;
    }

    const confirmedCount = (finalState?.logs || []).filter((x) => x.state === '已确认沟通').length;
    assert(chatRelayLog.length >= 2, 'Expected >=2 same-tab chat redirects, got ' + chatRelayLog.length);
    assert(confirmedCount >= 2, 'Expected >=2 confirmed BOSS jobs after auto-resume, got ' + JSON.stringify(finalState));
    assert(
      finalState.urls.some((u) => u.startsWith('https://www.zhipin.com/web/geek/job')),
      'Expected tab to auto-return to /web/geek/job, got ' + JSON.stringify(finalState.urls)
    );
    assert(exceptions.length === 0, 'Uncaught JS exceptions during E2E: ' + exceptions.join(' | '));
    console.log(
      `✅ [Case 5/8] BOSS Same-Tab Relay + Image Delivery + Auto-Resume OK (redirects=${chatRelayLog.length}, confirmed=${confirmedCount}, exceptions=0)`
    );

    // --- Case 6/8: Nowcoder Detail Page State Machine (ncPage -> click -> resume modal confirm -> receipt) ---
    const ncTarget = await call('Target.createTarget', { url: 'about:blank' });
    const { sessionId: ncSid } = await call('Target.attachToTarget', { targetId: ncTarget.targetId, flatten: true });
    await call('Runtime.enable', {}, ncSid);
    await call('Fetch.enable', { patterns: [{ urlPattern: 'https://www.nowcoder.com/*' }] }, ncSid);
    await call('Page.navigate', { url: 'https://www.nowcoder.com/jobs/detail/999001' }, ncSid);
    await delay(900);
    const ncSrc = fs.readFileSync(path.join(EXT_DIR, 'nowcoder.js'), 'utf8');
    const ncFnCode = ncSrc.slice(ncSrc.indexOf('function ncPage('), ncSrc.indexOf('\nfunction localNC('));
    const ncRun = await call(
      'Runtime.evaluate',
      {
        returnByValue: true,
        awaitPromise: true,
        expression: `(() => {
          ${ncFnCode}
          const job = { id: 'nc:/jobs/detail/999001', title: '大模型算法实习生', company: '星云智能' };
          const s1 = ncPage(job, false, false).state;
          const s2 = ncPage(job, true, false).state;
          const s3 = ncPage(job, false, true).state;
          const s4 = ncPage(job, false, true).state;
          return { s1, s2, s3, s4 };
        })()`,
      },
      ncSid
    );
    const ncv = ncRun.result.value;
    assert(
      ncv.s1 === '可申请' && ncv.s2 === '已点击' && ncv.s3 === '已确认弹窗' && ncv.s4 === '已确认',
      'Nowcoder state machine mismatch: ' + JSON.stringify(ncv)
    );
    console.log('✅ [Case 6/8] Nowcoder E2E State Machine OK (可申请 → 已点击 → 已确认弹窗 → 已确认)');

    // --- Case 7/8: Shixiseng List Font-Obfuscation + Detail Submit + Receipt E2E ---
    const sxTarget = await call('Target.createTarget', { url: 'about:blank' });
    const { sessionId: sxSid } = await call('Target.attachToTarget', { targetId: sxTarget.targetId, flatten: true });
    await call('Runtime.enable', {}, sxSid);
    await call('Fetch.enable', { patterns: [{ urlPattern: 'https://www.shixiseng.com/*' }] }, sxSid);
    await call('Page.navigate', { url: 'https://www.shixiseng.com/interns?keyword=AI&type=intern' }, sxSid);
    await delay(800);
    const sxSrc = fs.readFileSync(path.join(EXT_DIR, 'sx-web.js'), 'utf8');
    const sxCardsCode = sxSrc.slice(sxSrc.indexOf('function sxCards('), sxSrc.indexOf('\nfunction sxSubmit('));
    const sxSubmitCode = sxSrc.slice(sxSrc.indexOf('function sxSubmit('), sxSrc.indexOf('\n;(()=>{'));
    const sxListRes = await call(
      'Runtime.evaluate',
      {
        returnByValue: true,
        expression: `(() => { ${sxCardsCode}; return sxCards(); })()`,
      },
      sxSid
    );
    const sxCardsOut = sxListRes.result.value;
    assert(Array.isArray(sxCardsOut) && sxCardsOut.length === 1 && sxCardsOut[0].id === 'sx:inn_mock001', 'sxCards failed on obfuscated list: ' + JSON.stringify(sxCardsOut));
    // Verify instant empty-state detection (no 12s stall on 0-result astronaut page)
    const sxEmptyRes = await call(
      'Runtime.evaluate',
      {
        returnByValue: true,
        expression: `(() => {
          const orig = document.body.innerHTML;
          document.body.innerHTML = '<div class="empty-box">推荐职位：法务实习生</div>';
          ${sxCardsCode}
          const r = sxCards();
          document.body.innerHTML = orig;
          return r;
        })()`,
      },
      sxSid
    );
    assert(sxEmptyRes.result.value?.empty === true, 'sxCards failed instant empty-state detection: ' + JSON.stringify(sxEmptyRes.result.value));

    await call('Page.navigate', { url: 'https://www.shixiseng.com/intern/inn_mock001' }, sxSid);
    await delay(800);
    const sxDetailRes = await call(
      'Runtime.evaluate',
      {
        returnByValue: true,
        expression: `(() => {
          ${sxSubmitCode}
          const job = ${JSON.stringify({ ...sxCardsOut[0], verifyWord: 'ai' })};
          const s1 = sxSubmit(job, 'preview', null, 'tok1');
          const s2 = sxSubmit(job, false, null, 'tok1');
          const s3 = sxSubmit(job, true, null, 'tok1');
          const s4 = sxSubmit(job, true, null, 'tok1');
          const s5 = sxSubmit(job, 'receipt', null, 'tok1');
          return { s1, s2, s3, s4, s5 };
        })()`,
      },
      sxSid
    );
    const sxv = sxDetailRes.result.value;
    assert(
      sxv.s1 === '可提交' && sxv.s2 === '已点击' && sxv.s3 === '等待回执' && Boolean(sxv.s4?.grant) && sxv.s5 === '已投递',
      'Shixiseng detail state machine mismatch: ' + JSON.stringify(sxv)
    );
    console.log('✅ [Case 7/8] Shixiseng E2E Font-Obfuscation + Submit + Receipt OK (可提交 → 已点击 → 确认弹窗 → 已投递)');

    // --- Case 8/8: Optional AI Grey-Zone Rescue (BI_AI_JUDGE_JOB) + Graceful Fallback ---
    let mockAiMode = 'pass';
    const aiServer = http.createServer((req, res) => {
      const cors = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
      };
      if (req.method === 'OPTIONS') {
        res.writeHead(204, cors);
        res.end();
        return;
      }
      if (mockAiMode === 'error') {
        res.writeHead(500, { ...cors, 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'simulated outage' }));
        return;
      }
      if (mockAiMode === 'reject') {
        res.writeHead(200, { ...cors, 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            choices: [{ message: { content: '{"pass":false,"score":25,"tag":"挂羊头卖狗肉","reason":"实为纯打杂与外呼"}' } }],
          })
        );
        return;
      }
      res.writeHead(200, { ...cors, 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          choices: [{ message: { content: '{"pass":true,"score":86,"tag":"隐性好岗","reason":"核心业务与简历技能契合"}' } }],
        })
      );
    });
    await new Promise((resolve) => aiServer.listen(0, '127.0.0.1', resolve));
    const aiPort = aiServer.address().port;
    try {
      const aiPass = await call(
        'Runtime.evaluate',
        {
          returnByValue: true,
          awaitPromise: true,
          expression: `(async () => {
            await chrome.storage.local.set({ biAiJudge: { enabled: true, mode: 'full', apiRoot: 'http://127.0.0.1:${aiPort}/v1', model: 'mock-judge', apiKey: '' } });
            return await chrome.runtime.sendMessage({ type: 'BI_AI_JUDGE_JOB', title: '智能体探索实习生', company: '新锐AI', query: '大模型', resumeTerms: ['Python', 'LangGraph'], jd: '探索前沿AI应用与工作流' });
          })()`,
        },
        popupSid
      );
      assert(aiPass.result.value?.skipped === false && aiPass.result.value?.pass === true && aiPass.result.value?.tag === '隐性好岗' && aiPass.result.value?.score === 86, 'L3 rescue failed: ' + JSON.stringify(aiPass.result.value));

      mockAiMode = 'reject';
      const aiReject = await call(
        'Runtime.evaluate',
        {
          returnByValue: true,
          awaitPromise: true,
          expression: `(async () => {
            return await chrome.runtime.sendMessage({ type: 'BI_AI_JUDGE_JOB', title: 'AI运营实习生', company: '某公司', query: '运营', resumeTerms: ['小红书'], jd: '每日打杂外呼拉群' });
          })()`,
        },
        popupSid
      );
      assert(aiReject.result.value?.skipped === false && aiReject.result.value?.pass === false && aiReject.result.value?.tag === '挂羊头卖狗肉', 'L3 junk reject failed: ' + JSON.stringify(aiReject.result.value));

      mockAiMode = 'error';
      const aiFallback = await call(
        'Runtime.evaluate',
        {
          returnByValue: true,
          awaitPromise: true,
          expression: `(async () => {
            const r = await chrome.runtime.sendMessage({ type: 'BI_AI_JUDGE_JOB', title: '测试岗', company: '测试', query: 'AI', jd: 'test' });
            await chrome.storage.local.remove('biAiJudge');
            return r;
          })()`,
        },
        popupSid
      );
      assert(aiFallback.result.value?.skipped === true, 'AI outage should gracefully skip: ' + JSON.stringify(aiFallback.result.value));
      console.log('✅ [Case 8/9] L3 Semantic Judge (隐性好岗捞回 + 挂羊头卖狗肉拦截 + 500降级) OK');
    } finally {
      aiServer.close();
    }

    // --- Case 9/9: MV3 Data-Only Remote Config Sync + Corrupt JSON Schema Rollback ---
    let cfgMode = 'valid';
    const bundledCfg = JSON.parse(fs.readFileSync(path.join(EXT_DIR, 'src/shared/remote-config.json'), 'utf8'));
    const cfgServer = http.createServer((req, res) => {
      const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'If-None-Match, Accept', 'Access-Control-Expose-Headers': 'ETag' };
      if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
      if (cfgMode === 'valid') {
        if (req.headers['if-none-match'] === '"v2-etag"') { res.writeHead(304, cors); res.end(); return; }
        res.writeHead(200, { ...cors, 'Content-Type': 'application/json', ETag: '"v2-etag"' });
        res.end(JSON.stringify({ ...bundledCfg, version: '1.8.9-remote-ok' }));
        return;
      }
      if (cfgMode === 'corrupt_json') {
        res.writeHead(200, { ...cors, 'Content-Type': 'application/json' });
        res.end('{"schemaVersion":1,"broken": [');
        return;
      }
      // schema_bad: missing required fields / wrong schemaVersion
      res.writeHead(200, { ...cors, 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ schemaVersion: 99, rotationPool: [], presets: [] }));
    });
    await new Promise((resolve) => cfgServer.listen(0, '127.0.0.1', resolve));
    const cfgPort = cfgServer.address().port;
    try {
      const r1 = await call('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression: `chrome.runtime.sendMessage({ type: 'BI_SYNC_REMOTE_CONFIG', url: 'http://127.0.0.1:${cfgPort}/remote-config.json' })` }, popupSid);
      assert(r1.result.value?.ok === true && r1.result.value?.updated === true, 'Valid remote config sync failed: ' + JSON.stringify(r1.result.value));

      const r304 = await call('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression: `chrome.runtime.sendMessage({ type: 'BI_SYNC_REMOTE_CONFIG', url: 'http://127.0.0.1:${cfgPort}/remote-config.json' })` }, popupSid);
      assert(r304.result.value?.ok === true && r304.result.value?.unchanged === true, 'ETag 304 check failed: ' + JSON.stringify(r304.result.value));

      cfgMode = 'corrupt_json';
      const rBad1 = await call('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression: `chrome.runtime.sendMessage({ type: 'BI_SYNC_REMOTE_CONFIG', url: 'http://127.0.0.1:${cfgPort}/remote-config.json' })` }, popupSid);
      assert(rBad1.result.value?.ok === false && rBad1.result.value?.rolledBack === true, 'Corrupt JSON did not rollback: ' + JSON.stringify(rBad1.result.value));

      cfgMode = 'schema_bad';
      const rBad2 = await call('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression: `chrome.runtime.sendMessage({ type: 'BI_SYNC_REMOTE_CONFIG', url: 'http://127.0.0.1:${cfgPort}/remote-config.json' })` }, popupSid);
      assert(rBad2.result.value?.ok === false && rBad2.result.value?.rolledBack === true, 'Bad schema did not rollback: ' + JSON.stringify(rBad2.result.value));

      const active = await call('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression: `chrome.runtime.sendMessage({ type: 'BI_GET_REMOTE_CONFIG' })` }, popupSid);
      assert(active.result.value?.config?.version === '1.8.9-remote-ok', 'Cache corrupted after bad sync: ' + JSON.stringify(active.result.value));
      console.log('✅ [Case 9/9] MV3 Remote Config Sync (200 ETag + 304 + Corrupt JSON Rollback + Schema Rollback) OK');
    } finally {
      cfgServer.close();
    }
  } finally {
    await call('Browser.close').catch(() => {});
    await delay(300);
    if (proc.exitCode === null) proc.kill();
    fs.rmSync(profile, { recursive: true, force: true });
  }
}

(async () => {
  const t0 = Date.now();
  await runPiiAudit();
  await runBrowserHarness();
  console.log(`🎉 ALL 8 E2E HARNESS CASES PASSED in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
})().catch((err) => {
  console.error('❌ E2E HARNESS FAILED:', err?.message || err);
  process.exit(1);
});
