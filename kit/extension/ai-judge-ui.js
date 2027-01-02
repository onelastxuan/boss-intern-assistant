(() => {
  const anchor = document.querySelector('#webOptions');
  if (!anchor || document.getElementById('biAiJudgeBox')) return;
  const KEY = 'biAiJudge';
  const PRESETS = {
    deepseek: { label: 'DeepSeek', apiRoot: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
    siliconflow: { label: '硅基流动', apiRoot: 'https://api.siliconflow.cn/v1', model: 'Qwen/Qwen2.5-7B-Instruct' },
    openai: { label: 'OpenAI', apiRoot: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
    ollama: { label: '本地 Ollama', apiRoot: 'http://127.0.0.1:11434/v1', model: 'qwen2.5:7b' }
  };

  const box = document.createElement('details');
  box.id = 'biAiJudgeBox';
  box.style.cssText = 'box-sizing:border-box;width:100%;margin:6px 0;padding:8px 11px;background:#f8fafc;border:1px solid #dbe4f0;border-radius:12px;font:12.5px/1.5 system-ui;color:#1e293b';
  box.innerHTML =
    '<summary style="cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:8px;font-weight:600">' +
      '<span>🤖 L3 AI 语义精排（可选 · 自带 API）</span>' +
      '<span id="biAiBadge" style="font-size:11px;font-weight:600;padding:1px 7px;border-radius:999px;background:#e2e8f0;color:#475569">纯本地 L1+L2</span>' +
    '</summary>' +
    '<div style="margin-top:8px;display:grid;gap:7px">' +
      '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-weight:600"><input type="checkbox" id="biAiEnabled" style="width:auto">启用 L3 AI 语义裁判（未填 Key 自动零开销退回本地正则）</label>' +
      '<label style="display:grid;gap:3px"><span>裁判模式</span><select id="biAiMode" style="width:100%;padding:5px 8px;border:1px solid #cbd5e1;border-radius:8px;background:#fff">' +
        '<option value="grey">灰区捞好岗（仅 L2 35–59 分触发，最省 Token）</option>' +
        '<option value="full">全量精排（捞隐性好岗 + 拦截挂羊头卖狗肉打杂岗）</option>' +
      '</select></label>' +
      '<div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center"><span style="color:#64748b">快捷填充：</span>' +
        Object.entries(PRESETS).map(([k, v]) => '<button type="button" class="bi-ai-preset" data-preset="' + k + '" style="width:auto;padding:2px 8px;font-size:11px;border:1px solid #cbd5e1;border-radius:999px;background:#fff;color:#0f172a;cursor:pointer">' + v.label + '</button>').join('') +
      '</div>' +
      '<label style="display:grid;gap:3px"><span>API Base URL（OpenAI 兼容）</span><input type="text" id="biAiRoot" placeholder="https://api.deepseek.com/v1" style="width:100%;box-sizing:border-box;padding:5px 8px;border:1px solid #cbd5e1;border-radius:8px"></label>' +
      '<label style="display:grid;gap:3px"><span>Model 名称</span><input type="text" id="biAiModel" placeholder="deepseek-chat" style="width:100%;box-sizing:border-box;padding:5px 8px;border:1px solid #cbd5e1;border-radius:8px"></label>' +
      '<label style="display:grid;gap:3px"><span>API Key（仅存本机，不上传任何第三方）</span><input type="password" id="biAiKey" placeholder="sk-..." autocomplete="off" style="width:100%;box-sizing:border-box;padding:5px 8px;border:1px solid #cbd5e1;border-radius:8px"></label>' +
      '<div style="display:flex;gap:8px;align-items:center">' +
        '<button type="button" id="biAiSave" style="width:auto;padding:5px 12px;border:0;border-radius:8px;background:#0f62fe;color:#fff;font-weight:600;cursor:pointer">保存配置</button>' +
        '<button type="button" id="biAiTest" style="width:auto;padding:5px 12px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-weight:600;cursor:pointer">⚡ 测试连通性</button>' +
      '</div>' +
      '<small id="biAiStatus" role="status" style="color:#475569;min-height:16px">不填 Key 时默认使用纯本地 L1 硬红线 + L2 动态人岗初筛。</small>' +
    '</div>';
  anchor.after(box);

  const $ = (id) => document.getElementById(id);
  const elEn = $('biAiEnabled'), elMode = $('biAiMode'), elRoot = $('biAiRoot'), elModel = $('biAiModel'), elKey = $('biAiKey');
  const elBadge = $('biAiBadge'), elStatus = $('biAiStatus'), elSave = $('biAiSave'), elTest = $('biAiTest');

  const updateBadge = (cfg) => {
    const active = Boolean(cfg?.enabled && cfg?.apiRoot && cfg?.model && (cfg?.apiKey || /^http:\/\/(?:127\.0\.0\.1|localhost)/i.test(cfg.apiRoot)));
    if (active) {
      elBadge.textContent = cfg.mode === 'full' ? 'L3 全量精排' : 'L3 灰区捞岗';
      elBadge.style.background = '#dcfce7';
      elBadge.style.color = '#166534';
    } else {
      elBadge.textContent = '纯本地 L1+L2';
      elBadge.style.background = '#e2e8f0';
      elBadge.style.color = '#475569';
    }
  };

  const readForm = () => ({
    enabled: Boolean(elEn.checked),
    mode: elMode.value === 'full' ? 'full' : 'grey',
    apiRoot: elRoot.value.trim().replace(/\/+$/, ''),
    model: elModel.value.trim(),
    apiKey: elKey.value.trim()
  });

  const save = async (msg = '已保存到本机。') => {
    const cfg = readForm();
    await chrome.storage.local.set({ [KEY]: cfg });
    updateBadge(cfg);
    elStatus.textContent = msg;
    return cfg;
  };

  for (const btn of box.querySelectorAll('.bi-ai-preset')) {
    btn.onclick = () => {
      const p = PRESETS[btn.dataset.preset];
      if (!p) return;
      elEn.checked = true;
      elRoot.value = p.apiRoot;
      elModel.value = p.model;
      elStatus.textContent = '已填入 ' + p.label + ' 模板，请填写 API Key 后点保存或测试。';
    };
  }

  elSave.onclick = () => save('已保存到本机（仅存 chrome.storage.local）。');
  elEn.onchange = () => save(elEn.checked ? '已启用 L3 语义裁判。' : '已关闭 L3，使用纯本地 L1+L2。');
  elMode.onchange = () => save('已切换 L3 模式为：' + (elMode.value === 'full' ? '全量精排' : '灰区捞好岗'));

  elTest.onclick = async () => {
    const cfg = await save('正在测试 L3 AI 接口连通性…');
    if (!cfg.apiRoot || !cfg.model) {
      elStatus.textContent = '❌ 请先填写 API Base URL 和 Model。';
      return;
    }
    elTest.disabled = true;
    const t0 = Date.now();
    try {
      const res = await chrome.runtime.sendMessage({
        type: 'BI_AI_JUDGE_JOB',
        title: 'AI产品经理实习生',
        company: '测试科技',
        query: 'AI产品',
        resumeTerms: ['产品设计', 'Python', 'SQL'],
        jd: '参与大模型对话产品需求调研、PRD撰写、原型设计与数据复盘。'
      });
      const ms = Date.now() - t0;
      if (res && !res.skipped) {
        elStatus.textContent = '✅ 连通成功（' + ms + 'ms）· 判定=' + (res.pass ? '通过' : '拦截') + ' · ' + (res.tag || 'OK') + ' · ' + (res.reason || '');
      } else {
        elStatus.textContent = '⚠️ 接口未返回有效 JSON（' + ms + 'ms）' + (res?.reason ? '：' + res.reason : '，请检查 Base URL / Key / Model。');
      }
    } catch (e) {
      elStatus.textContent = '❌ 测试失败：' + (e?.message || e);
    } finally {
      elTest.disabled = false;
    }
  };

  const applyCfg = (cfg) => {
    if (!cfg || typeof cfg !== 'object') return;
    elEn.checked = cfg.enabled === true;
    elMode.value = cfg.mode === 'full' ? 'full' : 'grey';
    elRoot.value = cfg.apiRoot || '';
    elModel.value = cfg.model || '';
    elKey.value = cfg.apiKey || '';
    updateBadge(cfg);
  };
  chrome.storage.local.get(KEY).then((d) => applyCfg(d?.[KEY])).catch(() => {});
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[KEY]?.newValue) applyCfg(changes[KEY].newValue);
  });
})();
