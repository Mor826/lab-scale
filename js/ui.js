// 全画面・モーダルUI描画（モバイルファースト＆PC2カラム）
window.LabUI = {
  pendingActionKind: null, // パレットで選択中のアクション種別

  renderAll(state) {
    this.renderHUD(state);
    this.renderSchedule(state);
    this.renderMembers(state);
    this.renderThemes(state);
    this.renderLogs(state);
    window.LabRender.drawTrendChart(state);
    this.updateNavBadges(state);
  },

  renderHUD(state) {
    const diffTag = state.difficulty === 'hard' ? ' [HARD]' : '';
    document.getElementById('hudDate').textContent = window.LabState.formatDate(state.turn) + diffTag;

    // 環境的UI演出（労災安全活動月間・戦時体制でHUD帯色をさりげなく切替）
    const hud = document.getElementById('topHud');
    if (hud) {
      hud.classList.toggle('standdown', Boolean(state.safetyStanddown));
      hud.classList.toggle('wartime', !state.safetyStanddown && (state.warPhase === 1 || state.warPhase === 2));
    }

    const elB = document.getElementById('hudBudget');
    elB.textContent = `${state.budget.toLocaleString()}万`;
    elB.className = 'metric-val' + (state.budget < 60 ? ' low' : '');

    const elT = document.getElementById('hudTrust');
    elT.textContent = `${state.trust}`;
    elT.className = 'metric-val' + (state.trust <= 30 ? ' low' : (state.trust >= 75 ? ' good' : ''));

    const elP = document.getElementById('hudProfit');
    elP.textContent = `${state.profit.toFixed(1)}億`;
    elP.className = 'metric-val' + (state.profit >= 2.5 ? ' good' : '');

    document.getElementById('factoryRelationBadge').textContent = `工場友好: ${state.factoryRel}`;
  },

  updateNavBadges(state) {
    const active = window.LabState.getActiveMembers(state);
    const hasUnassigned = active.some(m => !m.themeId);
    const freeSlots = state.schedule.filter(s => !s.locked && s.kind === 'free').length;
    const pendingApprovals = (state.pendingRequests || []).filter(r => r.status === 'pending').length;
    document.getElementById('badgeSchedule').classList.toggle('hidden', freeSlots === 0 && pendingApprovals === 0);
    document.getElementById('badgeThemes').classList.toggle('hidden', !hasUnassigned);
  },

  renderSchedule(state) {
    const freeSlots = state.schedule.filter(s => !s.locked && s.kind === 'free').length;
    document.getElementById('scheduleSlotInfo').textContent = `空き ${freeSlots} / 4 枠`;

    const alertEl = document.getElementById('scheduleAlert');
    const unassigned = window.LabState.getActiveMembers(state).filter(m => !m.themeId);
    if (state.turn === 1 && unassigned.length > 0) {
      alertEl.textContent = '🚀 【初回ガイド】①「🧪テーマ」タブで研究員へテーマを割当 → ②この画面で空き枠に視察等を割当 → ③下の「今月を実行」で進行！';
      alertEl.classList.remove('hidden');
    } else if (unassigned.length > 0) {
      alertEl.textContent = `💡 担当テーマがない研究員が${unassigned.length}名います。「🧪 テーマ」から新規テーマを策定しましょう。`;
      alertEl.classList.remove('hidden');
    } else {
      alertEl.classList.add('hidden');
    }

    // 部署目標（3年間KPI）バー＋決裁トレイ（購買・外注・出張・予稿申請）
    const kpi = window.LAB_CONFIG.DEPT_KPI;
    const launchedNow = typeof state.launchedCount === 'number'
      ? state.launchedCount
      : (state.themes || []).filter(t => t.status === 'launched').length;
    const launchGoal = kpi.launched || kpi.drCount || 3;
    const patNow = state.patents || 0;
    const pubNow = state.pubsCount || 0;
    const promises = state.budgetPromises || [];
    const calM = window.LabState.getCalendarMonth(state.turn);
    const fiscalWarn = (calM >= 1 && calM <= 3 && state.budget >= 80)
      ? `<div style="margin-top:5px"><span class="badge warn">📅 年度末(3月末)で残予算リセット！80万以上余らせると来年度-15%減額</span></div>`
      : '';
    const promiseHtml = promises.length > 0
      ? `<div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:4px">${promises.map(p => `<span class="badge danger">📌公約: ${p.desc}(期限:${window.LabState.formatDate(p.dueTurn)})</span>`).join('')}</div>`
      : '';
    const warBadge = state.warPhase === 1
      ? '<span class="badge danger">⚠️戦時体制(本土防戦・試薬+15%)</span>'
      : (state.warPhase === 2 ? '<span class="badge danger">⚠️遠征軍派遣中(軍需緊急枠)</span>'
      : (state.warPhase === 3 ? '<span class="badge ok">🕊️停戦・戦後復興特需</span>' : ''));
    const standdownWarn = state.safetyStanddown
      ? `<div style="margin-top:5px"><span class="badge danger">🦺 【労災・安全活動月間】今月は全研究員の実験が全面停止（進捗0%）！KY・5S活動に専念</span></div>`
      : '';
    const deficitWarn = (state.consecutiveDeficitPeriods || 0) >= 1
      ? `<div style="margin-top:5px"><span class="badge danger">🚨 【赤字イエローカード】前期赤字！今期決算も赤字ならPI更迭（解任）</span></div>`
      : '';
    const austOn = Boolean(state.austerityMode);
    const austBar = `
      <div style="margin-top:7px;display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;padding-top:6px;border-top:1px dashed #cbd5e1">
        <span style="font-size:11px;font-weight:700;color:${austOn ? '#b91c1c' : 'var(--text-muted)'}">
          ${austOn ? '✂️ 倹約令発動中（経費-35% / 進捗-15%・士気↓）' : '✂️ 研究室への倹約令：未発令（通常運用）'}
        </span>
        <button class="${austOn ? 'btn-danger' : 'btn-secondary'} btn-sm" data-toggle-austerity="1">
          ${austOn ? '倹約令を解除する' : '✂️ 倹約令を発令する'}
        </button>
      </div>
    `;
    const kpiHtml = `
      <div class="card" style="padding:8px 10px;margin-bottom:10px;background:#f8fafc">
        <div class="palette-title" style="margin-bottom:4px">🎯 会社からの部署目標（3年間KPI） ${warBadge}</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          <span class="badge ${launchedNow >= launchGoal ? 'ok' : ''}">事業化(顧客採用) ${launchedNow}/${launchGoal}</span>
          <span class="badge ${patNow >= kpi.patents ? 'ok' : ''}">特許出願 ${patNow}/${kpi.patents}</span>
          <span class="badge ${pubNow >= kpi.pubs ? 'ok' : ''}" title="国内学会+1pt / 国際会議+2pt / 査読論文+3pt / 社内報告0pt">対外発表 ${pubNow}/${kpi.pubs}pt</span>
          <span class="badge ${state.factoryRel >= 80 ? 'ok' : (state.factoryRel < 35 ? 'danger' : 'muted')}" title="高いほど加工スペックが伸び、DR時の工場突破力＆利益1.15倍ボーナスに寄与">🏭 工場友好 ${state.factoryRel}</span>
        </div>
        ${deficitWarn}
        ${standdownWarn}
        ${fiscalWarn}
        ${promiseHtml}
        ${austBar}
      </div>
    `;

    // 給湯室・内線チャット（裏の軋轢）を予定タブにも1件チラ見せ（見逃し防止）
    const pantry = state.pantryChat;
    const pantryPeekHtml = pantry ? `
      <div class="card" style="padding:8px 10px;margin-bottom:10px;background:#fffdf7;border-color:#fde68a">
        <div class="palette-title" style="margin-bottom:4px;color:#92400e">${window.LabUtils.escapeHtml(pantry.title)}</div>
        <div class="log-list">
          ${pantry.lines.map(ln => `
            <div class="log-item ${ln.tone}" style="padding:5px 7px;font-size:11.5px">
              <strong>${window.LabUtils.escapeHtml(ln.speaker)}：</strong>${window.LabUtils.escapeHtml(ln.text)}
            </div>
          `).join('')}
        </div>
      </div>
    ` : '';

    const trayEl = document.getElementById('approvalTray');
    const reqs = (state.pendingRequests || []).filter(r => {
      const rm = window.LabState.getMemberById(state, r.memberId);
      return !(rm && rm.resigned && r.status === 'pending');
    });
    if (reqs.length === 0) {
      trayEl.innerHTML = kpiHtml + pantryPeekHtml;
    } else {
      trayEl.innerHTML = kpiHtml + pantryPeekHtml + `
        <div class="action-palette" style="margin-bottom:10px;border-color:#93c5fd;background:#f8fbff">
          <div class="palette-title" style="color:var(--accent-dark)">📥 今月の決裁トレイ（PI承認 → 経理再鑑）</div>
          <div class="card-stack">
            ${reqs.map(r => {
              const stBadge = r.status === 'approved'
                ? '<span class="badge ok">承認済</span>'
                : (r.status === 'rejected' ? '<span class="badge danger">却下済</span>' : '<span class="badge warn">未決裁</span>');
              const isPub = r.kind === 'publication';
              const riskBadge = isPub && r.riskLevel >= 3 ? '<span class="badge danger">査読あり・要注意</span>' : '';
              const pubPts = isPub ? (typeof r.pubPoints === 'number' ? r.pubPoints : (r.pubTier === 'paper' ? 3 : (r.pubTier === 'international' ? 2 : (r.pubTier === 'domestic' ? 1 : 0)))) : 0;
              const ptsBadge = isPub ? `<span class="badge ${pubPts >= 2 ? 'ok' : 'muted'}">${pubPts > 0 ? `KPI +${pubPts}pt` : '社内のみ(0pt)'}</span>` : '';
              let verifyBadge = '';
              if (isPub && r.verified) {
                verifyBadge = r.hasFraud
                  ? (r.isHardFraud ? '<span class="badge danger">🚨 ガチ捏造・改稿不可!</span>' : '<span class="badge danger">🚨 不備あり(徹夜改稿可)</span>')
                  : '<span class="badge ok">✅ 生データ健全</span>';
              }
              const reqMem = window.LabState.getMemberById(state, r.memberId);
              const isLockedReq = Boolean(r.locked || r.piRewritten || (reqMem && reqMem.resigned));
              const verifyBtn = isPub && !r.verified && !isLockedReq
                ? `<button class="btn-secondary btn-sm" data-verify-pub="${r.id}" ${freeSlots === 0 ? 'disabled' : ''} title="空き1枠を消費して生データを精査">🔬 データ確認(1枠)</button>`
                : '';
              const rewriteBtn = isPub && !r.piRewritten && !isLockedReq && r.status !== 'rejected' && !(r.verified && r.isHardFraud)
                ? `<button class="btn-secondary btn-sm" data-rewrite-pub="${r.id}" title="来月1枠を犠牲にしてPIが徹夜で全面改稿＆安全承認">☕ 徹夜で直す</button>`
                : '';
              const rewriteBadge = r.piRewritten ? '<span class="badge ok">☕PI徹夜改稿済</span>' : '';
              return `
                <div class="slot-item" style="flex-direction:column;align-items:stretch;gap:6px;${isPub && r.riskLevel >= 3 ? 'border-color:#fca5a5;' : ''}">
                  <div class="member-name-row">
                    <span style="font-size:12px;font-weight:800">[${r.kindLabel}] ${window.LabUtils.escapeHtml(r.memberName)}：${window.LabUtils.escapeHtml(r.title)}</span>
                    <span class="badge">${r.amount > 0 ? r.amount + '万円' : '無料'}</span>
                  </div>
                  <div class="slot-sub">${isPub ? '予稿抜粋：' : '理由：'}${window.LabUtils.escapeHtml(r.reason)}</div>
                  ${r.whistleNote ? `<div class="compat-note" style="background:#fef2f2;border-color:#fca5a5;color:#991b1b">${window.LabUtils.escapeHtml(r.whistleNote)}</div>` : ''}
                  <div class="member-name-row" style="flex-wrap:wrap;gap:4px">
                    <div style="display:flex;gap:4px;flex-wrap:wrap">${stBadge}${ptsBadge}${riskBadge}${verifyBadge}${rewriteBadge}</div>
                    <div style="display:flex;gap:4px;flex-wrap:wrap">
                      ${verifyBtn}
                      ${rewriteBtn}
                      <button class="btn-primary btn-sm" data-approve-req="${r.id}" ${isLockedReq || r.status === 'approved' ? 'disabled' : ''}>承認</button>
                      <button class="btn-secondary btn-sm" data-reject-req="${r.id}" ${isLockedReq || r.status === 'rejected' ? 'disabled' : ''}>却下</button>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    const slotsEl = document.getElementById('scheduleSlots');
    slotsEl.innerHTML = state.schedule.map((s, idx) => {
      const cls = s.locked ? 'locked' : (s.kind !== 'free' ? 'assigned' : '');
      let rightBtn = '';
      if (s.locked && s.kind !== 'apology' && s.kind !== 'verify_pub' && s.kind !== 'final_compe') {
        rightBtn = `<button class="btn-ghost btn-sm" data-skip-slot="${idx}" title="信頼-7と引き換えに空き枠へ変換">欠席する</button>`;
      } else if (!s.locked && s.kind !== 'free') {
        rightBtn = `<button class="btn-ghost btn-sm" data-clear-slot="${idx}">取消</button>`;
      }
      return `
        <div class="slot-item ${cls}">
          <span class="slot-week">第${s.week}週</span>
          <div class="slot-main">
            <div class="slot-title">${s.title}</div>
            <div class="slot-sub">${s.sub}</div>
          </div>
          ${rightBtn}
        </div>
      `;
    }).join('');

    // アクションパレット
    const palEl = document.getElementById('actionPalette');
    const disabled = freeSlots === 0 ? 'disabled' : '';
    const activeMembers = window.LabState.getActiveMembers(state);

    let pickerHtml = '';
    if (this.pendingActionKind === 'direct_research' && freeSlots > 0) {
      const activeThemes = (state.themes || []).filter(t => t.status === 'active');
      const alreadyDirectedIds = new Set(
        (state.schedule || [])
          .filter(s => s.kind === 'direct_research' && s.targetId)
          .map(s => String(s.targetId).split('|')[0])
      );
      const focusBtns = [
        { k: 'prop', label: '物性強化(外部分析-10万)' },
        { k: 'proc', label: '加工強化(条件出-6万)' },
        { k: 'cost', label: '原価削減(0万/物性-12・耐久-8)' },
        { k: 'dur',  label: '耐久強化(加速試験-8万)' }
      ];
      pickerHtml = `
        <div class="target-picker">
          <div class="palette-title">介入するテーマと重点スペックを選択（同一テーマ月1回まで）</div>
          ${state.safetyStanddown
            ? '<div class="slot-sub" style="margin:6px 0;color:#b91c1c">🦺 労災に伴う安全活動月間中のため、今月は研究介入できません。</div>'
            : (activeThemes.length === 0
              ? '<div class="slot-sub" style="margin:6px 0">進行中のテーマがありません。先に「🧪 テーマ」から立ち上げてください。</div>'
              : `<div class="card-stack" style="margin-top:6px">${activeThemes.map(th => {
                  if (window.LabEvents && window.LabEvents.ensureThemeSpecs) window.LabEvents.ensureThemeSpecs(th);
                  const noMember = (th.memberIds || []).filter(mid => { const mm = window.LabState.getMemberById(state, mid); return mm && !mm.resigned; }).length === 0;
                  const doneMonth = alreadyDirectedIds.has(th.id);
                  const lockNote = noMember ? '（担当者不在のため介入不可）' : (doneMonth ? '（今月介入設定済・月1回まで）' : '');
                  return `
                    <div class="card" style="padding:7px 8px;${(noMember || doneMonth) ? 'opacity:0.55' : ''}">
                      <div style="font-size:11.5px;font-weight:700;margin-bottom:5px">${window.LabUtils.escapeHtml(th.title)} <span style="font-size:10.5px;color:#b91c1c">${lockNote}</span></div>
                      <div class="target-list">
                        ${focusBtns.map(fb => {
                          const sp = (th.specs || []).find(s => s.key === fb.k);
                          const spName = sp ? sp.label : fb.label;
                          return `<button class="target-chip" data-assign-target="${th.id}|${fb.k}" ${(noMember || doneMonth) ? 'disabled' : ''}>${window.LabUtils.escapeHtml(spName)}：${fb.label.slice(4)}</button>`;
                        }).join('')}
                      </div>
                    </div>
                  `;
                }).join('')}</div>`)}
          <button class="btn-ghost btn-sm" style="margin-top:6px" data-cancel-pick="1">キャンセル</button>
        </div>
      `;
    } else if (this.pendingActionKind === 'extra_budget' && freeSlots > 0) {
      pickerHtml = `
        <div class="target-picker">
          <div class="palette-title">東京本社へ提出する稟議理由（公約）を選択</div>
          <div class="card-stack" style="margin-top:6px">
            <button class="target-chip" style="text-align:left" data-assign-target="dr">🏭 3ヶ月以内に製品化会議(DR)へ上程する（+80〜100万 / 未達時 信頼-14）</button>
            <button class="target-chip" style="text-align:left" data-assign-target="patent">📜 3ヶ月以内に基本特許を出願する（+50〜70万 / 未達時 信頼-10）</button>
            <button class="target-chip" style="text-align:left;border-color:var(--border);color:var(--text-muted)" data-assign-target="conf">🎤 海外学会発表・聴講の旅費をください（※通るわけがない）</button>
            <button class="btn-ghost btn-sm" data-cancel-pick="1">キャンセル</button>
          </div>
        </div>
      `;
    } else if (this.pendingActionKind && freeSlots > 0) {
      const titles = {
        inspect: '抜き打ち視察する研究員を選択（出張逃げに注意）',
        one_on_one: '1on1面談する研究員を選択',
        translate: '役員向け資料を添削・通訳する研究員を選択',
        customer_visit: '顧客先へ同行・送り込む研究員を選択（※社会人力が低いと大炎上リスク！）'
      };
      pickerHtml = `
        <div class="target-picker">
          <div class="palette-title">${titles[this.pendingActionKind]}</div>
          <div class="target-list">
            ${activeMembers.map(m => {
              const th = m.themeId ? window.LabState.getThemeById(state, m.themeId) : null;
              const subTag = (this.pendingActionKind === 'customer_visit' && th) ? ` (${th.title.slice(0, 8)}…)` : '';
              return `<button class="target-chip" data-assign-target="${m.id}">${window.LabUtils.escapeHtml(m.name + subTag)}</button>`;
            }).join('')}
            <button class="btn-ghost btn-sm" data-cancel-pick="1">キャンセル</button>
          </div>
        </div>
      `;
    }

    palEl.innerHTML = `
      <div class="palette-title">空き枠にPIの行動を割り当て（タップで選択）</div>
      <div class="action-grid">
        <button class="action-btn" data-pick-action="inspect" ${disabled}>
          <span class="action-btn-title">🔍 抜き打ち視察</span>
          <span class="action-btn-desc">真の進捗・スペックと実験実態を暴く</span>
        </button>
        <button class="action-btn" data-pick-action="one_on_one" ${disabled}>
          <span class="action-btn-title">💬 1on1面談・育成</span>
          <span class="action-btn-desc">モチベ回復＆弱点の恒久的成長チャンス</span>
        </button>
        <button class="action-btn" data-pick-action="direct_research" ${disabled}>
          <span class="action-btn-title">🧪 研究介入・スペック指示</span>
          <span class="action-btn-desc">外部分析や安価代替を強制し狙い撃ちUP</span>
        </button>
        <button class="action-btn" data-pick-action="translate" ${disabled}>
          <span class="action-btn-title">📑 資料添削・通訳</span>
          <span class="action-btn-desc">社会人力不足の発表を救済</span>
        </button>
        <button class="action-btn" data-pick-action="factory" ${disabled}>
          <span class="action-btn-title">🏭 工場立ち上げ支援</span>
          <span class="action-btn-desc">全テーマ加工＆友好UP＋中盤〜終盤の量産診断</span>
        </button>
        <button class="action-btn" data-pick-action="customer_visit" ${disabled}>
          <span class="action-btn-title">🤝 顧客同行・仕様折衝</span>
          <span class="action-btn-desc">研究員同行で真スペック判明＆緩和</span>
        </button>
        <button class="action-btn" data-pick-action="extra_budget" style="grid-column:1 / -1" ${disabled}>
          <span class="action-btn-title">💰 東京本社へ追加予算稟議</span>
          <span class="action-btn-desc">DR/特許公約で特別予算(+50〜100万)をもぎ取る</span>
        </button>
      </div>
      ${pickerHtml}
    `;
  },

  renderMembers(state) {
    const active = window.LabState.getActiveMembers(state);
    document.getElementById('memberCountBadge').textContent = `${active.length}名`;
    const listEl = document.getElementById('memberList');

    // 今月の「月報会（進捗報告会）」掛け合い議事録カード
    const mins = state.meetingMinutes || [];
    const meetingHtml = mins.length > 0 ? `
      <div class="card" style="background:#f8fafc;border-color:#93c5fd">
        <div class="member-name-row" style="margin-bottom:6px">
          <span class="member-name" style="font-size:13px;color:var(--bg-header)">🗣️ 今月の月報会（進捗報告会・掛け合い議事録）</span>
          <span class="badge">現場の空気</span>
        </div>
        <div class="log-list">
          ${mins.map(line => {
            const lm = window.LabState.getMemberById(state, line.memberId);
            const tagHtml = lm && lm.tags.length > 0
              ? lm.tags.map(t => `<span class="sticky-tag" style="font-size:9.5px;margin-left:4px">${t}</span>`).join('')
              : '';
            return `
              <div class="log-item ${line.tone}">
                <div><strong>${line.name}</strong> <span style="font-size:10px;color:var(--text-muted)">(${line.roleTag})</span>${tagHtml}</div>
                <div style="margin-top:2px">${line.text}</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    ` : '';

    listEl.innerHTML = meetingHtml + active.map(m => {
      const theme = m.themeId ? window.LabState.getThemeById(state, m.themeId) : null;
      const rep = m.lastReport;
      const esc = window.LabUtils.escapeHtml;
      const susText = rep.suspiciousFlags && rep.suspiciousFlags.length > 0
        ? `<span class="suspicious">⚠️ ${esc(rep.suspiciousFlags.join(' / '))}</span>` : '';
      const inspectHtml = m.lastInspection
        ? `<div class="compat-note"><strong>🔍 最新視察(${window.LabState.formatDate(m.lastInspection.month)})：</strong>${esc(m.lastInspection.summary)}</div>`
        : '';

      return `
        <div class="card ${m.motivation < 35 ? 'danger-border' : ''}">
          <div class="member-head">
            <div class="portrait-box">${window.LabPortraits.renderSVG(m)}</div>
            <div class="member-info">
              <div class="member-name-row">
                <span class="member-name">${esc(m.name)}</span>
                <button class="btn-secondary btn-sm" data-open-memo="${m.id}">🏷 付箋・履歴</button>
              </div>
              <div class="attr-row">
                <span class="attr-chip">${m.attrs.univ}</span>
                <span class="attr-chip degree">${m.attrs.degree}</span>
                <span class="attr-chip">${m.attrs.faculty}</span>
                <span class="attr-chip role">${m.attrs.role}</span>
                <span class="attr-chip">${m.attrs.field}</span>
                ${m.isElite ? '<span class="badge danger">🎖️本社期待枠(薩長肥・サブ不可)</span>' : ''}
                ${m.quirkRevealed ? `<span class="badge ok">${m.quirk === 'comp_chem' ? '💻計算化学・省試薬' : (m.quirk === 'german_note' ? '🇩🇪独語ノート達人' : '⚖️規程条文ガチ勢')}</span>` : ''}
                ${(m.watchMonths || 0) > 0 ? `<span class="badge danger">👁️毎朝ノート監視(残${m.watchMonths}ヶ月)</span>` : ''}
              </div>
              ${m.tags.length > 0 ? `<div class="sticky-row">${m.tags.map(t => `<span class="sticky-tag">${esc(t)}</span>`).join('')}</div>` : ''}
            </div>
          </div>
          <div class="report-box">
            <p class="report-quote">「${esc(rep.text)}」</p>
            <div class="report-meta">
              <span>担当: <strong>${theme ? esc(theme.title.slice(0, 16)) + '…' : '未割当'}</strong></span>
              <span>申告進捗: <strong>${rep.claimedProgress}%</strong></span>
              <span>試薬:${rep.reagentCost}万 / 外注:${rep.outsourceCost}万 / 旅費:${rep.travelCost}万</span>
              ${susText}
            </div>
          </div>
          ${inspectHtml}
        </div>
      `;
    }).join('');
  },

  renderThemes(state) {
    const listEl = document.getElementById('themeList');
    const activeThemes = state.themes.filter(t => t.status === 'active');
    const finishedThemes = state.themes.filter(t => t.status !== 'active');
    const pairUnlocked = state.turn >= window.LAB_CONFIG.UNLOCK.PAIR_MONTH;
    const freeMembers = window.LabState.getActiveMembers(state).filter(m => !m.themeId);

    if (activeThemes.length === 0 && finishedThemes.length === 0) {
      listEl.innerHTML = `<div class="card"><p style="margin:0;color:var(--text-muted)">まだ進行中のテーマがありません。右上の「＋ 新規テーマ策定」から事業部リクエストに沿ったテーマを立ち上げましょう。</p></div>`;
      return;
    }

    const activeHtml = activeThemes.map(t => {
      if (window.LabEvents && window.LabEvents.ensureThemeSpecs) window.LabEvents.ensureThemeSpecs(t);
      const members = t.memberIds.map(id => window.LabState.getMemberById(state, id)).filter(Boolean);
      const memberNames = members.map(m => `${m.name}(${m.attrs.degree}/${m.attrs.role})`).join(' ＋ ');
      let compatHtml = '';
      if (members.length >= 2) {
        const c = window.LabPersonnel.calcPairCompatibility(members[0], members[1]);
        const pm = t.pairMonths || 0;
        const readyTag = pm >= 2 ? '<span class="badge ok">補完発動済</span>' : `<span class="badge warn">共同${pm}/2ヶ月(補完準備中)</span>`;
        compatHtml = `<div class="compat-note"><span class="badge ${c.tone}">ペア相性: ${c.label}</span> ${readyTag} ${c.notes.join(' / ')}</div>`;
      }

      // 4項目顧客要求スペック表（営業暫定 vs 顧客真値）
      let caseBadge = '<span class="badge muted">営業経由(未確認)</span>';
      if (t.caseRevealed) {
        if (t.customerCase === 'solid') caseBadge = '<span class="badge ok">🔥 本命案件</span>';
        else if (t.customerCase === 'drift') caseBadge = '<span class="badge warn">⚠️ 営業伝言ズレ</span>';
        else if (t.customerCase === 'vapor') caseBadge = '<span class="badge danger">💨 営業の空中戦</span>';
      }
      const visitBadge = t.visitedCustomer
        ? `<span class="badge ok">🤝訪問済(関心${Math.round(t.customerInterest || 30)})</span>`
        : `<span class="badge warn" title="未訪問のまま最終コンペへ進むと勝率-28%">⚠️客先未訪問</span>`;
      const specsHtml = Array.isArray(t.specs) ? `
        <div class="spec-box">
          <div class="spec-head">
            <span>📋 顧客要求スペック（全4項目）</span>
            <span>${visitBadge} ${caseBadge}</span>
          </div>
          <div class="spec-grid">
            ${t.specs.map(sp => {
              const targetVal = sp.revealed ? Math.round(sp.trueTarget) : Math.round(sp.salesTarget);
              const curVal = Math.round(sp.claimed);
              const pass = curVal >= targetVal;
              const pct = Math.max(0, Math.min(100, Math.round((curVal / Math.max(1, targetVal)) * 100)));
              const srcTag = sp.revealed ? '<span class="spec-src true">真</span>' : '<span class="spec-src sales">営?</span>';
              return `
                <div class="spec-cell ${pass ? 'pass' : 'fail'}">
                  <div class="spec-row">
                    <span class="spec-label">${window.LabUtils.escapeHtml(sp.label)}</span>
                    <span class="spec-val">${curVal}/${targetVal} ${srcTag} ${pass ? '✅' : '❌'}</span>
                  </div>
                  <div class="spec-bar"><div class="spec-fill ${pass ? 'pass' : 'fail'}" style="width:${pct}%"></div></div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : '';

      // 工場診断バッジ（中盤ファジー／終盤パイロット定量診断）
      let factoryDiagHtml = '';
      if (t.factoryDiag) {
        const fd = t.factoryDiag;
        const lotWarn = fd.lotRisk && !t.lotMarginImposed
          ? ' <span class="badge warn">⚠️単一ロット注意</span>'
          : (t.lotMarginImposed ? ' <span class="badge ok">品質マージン適用済</span>' : '');
        if (fd.level === 'exact') {
          factoryDiagHtml = `<div class="compat-note"><span class="badge ${fd.scalePower >= 82 ? 'ok' : (fd.scalePower >= 58 ? 'warn' : 'danger')}">🏭 パイロット診断</span> 量産適性 <strong>${fd.scaleScore}</strong> ／ 工場試作評価 <strong>${fd.scalePower}</strong>（${fd.tier}）${lotWarn}</div>`;
        } else {
          factoryDiagHtml = `<div class="compat-note"><span class="badge ${fd.tone || 'muted'}">🏭 工場課長の勘</span> ${window.LabUtils.escapeHtml(fd.fuzzyText)}${lotWarn}</div>`;
        }
      } else if (t.lotMarginImposed) {
        factoryDiagHtml = `<div class="compat-note"><span class="badge ok">🏭 品質マージン適用済</span> 単一ロットブレ分の目標上方修正を受け入れ済み</div>`;
      }

      const canAssignLead = members.length === 0 && freeMembers.length > 0;
      const canPairAdd = pairUnlocked && members.length === 1 && freeMembers.length > 0;
      const canPatent = !t.patentFiled && !t.rivalPreempted && t.claimedProgress >= 55;
      const canLaunch = !t.compePending && t.claimedProgress >= 85;
      let patentBadge = '<span class="badge warn">特許未出願</span>';
      if (t.rivalPreempted) patentBadge = '<span class="badge danger">🚨競合先願済(-35%)</span>';
      else if (t.patentFiled) patentBadge = t.strongPatent ? '<span class="badge ok">✨基本特許出願済</span>' : '<span class="badge ok">📜特許出願済</span>';
      const raceBadge = (!t.patentFiled && !t.rivalPreempted && typeof t.rivalPatentTurns === 'number')
        ? `<span class="badge ${t.rivalPatentTurns <= 3 ? 'danger' : 'muted'}">⏰競合先願まで残${t.rivalPatentTurns}ヶ月</span>` : '';

      return `
        <div class="card ${t.stagnantMonths >= 2 ? 'warning-border' : ''}">
          <div class="member-name-row">
            <span class="member-name">${window.LabUtils.escapeHtml(t.title)}</span>
            <span class="badge">見込み ${t.potentialProfit}億</span>
          </div>
          <div class="slot-sub" style="margin-top:3px">担当：${window.LabUtils.escapeHtml(memberNames || '担当者なし')} ${t.compePending ? '<span class="badge ok">⚔️工場量産検討中（近くコンペ招集）</span>' : ''} ${t.isExecutivePet ? '<span class="badge danger">👑役員肝いり</span>' : ''} ${t.piTranslated ? '<span class="badge ok">PI資料添削済</span>' : ''} ${patentBadge} ${raceBadge}</div>
          <div class="slot-sub" style="margin-top:4px;color:var(--text-main)">目標：${t.goalText}</div>
          <div class="prog-wrap">
            <div class="prog-label">
              <span>自己申告進捗 ${t.stagnantMonths >= 2 ? '⚠️停滞疑惑' : ''}</span>
              <strong>${Math.round(t.claimedProgress)}%</strong>
            </div>
            <div class="prog-bar"><div class="prog-fill" style="width:${Math.round(t.claimedProgress)}%"></div></div>
          </div>
          ${specsHtml}
          ${factoryDiagHtml}
          ${compatHtml}
          <div class="theme-controls">
            <div class="budget-seg">
              ${['low', 'normal', 'high'].map(lv => `
                <button class="seg-btn ${t.budgetLevel === lv ? 'active' : ''}" data-budget-theme="${t.id}" data-budget-lv="${lv}">
                  ${window.LAB_CONFIG.BUDGET_LEVELS[lv].label}
                </button>
              `).join('')}
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${canAssignLead ? `<button class="btn-secondary btn-sm" data-add-pair="${t.id}">👤 後任を配属</button>` : ''}
              ${canPairAdd ? `<button class="btn-secondary btn-sm" data-add-pair="${t.id}">＋ ペア追加</button>` : ''}
              ${canPatent ? `<button class="btn-secondary btn-sm" data-file-patent="${t.id}" ${state.budget < window.LAB_CONFIG.PATENT_COST ? 'disabled title="残予算不足のため出願不可"' : ''}>📜 特許出願(${window.LAB_CONFIG.PATENT_COST}万)</button>` : ''}
              ${canLaunch ? `<button class="btn-primary btn-sm" data-launch-theme="${t.id}">🏭 製品化会議(DR)へ</button>` : ''}
              <button class="btn-ghost btn-sm" style="color:var(--danger)" data-drop-theme="${t.id}" title="損切り撤退（信頼-3/担当モチベ-8）">🛑撤退</button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    const finHtml = finishedThemes.map(t => `
      <div class="card ${t.status === 'launched' ? 'ok-border' : 'danger-border'}">
        <div class="member-name-row">
          <span class="member-name">${t.title}</span>
          <span class="badge ${t.status === 'launched' ? 'ok' : 'muted'}">${t.launchResult}</span>
        </div>
      </div>
    `).join('');

    listEl.innerHTML = activeHtml + finHtml;
  },

  renderLogs(state) {
    const logEl = document.getElementById('logList');
    logEl.innerHTML = state.logs.slice(0, 35).map(l => `
      <div class="log-item ${l.level}">
        <span class="log-date">${l.date}</span>${l.text}
      </div>
    `).join('');
  },

  // 付箋（簡易閻魔帳）モーダルを開く
  openMemoModal(state, memberId) {
    const m = window.LabState.getMemberById(state, memberId);
    if (!m) return;
    document.getElementById('memoTitle').textContent = `${m.name} — 履歴書＆付箋`;
    const body = document.getElementById('memoBody');
    body.innerHTML = `
      <div class="member-head" style="margin-bottom:10px">
        <div class="portrait-box">${window.LabPortraits.renderSVG(m)}</div>
        <div>
          <div class="member-name">${m.name}</div>
          <div class="attr-row">
            <span class="attr-chip">${m.attrs.univ}</span>
            <span class="attr-chip degree">${m.attrs.degree}</span>
            <span class="attr-chip">${m.attrs.faculty}</span>
            <span class="attr-chip role">${m.attrs.role}</span>
            <span class="attr-chip">${m.attrs.field}</span>
          </div>
          <div class="slot-sub" style="margin-top:4px">査定履歴: ${m.stats.evalHistory.join(', ') || 'なし'}</div>
          <div class="slot-sub" style="margin-top:2px">🔬 研究不正/不備: <strong>${m.stats.totalCaughtCount || 0}回</strong>(今期${(m.periodStats && m.periodStats.caughtCount) || 0}) ／ 🚨 会社規定違反: <strong>${m.stats.totalRuleViolations || 0}回</strong>(今期${(m.periodStats && m.periodStats.ruleViolations) || 0})</div>
        </div>
      </div>
      <div class="palette-title">付箋タグ（タップでON/OFF）</div>
      <div class="tag-picker">
        ${window.LAB_CONFIG.PRESET_TAGS.map(t => `
          <button class="tag-opt ${m.tags.includes(t) ? 'selected' : ''}" data-toggle-tag="${t}" data-member-id="${m.id}">${t}</button>
        `).join('')}
      </div>
      <div class="palette-title">📌 直近の発言クリップ（月報会）</div>
      ${(m.speechClips && m.speechClips.length > 0)
        ? `<div class="log-list" style="margin-bottom:10px">${m.speechClips.map(cl => `<div class="log-item" style="font-size:11px;padding:5px 7px">${window.LabUtils.escapeHtml(cl)}</div>`).join('')}</div>`
        : '<p class="panel-hint" style="margin-bottom:10px">まだ発言クリップはありません。</p>'}
      <div class="palette-title">自由メモ</div>
      <textarea id="memoTextInput" class="memo-textarea" placeholder="例：在室日に必ず出張する。試薬費ゼロ。">${window.LabUtils.escapeHtml(m.memo || '')}</textarea>
      <div style="margin-top:10px">
        <button id="btnSaveMemo" class="btn-primary btn-block" data-member-id="${m.id}">メモを保存して閉じる</button>
      </div>
    `;
    document.getElementById('memoModal').classList.remove('hidden');
  },

  // 汎用イベントモーダル表示
  showEventModal(title, bodyHtml, actionsHtml, closable = false) {
    document.getElementById('eventTitle').textContent = title;
    document.getElementById('eventBody').innerHTML = bodyHtml;
    document.getElementById('eventActions').innerHTML = actionsHtml;
    document.getElementById('btnCloseEvent').classList.toggle('hidden', !closable);
    document.getElementById('eventModal').classList.remove('hidden');
  },

  hideEventModal() {
    document.getElementById('eventModal').classList.add('hidden');
  },

  // エンディング＆「裏の実験ノート（AAR）」モーダル
  showEndingAAR(state) {
    const end = state.ending;
    const gameUrl = (window.LabOnline && window.LabOnline.ONLINE_CONFIG && window.LabOnline.ONLINE_CONFIG.GAME_URL) || 'https://mor826.github.io/lab-scale/';
    const shareText = `【ラボ・スケール】化学R&D室長3年間の記録：称号『${end.title}』／累計利益 ${state.profit.toFixed(1)}億円／対外発表 ${state.pubsCount || 0}pt／退職者 ${state.resignedCount}名 #ラボスケール ${gameUrl}`;

    const memberRows = state.members.map(m => `
      <tr>
        <td><strong>${m.name}</strong><br/><span style="color:#64748b">${m.attrs.degree}/${m.attrs.faculty}</span>${m.resigned ? `<br/><span style="color:${m.promoted ? '#0284c7' : '#dc2626'}">${m.promoted ? '本社栄転' : (m.dismissed ? '懲戒解雇' : (m.transferred ? '配置転換' : '退職'))}</span>` : ''}</td>
        <td>地力:${m.hidden.skill} / 学者:${m.hidden.scholar}<br/>実験嫌:${m.hidden.deskBound} / 浪費:${m.hidden.spender}<br/>見栄:${m.hidden.vanity} / 社会:${m.hidden.social}</td>
        <td>出張逃:${m.stats.totalTripEscapes}回<br/>無実験:${m.stats.totalMonthsNoBench}ヶ月<br/>研究不正:${m.stats.totalCaughtCount || 0}回<br/>規定違反:${m.stats.totalRuleViolations}回</td>
      </tr>
    `).join('');

    const aarRows = state.aarEvents.slice(-10).map(e => `
      <div class="log-item warn">
        <span class="log-date">${e.date}</span>
        <div><strong>表（社史・公式報告）：</strong>${window.LabUtils.escapeHtml(e.frontText)}</div>
        <div style="color:#991b1b"><strong>裏（実験ノートの真実）：</strong>${window.LabUtils.escapeHtml(e.backText)}</div>
      </div>
    `).join('') || '<p class="panel-hint">特筆すべき裏工作は記録されませんでした。</p>';

    // 退職・配置転換・懲戒解雇された元部下の「後日談」自動生成
    const departed = state.members.filter(m => m.resigned);
    const epilogueHtml = departed.length > 0 ? `
      <h4 style="margin:10px 0 4px">🗞️ ラボを去った元部下たちの後日談</h4>
      <div class="log-list">
        ${departed.map(m => {
          let story = '';
          if (m.promoted) {
            if (m.hidden.deskBound >= 65 || m.hidden.skill < 48) {
              story = `東京本社・技術企画部へ栄転した${m.name}は、実験現場を知らないまま横文字だらけのDX中期計画を乱発し、本社役員たちを大いに振り回しているという。`;
            } else {
              story = `東京本社・技術企画部へ栄転した${m.name}は、地方中央研の現場事情を代弁する貴重な橋渡し役として、本社からの無茶振りを裏で食い止めている。`;
            }
          } else if (m.dismissed) {
            story = `${m.name}は研究不正による懲戒解雇後、化学業界を去り別業種へ転じた。出身大学の研究室は翌年から自社への推薦枠を失った。`;
          } else if (m.transferred) {
            story = `本社総務部へ配置転換された${m.name}は、皮肉にも翌年から「旅費精算と稟議書の鬼チェック担当」として中央研を震え上がらせた。`;
          } else if (m.hidden.skill >= 65) {
            story = `競合化学メーカーへ転職した${m.name}は、2年後に大型ヒット素材を上市し、東京本社の役員会を凍りつかせた。`;
          } else {
            story = `他社へ移った${m.name}は、現在も展示会と華麗なパワポ発表でSNS界隈の人気者になっているという。`;
          }
          return `<div class="log-item">${window.LabUtils.escapeHtml(story)}</div>`;
        }).join('')}
      </div>
    ` : '';

    // 3年間最後までラボで戦い抜いた現役メンバーの後日談
    const survivors = state.members.filter(m => !m.resigned);
    const activeEpilogueHtml = survivors.length > 0 ? `
      <h4 style="margin:10px 0 4px">🌟 3年間戦い抜いた現役メンバーの後日談</h4>
      <div class="log-list">
        ${survivors.map(m => {
          let story = '';
          if (window.LabPersonnel && window.LabPersonnel.isCareerist(m)) {
            story = `研究より社内政治と昇進レースに全力を注いだ${m.name}は、3年後に最年少で東京本社の経営企画部へ異動し、今ではかつての上司より偉い顔をしている。`;
          } else if (m.hidden.scholar >= 68 && m.hidden.skill >= 70) {
            story = `${m.name}は相変わらず経理規定に疎いままだったが、研究倫理の番人として若手の信頼を集め、翌年ついに学会賞を受賞した。`;
          } else if (m.hidden.deskBound >= 68 && m.hidden.vanity >= 65) {
            story = `${m.name}は3年間ほぼドラフトを開けずに生き延び、その後なぜか東京本社の「DX推進室」へ栄転していった。`;
          } else if (m.hidden.skill >= 65 && m.hidden.social >= 60) {
            story = `現場と工場の橋渡し役を務め上げた${m.name}は、次期室長（PI）の後任候補として研究所長から直々に名前を挙げられた。`;
          } else if (m.attrs.degree === '修士') {
            story = `泥臭い実験を支え続けた${m.name}は、その実務力を買われて社会人博士コースへの推薦を勝ち取った。`;
          } else {
            story = `${m.name}は今日も地方中央研究所で、東京本社からの無茶振りにボヤきながらフラスコを振り続けている。`;
          }
          return `<div class="log-item good">${window.LabUtils.escapeHtml(story)}</div>`;
        }).join('')}
      </div>
    ` : '';

    const kpi = window.LAB_CONFIG.DEPT_KPI;
    const launchedNow = typeof state.launchedCount === 'number'
      ? state.launchedCount
      : (state.themes || []).filter(t => t.status === 'launched').length;
    const launchGoal = kpi.launched || kpi.drCount || 3;
    const kpiDone = (launchedNow >= launchGoal ? 1 : 0) + ((state.patents || 0) >= kpi.patents ? 1 : 0) + ((state.pubsCount || 0) >= kpi.pubs ? 1 : 0);
    const finalScore = window.LabEvents.computeScore(state);
    const savedName = window.LabOnline ? window.LabOnline.getSavedPlayerName() : '';

    const bodyHtml = `
      <div class="card ok-border" style="margin-bottom:10px">
        <div class="badge">${window.LabState.formatDate(Math.min(state.turn, 36))} 任期終了 ／ 部署KPI達成 ${kpiDone}/3 ／ スコア ${finalScore.toLocaleString()}pt</div>
        <h2 style="margin:6px 0">${end.title}</h2>
        <p style="margin:0;font-size:13px">${end.desc}</p>
        <p style="margin:8px 0 0;font-size:11.5px;color:var(--text-muted);font-style:italic">
          ── 週末、かつて後方基地から国を救った退役軍人の叔父のもとを訪ね、東京連邦特別市の本社と地方工場の板挟みの愚痴を聞いてもらった。
        </p>
        <div class="report-meta" style="margin-top:8px">
          <span>総合スコア: <strong>${finalScore.toLocaleString()}pt</strong></span>
          <span>累計利益: <strong>${state.profit.toFixed(1)}億円</strong></span>
          <span>事業部信頼: <strong>${state.trust}</strong></span>
          <span>事業化(採用): <strong>${launchedNow}/${launchGoal}</strong></span>
          <span>特許: <strong>${state.patents || 0}/${kpi.patents}</strong></span>
          <span>対外発表: <strong>${state.pubsCount || 0}/${kpi.pubs}pt</strong></span>
          <span>退職者: <strong>${state.resignedCount}名</strong></span>
        </div>
        <div style="margin-top:8px;display:flex;gap:6px;align-items:center">
          <input id="inputRankName" type="text" maxlength="14" value="${window.LabUtils.escapeHtml(savedName)}" placeholder="室長名（14字以内）" style="flex:1;padding:6px 8px;border:1px solid var(--border);border-radius:6px;font-size:12px" />
          <button id="btnSubmitRank" class="btn-primary btn-sm">🏅 番付登録</button>
        </div>
        <div id="rankSubmitMsg" class="slot-sub" style="margin-top:4px"></div>
      </div>
      <h4 style="margin:10px 0 4px">🔓 裏の実験ノート（隠し性格6軸 答え合わせ）</h4>
      <table class="aar-table">
        <thead><tr><th>研究員</th><th>隠し性格（0-100）</th><th>裏実績</th></tr></thead>
        <tbody>${memberRows}</tbody>
      </table>
      <h4 style="margin:10px 0 4px">📜 表の社史（公式記録） vs 裏の実験ノート</h4>
      <div class="log-list">${aarRows}</div>
      ${activeEpilogueHtml}
      ${epilogueHtml}
      <div class="compat-note" style="margin-top:12px">
        <strong>🌐 同一マルチバース・シリーズ作品</strong><br/>
        <a href="https://mor826.github.io/taisei_ringi/" target="_blank" rel="noopener">大政稟議 1840–1870（起点 / ERE）</a> /
        <a href="https://mor826.github.io/tactical-command-td/" target="_blank" rel="noopener">TACTICAL COMMAND（同世界線・軍 / JPN-Mil）</a> /
        <a href="https://mor826.github.io/tactical-command-cic/" target="_blank" rel="noopener">TACTICAL COMMAND: CIC（別世界線 / CIC）</a>
      </div>
    `;

    const canReadArchive = (end.id !== 'dissolved' && end.id !== 'budget_fired') || (window.LabStorage.loadMeta().archiveUnlocked);
    const actionsHtml = `
      ${canReadArchive ? '<button id="btnOpenArchiveAAR" class="btn-secondary btn-block">📘 クリア特典『日本立憲連邦・産業R&D白書』を読む</button>' : ''}
      <button id="btnCopyFullLog" class="btn-secondary btn-block">📄 3年間の全記録・ログをまとめてコピー</button>
      <button id="btnCopyShare" class="btn-secondary btn-block">📋 X(140字)用ダイジェストをコピー</button>
      <button id="btnNewAfterEnd" class="btn-primary btn-block">もう一度、新しい研究室へ着任する</button>
    `;

    this.showEventModal('📊 3年間の総決算 ＆ 裏の実験ノート（AAR）', bodyHtml, actionsHtml, false);
    const xBtn = document.getElementById('btnCloseEvent');
    if (xBtn) xBtn.onclick = null;

    // クリップボードコピー（ローカルfile://環境でも動作するフォールバック付き）
    const copyTextSafe = (txt, btn, doneLabel) => {
      const done = () => { btn.textContent = doneLabel; };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(done).catch(() => {
          const ta = document.createElement('textarea');
          ta.value = txt; document.body.appendChild(ta); ta.select();
          try { document.execCommand('copy'); done(); } catch (e) {}
          document.body.removeChild(ta);
        });
      } else {
        const ta = document.createElement('textarea');
        ta.value = txt; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (e) {}
        document.body.removeChild(ta);
      }
    };

    const btnArc = document.getElementById('btnOpenArchiveAAR');
    if (btnArc) btnArc.onclick = () => window.LabApp.openArchiveLazy();
    const btnSubRank = document.getElementById('btnSubmitRank');
    if (btnSubRank && window.LabOnline) {
      btnSubRank.onclick = async () => {
        const nameInput = document.getElementById('inputRankName');
        const msgEl = document.getElementById('rankSubmitMsg');
        const pName = (nameInput.value || '').trim() || '名無しの室長';
        btnSubRank.disabled = true;
        msgEl.textContent = '送信中…';
        const res = await window.LabOnline.submitScore({
          playerName: pName,
          score: finalScore,
          profit: state.profit,
          endingTitle: end.title,
          difficulty: state.difficulty || 'normal',
          kpiDone
        });
        if (res.ok) {
          msgEl.textContent = res.mode === 'online' ? '✅ オンライン歴代室長番付へ登録しました！' : '✅ ローカル番付へ記録しました（GAS未設定のためローカル保存）';
        } else {
          msgEl.textContent = '⚠️ 登録に失敗しました（ローカルへ保存済み）';
          btnSubRank.disabled = false;
        }
      };
    }
    document.getElementById('btnCopyFullLog').onclick = () => {
      const lines = [];
      lines.push(`# ラボ・スケール（LAB SCALE）3年間プレイ記録`);
      lines.push(`- 任期終了：${window.LabState.formatDate(Math.min(state.turn, 36))}`);
      lines.push(`- 称号：『${end.title}』`);
      lines.push(`- 成績：累計利益 ${state.profit.toFixed(1)}億円 / 事業部信頼 ${state.trust} / 事業化(採用) ${launchedNow}/${launchGoal} / 特許 ${state.patents || 0}/${kpi.patents} / 対外発表 ${state.pubsCount || 0}/${kpi.pubs}pt / 退職者 ${state.resignedCount}名`);
      lines.push('');
      lines.push('## 研究員・隠し性格（0-100）答え合わせ');
      state.members.forEach(m => {
        const stLabel = m.resigned ? (m.promoted ? '[本社栄転]' : (m.dismissed ? '[懲戒解雇]' : (m.transferred ? '[配置転換]' : '[退職]'))) : '[在籍]';
        lines.push(`- ${m.name} ${stLabel} (${m.attrs.univ}/${m.attrs.degree}/${m.attrs.faculty}/${m.attrs.role}/${m.attrs.field})`);
        lines.push(`  地力:${m.hidden.skill} 学者:${m.hidden.scholar} 実験嫌:${m.hidden.deskBound} 浪費:${m.hidden.spender} 見栄:${m.hidden.vanity} 社会:${m.hidden.social} / 出張逃:${m.stats.totalTripEscapes} 無実験:${m.stats.totalMonthsNoBench} 研究不正:${m.stats.totalCaughtCount || 0} 規定違反:${m.stats.totalRuleViolations}`);
      });
      lines.push('');
      lines.push('## 表の社史 vs 裏の実験ノート（AAR）');
      state.aarEvents.forEach(e => {
        lines.push(`- [${e.date}] 表：${e.frontText} ／ 裏：${e.backText}`);
      });
      lines.push('');
      lines.push('## 月次ログ（時系列）');
      state.logs.slice().reverse().forEach(l => {
        lines.push(`- [${l.date}] ${l.text}`);
      });
      copyTextSafe(lines.join('\n'), document.getElementById('btnCopyFullLog'), '✅ 全記録をコピーしました！');
    };
    document.getElementById('btnCopyShare').onclick = () => {
      copyTextSafe(shareText, document.getElementById('btnCopyShare'), '✅ コピーしました！');
    };
    document.getElementById('btnNewAfterEnd').onclick = () => {
      window.LabApp.startNewGame();
    };
  }
};
