// オンライン機能モジュール（GA4 アクセス解析 ＆ GoogleスプレッドシートGAS 歴代室長番付）
// ※ 未設定（空文字）のままでもエラーゼロでローカル番付へ自動フォールバックします。
window.LabOnline = (() => {
  // =========================================================================
  // ★ 公開設定：ここにご自身の ID / URL を貼り付けて push すると即稼働します
  //   詳しい手順は docs/ONLINE_SETUP.md を参照してください。
  // =========================================================================
  const ONLINE_CONFIG = {
    // Google Analytics 4 の測定 ID（例: 'G-XXXXXXXXXX'）
    GA4_MEASUREMENT_ID: 'G-8C94B2601L',
    // Google Apps Script（ウェブアプリ）の公開 URL（例: 'https://script.google.com/macros/s/xxxx/exec'）
    RANKING_API_URL: 'https://script.google.com/macros/s/AKfycbyA2mhvlvNnuC7JCrWFlC4Z8nHBe3M2VQS6oHtts9nuR-8jna_xDuUfGND8PewFndvs/exec',
    // 公開URL（Xシェア文言などに使用）
    GAME_URL: 'https://mor826.github.io/lab-scale/'
  };

  const STORAGE_NAME_KEY = 'lab_scale_player_name_v1';
  const STORAGE_CLIENT_KEY = 'lab_scale_client_id_v1';
  const STORAGE_LOCAL_RANK_KEY = 'lab_scale_local_rank_v1';
  let analyticsInitialized = false;

  function isWebOrigin() {
    return typeof location !== 'undefined' && (location.protocol === 'http:' || location.protocol === 'https:');
  }

  function getClientId() {
    try {
      let cid = localStorage.getItem(STORAGE_CLIENT_KEY);
      if (!cid) {
        cid = 'ls_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
        localStorage.setItem(STORAGE_CLIENT_KEY, cid);
      }
      return cid;
    } catch (e) {
      return 'ls_anon';
    }
  }

  function getSavedPlayerName() {
    try { return localStorage.getItem(STORAGE_NAME_KEY) || ''; } catch (e) { return ''; }
  }

  function savePlayerName(name) {
    try { localStorage.setItem(STORAGE_NAME_KEY, String(name || '').trim().slice(0, 14)); } catch (e) {}
  }

  // --- 1. Google Analytics 4（GA4） ---
  function isAnalyticsEnabled() {
    return isWebOrigin() && /^G-[A-Z0-9]+$/i.test(ONLINE_CONFIG.GA4_MEASUREMENT_ID.trim());
  }

  function initAnalytics() {
    if (analyticsInitialized || !isAnalyticsEnabled()) return;
    analyticsInitialized = true;
    const id = ONLINE_CONFIG.GA4_MEASUREMENT_ID.trim();
    try {
      window.dataLayer = window.dataLayer || [];
      window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', id, { anonymize_ip: true });
      const s = document.createElement('script');
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
      document.head.appendChild(s);
    } catch (e) {}
  }

  function trackEvent(eventName, params = {}) {
    if (!analyticsInitialized || typeof window.gtag !== 'function') return;
    try { window.gtag('event', eventName, params); } catch (e) {}
  }

  // --- 2. 歴代室長番付（GASオンライン ＋ ローカルフォールバック） ---
  function isRankingEnabled() {
    return /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/i.test(ONLINE_CONFIG.RANKING_API_URL.trim());
  }

  function loadLocalRanking() {
    try {
      const raw = localStorage.getItem(STORAGE_LOCAL_RANK_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveLocalRanking(entry) {
    const list = loadLocalRanking();
    list.push(entry);
    list.sort((a, b) => (b.score || 0) - (a.score || 0));
    try { localStorage.setItem(STORAGE_LOCAL_RANK_KEY, JSON.stringify(list.slice(0, 20))); } catch (e) {}
  }

  async function fetchRanking(limit = 20) {
    if (!isRankingEnabled()) {
      return { ok: true, mode: 'local', items: loadLocalRanking().slice(0, limit) };
    }
    const base = ONLINE_CONFIG.RANKING_API_URL.trim();
    const sep = base.includes('?') ? '&' : '?';
    const url = `${base}${sep}action=list&limit=${encodeURIComponent(limit)}&cid=${encodeURIComponent(getClientId())}&_t=${Date.now()}`;
    try {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 9000) : null;
      const res = await fetch(url, { method: 'GET', mode: 'cors', cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
        .finally(() => { if (timer) clearTimeout(timer); });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return { ok: true, mode: 'online', items: (data && Array.isArray(data.items)) ? data.items : [] };
    } catch (e) {
      return { ok: true, mode: 'local', items: loadLocalRanking().slice(0, limit) };
    }
  }

  async function submitScore(payload) {
    const name = String(payload.playerName || '名無しの室長').trim().slice(0, 14);
    savePlayerName(name);
    const entry = {
      name,
      score: Math.round(Number(payload.score) || 0),
      profit: Number(payload.profit || 0).toFixed(1),
      ending: String(payload.endingTitle || '').slice(0, 24),
      difficulty: payload.difficulty === 'hard' ? 'HARD' : 'NORMAL',
      kpiDone: Number(payload.kpiDone || 0),
      cid: getClientId(),
      date: new Date().toISOString().slice(0, 10)
    };
    saveLocalRanking(entry);
    trackEvent('ranking_submit', { score: entry.score, difficulty: entry.difficulty, ending: entry.ending });

    if (!isRankingEnabled()) {
      return { ok: true, mode: 'local' };
    }
    try {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 9000) : null;
      const res = await fetch(ONLINE_CONFIG.RANKING_API_URL.trim(), {
        method: 'POST',
        mode: 'cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({ action: 'submit' }, entry)),
        signal: ctrl ? ctrl.signal : undefined
      }).finally(() => { if (timer) clearTimeout(timer); });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return { ok: true, mode: 'online' };
    } catch (e) {
      return { ok: false, mode: 'local' };
    }
  }

  return {
    ONLINE_CONFIG,
    initAnalytics,
    trackEvent,
    isRankingEnabled,
    getSavedPlayerName,
    fetchRanking,
    submitScore
  };
})();
