;(() => {
  if (window.parent !== window) return;
  const anchor = document.getElementById("channelPicker");
  if (!anchor) return;

  const SITES = [
    {
      key: "boss",
      name: "BOSS",
      match: "https://www.zhipin.com/*",
      loginUrl: "https://www.zhipin.com/web/geek/job",
      probe: async () => {
        const res = await fetch("https://www.zhipin.com/wapi/zpgeek/user/info.json", {
          credentials: "include",
          cache: "no-store",
        });
        if (!res.ok) return null;
        const j = await res.json().catch(() => null);
        if (!j) return null;
        if (j.code === 0 && (j.zpData?.userId || j.zpData?.name || j.zpData?.encryptUserId)) return "ok";
        return "guest";
      },
      detect: () => {
        const t = (document.body?.innerText || "").slice(0, 1500);
        if (document.querySelector(".nav-figure, .user-nav, [ka='header-username'], a[href*='/web/geek/chat']")) return "ok";
        if (/请先登录|扫码登录|登录\/注册|立即登录/.test(t)) return "guest";
        return "unknown";
      },
    },
    {
      key: "nc",
      name: "牛客",
      match: "https://www.nowcoder.com/*",
      loginUrl: "https://www.nowcoder.com/jobs/intern/center",
      probe: async () => {
        const res = await fetch("https://www.nowcoder.com/jobs/intern/center", {
          credentials: "include",
          cache: "no-store",
        });
        if (!res.ok) return null;
        const html = await res.text();
        if (/"isLogin"\s*:\s*true/i.test(html) || /"uid"\s*:\s*[1-9]\d*/.test(html) || /"userId"\s*:\s*[1-9]\d*/.test(html)) return "ok";
        if (/"isLogin"\s*:\s*false/i.test(html) || /登录\/注册/.test(html)) return "guest";
        return null;
      },
      detect: () => {
        const t = (document.body?.innerText || "").slice(0, 1500);
        if (document.querySelector(".head-user-avatar, [class*='user-avatar'], [class*='avatar'], a[href*='/users/']")) return "ok";
        if (/登录\/注册|请先登录|扫码登录/.test(t)) return "guest";
        return "unknown";
      },
    },
    {
      key: "sx",
      name: "实习僧",
      match: "https://www.shixiseng.com/*",
      loginUrl: "https://www.shixiseng.com/interns",
      probe: async () => {
        const okPerm = await chrome.permissions.contains({ origins: ["https://www.shixiseng.com/*"] }).catch(() => false);
        if (!okPerm) return null;
        const res = await fetch("https://www.shixiseng.com/interns", {
          credentials: "include",
          cache: "no-store",
        });
        if (!res.ok) return null;
        const html = await res.text();
        if (/\/delivery|\/resume|user-info|退出登录|个人中心/.test(html) && !/登录\s*\/\s*注册/.test(html.slice(0, 12000))) return "ok";
        if (/登录\s*\/\s*注册|扫码登录|立即登录/.test(html.slice(0, 20000))) return "guest";
        return null;
      },
      detect: () => {
        const t = (document.body?.innerText || "").slice(0, 1500);
        if (document.querySelector(".user-info, .user-name, a[href*='/resume'], a[href*='/delivery']")) return "ok";
        if (/登录\s*\/\s*注册|请先登录|扫码登录/.test(t)) return "guest";
        return "unknown";
      },
    },
  ];

  const bar = document.createElement("div");
  bar.id = "biLoginBar";
  bar.style.cssText =
    "margin:8px 0 6px;padding:8px 10px;border:1px solid #dde6f0;border-radius:10px;background:#f7fafe;font:12px/1.4 system-ui;color:#33475e";
  bar.innerHTML =
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px">' +
    '<span style="display:flex;align-items:center;gap:6px;min-width:0"><strong style="font-size:12px;color:#1d3557;white-space:nowrap">三站登录态</strong><small id="biLoginStamp" style="color:#64748b;font-size:11px;white-space:nowrap"></small></span>' +
    '<span style="display:flex;gap:6px;flex-shrink:0">' +
    '<button type="button" id="biLoginRefresh" style="border:1px solid #c9d8ea;background:#fff;color:#184e77;border-radius:6px;padding:3px 8px;font-size:11px;cursor:pointer;white-space:nowrap">↻ 检测</button>' +
    '<button type="button" id="biLoginOpenAll" style="border:0;background:#0b6bcb;color:#fff;border-radius:6px;padding:3px 8px;font-size:11px;cursor:pointer;white-space:nowrap">打开未登录</button>' +
    "</span></div>" +
    '<div id="biLoginChips" style="display:flex;flex-wrap:wrap;gap:6px"></div>';
  anchor.after(bar);

  const chipsBox = bar.querySelector("#biLoginChips");
  const stampEl = bar.querySelector("#biLoginStamp");
  const stateMap = new Map();

  function renderChips() {
    chipsBox.replaceChildren();
    for (const s of SITES) {
      const st = stateMap.get(s.key) || "checking";
      const cfg =
        st === "ok"
          ? { text: `${s.name} · 已登录`, bg: "#e8f8ef", fg: "#116b3b", bd: "#a8e6c1" }
          : st === "guest"
            ? { text: `${s.name} · 未登录 ↗`, bg: "#fff1f0", fg: "#b42318", bd: "#f7b4ae" }
            : st === "checking"
              ? { text: `${s.name} · 检测中…`, bg: "#f1f5f9", fg: "#64748b", bd: "#cbd5e1" }
              : { text: `${s.name} · 点此核对 ↗`, bg: "#f1f5f9", fg: "#475569", bd: "#cbd5e1" };
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = cfg.text;
      btn.title = `点击打开 ${s.name} 官方页面`;
      btn.style.cssText = `border:1px solid ${cfg.bd};background:${cfg.bg};color:${cfg.fg};border-radius:999px;padding:3px 10px;font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap`;
      btn.onclick = () => chrome.tabs.create({ url: s.loginUrl, active: true });
      chipsBox.append(btn);
    }
  }

  async function checkOne(site) {
    // 1) 优先查已打开标签页的真实 DOM
    try {
      const tabs = await chrome.tabs.query({ url: site.match });
      const alive = tabs.find((t) => t.id != null && !t.discarded);
      if (alive) {
        const res = await chrome.scripting.executeScript({ target: { tabId: alive.id }, func: site.detect }).catch(() => null);
        const domState = res?.[0]?.result;
        if (domState === "ok" || domState === "guest") return domState;
      }
    } catch {}
    // 2) 未打开标签页或 DOM 未识别时，静默带 Cookie 探测
    try {
      const probed = await Promise.race([
        site.probe(),
        new Promise((r) => setTimeout(() => r(null), 4500)),
      ]);
      if (probed === "ok" || probed === "guest") return probed;
    } catch {}
    return "unknown";
  }

  async function runCheck() {
    const refreshBtn = bar.querySelector("#biLoginRefresh");
    const openBtn = bar.querySelector("#biLoginOpenAll");
    if (refreshBtn) {
      refreshBtn.disabled = true;
      refreshBtn.textContent = "检测中…";
    }
    for (const s of SITES) stateMap.set(s.key, "checking");
    renderChips();
    await Promise.all(
      SITES.map(async (s) => {
        stateMap.set(s.key, await checkOne(s));
      })
    );
    renderChips();
    const now = new Date();
    const hhmmss = [now.getHours(), now.getMinutes(), now.getSeconds()].map((n) => String(n).padStart(2, "0")).join(":");
    if (stampEl) stampEl.textContent = `已检测 ${hhmmss}`;
    if (openBtn) {
      const unlogged = SITES.filter((s) => stateMap.get(s.key) !== "ok").length;
      openBtn.textContent = unlogged ? `打开未登录 (${unlogged})` : "三站均已登录";
    }
    if (refreshBtn) {
      refreshBtn.disabled = false;
      refreshBtn.textContent = "↻ 检测";
    }
  }

  bar.querySelector("#biLoginRefresh").onclick = runCheck;
  bar.querySelector("#biLoginOpenAll").onclick = () => {
    const toOpen = SITES.filter((s) => stateMap.get(s.key) !== "ok");
    if (!toOpen.length) return;
    toOpen.forEach((s, i) => chrome.tabs.create({ url: s.loginUrl, active: i === 0 }));
  };

  renderChips();
  runCheck();
})();
