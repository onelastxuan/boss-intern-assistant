'use strict';
/**
 * MV3-Compliant Data-Only Remote Config Sync (Code vs. Data Decoupling)
 * Three-tier fallback chain:
 *   1) chrome.storage.local validated cache
 *   2) Bundled default JSON (src/shared/remote-config.json)
 *   3) Background chrome.alarms + ETag silent refresh
 * Strictly validates schemaVersion & field types; corrupt/malformed JSON is rejected & rolled back.
 * ZERO remote JS execution (no eval, no new Function, no remote scripts).
 */
const RemoteConfigSync = (() => {
  const CACHE_KEY = 'biRemoteConfigCache';
  const ETAG_KEY = 'biRemoteConfigEtag';
  const META_KEY = 'biRemoteConfigMeta';
  const EXPECTED_SCHEMA = 1;

  function isPlainObject(v) {
    return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
  }

  function validateRemoteConfig(obj) {
    if (!isPlainObject(obj)) return { ok: false, reason: 'root is not object' };
    if (obj.schemaVersion !== EXPECTED_SCHEMA) return { ok: false, reason: 'unsupported schemaVersion: ' + obj.schemaVersion };
    if (!Array.isArray(obj.rotationPool) || obj.rotationPool.length < 6 || obj.rotationPool.length > 40) {
      return { ok: false, reason: 'invalid rotationPool length' };
    }
    if (!obj.rotationPool.every((s) => typeof s === 'string' && s.trim().length >= 1 && s.length <= 24)) {
      return { ok: false, reason: 'invalid rotationPool item' };
    }
    if (!Array.isArray(obj.presets) || obj.presets.length < 10 || obj.presets.length > 80) {
      return { ok: false, reason: 'invalid presets length' };
    }
    if (!obj.presets.every((p) => Array.isArray(p) && p.length === 3 && p.every((s) => typeof s === 'string' && s.trim().length > 0))) {
      return { ok: false, reason: 'invalid preset tuple' };
    }
    const m = obj.rankerModel;
    if (!isPlainObject(m) || !Number.isFinite(m.bias) || !Number.isFinite(m.threshold) || m.threshold < 0.1 || m.threshold > 0.95) {
      return { ok: false, reason: 'invalid rankerModel header' };
    }
    if (!isPlainObject(m.idf) || !isPlainObject(m.w)) return { ok: false, reason: 'invalid rankerModel maps' };
    const wKeys = Object.keys(m.w);
    if (wKeys.length < 20 || wKeys.length > 3000) return { ok: false, reason: 'invalid rankerModel feature count' };
    for (const k of wKeys) {
      if (!Number.isFinite(m.w[k]) || !Number.isFinite(m.idf[k])) return { ok: false, reason: 'non-finite weight for ' + k };
    }
    if (!isPlainObject(obj.selectors)) return { ok: false, reason: 'invalid selectors' };
    for (const [k, v] of Object.entries(obj.selectors)) {
      if (typeof k !== 'string' || typeof v !== 'string' || v.length > 200) return { ok: false, reason: 'invalid selector ' + k };
    }
    return { ok: true };
  }

  async function loadBundledDefault() {
    if (typeof chrome !== 'undefined' && chrome.runtime?.getURL) {
      const res = await fetch(chrome.runtime.getURL('src/shared/remote-config.json'));
      const data = await res.json();
      const v = validateRemoteConfig(data);
      if (v.ok) return data;
    }
    return null;
  }

  async function loadConfig() {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage?.local) {
        const stored = await chrome.storage.local.get(CACHE_KEY);
        if (stored?.[CACHE_KEY]) {
          const v = validateRemoteConfig(stored[CACHE_KEY]);
          if (v.ok) {
            applyConfig(stored[CACHE_KEY]);
            return { source: 'cache', config: stored[CACHE_KEY] };
          }
          // Corrupt cache detected -> purge and roll back to bundled default
          await chrome.storage.local.remove(CACHE_KEY).catch(() => {});
        }
      }
    } catch {}
    const bundled = await loadBundledDefault().catch(() => null);
    if (bundled) {
      applyConfig(bundled);
      return { source: 'bundled', config: bundled };
    }
    return { source: 'none', config: null };
  }

  function applyConfig(cfg) {
    if (!cfg) return;
    if (typeof globalThis !== 'undefined') globalThis.BI_REMOTE_CONFIG = cfg;
    if (typeof RankerEngine !== 'undefined' && cfg.rankerModel) {
      RankerEngine.setModel(cfg.rankerModel);
    }
  }

  /**
   * Fetch remote JSON with ETag (If-None-Match).
   * On network error, malformed JSON, or schema violation -> discard & roll back to previous valid config.
   */
  async function syncRemoteConfig(endpointUrl) {
    const url = String(endpointUrl || '').trim();
    if (!url || !/^https?:\/\//i.test(url)) return { ok: false, skipped: true, reason: 'no endpoint' };
    const prev = await loadConfig();
    try {
      const stored = (typeof chrome !== 'undefined' && chrome.storage?.local)
        ? await chrome.storage.local.get(ETAG_KEY).catch(() => ({}))
        : {};
      const headers = { Accept: 'application/json' };
      if (stored?.[ETAG_KEY]) headers['If-None-Match'] = stored[ETAG_KEY];

      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6000);
      let res;
      try {
        res = await fetch(url, { headers, signal: ctrl.signal, cache: 'no-store' });
      } finally {
        clearTimeout(timer);
      }

      if (res.status === 304) {
        return { ok: true, status: 304, unchanged: true, source: prev.source };
      }
      if (!res.ok) {
        return { ok: false, rolledBack: true, reason: 'HTTP ' + res.status, activeSource: prev.source };
      }

      let parsed;
      try {
        parsed = await res.json();
      } catch {
        return { ok: false, rolledBack: true, reason: 'malformed JSON', activeSource: prev.source };
      }

      const check = validateRemoteConfig(parsed);
      if (!check.ok) {
        return { ok: false, rolledBack: true, reason: 'schema invalid: ' + check.reason, activeSource: prev.source };
      }

      const etag = res.headers.get('etag') || '';
      if (typeof chrome !== 'undefined' && chrome.storage?.local) {
        await chrome.storage.local.set({
          [CACHE_KEY]: parsed,
          [ETAG_KEY]: etag,
          [META_KEY]: { updatedAt: Date.now(), version: parsed.version || 'remote', schemaVersion: parsed.schemaVersion }
        });
      }
      applyConfig(parsed);
      return { ok: true, status: 200, updated: true, version: parsed.version || 'remote', etag };
    } catch (e) {
      return { ok: false, rolledBack: true, reason: String(e?.message || e).slice(0, 80), activeSource: prev.source };
    }
  }

  return { EXPECTED_SCHEMA, validateRemoteConfig, loadBundledDefault, loadConfig, applyConfig, syncRemoteConfig };
})();
if (typeof module !== 'undefined') module.exports = RemoteConfigSync;
