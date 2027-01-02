;(() => {
  if (window.parent !== window) return;
  const KEY = 'biBossResumeImg';
  const anchor = document.querySelector('.resume-image-tip');
  if (!anchor) return;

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
    '<button type="button" id="biImgPick" style="padding:5px 11px;border-radius:8px;border:1px solid #9dc4f4;background:#fff;color:#0a58ca;cursor:pointer;font-size:12px;font-weight:600">上传 / 更换图片简历</button>' +
    '<button type="button" id="biImgClear" style="padding:5px 9px;border-radius:8px;border:1px solid #d4dfea;background:#fff;color:#5b6b7d;cursor:pointer;font-size:12px" hidden>清空</button>' +
    '<label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;color:#335070;cursor:pointer;margin:0"><input type="checkbox" id="biImgHighOnly" checked style="width:auto;margin:0"> 仅 ≥80 分高匹配发送（防风控）</label>' +
    '<input type="file" id="biImgFile" accept="image/png,image/jpeg,image/webp" hidden>' +
    '</div>' +
    '<input type="text" id="biImgGreeting" placeholder="简短招呼语（关闭默认打招呼时自动附带）" style="width:100%;box-sizing:border-box;padding:5px 8px;border:1px solid #bfd7f5;border-radius:8px;background:#fff;color:#1d3958;font-size:12px">' +
    '<small id="biImgStatus" style="color:#3b5675;line-height:1.4;font-size:12px">请提前在 BOSS 设置中关闭默认打招呼语；开启后立即沟通将带简短招呼语并发送图片简历（建议隐藏手机号/微信/二维码）。</small>';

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
  let state = { enabled: false, highOnly: true, name: '', type: '', dataUrl: '', size: 0, greeting: DEFAULT_BRIEF };

  function render() {
    elEnable.checked = !!state.enabled;
    elHighOnly.checked = state.highOnly !== false;
    if (document.activeElement !== elGreeting) elGreeting.value = state.greeting || DEFAULT_BRIEF;
    const hasImg = !!state.dataUrl || (Array.isArray(state.profiles) && state.profiles.length > 0);
    const pCount = Array.isArray(state.profiles) ? state.profiles.length : 0;
    elClear.hidden = !hasImg;
    elPick.textContent = hasImg ? '更换默认图片简历' : '选择图片简历 (PNG/JPG)';
    if (state.enabled && hasImg) {
      elBadge.textContent = (pCount ? pCount + '套按岗匹配' : '已开启') + (state.highOnly !== false ? ' · ≥80分' : ' · 全部');
      elBadge.style.background = '#d6f5e8';
      elBadge.style.color = '#0b7a53';
    } else if (state.enabled && !hasImg) {
      elBadge.textContent = '待选图片';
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
          '当前简历图：' + (state.name || '图片简历') + '（约 ' + kb + ' KB · 仅存本机）。请提前在 BOSS 设置中关闭默认打招呼语，插件将带简短文字与图片一起发送。';
      }
    } else {
      elStatus.textContent =
        '请提前在 BOSS 设置中关闭默认打招呼语；开启后立即沟通将带简短招呼语并发送图片简历（建议隐藏手机号/微信/二维码）。';
    }
  }

  async function save() {
    await chrome.storage.local.set({ [KEY]: state }).catch((e) => {
      elStatus.textContent = '保存失败：' + (e?.message || e);
    });
    render();
  }

  async function compressIfNeeded(file) {
    const rawUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('读取图片失败'));
      reader.readAsDataURL(file);
    });
    if (file.size <= 1800 * 1024) {
      return { dataUrl: rawUrl, type: file.type || 'image/png', size: file.size };
    }
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('解析图片失败'));
      i.src = rawUrl;
    });
    const maxW = 1600;
    const scale = img.width > maxW ? maxW / img.width : 1;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const compressed = canvas.toDataURL('image/jpeg', 0.88);
    return { dataUrl: compressed, type: 'image/jpeg', size: Math.round(compressed.length * 0.75) };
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
    state = { ...state, enabled: false, name: '', type: '', dataUrl: '', size: 0 };
    elFile.value = '';
    save();
  };
  elFile.onchange = async () => {
    const file = elFile.files?.[0];
    if (!file) return;
    elStatus.textContent = '正在处理图片…';
    try {
      const res = await compressIfNeeded(file);
      state = {
        ...state,
        enabled: true,
        name: file.name,
        type: res.type,
        dataUrl: res.dataUrl,
        size: res.size
      };
      await save();
    } catch (e) {
      elStatus.textContent = '载入图片失败：' + (e?.message || e);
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
