// ゲーム状態管理・初期化・年月フォーマット
window.LabState = {
  createInitialState(difficulty = 'normal') {
    const C = window.LAB_CONFIG;
    const diff = (C.DIFFICULTY && C.DIFFICULTY[difficulty]) || { initBudget: C.INITIAL_BUDGET };
    const usedNames = new Set();

    // 初期3名（実務派・口だけ出張逃げ系・社会人力ゼロ奇才系を毎回シャッフルして配置：並び順メタ読み防止）
    const initTypes = ['solid', 'desk_bluffer', 'wild_genius'];
    for (let i = initTypes.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [initTypes[i], initTypes[j]] = [initTypes[j], initTypes[i]];
    }
    const members = initTypes.map((tp, idx) => window.LabPersonnel.createMember(idx + 1, usedNames, tp));
    // 初期3名のロール極端偏り防止（HARD序盤の理不尽回避：理/工・合成/分析が最低1名ずつ）
    if (!members.some(m => m.attrs.faculty === '理学部')) members[Math.floor(Math.random() * 3)].attrs.faculty = '理学部';
    if (!members.some(m => m.attrs.faculty === '工学部')) members[Math.floor(Math.random() * 3)].attrs.faculty = '工学部';
    if (!members.some(m => m.attrs.role === '合成系')) members[Math.floor(Math.random() * 3)].attrs.role = '合成系';
    if (!members.some(m => m.attrs.role === '物性・分析系')) members[Math.floor(Math.random() * 3)].attrs.role = '物性・分析系';

    const state = {
      version: C.VERSION,
      difficulty: difficulty === 'hard' ? 'hard' : 'normal',
      turn: 1,                  // 1〜36（1＝1年4月）
      budget: diff.initBudget,  // 万円
      trust: C.INITIAL_TRUST,   // 0〜100
      factoryRel: C.INITIAL_FACTORY, // 工場友好度 0〜100
      profit: 0,                // 累計事業化利益（億円）
      papers: 0,                // 発表論文数
      pubsCount: 0,             // 学会発表＋論文投稿 合計数（KPI）
      patents: 0,               // 特許出願数（KPI）
      drCount: 0,               // 製品化会議(DR)上程回数
      launchedCount: 0,         // 事業化（顧客スペック全達成・採用）件数（KPI）
      resignedCount: 0,         // 退職者数
      recruitFrozen: false,     // 査読誌捏造スキャンダルによる大学推薦採用ルート凍結フラグ
      warPhase: 0,              // 時代の変化（0:平時 / 1:開戦・本土防衛 / 2:遠征軍派遣 / 3:停戦・復興特需）
      safetyStanddown: false,   // 労災発生による今月の全実験停止・安全活動月間フラグ
      lastAccidentTurn: -10,    // 直近の労災発生ターン（連発防止）
      austerityMode: false,     // 研究室内「倹約令」発動フラグ（経費-35% / 進捗-15%・モチベ低下）
      consecutiveDeficitPeriods: 0, // 半期決算の連続赤字回数（2期連続でPI更迭）
      firedForDeficit: false,   // 二期連続赤字によるPI更迭フラグ
      nextMemberSeq: 4,
      nextThemeSeq: 1,
      gameOver: false,
      ending: null,

      members,
      themes: [],               // 進行中・完了テーマ一覧
      availableRequests: window.LAB_DATA.BUSINESS_REQUESTS.slice(0, 4).map(r => r.id),

      // 今月のPIスケジュール（4枠）と決裁待ち申請トレイ
      schedule: [],
      pendingRequests: [],      // 購買申請・分析外注申請・出張申請
      budgetPromises: [],       // 本社への追加予算稟議公約 [{ kind, baseVal, dueTurn, desc }]
      nextApprovalSeq: 1,
      pendingTroubleLocks: [],  // 部下の社会人力トラブルで次月強制拘束される会議

      // ログ・月報会掛け合い議事録・給湯室裏ログ・推移・AAR裏年表
      logs: [],
      meetingMinutes: [],       // 今月の月報会ログ [{ memberId, name, roleTag, text, tone }]
      pantryChat: null,         // 今月の給湯室・内線ログ { title, lines: [{ speaker, text, tone }] }
      aarEvents: [],            // { turn, type, frontText, backText }
      history: [{ turn: 1, budget: diff.initBudget, trust: C.INITIAL_TRUST, profit: 0 }]
    };

    // 最初の月スケジュールを生成
    this.buildMonthlySchedule(state);
    this.addLog(state, '中央研究所・新規材料グループの室長（PI）として着任しました。まずは「🧪 テーマ」から事業部リクエストに沿ったテーマを策定しましょう。', 'good');
    return state;
  },

  // ターン番号（1〜36）を「○年○月」文字列へ変換
  formatDate(turn) {
    const offset = turn - 1;
    const totalMonths = (window.LAB_CONFIG.START_MONTH - 1) + offset;
    const year = window.LAB_CONFIG.START_YEAR + Math.floor(totalMonths / 12);
    const month = (totalMonths % 12) + 1;
    return `${year}年${month}月`;
  },

  // 月番号（1〜12）を取得
  getCalendarMonth(turn) {
    return ((window.LAB_CONFIG.START_MONTH - 1 + (turn - 1)) % 12) + 1;
  },

  // 今月のスケジュール4枠を生成（1〜2枠は会議拘束＋社会人力トラブル謝罪拘束）
  buildMonthlySchedule(state) {
    const calMonth = this.getCalendarMonth(state.turn);
    const slots = [
      { week: 1, locked: true,  kind: 'meeting', title: '研究所 運営会議', sub: '強制拘束（予算・安全報告）', targetId: null, skipped: false },
      { week: 2, locked: false, kind: 'free',    title: '空き枠', sub: 'PIのアクションを割当可能', targetId: null, skipped: false },
      { week: 3, locked: false, kind: 'free',    title: '空き枠', sub: 'PIのアクションを割当可能', targetId: null, skipped: false },
      { week: 4, locked: false, kind: 'free',    title: '空き枠', sub: 'PIのアクションを割当可能', targetId: null, skipped: false }
    ];

    // 労災による安全活動月間中は、第1・第2週が安全総点検・報告書作成で強制拘束！
    if (state.safetyStanddown) {
      slots[0] = { week: 1, locked: true, kind: 'apology', title: '🦺 労災再発防止・安全総点検', sub: '強制拘束（全実験停止・KY/5S活動）', targetId: null, skipped: false };
      slots[1] = { week: 2, locked: true, kind: 'apology', title: '🦺 労基署・本社安全部への報告', sub: '強制拘束（原因究明と是正報告書）', targetId: null, skipped: false };
    }

    // 偶数月または2年目以降は事業部定例でさらに1枠拘束
    if (calMonth % 2 === 0 || state.turn >= 7) {
      slots[2] = { week: 3, locked: true, kind: 'biz_meeting', title: '事業部 定例レビュー', sub: '強制拘束（無茶振り発生あり）', targetId: null, skipped: false };
    }

    // 部下の社会人力トラブルによる経理・安全謝罪拘束
    if (state.pendingTroubleLocks.length > 0) {
      const lock = state.pendingTroubleLocks.shift();
      const freeIdx = slots.findIndex(s => !s.locked);
      if (freeIdx !== -1) {
        slots[freeIdx] = {
          week: freeIdx + 1,
          locked: true,
          kind: 'apology',
          title: lock.title,
          sub: lock.sub,
          targetId: lock.memberId || null,
          skipped: false
        };
      }
    }

    state.schedule = slots;
  },

  addLog(state, text, level = 'info') {
    state.logs.unshift({
      turn: state.turn,
      date: this.formatDate(state.turn),
      text,
      level
    });
    if (state.logs.length > 80) state.logs.length = 80;
  },

  addAAR(state, frontText, backText) {
    state.aarEvents.push({
      turn: state.turn,
      date: this.formatDate(state.turn),
      frontText,
      backText
    });
  },

  getActiveMembers(state) {
    return state.members.filter(m => !m.resigned);
  },

  getMemberById(state, id) {
    return state.members.find(m => m.id === id) || null;
  },

  getThemeById(state, id) {
    return state.themes.find(t => t.id === id) || null;
  }
};
