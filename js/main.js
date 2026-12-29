// メイン制御・イベントリスナー束ね・モーダルフロー
window.LabApp = {
  state: null,
  selectedDiff: 'normal',
  draftCtx: { reqId: null, memberId: null, guideId: null, draft: null },
  evalGrades: {},

  init() {
    const verEl = document.getElementById('startSubVersion');
    if (verEl && window.LAB_CONFIG && window.LAB_CONFIG.VERSION) {
      verEl.textContent = `LAB SCALE (Ver ${window.LAB_CONFIG.VERSION})`;
    }
    if (window.LabOnline) window.LabOnline.initAnalytics();
    const saved = window.LabStorage.load();
    if (saved && !saved.gameOver) {
      document.getElementById('btnContinue').classList.remove('hidden');
    }
    const meta = window.LabStorage.loadMeta();
    if (meta.archiveUnlocked) {
      document.getElementById('btnOpenArchiveTitle').classList.remove('hidden');
    }
    this.syncAudioUI();
    this.bindEvents();
  },

  syncAudioUI() {
    const a = window.LabAudio;
    document.getElementById('btnAudio').textContent = a.enabled ? '🔊' : '🔇';
    const chkBgm = document.getElementById('chkBgm');
    const chkSe = document.getElementById('chkSe');
    const rngVol = document.getElementById('rngVolume');
    const lblVol = document.getElementById('lblVolume');
    if (chkBgm) chkBgm.checked = a.bgmEnabled;
    if (chkSe) chkSe.checked = a.seEnabled;
    if (rngVol) rngVol.value = Math.round(a.volume * 100);
    if (lblVol) lblVol.textContent = `${Math.round(a.volume * 100)}%`;
  },

  // エンディング図鑑モーダルを開く
  openEncyclopediaModal() {
    const meta = window.LabStorage.loadMeta();
    const achieved = new Set(meta.endings || []);
    const allEnds = window.LAB_DATA.ENDINGS.concat([
      { id: 'dissolved', title: '中央研・探索グループ解散', desc: '事業部信頼ゼロによる途中解散エンド。' },
      { id: 'budget_fired', title: '二期連続赤字・PI更迭', desc: '半期決算で2期連続赤字を計上したことによる室長解任エンド。' }
    ]);
    const hintMap = {
      legend_lab: 'ヒント：累計利益5億以上・高信頼・部署KPI2つ以上を達成し退職者を抑えよう',
      solid_pi: 'ヒント：着実に事業化を進め、累計利益2.5億以上で任期を完走しよう',
      nobel_red: 'ヒント：事業化より学会発表・査読論文（12pt以上）を優先すると…？',
      slide_empire: 'ヒント：実務派の退職者が2名以上出てしまい、利益が伸び悩むと…？',
      patent_fortress: 'ヒント：事業化は届かずとも、特許出願を5件以上積み上げると…？',
      survived: 'ヒント：大ヒットも大炎上も回避して3年間を完走しよう',
      dissolved: 'ヒント：事業部からの信頼が0になると…？',
      budget_fired: 'ヒント：半期決算で2期連続の赤字を計上してしまうと…？'
    };
    const bodyHtml = `
      <p class="panel-hint">累計完走回数：<strong>${meta.clearedCount || 0}回</strong> ／ 達成エンディング：<strong>${achieved.size} / ${allEnds.length}</strong></p>
      <div class="card-stack">
        ${allEnds.map(e => {
          const ok = achieved.has(e.id);
          return `
            <div class="card ${ok ? 'ok-border' : ''}" style="padding:8px 10px;opacity:${ok ? 1 : 0.72}">
              <div class="member-name-row">
                <strong>${ok ? '🏆 ' + e.title : '🔒 ？？？（未達成）'}</strong>
                <span class="badge ${ok ? 'ok' : 'muted'}">${ok ? '達成済' : '未達成'}</span>
              </div>
              <div class="slot-sub" style="margin-top:3px">${ok ? e.desc : (hintMap[e.id] || '3年間の室長運営で特定条件を満たすと解放されます。')}</div>
            </div>
          `;
        }).join('')}
      </div>
    `;
    window.LabUI.showEventModal('🏆 エンディング図鑑', bodyHtml, '<button class="btn-primary btn-block" data-close="eventModal">閉じる</button>', true);
  },

  // 歴代室長番付モーダルを開く
  async openRankingModal() {
    window.LabUI.showEventModal('🏅 歴代室長番付', '<p class="panel-hint">番付を読み込み中…</p>', '<button class="btn-primary btn-block" data-close="eventModal">閉じる</button>', true);
    const res = window.LabOnline ? await window.LabOnline.fetchRanking(20) : { mode: 'local', items: [] };
    const modeLabel = res.mode === 'online' ? '🌐 オンライン全国番付' : '💾 ローカル番付（GAS未設定）';
    const rows = (res.items || []).map((it, idx) => `
      <tr>
        <td><strong>${idx + 1}</strong></td>
        <td>${window.LabUtils.escapeHtml(it.name)}<br/><span style="color:#64748b">${window.LabUtils.escapeHtml(it.difficulty || 'NORMAL')}</span></td>
        <td><strong>${Number(it.score || 0).toLocaleString()}pt</strong><br/><span style="color:#64748b">${window.LabUtils.escapeHtml(it.profit)}億</span></td>
        <td>${window.LabUtils.escapeHtml(it.ending || '')}</td>
      </tr>
    `).join('');
    const bodyHtml = `
      <div class="badge" style="margin-bottom:8px">${modeLabel}</div>
      ${rows
        ? `<table class="aar-table"><thead><tr><th>位</th><th>室長名</th><th>スコア</th><th>称号</th></tr></thead><tbody>${rows}</tbody></table>`
        : '<p class="panel-hint">まだ番付記録がありません。3年間を完走して最初の記録を刻みましょう！</p>'}
    `;
    window.LabUI.showEventModal('🏅 歴代室長番付（TOP 20）', bodyHtml, '<button class="btn-primary btn-block" data-close="eventModal">閉じる</button>', true);
  },

  // 特典白書を開く瞬間だけ動的ロード（TD由来の遅延ロード方式）
  openArchiveLazy() {
    const show = () => { if (window.LabArchive) window.LabArchive.open(); };
    if (window.LabArchive) return show();
    const ver = (window.LAB_CONFIG && window.LAB_CONFIG.ASSET_VER) || '20261227v11';
    window.LabUtils.loadScriptOnce(`js/archive.js?v=${ver}`)
      .then(show)
      .catch(() => alert('白書データの読み込みに失敗しました。'));
  },

  startNewGame() {
    window.LabAudio.stamp();
    window.LabAudio.startBgm();
    this.state = window.LabState.createInitialState(this.selectedDiff);
    if (window.LabOnline) window.LabOnline.trackEvent('game_start', { mode: 'new', difficulty: this.selectedDiff });
    window.LabStorage.save(this.state);
    document.getElementById('startModal').classList.add('hidden');
    window.LabUI.hideEventModal();
    window.LabUI.renderAll(this.state);
  },

  continueGame() {
    const saved = window.LabStorage.load();
    if (!saved) return this.startNewGame();
    window.LabAudio.click();
    window.LabAudio.startBgm();
    this.state = saved;
    if (window.LabOnline) window.LabOnline.trackEvent('game_start', { mode: 'continue', difficulty: saved.difficulty || 'normal' });
    document.getElementById('startModal').classList.add('hidden');
    window.LabUI.renderAll(this.state);
  },

  switchTab(tabName) {
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.dataset.tab === tabName));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
    if (tabName === 'logs' && this.state) window.LabRender.drawTrendChart(this.state);
  },

  // 3段伝言ゲーム：テーマ策定モーダルを開く
  openThemeDraftModal() {
    const freeMembers = window.LabState.getActiveMembers(this.state).filter(m => !m.themeId);
    if (freeMembers.length === 0) {
      window.LabUI.showEventModal('テーマ策定不可', '<p>現在、手が空いている研究員がいません（全員テーマ担当中）。</p>', '<button class="btn-primary btn-block" data-close="eventModal">閉じる</button>', true);
      return;
    }
    const reqs = this.state.availableRequests
      .map(id => window.LAB_DATA.BUSINESS_REQUESTS.find(r => r.id === id))
      .filter(Boolean);
    if (reqs.length === 0) {
      window.LabUI.showEventModal('リクエストなし', '<p>現在、事業部からの新規リクエスト枠がいっぱいです。</p>', '<button class="btn-primary btn-block" data-close="eventModal">閉じる</button>', true);
      return;
    }

    this.draftCtx = { reqId: reqs[0].id, memberId: freeMembers[0].id, guideId: reqs[0].piGuides[0].id, draft: null };
    this.renderThemeDraftStep1(reqs, freeMembers);
    document.getElementById('themeDraftModal').classList.remove('hidden');
  },

  renderThemeDraftStep1(reqs, freeMembers) {
    const req = reqs.find(r => r.id === this.draftCtx.reqId) || reqs[0];
    const body = document.getElementById('themeDraftBody');
    body.innerHTML = `
      <div class="palette-title">① 事業部からの大枠リクエスト（Must）を選択</div>
      <div class="card-stack" style="margin-bottom:10px">
        ${reqs.map(r => `
          <label class="card" style="cursor:pointer;border-color:${r.id === req.id ? 'var(--accent)' : 'var(--border)'}">
            <input type="radio" name="draftReq" value="${r.id}" ${r.id === req.id ? 'checked' : ''} />
            <strong>${r.title}</strong> <span class="badge">${r.potentialProfit}億</span>
            <div class="slot-sub">${r.division}：${r.mustDesc}</div>
            <div class="slot-sub">推奨：${r.reqField} / ${r.reqRole}</div>
          </label>
        `).join('')}
      </div>
      <div class="palette-title">② 担当研究員を選択</div>
      <div class="target-list" style="margin-bottom:10px">
        ${freeMembers.map(m => `
          <button class="tag-opt ${m.id === this.draftCtx.memberId ? 'selected' : ''}" data-draft-member="${m.id}">
            ${m.name}（${m.attrs.degree}/${m.attrs.role}/${m.attrs.field}）
          </button>
        `).join('')}
      </div>
      <div class="palette-title">③ PIの落とし込み方針を選択</div>
      <div class="card-stack" style="margin-bottom:12px">
        ${req.piGuides.map(g => `
          <label class="slot-item" style="cursor:pointer">
            <input type="radio" name="draftGuide" value="${g.id}" ${g.id === this.draftCtx.guideId ? 'checked' : ''} />
            <span style="font-size:12px">${g.label}</span>
          </label>
        `).join('')}
      </div>
      <button id="btnRunTelephone" class="btn-primary btn-block">研究員へ方針を伝達し、目標案を出させる</button>
    `;

    body.querySelectorAll('input[name="draftReq"]').forEach(el => {
      el.onchange = () => {
        this.draftCtx.reqId = el.value;
        const nextReq = reqs.find(r => r.id === el.value);
        this.draftCtx.guideId = nextReq.piGuides[0].id;
        this.renderThemeDraftStep1(reqs, freeMembers);
      };
    });
    body.querySelectorAll('[data-draft-member]').forEach(el => {
      el.onclick = () => {
        this.draftCtx.memberId = el.dataset.draftMember;
        this.renderThemeDraftStep1(reqs, freeMembers);
      };
    });
    body.querySelectorAll('input[name="draftGuide"]').forEach(el => {
      el.onchange = () => { this.draftCtx.guideId = el.value; };
    });
    document.getElementById('btnRunTelephone').onclick = () => {
      const selReq = reqs.find(r => r.id === this.draftCtx.reqId);
      const selGuide = selReq.piGuides.find(g => g.id === this.draftCtx.guideId) || selReq.piGuides[0];
      const selMember = window.LabState.getMemberById(this.state, this.draftCtx.memberId);
      this.draftCtx.draft = window.LabEvents.generateThemeDraft(selReq, selGuide, selMember);
      window.LabAudio.click();
      this.renderThemeDraftStep2(selMember, this.draftCtx.draft);
    };
  },

  renderThemeDraftStep2(member, draft) {
    const body = document.getElementById('themeDraftBody');
    body.innerHTML = `
      <div class="telephone-chain">
        <div class="chain-step corp">
          <div class="chain-label">① 会社・事業部の方針（Must）</div>
          <div>${draft.req.mustDesc}</div>
        </div>
        <div class="chain-arrow">▼ PIが噛み砕いて伝達 ▼</div>
        <div class="chain-step pi">
          <div class="chain-label">② PIの指導方針</div>
          <div>「${draft.piGuide.label}」</div>
        </div>
        <div class="chain-arrow">▼ ${member.name} が目標として書き起こした結果 ▼</div>
        <div class="chain-step sub ${draft.isDistorted ? 'distorted' : ''}">
          <div class="chain-label">③ 部下が立てた目標 ${draft.isDistorted ? '⚠️ 曲解発生！' : '✅ ニーズ合致'}</div>
          <div><strong>${draft.proposalText}</strong></div>
        </div>
      </div>
      <div class="report-box" style="margin-bottom:12px">
        <strong>${member.name}の言い分：</strong>${draft.pushbackLine}
      </div>
      <div class="menu-stack">
        ${draft.isDistorted ? `
          <button class="btn-danger btn-block" data-commit-draft="force_must">差し戻して事業ニーズへ強制修正（本人モチベ急落リスク）</button>
          <button class="btn-secondary btn-block" data-commit-draft="compromise">折衷案で握る（ほどほどの適合度・モチベ維持）</button>
          <button class="btn-primary btn-block" data-commit-draft="allow_will">このまま承認する（本人は爆速・レビュー炎上リスク）</button>
        ` : `
          <button class="btn-primary btn-block" data-commit-draft="allow_will">素晴らしい！この目標で着工を承認する</button>
        `}
      </div>
    `;
    body.querySelectorAll('[data-commit-draft]').forEach(btn => {
      btn.onclick = () => {
        window.LabEvents.commitThemeDraft(this.state, draft, btn.dataset.commitDraft);
        window.LabAudio.stamp();
        document.getElementById('themeDraftModal').classList.add('hidden');
        window.LabStorage.save(this.state);
        window.LabUI.renderAll(this.state);
      };
    });
  },

  // 半期査定モーダルを開く（CIC式相対評価バランス＋自己評価vs客観エビデンス＋FB選択）
  openSemiannualEvalModal() {
    const allActive = window.LabState.getActiveMembers(this.state);
    const active = allActive.filter(m => (m.joinedTurn || 1) < this.state.turn);
    const newcomers = allActive.filter(m => (m.joinedTurn || 1) >= this.state.turn);
    this.evalGrades = {};
    const evalFBs = {};
    const selfEvals = {};
    const selfGrades = {};
    const balancePt = { S: 2, A: 1, B: 0, C: -1 };
    active.forEach(m => {
      this.evalGrades[m.id] = 'B';
      evalFBs[m.id] = 'standard';
      selfEvals[m.id] = window.LabEvents.generateSelfEvaluation(this.state, m);
      selfGrades[m.id] = selfEvals[m.id].grade;
    });

    const renderBody = () => {
      const sCount = Object.values(this.evalGrades).filter(g => g === 'S').length;
      const totalBal = active.reduce((acc, m) => acc + (balancePt[this.evalGrades[m.id] || 'B'] || 0), 0);
      const balBanner = totalBal > 0
        ? `<div class="inline-alert" style="background:var(--danger-soft);border-color:#fca5a5;color:#991b1b">⚖️ <strong>人事部バランス超過（+${totalBal}）</strong>：S(+2)/A(+1)を付けたらC(-1)で相殺しないと人事部から指導が入ります（このまま確定すると事業部信頼 -${totalBal * 6}）</div>`
        : `<div class="compat-note" style="margin-bottom:8px">⚖️ <strong>人事部バランス：${totalBal === 0 ? '±0（適正）' : totalBal + '（厳格・適正）'}</strong>（S:+2 / A:+1 / B:0 / C:-1）</div>`;
      const newcomerNote = newcomers.length > 0
        ? `<div class="compat-note" style="margin-top:8px">※今月着任の ${newcomers.map(m => m.name).join('・')} は今期査定の対象外です。</div>`
        : '';

      const bodyHtml = `
        <p class="panel-hint">自己評価と客観エビデンス（特許・PIお守り含む）を見比べ、査定と<strong>評価FBコメント</strong>を選んでください。</p>
        ${balBanner}
        <div class="card-stack">
          ${active.map(m => {
            const se = selfEvals[m.id];
            const ps = se.ps;
            const th = m.themeId ? window.LabState.getThemeById(this.state, m.themeId) : null;
            return `
              <div class="card" style="padding:9px">
                <div class="member-name-row">
                  <div>
                    <strong>${m.name}</strong>
                    <span class="badge warn" style="margin-left:4px">自己評価 ${se.grade}</span>
                    ${m.isElite ? '<span class="badge danger" style="margin-left:4px">🎖️本社期待(C厳禁)</span>' : ''}
                  </div>
                  <div class="eval-btns">
                    ${['S', 'A', 'B', 'C'].map(g => `
                      <button class="eval-btn ${this.evalGrades[m.id] === g ? 'active-' + g : ''}" data-eval-m="${m.id}" data-eval-g="${g}">${g}</button>
                    `).join('')}
                  </div>
                </div>
                <div class="slot-sub" style="margin-top:4px;color:var(--text-main)">「${se.comment}」</div>
                <div class="report-meta" style="margin-top:6px;padding-top:5px;border-top:1px dashed var(--border-light)">
                  <span>経費: <strong>${ps.spend}万</strong></span>
                  <span>DR主担: <strong>${ps.drCount}回(通過${ps.drPassCount})</strong></span>
                  <span>特許: <strong>${ps.patents || 0}件</strong></span>
                  <span>筆頭論文: <strong>${ps.papers}報</strong></span>
                  <span>学会: <strong>${ps.conferences}件</strong></span>
                  ${(ps.subContrib || 0) > 0 ? `<span>共著/支援: <strong>${ps.subContrib}件</strong></span>` : ''}
                  <span>進捗: <strong>${th ? Math.round(th.claimedProgress) + '%' : '-'}</strong></span>
                  ${(ps.piCare || 0) > 0 ? `<span class="suspicious">☕PIお守り:${ps.piCare}回</span>` : ''}
                  ${(ps.caughtCount || 0) > 0 ? `<span class="suspicious">🔬研究不正/不備:${ps.caughtCount}回</span>` : ''}
                  ${ps.ruleViolations > 0 ? `<span class="suspicious">🚨会社規定違反:${ps.ruleViolations}回</span>` : ''}
                </div>
                ${m.tags.length > 0 ? `<div class="sticky-row">${m.tags.map(t => `<span class="sticky-tag">${t}</span>`).join('')}</div>` : ''}
                <div style="margin-top:6px">
                  <select data-eval-fb="${m.id}" style="width:100%;padding:5px 7px;border:1px solid var(--border);border-radius:6px;font-size:11.5px;background:#fff">
                    ${window.LabEvents.EVAL_FEEDBACKS.map(f => `
                      <option value="${f.id}" ${evalFBs[m.id] === f.id ? 'selected' : ''}>FB：${f.label}</option>
                    `).join('')}
                  </select>
                </div>
              </div>
            `;
          }).join('')}
        </div>
        ${newcomerNote}
        ${sCount > 1 ? '<div class="inline-alert" style="margin-top:8px">⚠️ S評価は1名までにしてください！</div>' : ''}
      `;
      const actionsHtml = `<button id="btnSubmitEval" class="btn-primary btn-block" ${sCount > 1 ? 'disabled' : ''}>査定とFBを確定して面談結果を見る</button>`;
      window.LabUI.showEventModal('🏅 半期査定面談（相対評価 ＆ FB）', bodyHtml, actionsHtml, false);

      document.querySelectorAll('[data-eval-m]').forEach(btn => {
        btn.onclick = () => {
          this.evalGrades[btn.dataset.evalM] = btn.dataset.evalG;
          window.LabAudio.click();
          renderBody();
        };
      });
      document.querySelectorAll('[data-eval-fb]').forEach(sel => {
        sel.onchange = () => { evalFBs[sel.dataset.evalFb] = sel.value; };
      });
      const submitBtn = document.getElementById('btnSubmitEval');
      if (submitBtn) {
        submitBtn.onclick = () => {
          const msgs = window.LabEvents.applySemiannualEval(this.state, this.evalGrades, selfGrades, evalFBs);
          window.LabAudio.stamp();
          window.LabStorage.save(this.state);
          window.LabUI.renderAll(this.state);
          if (this.state.gameOver && this.state.ending) {
            window.LabStorage.recordEnding(this.state.ending.id);
            if (window.LabOnline) {
              window.LabOnline.trackEvent('ending_reached', {
                ending_id: this.state.ending.id,
                difficulty: this.state.difficulty || 'normal',
                profit: this.state.profit,
                score: window.LabEvents.computeScore(this.state)
              });
            }
            window.LabUI.showEventModal(
              '🚨 二期連続赤字・PI更迭通告',
              `<div class="log-list">${msgs.map(msg => `<div class="log-item">${window.LabUtils.escapeHtml(msg)}</div>`).join('')}</div>`,
              '<button id="btnGoFiredAAR" class="btn-danger btn-block">総決算・裏の実験ノート（AAR）へ</button>',
              false
            );
            document.getElementById('btnGoFiredAAR').onclick = () => window.LabUI.showEndingAAR(this.state);
            return;
          }
          window.LabUI.showEventModal(
            '📋 査定面談リアクション ＆ 次期予算配賦',
            `<div class="log-list">${msgs.map(msg => `<div class="log-item">${window.LabUtils.escapeHtml(msg)}</div>`).join('')}</div>`,
            '<button class="btn-primary btn-block" data-close="eventModal">確認</button>',
            true
          );
        };
      }
    };
    renderBody();
  },

  // 現行犯摘発モーダル（1回目＝厳重注意/担当外し/ソフト是正、2回目以降＝人事案件解禁）
  openCaughtIncidentModal(incidents, onAllDone) {
    if (!incidents || incidents.length === 0) {
      if (onAllDone) onAllDone();
      return;
    }
    const inc = incidents[0];
    const rest = incidents.slice(1);
    const m = window.LabState.getMemberById(this.state, inc.memberId);
    const th = window.LabState.getThemeById(this.state, inc.themeId);
    if (!m) return this.openCaughtIncidentModal(rest, onAllDone);

    const isRepeat = (inc.priorCount || 0) >= 1;
    const title = isRepeat
      ? `🏛️ 【再犯・人事案件】${m.name}の虚偽報告・ノート不備`
      : `🚨 【現行犯摘発】${m.name}の実験ノート不備・過大申告`;
    const issueList = [];
    if (inc.isOverclaim) issueList.push(`深刻な過大申告（申告 ${inc.claimedProgress}% に対し実態 ${inc.trueProgress}%）`);
    if (inc.specFudgeCount > 0) {
      const lbl = (inc.specFudgeLabels && inc.specFudgeLabels.length > 0) ? `（${inc.specFudgeLabels.join('・')}）` : '';
      issueList.push(`顧客スペック${inc.specFudgeCount}項目の実測値を水増し報告していた${lbl}`);
    }
    if (inc.isBlankNote) issueList.push('実験ノートが白紙に近い（特許証拠保全・研究不正リスク）');
    if (inc.isScholarNoNote) issueList.push('論文にはうるさいのに実験ノートを一切取っておらず、付箋と頭の中だけで管理していた（特許証跡・再現性ゼロ）');
    if (issueList.length === 0) issueList.push('実験データと報告内容に重大な乖離が検出された');

    const bodyHtml = `
      <div class="inline-alert" style="background:var(--danger-soft);border-color:#fca5a5;color:#991b1b">
        <strong>${m.name}</strong>（担当：${th ? th.title : '-'}）の抜き打ち視察で重大な問題が発覚しました！<br/>
        ・${issueList.join('<br/>・')}
        ${isRepeat ? `<br/><strong>⚠️ 今回で ${inc.priorCount + 1}回目 の摘発（再犯）です。人事部・コンプライアンス案件として正式に処断できます！</strong>` : ''}
      </div>
      <p class="panel-hint">このまま放置すると製品化会議の炎上や査読不正に直結します。PIとしてどう対処しますか？</p>
    `;

    const actionsHtml = `
      ${isRepeat ? `<button class="btn-danger btn-block" data-caught-choice="hr_transfer">🏛️ 人事部へ正式報告・他部署へ配置転換（信頼-4 / ラボから正式追放）</button>` : ''}
      <button class="btn-danger btn-block" data-caught-choice="strict_watch">💢 厳重注意 ＆ 3ヶ月間の毎朝ノート提出命令（進捗真値化・規定違反+1・モチベ急落）</button>
      <button class="btn-secondary btn-block" data-caught-choice="remove_theme">🔄 テーマ担当から即外す（進捗真値化・規定違反+1）</button>
      <button class="btn-secondary btn-block" data-caught-choice="soft">🤝 個別面談でソフトに是正（進捗真値化・PIお守り+1・再発リスク残）</button>
    `;

    window.LabUI.showEventModal(title, bodyHtml, actionsHtml, false);
    document.querySelectorAll('[data-caught-choice]').forEach(btn => {
      btn.onclick = () => {
        window.LabEvents.resolveCaughtIncident(this.state, inc, btn.dataset.caughtChoice);
        window.LabAudio.stamp();
        window.LabUI.hideEventModal();
        window.LabStorage.save(this.state);
        window.LabUI.renderAll(this.state);
        this.openCaughtIncidentModal(rest, onAllDone);
      };
    });
  },

  // ガチ捏造（画像流用・データ改ざん）を水際で発見したときの厳罰モーダル（相手に反論権ゼロ）
  openHardFraudModal(req) {
    const m = window.LabState.getMemberById(this.state, req.memberId);
    if (!m) return;
    const degWarn = m.attrs.degree !== '修士' ? `（社外に出ていれば${m.attrs.degree}の学位没収＆採用ルート凍結レベル！）` : '（社外に出ていれば会社信用崩壊＆採用ルート凍結レベル！）';
    const bodyHtml = `
      <div class="inline-alert" style="background:var(--danger-soft);border-color:#fca5a5;color:#991b1b">
        <strong>🚨 改稿で直せるレベルではない「ガチの研究不正」を検出！</strong><br/>
        生データ照合の結果：<strong>${req.fraudReason}</strong><br/>
        ${degWarn}<br/>
        ※これに関しては${m.name}に反論する権利は1mmもありません。
      </div>
    `;
    const actionsHtml = `
      <button class="btn-danger btn-block" data-hardfraud-act="scold">🤬 激怒お叱り・原稿即却下＆3ヶ月監視（反論権ゼロ・規定違反+2・自己評価C確定）</button>
      <button class="btn-danger btn-block" data-hardfraud-act="ethics">⚖️ 研究倫理委員会へ正式通報・懲戒追放（社外流出前のため信頼-2 / ラボから追放）</button>
    `;
    window.LabUI.showEventModal(`🚨 ガチ研究不正・水際発覚：${m.name}`, bodyHtml, actionsHtml, false);

    document.querySelectorAll('[data-hardfraud-act]').forEach(btn => {
      btn.onclick = () => {
        req.status = 'rejected';
        req.verified = true;
        req.locked = true; // 確定ロック（後から再承認できないように）
        if (btn.dataset.hardfraudAct === 'scold') {
          m.watchMonths = 3;
          m.motivation = Math.max(5, m.motivation - 12); // 反論権ゼロで平謝り
          m.stats.totalRuleViolations = (m.stats.totalRuleViolations || 0) + 2;
          m.stats.totalCaughtCount = (m.stats.totalCaughtCount || 0) + 1;
          if (m.periodStats) {
            m.periodStats.ruleViolations = (m.periodStats.ruleViolations || 0) + 2;
            m.periodStats.caughtCount = (m.periodStats.caughtCount || 0) + 2; // 自己評価C確定
          }
          window.LabState.addLog(this.state, `🤬 【激怒お叱り・捏造未遂阻止】${m.name}の「${req.kindLabel}」の捏造を水際で摘発！反論を一切許さず原稿を叩き返し、3ヶ月厳重監視＆規定違反記録とした。`, 'danger');
        } else {
          m.resigned = true;
          m.dismissed = true;
          m.stats.totalCaughtCount = (m.stats.totalCaughtCount || 0) + 1;
          if (m.themeId) {
            const th = window.LabState.getThemeById(this.state, m.themeId);
            if (th) th.memberIds = th.memberIds.filter(id => id !== m.id);
            m.themeId = null;
          }
          this.state.pendingRequests = (this.state.pendingRequests || []).filter(r => !(r.memberId === m.id && r.status === 'pending'));
          this.state.trust = Math.max(0, this.state.trust - 2);
          window.LabState.getActiveMembers(this.state).forEach(other => {
            if (other.hidden.scholar >= 62) {
              other.piTrust = Math.min(100, other.piTrust + 15);
              other.motivation = Math.min(100, other.motivation + 12);
            } else {
              other.piTrust = Math.min(100, other.piTrust + 6);
            }
          });
          window.LabState.addLog(this.state, `⚖️ 【研究倫理委員会へ通報】${m.name}の捏造未遂を正式通報し懲戒追放。社外流出を水際で防ぎ、学者肌のメンバーから強い敬意を集めた（信頼-2）。`, 'danger');
          window.LabState.addAAR(
            this.state,
            `${m.name}が社内コンプライアンス規定違反により懲戒処分`,
            `PIが生データ精査で「${req.fraudReason}」を水際で発見し、社外流出前に研究倫理委員会へ通報した`
          );
        }
        window.LabAudio.stamp();
        window.LabUI.hideEventModal();
        window.LabStorage.save(this.state);
        window.LabUI.renderAll(this.state);
      };
    });
  },

  // 東京本社・上層部の横やりイベントモーダル（栄転引き抜き / 3タイプ役員視察 / 予算シーリング / 年度末押し付け）
  openHqEventModal(ev) {
    if (!ev) return;
    if (ev.kind === 'hq_poach') {
      const m = window.LabState.getMemberById(this.state, ev.memberId);
      if (!m || m.resigned) return;
      const bodyHtml = `
        <div class="inline-alert" style="background:#eff6ff;border-color:#93c5fd;color:#1e3a8a">
          <strong>✈️ 東京本社・技術企画部からの栄転引き抜き辞令</strong><br/>
          「室長、お宅で高い査定（S/A評価）を取り続けている <strong>${window.LabUtils.escapeHtml(m.name)}</strong> 君を、ぜひ東京本社の技術企画部へ栄転させたい！異論はないね？」
        </div>
        <p style="font-size:12.5px;margin:8px 0;color:var(--text-muted)">
          ※能力の実態ではなく<strong>これまでの高い査定実績</strong>を見て本社が目を付けました。快く送り出せば円満栄転（退職者カウントなし・信頼+8・感謝予算+40万）。もし実は「口だけマン」なら、本社へババを押し付ける絶好のチャンスかも…？
        </p>
      `;
      const actionsHtml = `
        <button id="btnPoachSend" class="btn-primary btn-block">✈️ 快く東京本社へ送り出す（栄転異動・信頼+8 / 予算+40万）</button>
        <button id="btnPoachKeep" class="btn-secondary btn-block">🛑 必死に慰留してラボへ残す（信頼-8 / 本人モチベ-12）</button>
      `;
      window.LabUI.showEventModal('✈️ 東京本社からの栄転引き抜き打診', bodyHtml, actionsHtml, false);
      document.getElementById('btnPoachSend').onclick = () => {
        m.resigned = true;
        m.promoted = true;
        if (m.themeId) {
          const th = window.LabState.getThemeById(this.state, m.themeId);
          if (th) th.memberIds = th.memberIds.filter(id => id !== m.id);
          m.themeId = null;
        }
        this.state.pendingRequests = (this.state.pendingRequests || []).filter(r => !(r.memberId === m.id && r.status === 'pending'));
        this.state.trust = Math.min(100, this.state.trust + 8);
        this.state.budget += 40;
        const isBaba = m.hidden.deskBound >= 65 || m.hidden.skill < 48;
        window.LabState.addLog(this.state, `✈️ 【本社栄転】${m.name}を東京本社・技術企画部へ快く送り出した（信頼+8 / 感謝予算+40万）。`, 'good');
        window.LabState.addAAR(
          this.state,
          `${m.name}が高査定を評価され東京本社・技術企画部へ栄転`,
          isBaba
            ? `裏では実験嫌い${m.hidden.deskBound}・地力${m.hidden.skill}の口だけマンだったが、高査定連発で東京本社へ見事にババを押し付けた！`
            : `頼れる実力派（地力${m.hidden.skill}）をS/A査定し続けた結果、東京本社に引き抜かれてしまった`
        );
        window.LabAudio.stamp();
        window.LabUI.hideEventModal();
        window.LabStorage.save(this.state);
        window.LabUI.renderAll(this.state);
      };
      document.getElementById('btnPoachKeep').onclick = () => {
        const isCar = window.LabPersonnel && window.LabPersonnel.isCareerist(m);
        m.motivation = Math.max(5, m.motivation - (isCar ? 22 : 12));
        if (isCar) m.piTrust = Math.max(0, (m.piTrust || 50) - 15);
        m.highEvalScore = 0;
        this.state.trust = Math.max(0, this.state.trust - 8);
        window.LabState.addLog(
          this.state,
          `🛑 【引き抜き慰留】${m.name}の本社栄転を「今期プロジェクト完了まで」と必死に止めた（信頼-8 / 本人モチベ-${isCar ? 22 : 12}${isCar ? '・出世志向のため深く恨まれた！' : ''}）。`,
          'warn'
        );
        window.LabAudio.alert();
        window.LabUI.hideEventModal();
        window.LabStorage.save(this.state);
        window.LabUI.renderAll(this.state);
      };
      return;
    }

    if (ev.kind === 'exec_inspect') {
      const infoMap = {
        boardroom: {
          title: '🏛️ 役員視察ツアー（会議室プレゼン重視型）',
          desc: '東京本社から<strong>文系専務</strong>が視察に来訪！「会議室で30分プレゼンを聞かせてくれたまえ。資料の分かりやすさと会社規定の遵守ぶりを重視するよ」',
          hint: '💡 ヒント：実験の中身より<strong>スライド力・口の上手さ・社会人力</strong>が見られます！'
        },
        lab_floor: {
          title: '🏛️ 役員視察ツアー（現場ラボ・安全規律重視型）',
          desc: '東京本社から<strong>製造・安全担当常務</strong>が視察に来訪！「会議室のスライドはいい。今すぐ実験室のドラフトと実験ノートを見せてくれ！」',
          hint: '💡 ヒント：<strong>日頃から実験台に立っている真面目さ・安全規律</strong>が見られます（口だけマンは即バレ）！'
        },
        tech_deep: {
          title: '🏛️ 役員視察ツアー（技術フェロー深掘り型）',
          desc: '東京本社から<strong>博士号持ちの技術フェロー役員</strong>が視察に来訪！「読める資料は前提として、反応機構とデータの本質まで容赦なく質問させてもらうぞ」',
          hint: '💡 ヒント：最低限の資料力（社会人力）を前提に、<strong>研究能力（地力）の高さ</strong>が試されます！'
        }
      };
      const info = infoMap[ev.inspType] || infoMap.boardroom;
      const active = window.LabState.getActiveMembers(this.state);
      const bodyHtml = `
        <div class="inline-alert" style="background:#fffbeb;border-color:#fcd34d;color:#92400e">
          ${info.desc}
        </div>
        <p style="font-size:12px;margin:8px 0;color:var(--text-muted)">${info.hint}</p>
        <p style="font-size:12.5px;font-weight:700;margin:6px 0">対応・発表者に指名する研究員を選んでください：</p>
        <div class="card-stack">
          ${active.map(m => `
            <button class="btn-secondary btn-block" style="text-align:left" data-exec-pick="${m.id}">
              <strong>${window.LabUtils.escapeHtml(m.name)}</strong>（${m.attrs.degree}/${m.attrs.faculty}/${m.attrs.role}）${m.isElite ? ' 🎖️本社期待枠' : ''}
            </button>
          `).join('')}
        </div>
      `;
      window.LabUI.showEventModal(info.title, bodyHtml, '', false);
      document.querySelectorAll('[data-exec-pick]').forEach(btn => {
        btn.onclick = () => {
          const res = window.LabEvents.resolveExecutiveInspection(this.state, ev.inspType, btn.dataset.execPick);
          if (res.tone === 'good') window.LabAudio.success();
          else window.LabAudio.alert();
          window.LabStorage.save(this.state);
          window.LabUI.renderAll(this.state);
          window.LabUI.showEventModal(
            `🏛️ 視察結果：${res.title}`,
            `<p style="font-size:13px">${window.LabUtils.escapeHtml(res.text)}</p>`,
            '<button class="btn-primary btn-block" data-close="eventModal">確認</button>',
            true
          );
        };
      });
      return;
    }

    if (ev.kind === 'budget_ceiling') {
      const amt = ev.amount || 45;
      const half = Math.round(amt / 2);
      const bodyHtml = `
        <div class="inline-alert" style="background:var(--danger-soft);border-color:#fca5a5;color:#991b1b">
          <strong>💸 東京本社経理部からの「期中一律予算シーリング」通達</strong><br/>
          「他事業部の業績悪化に伴い、全社一律で研究予算を緊急回収します。お宅のグループから <strong>${amt}万円</strong> を今すぐ返納してください！」
        </div>
        <p style="font-size:12.5px;margin:8px 0;color:var(--text-muted)">赤字転落が危うい場合は、予定タブの「✂️ 倹約令」発令も検討してください。</p>
      `;
      const actionsHtml = `
        <button id="btnCeilAccept" class="btn-danger btn-block">💸 潔く ${amt}万円 を返納する（信頼 +4）</button>
        <button id="btnCeilResist" class="btn-secondary btn-block">🛡️ 現場死守を訴えて ${half}万円 に値切る（信頼 -6）</button>
      `;
      window.LabUI.showEventModal('💸 期中予算シーリング（緊急没収）', bodyHtml, actionsHtml, false);
      document.getElementById('btnCeilAccept').onclick = () => {
        this.state.budget -= amt;
        this.state.trust = Math.min(100, this.state.trust + 4);
        window.LabState.addLog(this.state, `💸 【期中予算シーリング】本社経理へ ${amt}万円 を緊急返納した（信頼 +4）。`, 'warn');
        window.LabAudio.alert();
        window.LabUI.hideEventModal();
        window.LabStorage.save(this.state);
        window.LabUI.renderAll(this.state);
      };
      document.getElementById('btnCeilResist').onclick = () => {
        this.state.budget -= half;
        this.state.trust = Math.max(0, this.state.trust - 6);
        window.LabState.addLog(this.state, `🛡️ 【シーリング抵抗】本社経理へ必死に掛け合い返納額を ${half}万円 に抑えた（信頼 -6）。`, 'warn');
        window.LabAudio.click();
        window.LabUI.hideEventModal();
        window.LabStorage.save(this.state);
        window.LabUI.renderAll(this.state);
      };
      return;
    }

    if (ev.kind === 'budget_dump') {
      const amt = ev.amount || 45;
      const bodyHtml = `
        <div class="inline-alert" style="background:#f0fdf4;border-color:#86efac;color:#166534">
          <strong>💰 年度末の「謎の余剰予算押し付け」通達</strong><br/>
          「東京本社で他部署の予算が余ってしまってね！3月末までに使い切ってくれるなら <strong>+${amt}万円</strong> をそちらへ回すよ！（※ただし3月末で残高リセット対象＆使途報告書必須）」
        </div>
      `;
      const actionsHtml = `
        <button id="btnDumpTake" class="btn-primary btn-block">💰 ありがたく +${amt}万円 を受け取る（全員モチベ +5 / 年度末消化に注意）</button>
        <button id="btnDumpDecline" class="btn-secondary btn-block">🙅 無駄遣いはしないと辞退する（信頼 +5 / 浪費癖モチベ -6）</button>
      `;
      window.LabUI.showEventModal('💰 年度末の謎の予算押し付け', bodyHtml, actionsHtml, false);
      document.getElementById('btnDumpTake').onclick = () => {
        this.state.budget += amt;
        window.LabState.getActiveMembers(this.state).forEach(m => { m.motivation = Math.min(100, m.motivation + 5); });
        window.LabState.addLog(this.state, `💰 【年度末予算押し付け】本社から +${amt}万円 の年度末特別枠を受領（全員モチベ+5）。`, 'good');
        window.LabAudio.success();
        window.LabUI.hideEventModal();
        window.LabStorage.save(this.state);
        window.LabUI.renderAll(this.state);
      };
      document.getElementById('btnDumpDecline').onclick = () => {
        this.state.trust = Math.min(100, this.state.trust + 5);
        window.LabState.getActiveMembers(this.state).forEach(m => {
          if (m.hidden.spender >= 60) m.motivation = Math.max(5, m.motivation - 6);
        });
        window.LabState.addLog(this.state, `🙅 【余剰予算辞退】「必要な分だけで十分」と年度末押し付けを辞退し経理から感心された（信頼 +5）。`, 'info');
        window.LabAudio.click();
        window.LabUI.hideEventModal();
        window.LabStorage.save(this.state);
        window.LabUI.renderAll(this.state);
      };
      return;
    }

    if (ev.kind === 'career_bypass') {
      const m = window.LabState.getMemberById(this.state, ev.memberId);
      const th = window.LabState.getThemeById(this.state, ev.themeId);
      if (!m || m.resigned || !th || th.status !== 'active') return;
      const bodyHtml = `
        <div class="inline-alert" style="background:#fffbeb;border-color:#fcd34d;color:#92400e">
          <strong>📞 出世志向トラブル：PIを飛び越えて東京本社役員へ直訴！</strong><br/>
          「室長！昨日、東京本社の常務と直接お話ししまして！『${window.LabUtils.escapeHtml(th.title)}、想定より安く早く量産できます』ってアツく売り込んできましたよ！（ドヤ顔）」
        </div>
        <p style="font-size:12.5px;margin:8px 0;color:var(--text-muted)">指揮系統を無視して役員へ盛った約束をしてしまったようです。どう対処しますか？</p>
      `;
      const actionsHtml = `
        <button id="btnBypassScold" class="btn-danger btn-block">💢 指揮系統無視を厳重注意し本社へ訂正（信頼-3 / 本人モチベ-15・規定違反+1）</button>
        <button id="btnBypassRide" class="btn-secondary btn-block">😅 役員の手前そのまま乗っかる（信頼+6 / 顧客コスト目標+5厳格化・同僚モチベ-6）</button>
      `;
      window.LabUI.showEventModal(`📞 PI飛び越し役員直訴：${m.name}`, bodyHtml, actionsHtml, false);
      document.getElementById('btnBypassScold').onclick = () => {
        this.state.trust = Math.max(0, this.state.trust - 3);
        m.motivation = Math.max(5, m.motivation - 15);
        m.stats.totalRuleViolations = (m.stats.totalRuleViolations || 0) + 1;
        if (m.periodStats) m.periodStats.ruleViolations = (m.periodStats.ruleViolations || 0) + 1;
        window.LabState.addLog(this.state, `💢 【直訴を厳重注意】${m.name}のPI飛び越し役員直訴を叱責し本社へ訂正を入れた（信頼-3 / 規定違反+1）。`, 'warn');
        window.LabAudio.alert();
        window.LabUI.hideEventModal();
        window.LabStorage.save(this.state);
        window.LabUI.renderAll(this.state);
      };
      document.getElementById('btnBypassRide').onclick = () => {
        this.state.trust = Math.min(100, this.state.trust + 6);
        m.motivation = Math.min(100, m.motivation + 8);
        window.LabEvents.ensureThemeSpecs(th);
        const cSp = (th.specs || []).find(s => s.key === 'cost');
        if (cSp) { cSp.trueTarget = Math.min(96, cSp.trueTarget + 5); cSp.revealed = true; }
        window.LabState.getActiveMembers(this.state).forEach(o => { if (o.id !== m.id) o.motivation = Math.max(5, o.motivation - 6); });
        window.LabState.addLog(this.state, `😅 【役員直訴に便乗】${m.name}の大風呂敷に合わせて本社ウケを確保（信頼+6）したが、『${th.title}』のコスト目標が+5厳格化した。`, 'warn');
        window.LabAudio.stamp();
        window.LabUI.hideEventModal();
        window.LabStorage.save(this.state);
        window.LabUI.renderAll(this.state);
      };
      return;
    }

    if (ev.kind === 'career_dx_wg') {
      const m = window.LabState.getMemberById(this.state, ev.memberId);
      const th = window.LabState.getThemeById(this.state, ev.themeId);
      if (!m || m.resigned) return;
      const bodyHtml = `
        <div class="inline-alert" style="background:#eff6ff;border-color:#93c5fd;color:#1e3a8a">
          <strong>🤝 出世志向トラブル：「全社横断DX推進WG」へ勝手に立候補！</strong><br/>
          「室長！東京本社主導の『全社DX・広報推進タスクフォース』に立候補して選ばれました！役員に顔が売れるチャンスなので、今月は会議優先でラボを抜けますね！」
        </div>
        <p style="font-size:12.5px;margin:8px 0;color:var(--text-muted)">認めれば本社ウケが上がり本人の栄転引き抜きにも近づきますが、実験稼働が落ちて同僚の不満が溜まります。</p>
      `;
      const actionsHtml = `
        <button id="btnDxAllow" class="btn-primary btn-block">🤝 認めて送り出す（信頼+6 / 本人モチベ+12・栄転スコア+1 / 進捗-6%・同僚モチベ-5）</button>
        <button id="btnDxDeny" class="btn-secondary btn-block">🛑 目の前のテーマに専念させる（現場納得 / 本人モチベ-14・信頼-3）</button>
      `;
      window.LabUI.showEventModal(`🤝 全社横断WGへ勝手立候補：${m.name}`, bodyHtml, actionsHtml, false);
      document.getElementById('btnDxAllow').onclick = () => {
        this.state.trust = Math.min(100, this.state.trust + 6);
        m.motivation = Math.min(100, m.motivation + 12);
        m.highEvalScore = (m.highEvalScore || 0) + 1;
        if (th && th.status === 'active') th.trueProgress = Math.max(0, th.trueProgress - 6);
        window.LabState.getActiveMembers(this.state).forEach(o => { if (o.id !== m.id) o.motivation = Math.max(5, o.motivation - 5); });
        window.LabState.addLog(this.state, `🤝 【全社DXタスクフォース参加承認】${m.name}の社内政治活動を認めた（信頼+6 / 栄転スコア+1 / 同僚からは不満の声）。`, 'info');
        window.LabAudio.click();
        window.LabUI.hideEventModal();
        window.LabStorage.save(this.state);
        window.LabUI.renderAll(this.state);
      };
      document.getElementById('btnDxDeny').onclick = () => {
        this.state.trust = Math.max(0, this.state.trust - 3);
        m.motivation = Math.max(5, m.motivation - 14);
        m.piTrust = Math.max(0, (m.piTrust || 50) - 10);
        window.LabState.addLog(this.state, `🛑 【全社WG辞退命令】${m.name}にラボ業務専念を命じた（現場は安堵 / 本人は不満・信頼-3）。`, 'warn');
        window.LabAudio.alert();
        window.LabUI.hideEventModal();
        window.LabStorage.save(this.state);
        window.LabUI.renderAll(this.state);
      };
    }
  },

  // 月の始まりに営業部長から届く「⚔️ 最終顧客コンペ緊急招集」大型ポップアップ（一発勝負・役員肝いり念押し付き）
  openFinalCompeModal(th, scalePower, savedMemberIds, onDone) {
    const info = window.LabEvents.calcCompeRate(this.state, th);
    const lead = window.LabState.getMemberById(this.state, th.memberIds[0]);
    const freeSlot = this.state.schedule.find(s => !s.locked && s.kind === 'free');
    const piRate = Math.min(96, info.rate + 15);
    const execPress = th.isExecutivePet
      ? `<div class="inline-alert" style="margin-top:6px;background:var(--danger-soft);border-color:#fca5a5;color:#991b1b"><strong>👑 営業部長からの猛烈な念押し（役員肝いり特命案件！）</strong><br/>「室長！！しかもこれ、東京本社のお偉方の肝いり案件ですぞ！！ここで落としたら私だけでなく室長の首も飛びかねません。<strong>何としても研究所から必ず出席してください！！</strong>」</div>`
      : '';
    const bodyHtml = `
      <div class="inline-alert" style="background:#eff6ff;border-color:#93c5fd;color:#1e3a8a">
        <strong>📢 営業部長より緊急招集（今月の顧客コンペ日程確定！）</strong><br/>
        「室長！工場での量産検討が終わり、先方都合で<strong>今月『${window.LabUtils.escapeHtml(th.title)}』の最終コンペ</strong>がセットされました！同盟国化学大手との一発勝負なので、研究所からも必ず出席してください！」
      </div>
      ${execPress}
      <div class="card" style="padding:8px 10px;margin:8px 0;background:#f8fafc">
        <div style="font-size:12px;font-weight:700;margin-bottom:4px">📊 現在のコンペ勝率見込み：<strong>約 ${info.rate}%</strong>（PI出陣時：<strong>約 ${piRate}%</strong>）</div>
        <div class="slot-sub">${info.factors.join(' ／ ')}</div>
      </div>
      <p style="font-size:11.5px;color:var(--text-muted);margin:4px 0">
        ※今月は忙しいので担当に任せることもできますが（枠消費0）、社会人力が低いと<strong>大惨事（即失注＆信頼-6）</strong>のリスクがあります。一方、ごく稀に先方担当と<strong>学者肌同士／プレゼン名人同士で意気投合して一発逆転</strong>することも…！
      </p>
    `;
    const actionsHtml = `
      <button id="btnCompePI" class="btn-primary btn-block" ${freeSlot ? '' : 'disabled'}>👔 PI自ら出陣する（今月1枠消費 / 勝率約${piRate}%・大惨事なし）${freeSlot ? '' : '※空き枠なし'}</button>
      <button id="btnCompeMember" class="btn-secondary btn-block">👤 忙しいので担当の${lead ? window.LabUtils.escapeHtml(lead.name) : '研究員'}に任せる（枠消費0 / 博打）</button>
    `;
    window.LabUI.showEventModal(`📢 【営業招集】最終顧客コンペ：『${th.title.slice(0, 12)}…』`, bodyHtml, actionsHtml, false);

    const runCompe = (mode) => {
      if (mode === 'pi') {
        const sl = this.state.schedule.find(s => !s.locked && s.kind === 'free');
        if (!sl) return;
        sl.kind = 'final_compe';
        sl.locked = true;
        sl.title = `⚔️ 最終顧客コンペ出陣`;
        sl.sub = `『${th.title.slice(0, 14)}…』のクロージング`;
      }
      const cRes = window.LabEvents.resolveFinalCompe(this.state, th, mode, scalePower);
      if (!cRes) { if (onDone) onDone(); return; }
      const isWin = cRes.outcome === 'success';
      if (isWin) window.LabAudio.success();
      else window.LabAudio.alert();
      window.LabStorage.save(this.state);
      window.LabUI.renderAll(this.state);

      const salesBox = cRes.salesDirComment ? `
        <div class="inline-alert" style="margin-top:10px;background:${isWin ? '#f0fdf4' : '#fff7ed'};border-color:${isWin ? '#86efac' : '#fdba74'};color:${isWin ? '#166534' : '#9a3412'}">
          <strong>💼 営業部長からのフィードバック</strong><br/>
          ${window.LabUtils.escapeHtml(cRes.salesDirComment)}
        </div>
      ` : '';
      const resBody = `<p style="font-size:13px">${window.LabUtils.escapeHtml(cRes.detail)}</p>${salesBox}`;

      const triggerExecPet = isWin && !th.isExecutivePet && Math.random() < 0.55;
      const usedExecIds = new Set(this.state.themes.map(x => x.reqId));
      const hasExecPool = (window.LAB_DATA.EXECUTIVE_PET_REQUESTS || []).some(r => !usedExecIds.has(r.id));
      if (triggerExecPet && hasExecPool) {
        window.LabUI.showEventModal(
          `⚔️ コンペ結果：${cRes.title}`,
          resBody,
          '<button id="btnAfterDrExecPet" class="btn-primary btn-block">確認（…おや、東京本社役員から直電が！）</button>',
          false
        );
        document.getElementById('btnAfterDrExecPet').onclick = () => this.openExecPetModal(savedMemberIds, onDone);
      } else {
        window.LabUI.showEventModal(
          `⚔️ コンペ結果：${cRes.title}`,
          resBody,
          '<button id="btnCloseCompeRes" class="btn-primary btn-block">確認</button>',
          false
        );
        document.getElementById('btnCloseCompeRes').onclick = () => {
          window.LabUI.hideEventModal();
          if (onDone) onDone();
        };
      }
    };

    const btnPi = document.getElementById('btnCompePI');
    if (btnPi) btnPi.onclick = () => runCompe('pi');
    const btnMem = document.getElementById('btnCompeMember');
    if (btnMem) btnMem.onclick = () => runCompe('member');
  },

  // 今月開催が到来した最終顧客コンペを順番に処理
  openDueCompesSequentially(themes, onAllDone) {
    if (!themes || themes.length === 0) {
      if (onAllDone) onAllDone();
      return;
    }
    const th = themes[0];
    const rest = themes.slice(1);
    if (!th || th.status !== 'active' || !th.compePending) {
      return this.openDueCompesSequentially(rest, onAllDone);
    }
    const savedMemberIds = (th.memberIds || []).slice();
    const sp = th.compeScalePower || 70;
    this.openFinalCompeModal(th, sp, savedMemberIds, () => {
      this.openDueCompesSequentially(rest, onAllDone);
    });
  },

  // DR成功直後の「役員肝いり案件」強制ねじ込みモーダル
  openExecPetModal(memberIds, onDone) {
    const usedIds = new Set(this.state.themes.map(t => t.reqId));
    const pool = (window.LAB_DATA.EXECUTIVE_PET_REQUESTS || []).filter(r => !usedIds.has(r.id));
    if (pool.length === 0) { if (onDone) onDone(); return; }
    const req = pool[Math.floor(Math.random() * pool.length)];
    const members = (memberIds || []).map(id => window.LabState.getMemberById(this.state, id)).filter(m => m && !m.resigned);
    if (members.length === 0) { if (onDone) onDone(); return; }
    const names = members.map(m => m.name).join('＆');
    const fieldMatch = members.some(m => m.attrs.field === req.reqField);
    const bodyHtml = `
      <div class="inline-alert" style="background:#fffbeb;border-color:#fcd34d;color:#92400e">
        <strong>👑 東京本社役員からの直電（鶴の一声）</strong><br/>
        「おお、素晴らしい事業化だ！成功させた <strong>${window.LabUtils.escapeHtml(names)}</strong> たちに、ぜひ私が注目している『<strong>${window.LabUtils.escapeHtml(req.title)}</strong>』をやらせたまえ！」
      </div>
      <p style="font-size:12.5px;margin:8px 0">${window.LabUtils.escapeHtml(req.mustDesc)}</p>
      <div class="slot-sub">要求専門：${req.reqField} / ${req.reqRole}（担当メンバーとの専門一致：<strong>${fieldMatch ? '◎ 一致' : '⚠️ 専門外！'}</strong>）／見込み ${req.potentialProfit}億円</div>
      <p style="font-size:11.5px;color:var(--text-muted);margin-top:6px">※引き受けると特別研究費 +30万・信頼 +6 ですが、途中撤退ペナルティが非常に重く（信頼-12）、スペックも難関になりやすいです。</p>
    `;
    const actionsHtml = `
      <button id="btnExecPetAccept" class="btn-primary btn-block">👑 承知しました！（${window.LabUtils.escapeHtml(names)}を即着工 / 信頼+6・予算+30万）</button>
      <button id="btnExecPetReject" class="btn-danger btn-block">🙅 丁重にお断りする（信頼 -10 / メンバーの自由を守る）</button>
    `;
    window.LabUI.showEventModal('👑 役員の思いつき「肝いり案件」ねじ込み', bodyHtml, actionsHtml, false);
    document.getElementById('btnExecPetAccept').onclick = () => {
      window.LabEvents.startExecutivePetTheme(this.state, req, members.map(m => m.id));
      window.LabAudio.stamp();
      window.LabUI.hideEventModal();
      window.LabStorage.save(this.state);
      window.LabUI.renderAll(this.state);
      if (onDone) onDone();
    };
    document.getElementById('btnExecPetReject').onclick = () => {
      this.state.trust = Math.max(0, this.state.trust - 10);
      window.LabState.addLog(this.state, `🙅 【役員肝いり案件を辞退】『${req.title}』の強制アサインを丁重に断り、東京本社役員の機嫌を損ねた（信頼 -10）。`, 'warn');
      window.LabAudio.alert();
      window.LabUI.hideEventModal();
      window.LabStorage.save(this.state);
      window.LabUI.renderAll(this.state);
      if (onDone) onDone();
    };
  },

  // 事業部無茶振りモーダルを開く
  openBizDemandModal(demand) {
    const bodyHtml = `<p style="font-size:13px">${demand.desc}</p>`;
    const actionsHtml = demand.choices.map((c, idx) => `
      <button class="btn-secondary btn-block" data-demand-idx="${idx}">${c.label}</button>
    `).join('');
    window.LabUI.showEventModal(`📞 ${demand.title}`, bodyHtml, actionsHtml, false);

    document.querySelectorAll('[data-demand-idx]').forEach(btn => {
      btn.onclick = () => {
        const c = demand.choices[Number(btn.dataset.demandIdx)];
        this.state.trust = Math.max(0, Math.min(100, this.state.trust + c.trust));
        this.state.budget += c.budget;
        this.state.factoryRel = Math.max(0, Math.min(100, this.state.factoryRel + c.factory));
        window.LabState.getActiveMembers(this.state).forEach(m => {
          m.motivation = Math.max(5, Math.min(100, m.motivation + c.motiv));
        });
        window.LabState.addLog(this.state, `【事業部対応】${demand.title} → ${c.label}`, c.trust >= 0 ? 'info' : 'warn');
        window.LabAudio.click();
        window.LabUI.hideEventModal();
        window.LabStorage.save(this.state);
        window.LabUI.renderAll(this.state);
      };
    });
  },

  // 年度末（1年3月・2年3月）の「叔父」インターミッション（2年目終了時は遠征軍出立のため手紙！）
  openUncleDrinksModal(onDone) {
    const yearNum = this.state.turn === 13 ? 1 : 2;
    const mv = window.LabStorage.getMultiverseStatus();
    const isExpedition = (yearNum === 2);

    let title = `🍶 1年目終了：叔父との週末飲み会`;
    let sceneHtml = '';
    if (!isExpedition) {
      const tdExtra = mv.td && mv.td.cleared
        ? '<p style="font-size:12.5px;color:#0369a1">「昔、北ドイツ連邦のクラウスという老将と訓練したときも、ボルト1本すら規格が合わんで苦労したよ。お前さんのところの『独系メーカーとの規格ズレ』も、150年前から変わらん病だな」</p>'
        : '';
      const lineByState = this.state.profit >= 1.5
        ? '「ほう、工場の連中を説得して製品化まで漕ぎ着けたか。上出来じゃないか。現場を信じて泥を被った甲斐があったな」'
        : '「東京本社の背広組は数字しか見んし、現場は現場で理屈をこねる。だがな、一番しんどい中間管理職が折れたら前線は終わりだ。焦らず行け」';
      sceneHtml = `
        <p style="font-size:13px;margin:8px 0">年度末の週末、地方の小さな居酒屋で、後方基地の司令官を務める年長の親族（<strong>叔父</strong>）とグラスを傾けた。東京連邦特別市の本社と工場の板挟みの愚痴をこぼすと、叔父は静かに笑った。</p>
        <p style="font-size:13px;font-weight:700;color:var(--bg-header)">${lineByState}</p>
        ${tdExtra}
      `;
    } else {
      title = `✉️ 2年目終了：遠征軍へ発つ叔父からの手紙`;
      sceneHtml = `
        <p style="font-size:13px;margin:8px 0">年度末の週末、いつもの居酒屋に叔父の姿はなかった。北方の戦線で本土から敵を撃退した直後、その部隊に<strong>同盟国への反攻遠征</strong>の特命が下ったのだという。</p>
        <p style="font-size:13px;margin:8px 0">代わりに自宅の郵便受けへ、叔父の無骨な達筆のハガキが届いていた。</p>
        <p style="font-size:13px;font-weight:700;color:var(--bg-header)">「本土はなんとか守り抜いた。これから同盟国への遠征軍として海を渡る。しばらく居酒屋で愚痴は聞けんが、前線を支えるのは後ろの工場と研究所だ。お前も倒れるなよ」</p>
      `;
    }

    const bodyHtml = `
      <div class="card" style="background:#f8fafc;margin-bottom:8px">
        <div class="badge">年度末インターミッション（${yearNum}年目終了）</div>
        ${sceneHtml}
      </div>
      <div class="report-meta">
        <span>ここまでの累計利益: <strong>${this.state.profit.toFixed(1)}億円</strong></span>
        <span>事業化(採用): <strong>${typeof this.state.launchedCount === 'number' ? this.state.launchedCount : (this.state.themes || []).filter(t => t.status === 'launched').length}件</strong></span>
        <span>特許: <strong>${this.state.patents || 0}件</strong></span>
        <span>対外発表: <strong>${this.state.pubsCount || 0}pt</strong></span>
      </div>
    `;
    window.LabUI.showEventModal(
      title,
      bodyHtml,
      '<button id="btnCloseUncle" class="btn-primary btn-block">気を取り直して新年度（4月）へ臨む</button>',
      false
    );
    document.getElementById('btnCloseUncle').onclick = () => {
      window.LabUI.hideEventModal();
      if (onDone) onDone();
    };
  },

  // 1年目の年末（12月終了→2年1月）：高校生の息子と古典の宿題（和歌）を読むひととき
  openYearEndSonModal(onDone) {
    const mv = window.LabStorage.getMultiverseStatus();
    const ereExtra = mv.taisei && mv.taisei.cleared
      ? '<p style="font-size:12.5px;color:#059669">「ねえ父さん、もし150年前の戊辰戦争で幕府側が勝って、そのまま幕府主体の政府になっていたら、今ごろ僕らももっと古いしきたりとか和歌の授業が多かったのかな？」と息子が珍しく歴史のIFを語り出し、二人で笑った。</p>'
      : '';
    const bodyHtml = `
      <div class="card" style="background:#fffdf7;border-color:#fde68a;margin-bottom:8px">
        <div class="badge warn">1年目・仕事納めの夜（年末のひととき）</div>
        <p style="font-size:13px;margin:8px 0">大晦日の夜、地方の自宅のこたつで、高校生の息子に付き合って<strong>古典の宿題（和歌の解釈）</strong>を一緒に読んだ。</p>
        <p style="font-size:13px;margin:8px 0">普段は東京本社への稟議書や怪文書まがいの月報ばかり読んでいるせいか、古い三十一文字の静かな響きが妙に心地よく、ほんの少しだけラボと工場の胃痛を忘れることができた。<br/><span style="color:var(--text-muted)">（※なお、試しに一首詠ませてみたが、息子には雅なセンスは一切なかった模様。）</span></p>
        ${ereExtra}
      </div>
    `;
    window.LabUI.showEventModal(
      '🎍 年末のひととき：息子と和歌を読む',
      bodyHtml,
      '<button id="btnCloseYearEnd" class="btn-primary btn-block">新しい年（2年1月）を迎える</button>',
      false
    );
    document.getElementById('btnCloseYearEnd').onclick = () => {
      window.LabUI.hideEventModal();
      if (onDone) onDone();
    };
  },

  // イベントリスナー一括登録
  bindEvents() {
    document.getElementById('btnStartNew').onclick = () => this.startNewGame();
    document.getElementById('btnContinue').onclick = () => this.continueGame();
    document.getElementById('btnOpenArchiveTitle').onclick = () => this.openArchiveLazy();
    document.getElementById('btnOpenEncyclopedia').onclick = () => this.openEncyclopediaModal();
    document.getElementById('btnOpenRankingTitle').onclick = () => this.openRankingModal();
    document.getElementById('btnOpenRankingMenu').onclick = () => {
      document.getElementById('menuModal').classList.add('hidden');
      this.openRankingModal();
    };

    // 難易度選択（NORMAL / HARD）
    document.querySelectorAll('[data-select-diff]').forEach(btn => {
      btn.onclick = () => {
        this.selectedDiff = btn.dataset.selectDiff;
        document.querySelectorAll('[data-select-diff]').forEach(b => b.classList.toggle('active', b.dataset.selectDiff === this.selectedDiff));
        window.LabAudio.click();
      };
    });

    // メニュー内オーディオ個別設定
    document.getElementById('chkBgm').onchange = (e) => window.LabAudio.setBgmEnabled(e.target.checked);
    document.getElementById('chkSe').onchange = (e) => window.LabAudio.setSeEnabled(e.target.checked);
    document.getElementById('rngVolume').oninput = (e) => {
      window.LabAudio.setVolume(Number(e.target.value) / 100);
      document.getElementById('lblVolume').textContent = `${e.target.value}%`;
    };

    // 画面リサイズ・回転時のHiDPIグラフ再描画（デバウンス付き）
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (this.state) window.LabRender.drawTrendChart(this.state);
      }, 150);
    });

    // Escキーで閉じられるモーダルを閉じる
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      ['memoModal', 'themeDraftModal', 'manualModal', 'menuModal'].forEach(id => {
        const el = document.getElementById(id);
        if (el && !el.classList.contains('hidden')) el.classList.add('hidden');
      });
      const evClose = document.getElementById('btnCloseEvent');
      const evModal = document.getElementById('eventModal');
      if (evClose && !evClose.classList.contains('hidden') && evModal && !evModal.classList.contains('hidden')) {
        evModal.classList.add('hidden');
        if (this.state && this.state.gameOver) {
          window.LabUI.showEndingAAR(this.state);
        }
      }
    });

    // ボトムナビ切替
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.onclick = () => {
        window.LabAudio.click();
        this.switchTab(btn.dataset.tab);
      };
    });

    // ヘッダーボタン
    document.getElementById('btnManual').onclick = () => document.getElementById('manualModal').classList.remove('hidden');
    document.getElementById('btnMenu').onclick = () => document.getElementById('menuModal').classList.remove('hidden');
    document.getElementById('btnAudio').onclick = (e) => {
      const on = window.LabAudio.toggleAll();
      e.target.textContent = on ? '🔊' : '🔇';
    };

    // メニュー内のセーブ操作
    document.getElementById('btnExportSave').onclick = () => { if (this.state) window.LabStorage.exportJSON(this.state); };
    document.getElementById('inputImportSave').onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!window.LabStorage.validateSave(parsed)) {
            alert('セーブデータの形式が不正です');
            return;
          }
          this.state = parsed;
          window.LabStorage.save(this.state);
          document.getElementById('menuModal').classList.add('hidden');
          document.getElementById('startModal').classList.add('hidden');
          window.LabUI.renderAll(this.state);
          if (this.state.gameOver && this.state.ending) {
            window.LabUI.showEndingAAR(this.state);
          }
        } catch (err) { alert('JSONの読み込みに失敗しました'); }
      };
      reader.readAsText(file);
      e.target.value = ''; // 同一JSONを連続インポート可能にするためリセット
    };
    document.getElementById('btnRestartGame').onclick = () => {
      if (!confirm('現在の進行データを破棄して、1年4月から新しく着任しますか？')) return;
      document.getElementById('menuModal').classList.add('hidden');
      this.startNewGame();
    };

    // 新規テーマ策定ボタン
    document.getElementById('btnNewTheme').onclick = () => this.openThemeDraftModal();

    // 今月を実行するボタン
    document.getElementById('btnNextMonth').onclick = () => {
      if (!this.state || this.state.gameOver) return;
      window.LabAudio.stamp();
      window.LabUI.pendingActionKind = null;
      const res = window.LabSim.advanceMonth(this.state);
      window.LabStorage.save(this.state);
      window.LabUI.renderAll(this.state);

      const proceedMonthEvents = () => {
        if (this.state.turn === 10) {
          // 1年目の年末（12月終了→2年1月）：高校生の息子と古典の宿題で和歌を読む
          this.openYearEndSonModal(() => {
            if (res.hqEvent) this.openHqEventModal(res.hqEvent);
            else if (res.bizDemand) this.openBizDemandModal(res.bizDemand);
          });
        } else if (this.state.turn === 13 || this.state.turn === 25) {
          // 年度末（1年3月・2年3月終了時）は叔父インターミッションを挟んでから半期査定へ！
          this.openUncleDrinksModal(() => {
            if (res.triggerEval) this.openSemiannualEvalModal();
          });
        } else if (res.triggerEval) {
          this.openSemiannualEvalModal();
        } else if (res.hqEvent) {
          this.openHqEventModal(res.hqEvent);
        } else if (res.bizDemand) {
          this.openBizDemandModal(res.bizDemand);
        }
      };

      const proceedAfterWar = () => {
        if (res.gameOver) {
          const isHard = this.state.difficulty === 'hard';
          if (this.state.ending) {
            // 全8種を図鑑へ登録（失敗エンド含む）。クリア認定・白書解放・マルチバース記録は失敗エンド除外
            window.LabStorage.recordEnding(this.state.ending.id);
            if (this.state.ending.id !== 'dissolved' && this.state.ending.id !== 'budget_fired') {
              window.LabStorage.recordClear(this.state.ending.id, isHard);
            }
          }
          if (window.LabOnline && this.state.ending) {
            window.LabOnline.trackEvent('ending_reached', {
              ending_id: this.state.ending.id,
              score: window.LabEvents.computeScore(this.state),
              difficulty: this.state.difficulty || 'normal',
              profit: this.state.profit
            });
          }
          window.LabUI.showEndingAAR(this.state);
        } else if (res.dueCompeThemes && res.dueCompeThemes.length > 0) {
          // 月の始まりに顧客都合の「最終顧客コンペ」大型招集ポップアップを最優先で処理！
          this.openDueCompesSequentially(res.dueCompeThemes, proceedMonthEvents);
        } else {
          proceedMonthEvents();
        }
      };

      const proceedAfterAccident = () => {
        if (res.warNotice) {
          window.LabAudio.alert();
          window.LabUI.showEventModal(
            res.warNotice.title,
            `<p style="font-size:13px;line-height:1.6">${res.warNotice.body}</p>`,
            '<button id="btnAckWarNotice" class="btn-primary btn-block">了解した</button>',
            false
          );
          document.getElementById('btnAckWarNotice').onclick = () => {
            window.LabUI.hideEventModal();
            proceedAfterWar();
          };
        } else {
          proceedAfterWar();
        }
      };

      const proceedNext = () => {
        if (res.accidentEvent) {
          const ac = res.accidentEvent;
          window.LabAudio.alert();
          window.LabUI.showEventModal(
            '🚨 【労災発生!!】全実験停止 ＆ 安全活動強制',
            `<div class="inline-alert" style="background:var(--danger-soft);border-color:#fca5a5;color:#991b1b">
              <strong>${window.LabUtils.escapeHtml(ac.memberName)}</strong>（担当：${window.LabUtils.escapeHtml(ac.themeTitle)}）が実験室で重大事故を起こしました！<br/>
              <strong>原因：</strong>${window.LabUtils.escapeHtml(ac.causeText)}
            </div>
            <p style="font-size:13px;margin:8px 0">
              安全衛生規定により、<strong>今月（来期1ヶ月間）は全研究員の実験が全面停止（進捗0%）</strong>となり、全員でドラフト清掃・SDS総点検・KY（危険予知）活動が強制されます。<br/>
              ・事業部信頼 <strong>-10</strong> ／ 対策・修繕費 <strong>-25万円</strong><br/>
              ・PIスケジュールも <strong>2枠が安全総点検＆労基署報告で強制拘束</strong>されます。
            </p>`,
            '<button id="btnAckAccident" class="btn-danger btn-block">安全活動を最優先で実施する</button>',
            false
          );
          document.getElementById('btnAckAccident').onclick = () => {
            window.LabUI.hideEventModal();
            proceedAfterAccident();
          };
        } else {
          proceedAfterAccident();
        }
      };

      if (res.caughtIncidents && res.caughtIncidents.length > 0) {
        window.LabAudio.alert();
        this.openCaughtIncidentModal(res.caughtIncidents, proceedNext);
      } else {
        proceedNext();
      }
    };

    // 委譲クリックハンドラ（モーダル閉じる・スケジュール・月報・テーマ・付箋）
    document.body.addEventListener('click', (e) => {
      const closeBtn = e.target.closest('[data-close]');
      if (closeBtn) {
        const modal = document.getElementById(closeBtn.dataset.close);
        if (modal) modal.classList.add('hidden');
        return;
      }
      if (!this.state) return;
      const t = e.target.closest('button');
      if (!t) return;

      // 発表・投稿申請を「PIが徹夜で全面改稿」（連名責任・来月1枠拘束と引き換えに安全承認）
      if (t.dataset.rewritePub) {
        const req = (this.state.pendingRequests || []).find(r => r.id === t.dataset.rewritePub);
        if (req && !req.piRewritten) {
          // もしガチ捏造だった場合、徹夜改稿しようと生データを開いた瞬間に発覚！（無料検知エクスプロイト防止のため徹夜疲労で来月1枠拘束も発生！）
          if (req.hasFraud && req.isHardFraud) {
            req.verified = true;
            this.state.pendingTroubleLocks.push({
              title: '☕ 徹夜調査の反動（捏造発覚対応）',
              sub: `${req.memberName}の原稿を徹夜精査した際にガチ捏造が発覚`,
              memberId: req.memberId
            });
            window.LabAudio.alert();
            this.openHardFraudModal(req);
            return;
          }
          const hadSoftFraud = Boolean(req.hasFraud);
          req.piRewritten = true;
          req.hasFraud = false; // 過剰表現・知財漏洩・不備を徹夜で修正
          req.verified = true;
          req.status = 'approved';
          const reqMember = window.LabState.getMemberById(this.state, req.memberId);
          if (reqMember && reqMember.periodStats) {
            reqMember.periodStats.piCare = (reqMember.periodStats.piCare || 0) + 1;
            if (hadSoftFraud && !req.fraudCounted) {
              req.fraudCounted = true;
              reqMember.periodStats.caughtCount = (reqMember.periodStats.caughtCount || 0) + 1;
              reqMember.stats.totalCaughtCount = (reqMember.stats.totalCaughtCount || 0) + 1;
            }
          }
          this.state.pendingTroubleLocks.push({
            title: '☕ 徹夜明け・体調回復＆残務処理',
            sub: `${req.memberName}の連名原稿を徹夜で全面改稿した反動`,
            memberId: req.memberId
          });
          window.LabState.addLog(this.state, `☕ 【PI徹夜改稿】連名責任のため${req.memberName}の「${req.kindLabel}」原稿を徹夜で全面修正して承認！（来月1枠が反動で拘束）`, 'warn');
          window.LabState.addAAR(
            this.state,
            `${req.memberName}が筆頭著者として「${req.kindLabel}」を無事発表`,
            `実際はPIが徹夜で9割書き直した原稿だったが、本人は自分の実力だと思い込んでいた`
          );
          window.LabAudio.stamp();
          window.LabStorage.save(this.state);
          window.LabUI.renderAll(this.state);
        }
        return;
      }

      // 発表・投稿申請の「生データ持ってこい！」精査（空き1枠消費）
      if (t.dataset.verifyPub) {
        const req = (this.state.pendingRequests || []).find(r => r.id === t.dataset.verifyPub);
        const slot = this.state.schedule.find(s => !s.locked && s.kind === 'free');
        if (req && slot) {
          slot.kind = 'verify_pub';
          slot.locked = true; // 精査済みのため取消不可
          slot.title = `🔬 生データ精査：${req.memberName}`;
          slot.sub = `${req.kindLabel}の原稿・実験ノート照合`;
          req.verified = true;
          window.LabAudio.alert();
          window.LabStorage.save(this.state);
          window.LabUI.renderSchedule(this.state);

          // ガチ捏造（画像流用・測定点改ざん）の場合は即・厳罰モーダルへ！
          if (req.hasFraud && req.isHardFraud) {
            this.openHardFraudModal(req);
            return;
          }

          // ソフト不正（知財漏洩・論理飛躍）を検知した場合も今期の摘発記録へ加算（査定FBの冤罪判定防止）
          if (req.hasFraud && !req.fraudCounted) {
            req.fraudCounted = true;
            const vMem = window.LabState.getMemberById(this.state, req.memberId);
            if (vMem && vMem.periodStats) vMem.periodStats.caughtCount = (vMem.periodStats.caughtCount || 0) + 1;
            if (vMem && vMem.stats) vMem.stats.totalCaughtCount = (vMem.stats.totalCaughtCount || 0) + 1;
          }

          const resultHtml = req.hasFraud
            ? `<div class="inline-alert" style="background:var(--danger-soft);border-color:#fca5a5;color:#991b1b">
                <strong>🚨 不備・知財リスクを検出！</strong><br/>
                生データと実験ノートを突き合わせた結果：<strong>${req.fraudReason}</strong><br/>
                このまま承認すると炎上します。「❌ 却下」するか「☕ 徹夜で直す」で修正してください。
              </div>`
            : `<div class="inline-alert" style="background:var(--ok-soft);border-color:#6ee7b7;color:#065f46">
                <strong>✅ 生データ・実験ノートともに健全です！</strong><br/>
                再現性・誤差範囲・知財チェックに問題なし。安心して承認できます。
              </div>`;
          window.LabUI.showEventModal(
            `🔬 生データ精査結果：${req.memberName}（${req.kindLabel}）`,
            resultHtml,
            '<button class="btn-primary btn-block" data-close="eventModal">決裁トレイへ戻る</button>',
            true
          );
        }
        return;
      }

      // 決裁トレイ（購買・出張申請の承認／却下 ※確定ロック・退職済みは操作不可）
      if (t.dataset.approveReq || t.dataset.rejectReq) {
        const reqId = t.dataset.approveReq || t.dataset.rejectReq;
        const req = (this.state.pendingRequests || []).find(r => r.id === reqId);
        const reqMem = req ? window.LabState.getMemberById(this.state, req.memberId) : null;
        if (req && !req.locked && !req.piRewritten && !(reqMem && reqMem.resigned)) {
          req.status = t.dataset.approveReq ? 'approved' : 'rejected';
          window.LabAudio.stamp();
          window.LabStorage.save(this.state);
          window.LabUI.renderSchedule(this.state);
          window.LabUI.updateNavBadges(this.state);
        }
        return;
      }

      // 研究室への「倹約令」トグル
      if (t.dataset.toggleAusterity) {
        this.state.austerityMode = !this.state.austerityMode;
        if (this.state.austerityMode) {
          window.LabAudio.alert();
          window.LabState.addLog(this.state, '✂️ 【倹約令発令】研究室全体へ徹底的な経費節減を命じた（消耗品・旅費-35% / 進捗・物性-15%・士気低下）。', 'warn');
        } else {
          window.LabAudio.click();
          window.LabState.addLog(this.state, '✅ 【倹約令解除】予算統制を解除し、通常通りの試薬発注・実験体制へ戻した。', 'info');
        }
        window.LabStorage.save(this.state);
        window.LabUI.renderAll(this.state);
        return;
      }

      // アクションパレット選択
      if (t.dataset.pickAction) {
        const kind = t.dataset.pickAction;
        if (kind === 'factory') {
          const slot = this.state.schedule.find(s => !s.locked && s.kind === 'free');
          if (slot) {
            slot.kind = 'factory';
            slot.title = '🏭 工場立ち上げ支援';
            slot.sub = '工場出張で量産適性UP・友好+12';
            window.LabAudio.click();
            window.LabUI.renderSchedule(this.state);
          }
        } else {
          window.LabUI.pendingActionKind = kind;
          window.LabAudio.click();
          window.LabUI.renderSchedule(this.state);
        }
        return;
      }

      if (t.dataset.cancelPick) {
        window.LabUI.pendingActionKind = null;
        window.LabUI.renderSchedule(this.state);
        return;
      }

      // 対象研究員または稟議理由・研究介入をスケジュール枠へ割当
      if (t.dataset.assignTarget) {
        const slot = this.state.schedule.find(s => !s.locked && s.kind === 'free');
        if (slot && window.LabUI.pendingActionKind === 'direct_research') {
          const [tid, focusKey] = t.dataset.assignTarget.split('|');
          const th = window.LabState.getThemeById(this.state, tid);
          const fLabels = { prop: '物性強化(外部分析10万)', proc: '加工強化(条件出6万)', cost: '原価削減(代替0万/物性-12・耐久-8)', dur: '耐久強化(加速8万)' };
          if (th && fLabels[focusKey]) {
            slot.kind = 'direct_research';
            slot.targetId = t.dataset.assignTarget;
            slot.title = `🧪 研究介入：${th.title.slice(0, 11)}…`;
            slot.sub = `重点指示：${fLabels[focusKey]}`;
            window.LabUI.pendingActionKind = null;
            window.LabAudio.click();
            window.LabUI.renderSchedule(this.state);
          }
          return;
        }
        if (slot && window.LabUI.pendingActionKind === 'extra_budget') {
          const reasonMap = {
            dr:     { title: '💰 追加予算稟議（公約:DR開催）', sub: '3ヶ月以内の製品化会議上程を約束' },
            patent: { title: '💰 追加予算稟議（公約:特許出願）', sub: '3ヶ月以内の基本特許出願を約束' },
            conf:   { title: '💰 追加予算稟議（理由:海外学会）', sub: '学会発表・聴講の旅費を申請' }
          };
          const rInfo = reasonMap[t.dataset.assignTarget];
          if (rInfo) {
            slot.kind = 'extra_budget';
            slot.targetId = t.dataset.assignTarget;
            slot.title = rInfo.title;
            slot.sub = rInfo.sub;
            window.LabUI.pendingActionKind = null;
            window.LabAudio.click();
            window.LabUI.renderSchedule(this.state);
          }
          return;
        }
        const m = window.LabState.getMemberById(this.state, t.dataset.assignTarget);
        if (m && slot && window.LabUI.pendingActionKind) {
          const labels = {
            inspect: { title: `🔍 抜き打ち視察：${m.name}`, sub: '実験台・ノート・スペック実測を確認' },
            one_on_one: { title: `💬 1on1面談：${m.name}`, sub: 'モチベ回復＆方針調整' },
            translate: { title: `📑 資料添削：${m.name}`, sub: '役員向けに翻訳・清書' },
            customer_visit: { title: `🤝 顧客同行：${m.name}`, sub: '顧客先へ同行し真スペック確認・仕様折衝' }
          };
          slot.kind = window.LabUI.pendingActionKind;
          slot.targetId = m.id;
          slot.title = labels[slot.kind].title;
          slot.sub = labels[slot.kind].sub;
          window.LabUI.pendingActionKind = null;
          window.LabAudio.click();
          window.LabUI.renderSchedule(this.state);
        }
        return;
      }

      // スロット取消／会議欠席
      if (t.dataset.clearSlot !== undefined) {
        const s = this.state.schedule[Number(t.dataset.clearSlot)];
        if (s) {
          s.kind = 'free'; s.targetId = null; s.title = '空き枠'; s.sub = 'PIのアクションを割当可能';
          window.LabUI.renderSchedule(this.state);
        }
        return;
      }
      if (t.dataset.skipSlot !== undefined) {
        const s = this.state.schedule[Number(t.dataset.skipSlot)];
        if (s && s.locked) {
          s.skippedTitle = s.title; // 元会議名を退避して実行ログへ正確に出力
          s.locked = false; s.skipped = true; s.kind = 'free';
          s.title = '空き枠（会議欠席で確保）'; s.sub = '※事業部信頼 -7 のペナルティ';
          window.LabAudio.alert();
          window.LabUI.renderSchedule(this.state);
        }
        return;
      }

      // 付箋モーダルオープン
      if (t.dataset.openMemo) {
        window.LabUI.openMemoModal(this.state, t.dataset.openMemo);
        return;
      }
      // 付箋タグトグル
      if (t.dataset.toggleTag) {
        const m = window.LabState.getMemberById(this.state, t.dataset.memberId);
        if (m) {
          const tag = t.dataset.toggleTag;
          if (m.tags.includes(tag)) m.tags = m.tags.filter(x => x !== tag);
          else m.tags.push(tag);
          t.classList.toggle('selected');
          window.LabAudio.click();
        }
        return;
      }
      if (t.id === 'btnSaveMemo') {
        const m = window.LabState.getMemberById(this.state, t.dataset.memberId);
        if (m) {
          m.memo = document.getElementById('memoTextInput').value;
          window.LabStorage.save(this.state);
          document.getElementById('memoModal').classList.add('hidden');
          window.LabUI.renderMembers(this.state);
        }
        return;
      }

      // 予算レベル切替
      if (t.dataset.budgetTheme) {
        const th = window.LabState.getThemeById(this.state, t.dataset.budgetTheme);
        if (th) {
          th.budgetLevel = t.dataset.budgetLv;
          window.LabAudio.click();
          window.LabStorage.save(this.state);
          window.LabUI.renderThemes(this.state);
        }
        return;
      }

      // ペア追加／0人テーマへの後任リーダー配属
      if (t.dataset.addPair) {
        const th = window.LabState.getThemeById(this.state, t.dataset.addPair);
        const free = window.LabState.getActiveMembers(this.state).filter(m => !m.themeId);
        if (th && free.length > 0) {
          const lead = th.memberIds.length > 0 ? window.LabState.getMemberById(this.state, th.memberIds[0]) : null;
          const isLeadAssign = !lead;
          const bodyHtml = free.map(m => {
            if (!isLeadAssign && m.isElite) {
              return `<button class="btn-secondary btn-block" style="margin-bottom:6px;text-align:left;opacity:0.55" disabled>
                <strong>${window.LabUtils.escapeHtml(m.name)}</strong>（${m.attrs.degree}/${m.attrs.faculty}/${m.attrs.role}） <span class="badge danger">🎖️本社期待枠</span><br/>
                <span style="font-size:11px;color:#b91c1c">※薩長肥系名門の本社推薦枠のためサブ配置不可（リーダー配属のみ可）</span>
              </button>`;
            }
            if (isLeadAssign) {
              const fieldHit = m.attrs.field === th.reqField ? '◎専門一致' : '専門外';
              return `<button class="btn-secondary btn-block" style="margin-bottom:6px;text-align:left" data-confirm-pair="${th.id}|${m.id}">
                <strong>${window.LabUtils.escapeHtml(m.name)}</strong>（${m.attrs.degree}/${m.attrs.faculty}/${m.attrs.role}）${m.isElite ? ' <span class="badge danger">🎖️本社期待枠</span>' : ''}<br/>
                <span style="font-size:11px;color:var(--text-muted)">後任リーダーとして配属（${fieldHit}）</span>
              </button>`;
            }
            const c = window.LabPersonnel.calcPairCompatibility(lead, m);
            return `<button class="btn-secondary btn-block" style="margin-bottom:6px;text-align:left" data-confirm-pair="${th.id}|${m.id}">
              <strong>${window.LabUtils.escapeHtml(m.name)}</strong>（${m.attrs.degree}/${m.attrs.faculty}/${m.attrs.role}）<br/>
              <span style="font-size:11px;color:var(--text-muted)">相性: ${c.label}（${c.notes.join(' / ')}）</span>
            </button>`;
          }).join('');
          const modalTitle = isLeadAssign ? `👤 『${th.title}』へ後任リーダーを配属` : `🤝 『${th.title}』へ相棒を追加`;
          window.LabUI.showEventModal(modalTitle, bodyHtml, '<button class="btn-ghost btn-block" data-close="eventModal">キャンセル</button>', true);
        }
        return;
      }
      if (t.dataset.confirmPair) {
        const [tid, mid] = t.dataset.confirmPair.split('|');
        const th = window.LabState.getThemeById(this.state, tid);
        const m = window.LabState.getMemberById(this.state, mid);
        if (th && m) {
          const wasEmpty = th.memberIds.length === 0;
          th.memberIds.push(m.id);
          m.themeId = th.id;
          window.LabState.addLog(this.state, wasEmpty ? `👤 『${th.title}』の後任リーダーとして${m.name}を配属した。` : `🤝 『${th.title}』に${m.name}をペア配属した。`, 'info');
          window.LabAudio.stamp();
          window.LabUI.hideEventModal();
          window.LabStorage.save(this.state);
          window.LabUI.renderAll(this.state);
        }
        return;
      }

      // テーマ自主撤退（損切り・確認ダイアログ付き）
      if (t.dataset.dropTheme) {
        const th = window.LabState.getThemeById(this.state, t.dataset.dropTheme);
        if (th && th.status === 'active') {
          const penText = th.isExecutivePet ? '👑役員肝いり案件のため事業部信頼 -12 / 担当モチベ -8' : '事業部信頼 -3 / 担当モチベ -8';
          if (!confirm(`『${th.title}』を自主撤退（損切り）しますか？\n（${penText}）`)) return;
          window.LabEvents.dropTheme(this.state, th);
          window.LabAudio.alert();
          window.LabStorage.save(this.state);
          window.LabUI.renderAll(this.state);
        }
        return;
      }

      // 特許出願（製品化会議前に必須・出願費20万円。真の進捗75%以上＋理学部/課程博士で「強い基本特許」！）
      if (t.dataset.filePatent) {
        const th = window.LabState.getThemeById(this.state, t.dataset.filePatent);
        const cost = window.LAB_CONFIG.PATENT_COST;
        if (th && !th.patentFiled && !th.rivalPreempted) {
          if (this.state.budget < cost) {
            window.LabAudio.alert();
            alert(`残予算が不足しているため特許出願できません（必要：${cost}万円 / 現在：${this.state.budget}万円）。`);
            return;
          }
          this.state.budget -= cost;
          th.patentFiled = true;
          const thMembers = th.memberIds.map(mid => window.LabState.getMemberById(this.state, mid)).filter(Boolean);
          // 直前差し込み抜け道防止：ペアの2人目は共同研究2ヶ月以上のみ理論寄与を認定
          const effPatentMembers = (thMembers.length >= 2 && (th.pairMonths || 0) >= 2) ? thMembers : thMembers.slice(0, 1);
          const hasTheory = effPatentMembers.some(mm => mm.attrs.faculty === '理学部' || mm.attrs.degree === '課程博士');
          // 80%詐欺での不正取得を防ぐため、真の進捗（trueProgress >= 75）で判定！
          th.strongPatent = Boolean(th.trueProgress >= 75 && hasTheory);
          this.state.patents = (this.state.patents || 0) + 1;
          thMembers.forEach((mm, idx) => {
            if (!mm.periodStats) return;
            if (idx === 0) mm.periodStats.patents = (mm.periodStats.patents || 0) + 1;
            else mm.periodStats.subContrib = (mm.periodStats.subContrib || 0) + 1;
          });
          this.state.trust = Math.min(100, this.state.trust + (th.strongPatent ? 6 : 4));
          const pType = th.strongPatent ? '✨強い基本特許（事業化時利益+25%）' : '防衛特許（基礎データ不足または通常出願）';
          window.LabState.addLog(this.state, `📜 【特許出願】『${th.title}』の${pType}を出願完了（費用 ${cost}万円）。`, 'good');
          window.LabAudio.stamp();
          window.LabStorage.save(this.state);
          window.LabUI.renderAll(this.state);
        }
        return;
      }

      // 事業化レビュー（スケールアップ＆顧客スペック判定 → 通過時は一発勝負の最終顧客コンペへ）
      if (t.dataset.launchTheme) {
        const th = window.LabState.getThemeById(this.state, t.dataset.launchTheme);
        if (th) {
          const savedMemberIds = th.memberIds.slice();
          const res = window.LabEvents.evaluateScaleUp(this.state, th);
          if (res) {
            if (res.outcome === 'dr_passed_wait_compe') {
              window.LabAudio.success();
              window.LabStorage.save(this.state);
              window.LabUI.renderAll(this.state);
              window.LabUI.showEventModal(
                `🏭 ${res.title}`,
                `<p style="font-size:13px">${window.LabUtils.escapeHtml(res.detail)}</p>`,
                '<button class="btn-primary btn-block" data-close="eventModal">確認</button>',
                true
              );
              return;
            }
            if (res.outcome === 'ready_for_compe') {
              window.LabAudio.stamp();
              window.LabStorage.save(this.state);
              window.LabUI.renderAll(this.state);
              this.openFinalCompeModal(th, res.scalePower, savedMemberIds);
              return;
            }
            const isWin = (res.outcome === 'success' || res.outcome === 'miracle');
            if (isWin) window.LabAudio.success();
            else window.LabAudio.alert();
            window.LabStorage.save(this.state);
            window.LabUI.renderAll(this.state);
            const triggerExecPet = isWin && !th.isExecutivePet && Math.random() < 0.55;
            const usedExecIds = new Set(this.state.themes.map(x => x.reqId));
            const hasExecPool = (window.LAB_DATA.EXECUTIVE_PET_REQUESTS || []).some(r => !usedExecIds.has(r.id));
            if (triggerExecPet && hasExecPool) {
              window.LabUI.showEventModal(
                `🏭 事業部レビュー結果：${res.title}`,
                `<p style="font-size:13px">${window.LabUtils.escapeHtml(res.detail)}</p>`,
                '<button id="btnAfterDrExecPet" class="btn-primary btn-block">確認（…おや、東京本社役員から直電が！）</button>',
                false
              );
              document.getElementById('btnAfterDrExecPet').onclick = () => this.openExecPetModal(savedMemberIds);
            } else {
              window.LabUI.showEventModal(
                `🏭 事業部レビュー結果：${res.title}`,
                `<p style="font-size:13px">${window.LabUtils.escapeHtml(res.detail)}</p>`,
                '<button class="btn-primary btn-block" data-close="eventModal">確認</button>',
                true
              );
            }
          }
        }
      }
    });
  }
};

window.addEventListener('DOMContentLoaded', () => window.LabApp.init());
