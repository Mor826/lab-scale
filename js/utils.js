// G2 個人スタジオ共通ミニ基盤（XSS防御・WeakMap差分DOM更新・HiDPI Canvas・動的スクリプトロード）
window.LabUtils = {
  _htmlCache: new WeakMap(),
  _loadedScripts: new Set(),

  // HTMLエスケープ（CIC由来：付箋メモやユーザー入力のXSS完全防御）
  escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  // 差分がある時だけ innerHTML を更新（大政稟議由来：クリック不発＆スクロール飛び防止）
  setHtmlIfChanged(el, html) {
    if (!el) return false;
    if (this._htmlCache.get(el) === html) return false;
    el.innerHTML = html;
    this._htmlCache.set(el, html);
    return true;
  },

  // HiDPI Canvas セットアップ（CIC由来：スマホ・Retina環境での滲み防止）
  setupHiDPICanvas(canvas, fallbackW = 360, fixedH = 140) {
    if (!canvas) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rawParentW = canvas.parentElement ? canvas.parentElement.clientWidth : 0;
    const parentW = rawParentW > 40 ? Math.floor(rawParentW - 16) : fallbackW;
    const cssW = Math.max(260, parentW);
    const cssH = fixedH;

    const targetW = Math.floor(cssW * dpr);
    const targetH = Math.floor(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w: cssW, h: cssH };
  },

  // スクリプトの動的ロード（TD由来：特典アーカイブ等を開く瞬間だけ読み込み）
  loadScriptOnce(src) {
    if (this._loadedScripts.has(src)) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => { this._loadedScripts.add(src); resolve(); };
      s.onerror = () => reject(new Error(`スクリプト読み込み失敗: ${src}`));
      document.head.appendChild(s);
    });
  }
};
