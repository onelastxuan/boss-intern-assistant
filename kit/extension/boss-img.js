;(() => {
  if (window.parent !== window) return;
  const KEY = 'biBossResumeImg';
  const anchor = document.querySelector('.resume-image-tip');
  if (!anchor) return;

  const ROLE_RULES = [
    { id: 'eval', label: 'AI评测', re: /评测|评估|测评|eval|benchmark|对齐|标注|训练师/i, keywords: '评测,评估,测评,eval,测试,benchmark,对齐,标注,训练师,质量' },
    { id: 'fde', label: 'FDE解决方案', re: /前线|部署|fde|解决方案|售前|交付|架构师|顾问|fae/i, keywords: '前线,部署,fde,解决方案,售前,交付,架构,顾问,fae' },
    { id: 'pm', label: '产品经理', re: /产品经理|ai产品|策略产品|数据产品|产品实习|\bpm\b|交互设计/i, keywords: '产品,pm,交互,商业化,策划,增长,体验' },
    { id: 'quant', label: '量化', re: /量化|因子|金工|quant|策略研究|回测|高频交易/i, keywords: '量化,策略研究,因子,金工,quant,交易,回测' },
    { id: 'data', label: '数据智能', re: /data\s*agent|数据智能|数据分析|数据开发|数仓|商业智能|text2sql|etl|bi开发/i, keywords: 'data,数据,数仓,bi,sql,分析,etl,指标' },
    { id: 'algo', label: '大模型算法', re: /算法|微调|sft|rlhf|nlp|多模态|强化学习|计算机视觉|推荐算法|机器学习/i, keywords: '算法,训练,微调,sft,rlhf,nlp,多模态,强化学习,视觉,推荐' },
    { id: 'agent', label: 'AI Agent', re: /agent|智能体|langgraph|langchain|\bmcp\b|\brag\b|大模型应用|llm应用/i, keywords: 'agent,智能体,llm,rag,mcp,大模型应用,ai应用,ai开发' },
    { id: 'backend', label: '后端开发', re: /后端|服务端|golang|java开发|python开发|后台开发|基础架构|分布式/i, keywords: '后端,服务端,后台,java,go,golang,python,架构,开发' },
    { id: 'frontend', label: '前端开发', re: /前端|vue|react|typescript|javascript|web开发|客户端|flutter/i, keywords: '前端,vue,react,web,javascript,typescript,客户端,全栈' },
    { id: 'qa', label: '测试开发', re: /测试开发|测开|自动化测试|质量保障|\bqa\b/i, keywords: '测试,测开,qa,自动化测试,质量' },
    { id: 'ba', label: '商业分析/战略', re: /商业分析|经营分析|战略|咨询|\bpta\b|行业研究|行研|投行|ibd/i, keywords: '商业分析,经营分析,战略,咨询,pta,行研,投行,商分,经分' },
    { id: 'finance', label: '财务BP', re: /财务bp|商业财务|财务分析|fp&a|会计|审计|财税/i, keywords: '财务,财务bp,会计,审计,税务,fp&a,财税' },
    { id: 'ops', label: '运营/市场', re: /运营|新媒体|内容策划|市场策划|品牌|跨境电商|出海|供应链/i, keywords: '运营,内容,新媒体,市场,品牌,跨境,出海,供应链,电商' },
    { id: 'hardware', label: '硬件/嵌入式', re: /硬件|嵌入式|芯片|\bic\b|fpga|pcb|单片机|固件|驱动/i, keywords: '硬件,嵌入式,芯片,ic,fpga,pcb,固件,驱动,机电' }
  ];

  function inferRole(fileName, extractedText = '') {
    const fn = String(fileName || '');
    const hitByName = ROLE_RULES.find((r) => r.re.test(fn));
    if (hitByName) return hitByName;
    if (extractedText) {
      let best = null;
      let bestScore = 0;
      const head = extractedText.slice(0, 1500);
      for (const r of ROLE_RULES) {
        const g = new RegExp(r.re.source, 'gi');
        const m = head.match(g);
        const score = m ? m.length : 0;
        if (score > bestScore) {
          bestScore = score;
          best = r;
        }
      }
      if (best && bestScore >= 2) return best;
    }
    return null;
  }

  const box = document.createElement('section');
  box.className = 'resume-image-tip';
  box.style.cssText =
    'grid-column:1/-1;flex:1 0 100%;box-sizing:border-box;padding:10px 12px;margin:6px 0;background:#edf5ff;border:1px solid #cfe3fc;color:#1d3958;border-radius:12px;font:13px/1.5 system-ui;display:grid;gap:7px';
  box.innerHTML =
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">' +
    '<label style="display:inline-flex;align-items:center;gap:6px;font-weight:700;cursor:pointer;margin:0"><input type="checkbox" id="biImgEnable" style="width:auto;margin:0"> 🖼️ BOSS 立即沟通自动发图片简历</label>' +
    '<span id="biImgBadge" style="font-size:12px;font-weight:600;padding:1px 8px;border-radius:99px;background:#dceafb;color:#35567c">未开启</span>' +
    '</div>' +
    '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
    '<button type="button" id="biImgPick" style="padding:5px 11px;border-radius:8px;border:1px solid #9dc4f4;background:#fff;color:#0a58ca;cursor:pointer;font-size:12px;font-weight:600">上传简历 (支持多选 PDF/图片)</button>' +
    '<button type="button" id="biImgClear" style="padding:5px 9px;border-radius:8px;border:1px solid #d4dfea;background:#fff;color:#5b6b7d;cursor:pointer;font-size:12px" hidden>清空</button>' +
    '<label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;color:#335070;cursor:pointer;margin:0"><input type="checkbox" id="biImgHighOnly" checked style="width:auto;margin:0"> 仅 ≥80 分高匹配发送（防风控）</label>' +
    '<input type="file" id="biImgFile" accept=".pdf,application/pdf,image/png,image/jpeg,image/webp" multiple hidden>' +
    '</div>' +
    '<input type="text" id="biImgGreeting" placeholder="简短招呼语（关闭默认打招呼时自动附带，支持 {岗位} 变量）" style="width:100%;box-sizing:border-box;padding:5px 8px;border:1px solid #bfd7f5;border-radius:8px;background:#fff;color:#1d3958;font-size:12px">' +
    '<small id="biImgStatus" style="color:#3b5675;line-height:1.4;font-size:12px">支持一次多选 PDF 或图片简历：本地自动将 PDF 转为高清图并解析方向关键词，按 BOSS 岗位自动匹配发送。请提前在 BOSS 设置中关闭默认打招呼语。</small>';

  anchor.replaceWith(box);

  const $ = (id) => document.getElementById(id);
  const elEnable = $('biImgEnable');
  const elHighOnly = $('biImgHighOnly');
  const elPick = $('biImgPick');
  const elClear = $('biImgClear');
  const elFile = $('biImgFile');
  const elGreeting = $('biImgGreeting');
  const elStatus = $('biImgStatus');
  const elBadge = $('biImgBadge');

  const DEFAULT_BRIEF = '您好，对贵司该岗位很感兴趣，附上单页简历请您查阅！';
  let state = { enabled: false, highOnly: true, name: '', type: '', dataUrl: '', size: 0, greeting: DEFAULT_BRIEF, profiles: [] };

  function render() {
    elEnable.checked = !!state.enabled;
    elHighOnly.checked = state.highOnly !== false;
    if (document.activeElement !== elGreeting) elGreeting.value = state.greeting || DEFAULT_BRIEF;
    const pCount = Array.isArray(state.profiles) ? state.profiles.length : 0;
    const hasImg = !!state.dataUrl || pCount > 0;
    elClear.hidden = !hasImg;
    elPick.textContent = hasImg ? '追加 / 更换简历 (PDF/图片)' : '上传简历 (支持多选 PDF/图片)';
    if (state.enabled && hasImg) {
      elBadge.textContent = (pCount ? pCount + '套按岗匹配' : '已开启') + (state.highOnly !== false ? ' · ≥80分' : ' · 全部');
      elBadge.style.background = '#d6f5e8';
      elBadge.style.color = '#0b7a53';
    } else if (state.enabled && !hasImg) {
      elBadge.textContent = '待选简历';
      elBadge.style.background = '#fff0d6';
      elBadge.style.color = '#b25e00';
    } else {
      elBadge.textContent = hasImg ? '已存图 · 未开启' : '未开启';
      elBadge.style.background = '#dceafb';
      elBadge.style.color = '#35567c';
    }
    if (hasImg) {
      const kb = Math.max(1, Math.round((state.size || (state.dataUrl || '').length * 0.75) / 1024));
      if (pCount) {
        const names = state.profiles.map((p) => p.label).filter(Boolean).join(' / ');
        elStatus.textContent =
          '已启用 ' + pCount + ' 套按岗位自动匹配简历图（' + names + '），未命中时默认发：' + (state.name || '默认简历') + '。请提前关闭 BOSS 默认打招呼语。';
      } else {
        elStatus.textContent =
          '当前简历图：' + (state.name || '图片简历') + '（约 ' + kb + ' KB · 仅存本机）。可多选 PDF/图片自动按岗位方向匹配。';
      }
    } else {
      elStatus.textContent =
        '支持一次多选 PDF 或图片简历：本地自动将 PDF 转为高清图并解析方向关键词，按 BOSS 岗位自动匹配发送。请提前在 BOSS 设置中关闭默认打招呼语。';
    }
  }

  async function save() {
    await chrome.storage.local.set({ [KEY]: state }).catch((e) => {
      elStatus.textContent = '保存失败（图片总大小可能超限，建议控制在 8 份以内）：' + (e?.message || e);
    });
    render();
  }

  let pdfjsCache = null;
  async function loadPdfJs() {
    if (pdfjsCache) return pdfjsCache;
    const mod = await import(chrome.runtime.getURL('pdf/pdf.min.mjs'));
    mod.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL('pdf/pdf.worker.min.mjs');
    pdfjsCache = mod;
    return mod;
  }

  async function convertPdfFirstPage(file) {
    const pdfjs = await loadPdfJs();
    const buf = await file.arrayBuffer();
    const pdf = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
    const page = await pdf.getPage(1);
    const vp0 = page.getViewport({ scale: 1 });
    const scale = Math.min(2.4, 1400 / Math.max(1, vp0.width));
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;
    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    let text = '';
    try {
      const content = await page.getTextContent();
      text = content.items.map((it) => it.str || '').join(' ');
    } catch {}
    const outName = file.name.replace(/\.pdf$/i, '') + '.jpg';
    return { name: outName, type: 'image/jpeg', dataUrl, size: Math.round(dataUrl.length * 0.75), text };
  }

  async function compressImage(file) {
    const rawUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('读取图片失败'));
      reader.readAsDataURL(file);
    });
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('解析图片失败'));
      i.src = rawUrl;
    });
    const maxW = 1400;
    const scale = img.width > maxW ? maxW / img.width : 1;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const compressed = canvas.toDataURL('image/jpeg', 0.86);
    return { name: file.name, type: 'image/jpeg', dataUrl: compressed, size: Math.round(compressed.length * 0.75), text: '' };
  }

  elEnable.onchange = () => {
    state.enabled = elEnable.checked;
    save();
  };
  elHighOnly.onchange = () => {
    state.highOnly = elHighOnly.checked;
    save();
  };
  elGreeting.oninput = () => {
    state.greeting = elGreeting.value.trim() || DEFAULT_BRIEF;
    save();
  };
  elPick.onclick = () => elFile.click();
  elClear.onclick = () => {
    state = { ...state, enabled: false, name: '', type: '', dataUrl: '', size: 0, profiles: [] };
    elFile.value = '';
    save();
  };
  elFile.onchange = async () => {
    const files = [...(elFile.files || [])].slice(0, 8);
    if (!files.length) return;
    elStatus.textContent = '正在本地解析并转换 ' + files.length + ' 份简历…';
    try {
      const nextProfiles = Array.isArray(state.profiles) ? [...state.profiles] : [];
      let defaultItem = null;
      for (const file of files) {
        const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
        const converted = isPdf ? await convertPdfFirstPage(file) : await compressImage(file);
        const role = inferRole(file.name, converted.text);
        if (role) {
          const entry = {
            id: role.id,
            label: role.label,
            keywords: role.keywords,
            name: converted.name,
            type: converted.type,
            dataUrl: converted.dataUrl,
            size: converted.size,
            greeting: state.greeting || DEFAULT_BRIEF
          };
          const idx = nextProfiles.findIndex((p) => p.id === role.id);
          if (idx >= 0) nextProfiles[idx] = entry;
          else nextProfiles.push(entry);
        }
        if (!defaultItem) defaultItem = converted;
      }
      const trimmed = nextProfiles.slice(0, 8);
      state = {
        ...state,
        enabled: true,
        name: defaultItem?.name || state.name,
        type: defaultItem?.type || state.type,
        dataUrl: defaultItem?.dataUrl || state.dataUrl,
        size: defaultItem?.size || state.size,
        profiles: trimmed
      };
      await save();
    } catch (e) {
      elStatus.textContent = '解析简历失败：' + (e?.message || e);
    } finally {
      elFile.value = '';
    }
  };

  chrome.storage.local.get(KEY).then((d) => {
    if (d[KEY] && typeof d[KEY] === 'object') {
      state = { ...state, ...d[KEY] };
    }
    render();
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[KEY]?.newValue && typeof changes[KEY].newValue === 'object') {
      state = { ...state, ...changes[KEY].newValue };
      render();
    }
  });
})();
