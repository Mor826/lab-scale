// 軽量Canvasグラフ描画（HiDPI対応：予算・事業部信頼・利益の推移）
window.LabRender = {
  drawTrendChart(state) {
    const canvas = document.getElementById('trendCanvas');
    if (!canvas) return;
    const setup = window.LabUtils.setupHiDPICanvas(canvas, 360, 140);
    if (!setup) return;
    const { ctx, w, h } = setup;
    ctx.clearRect(0, 0, w, h);

    // 背景とグリッド
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 3; i++) {
      const y = (h / 4) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const hist = state.history || [];
    const curB = state.budget;
    const curT = state.trust;

    // 上部凡例＋現在値（スクロールせずに即確認可能）
    ctx.font = 'bold 10.5px sans-serif';
    ctx.fillStyle = '#0284c7';
    ctx.fillText(`■ 予算: ${curB.toLocaleString()}万`, 8, 12);
    ctx.fillStyle = '#059669';
    ctx.fillText(`■ 信頼: ${curT}`, 128, 12);
    ctx.fillStyle = '#64748b';
    ctx.fillText(`利益: ${state.profit.toFixed(1)}億`, 212, 12);

    if (hist.length < 2) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px sans-serif';
      ctx.fillText('月次データが蓄積されると推移グラフが表示されます', 18, h / 2 + 6);
      return;
    }

    const padLeft = 40;
    const padRight = 38;
    const padTop = 22;
    const padBottom = 12;
    const plotW = w - padLeft - padRight;
    const plotH = h - padTop - padBottom;
    const maxBudget = Math.max(500, Math.ceil(Math.max(...hist.map(p => p.budget)) / 100) * 100);

    // 左Y軸の予算目盛り数値（最大・中間・0万）
    ctx.fillStyle = '#94a3b8';
    ctx.font = '9.5px sans-serif';
    ctx.fillText(`${maxBudget}万`, 3, padTop + 4);
    ctx.fillText(`${Math.round(maxBudget / 2)}万`, 3, padTop + plotH / 2 + 3);
    ctx.fillText('0万', 12, padTop + plotH + 3);

    // 予算折れ線（青）
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    let lastBx = padLeft, lastBy = padTop + plotH;
    hist.forEach((p, idx) => {
      const x = padLeft + (idx / (hist.length - 1)) * plotW;
      const y = padTop + plotH - (Math.max(0, p.budget) / maxBudget) * plotH;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
      lastBx = x; lastBy = y;
    });
    ctx.stroke();

    // 信頼度折れ線（緑）
    ctx.strokeStyle = '#059669';
    ctx.lineWidth = 2;
    ctx.beginPath();
    let lastTx = padLeft, lastTy = padTop + plotH;
    hist.forEach((p, idx) => {
      const x = padLeft + (idx / (hist.length - 1)) * plotW;
      const y = padTop + plotH - (p.trust / 100) * plotH;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
      lastTx = x; lastTy = y;
    });
    ctx.stroke();

    // 最新値ドット＆右端ラベル
    ctx.fillStyle = '#0284c7';
    ctx.beginPath(); ctx.arc(lastBx, lastBy, 3, 0, Math.PI * 2); ctx.fill();
    ctx.font = 'bold 9.5px sans-serif';
    ctx.fillText(`${curB}万`, lastBx + 4, Math.max(padTop + 8, Math.min(h - 4, lastBy + 3)));

    ctx.fillStyle = '#059669';
    ctx.beginPath(); ctx.arc(lastTx, lastTy, 3, 0, Math.PI * 2); ctx.fill();
    const tLabelY = Math.abs(lastTy - lastBy) < 11 ? lastTy + (lastTy >= lastBy ? 11 : -7) : lastTy + 3;
    ctx.fillText(`${curT}`, lastTx + 4, Math.max(padTop + 8, Math.min(h - 4, tLabelY)));
  }
};
