// Pure read-only job card overlay (5-second Aha Moment: S-tier badges, outsourcing/junk dimming, cross-channel applied badge).
// Zero network requests, zero auto-clicks, zero account risk.
;(() => {
  if (globalThis.__bossInternOverlayLoaded) return
  globalThis.__bossInternOverlayLoaded = true

  const host = location.hostname
  const isBoss = host === 'www.zhipin.com' && location.pathname.startsWith('/web/geek/job')
  const isNC = host === 'www.nowcoder.com' && location.pathname.startsWith('/jobs')
  if (!isBoss && !isNC) return

  const clean = s => String(s || '').normalize('NFKC').replace(/\s+/g, ' ').trim()
  const key = s => clean(s).toLowerCase().replace(/[\s_\-·•（）()【】\[\]]+/g, '')

  const FAMOUS_RE = /字节|跳动|腾讯|阿里|淘宝|天猫|菜鸟|盒马|夸克|高德|钉钉|蚂蚁|支付宝|美团|三快|拼多多|寻梦|京东|百度|网易|快手|小红书|行吟|小米|华为|海思|荣耀|OPPO|vivo|哔哩哔哩|B站|滴滴|携程|去哪儿|同程|新浪|微博|搜狐|360|奇虎|金山|WPS|米哈游|鹰角|叠纸|莉莉丝|库洛|西山居|得物|识装|SHEIN|希音|飞书|火山引擎|商汤|旷视|依图|云从|智谱|月之暗面|Kimi|MiniMax|稀宇|百川|阶跃星辰|零一万物|深度求索|DeepSeek|面壁|生数|宇树|大疆|影石|Insta360|蔚来|小鹏|理想|比亚迪|吉利|极氪|赛力斯|地平线|小马智行|文远知行|Momenta|黑芝麻|寒武纪|壁仞|摩尔线程|沐曦|燧原|科大讯飞|海康|大华|宁德时代|中兴|联想|用友|金蝶|浪潮|顺丰科技|微众|网商|招商银行|平安科技|中金|中信|华泰|国泰君安|广发|兴业|幻方|九坤|明汯|灵均|衍复|诚奇|佳期|启林|宽德|天演|黑翼|龙旗|思勰|微软|Microsoft|谷歌|Google|英伟达|NVIDIA|Amazon|亚马逊|Apple|苹果|Meta|AMD|Intel|英特尔|Shopee|虾皮|TikTok|PayPal|Airbnb|Uber|Stripe|Databricks|Snowflake|WorldQuant|Veeva|WeRide/i
  const JUNK_CO_RE = /外包|人力|人才|劳务|派遣|猎头|中软国际|软通动力|博彦|法本|文思海辉|科锐|万宝盛华|德科|商贸|贸易|百货|餐饮|食品|服饰|服装|建材|装修|装饰|物业|置业|地产|房地产|链家|贝壳|我爱我家|中原地产|美容|医美|健身|酒店|旅游|物流|货运|文化传媒|影视传媒|广告传媒|MCN|工作室|个体|职业教育|达内|传智|千锋|培训中心|咨询管理/i
  const JUNK_ROLE_RE = /电话销售|电销|地推|电话客服|房产经纪|置业顾问|保险代理|信用卡推广|外包驻场|劳务派遣/i

  // Inject scoped CSS once
  const styleId = 'bi-overlay-style'
  if (!document.getElementById(styleId)) {
    const st = document.createElement('style')
    st.id = styleId
    st.textContent = `
      .bi-badge-row{display:inline-flex;flex-wrap:wrap;align-items:center;gap:5px;margin:4px 0 2px 6px;vertical-align:middle;font-family:"PingFang SC","Microsoft YaHei UI",sans-serif;line-height:1.2}
      .bi-badge{display:inline-flex;align-items:center;padding:2px 7px;border-radius:999px;font-size:11px;font-weight:600;letter-spacing:.2px;white-space:nowrap;border:1px solid transparent}
      .bi-badge-s{background:#dcfce7;color:#166534;border-color:#86efac}
      .bi-badge-warn{background:#fee2e2;color:#991b1b;border-color:#fca5a5}
      .bi-badge-unfunded{background:#fef3c7;color:#92400e;border-color:#fcd34d}
      .bi-badge-done{background:#e5e7eb;color:#374151;border-color:#d1d5db}
      .bi-card-dim{opacity:.44 !important;transition:opacity .18s ease}
      .bi-card-dim:hover{opacity:.95 !important}
      .bi-card-softdim{opacity:.68 !important;transition:opacity .18s ease}
      .bi-card-softdim:hover{opacity:.98 !important}
      #bi-float-pill{position:fixed;right:18px;bottom:20px;z-index:2147483640;display:flex;align-items:center;gap:10px;padding:9px 14px;border-radius:999px;background:rgba(17,24,39,.92);color:#f9fafb;font:600 12.5px/1.3 "PingFang SC","Microsoft YaHei UI",sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.22);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.12)}
      #bi-float-pill .bi-brand{color:#60a5fa;font-weight:700}
      #bi-float-pill .bi-stat-s{color:#4ade80}
      #bi-float-pill .bi-stat-w{color:#f87171}
      #bi-float-pill .bi-stat-d{color:#cbd5e1}
      #bi-float-pill button{background:rgba(255,255,255,.12);color:#f9fafb;border:0;border-radius:999px;padding:3px 9px;font-size:11.5px;cursor:pointer;transition:background .15s}
      #bi-float-pill button:hover{background:rgba(255,255,255,.24)}
    `
    document.documentElement.appendChild(st)
  }

  let appliedKeys = new Set()
  let appliedIds = new Set()
  let dimEnabled = true
  let pillHidden = false

  async function loadAppliedIndex() {
    try {
      const all = await chrome.storage.local.get(null)
      const keys = new Set()
      const ids = new Set()
      const addRec = r => {
        if (!r || typeof r !== 'object') return
        if (r.id) ids.add(String(r.id))
        const co = key(r.company || r.companyName || '')
        const ti = key(r.title || r.jobName || '')
        if (co && ti) keys.add(co + '|' + ti)
      }
      if (Array.isArray(all.done)) all.done.forEach(x => ids.add(String(x)))
      if (Array.isArray(all.ncOpenedBatchIds)) all.ncOpenedBatchIds.forEach(x => ids.add(String(x)))
      if (all.appliedJobs && typeof all.appliedJobs === 'object') {
        Object.values(all.appliedJobs).forEach(addRec)
      }
      for (const [k, v] of Object.entries(all)) {
        if (k.startsWith('log:') || k.startsWith('receipt:')) {
          ids.add(k.replace(/^(?:log:|receipt:)/, ''))
          addRec(v)
        }
      }
      appliedKeys = keys
      appliedIds = ids
    } catch {}
  }

  function extractCards() {
    if (isBoss) {
      const nodes = [...document.querySelectorAll('.job-card-wrapper, .job-card-box, .job-primary')]
      const unique = nodes.filter(n => !nodes.some(o => o !== n && o.contains(n)))
      return unique.map(card => {
        const titleEl = card.querySelector('.job-name, .job-title')
        const companyEl = card.querySelector('.boss-name, .company-name, .company-text .name')
        const rawText = clean(card.innerText)
        const stage = /不需要融资|已上市|[A-E]轮|战略融资/.test(rawText) ? 'funded' : (/未融资/.test(rawText) ? '未融资' : '')
        const link = card.querySelector('a[href*="/job_detail/"]')?.getAttribute('href') || ''
        return {
          card,
          anchor: titleEl || companyEl || card,
          title: clean(titleEl?.textContent),
          company: clean(companyEl?.textContent),
          stage,
          id: link ? 'boss:' + link.split('?')[0] : ''
        }
      }).filter(x => x.title || x.company)
    }
    if (isNC) {
      const nodes = [...document.querySelectorAll('.job-card-item')]
      return nodes.map(card => {
        const a = card.querySelector('a[href*="/jobs/detail/"]')
        const titleEl = card.querySelector('.job-name, .job-title, h3, h4') || a
        const companyEl = card.querySelector('.company-name, [class*="company"]')
        const rawText = clean(card.innerText)
        const stage = /未融资/.test(rawText) ? '未融资' : ''
        let id = ''
        try {
          if (a) id = 'nc:' + new URL(a.getAttribute('href'), location.href).pathname
        } catch {}
        return {
          card,
          anchor: titleEl || card,
          title: clean(titleEl?.textContent),
          company: clean(companyEl?.textContent),
          stage,
          id
        }
      }).filter(x => x.title || x.company)
    }
    return []
  }

  function classify(item) {
    const co = item.company || ''
    const ti = item.title || ''
    const famous = FAMOUS_RE.test(co)
    const junk = !famous && (JUNK_CO_RE.test(co) || JUNK_ROLE_RE.test(ti))
    const unfunded = !famous && !junk && item.stage === '未融资'
    const doneHit = (item.id && appliedIds.has(item.id)) || (co && ti && appliedKeys.has(key(co) + '|' + key(ti)))
    return { famous, junk, unfunded, doneHit }
  }

  function updatePill(stats) {
    if (pillHidden) return
    let pill = document.getElementById('bi-float-pill')
    if (!pill) {
      pill = document.createElement('div')
      pill.id = 'bi-float-pill'
      document.body.appendChild(pill)
    }
    pill.innerHTML =
      `<span class="bi-brand">速投透视</span>` +
      `<span>本页 <b class="bi-stat-s">大厂 ${stats.famous}</b> · <b class="bi-stat-w">排雷 ${stats.warn}</b> · <b class="bi-stat-d">已投 ${stats.done}</b></span>` +
      `<button type="button" id="bi-toggle-dim">${dimEnabled ? '取消淡化' : '淡化雷区'}</button>` +
      `<button type="button" id="bi-hide-pill" title="本次刷新前隐藏">×</button>`
    const dimBtn = pill.querySelector('#bi-toggle-dim')
    const hideBtn = pill.querySelector('#bi-hide-pill')
    if (dimBtn) dimBtn.onclick = () => { dimEnabled = !dimEnabled; scan(true) }
    if (hideBtn) hideBtn.onclick = () => { pillHidden = true; pill.remove() }
  }

  function scan(force = false) {
    const items = extractCards()
    if (!items.length) return
    const stats = { famous: 0, warn: 0, done: 0 }
    for (const item of items) {
      const { famous, junk, unfunded, doneHit } = classify(item)
      if (famous) stats.famous++
      if (junk || unfunded) stats.warn++
      if (doneHit) stats.done++

      item.card.classList.remove('bi-card-dim', 'bi-card-softdim')
      if (dimEnabled && junk) item.card.classList.add('bi-card-dim')
      else if (dimEnabled && unfunded) item.card.classList.add('bi-card-softdim')

      const sig = `${famous ? 1 : 0}${junk ? 1 : 0}${unfunded ? 1 : 0}${doneHit ? 1 : 0}`
      if (!force && item.card.dataset.biSig === sig) continue
      item.card.dataset.biSig = sig

      const old = item.card.querySelector('.bi-badge-row')
      if (old) old.remove()

      const badges = []
      if (famous) badges.push('<span class="bi-badge bi-badge-s">S 头部大厂</span>')
      if (junk) badges.push('<span class="bi-badge bi-badge-warn">⚠️ 外包/避雷</span>')
      else if (unfunded) badges.push('<span class="bi-badge bi-badge-unfunded">⚠️ 未融资</span>')
      if (doneHit) badges.push('<span class="bi-badge bi-badge-done">✓ 已投过</span>')

      if (badges.length) {
        const row = document.createElement('span')
        row.className = 'bi-badge-row'
        row.innerHTML = badges.join('')
        item.anchor.insertAdjacentElement('afterend', row)
      }
    }
    updatePill(stats)
  }

  let timer = null
  const scheduleScan = () => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => scan(false), 260)
  }

  loadAppliedIndex().then(() => {
    scan(true)
    const obs = new MutationObserver(scheduleScan)
    obs.observe(document.body, { childList: true, subtree: true })
  })

  if (chrome?.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local') loadAppliedIndex().then(() => scan(true))
    })
  }
})()
