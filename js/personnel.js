// 研究員ジェネレータ（表の属性＋裏の隠し性格6軸＋ペア相性計算）
window.LabPersonnel = {
  _rand(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  },

  _pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  },

  // 研究員を1名生成（archetypeで初期メンバーのコントラストを調整可能）
  createMember(id, usedNames, archetype = 'random', joinedTurn = 1) {
    const D = window.LAB_DATA;
    let name = '';
    for (let i = 0; i < 30; i++) {
      const candidate = `${this._pick(D.LAST_NAMES)} ${this._pick(D.FIRST_NAMES)}`;
      if (!usedNames.has(candidate)) {
        name = candidate;
        usedNames.add(candidate);
        break;
      }
    }
    if (!name) name = `研究員${id}`;

    // 表の属性（履歴書で公開）
    const attrs = {
      univ: this._pick(D.ATTRS.univ),
      degree: this._pick(D.ATTRS.degree),
      faculty: this._pick(D.ATTRS.faculty),
      role: this._pick(D.ATTRS.role),
      field: this._pick(D.ATTRS.field)
    };

    // 裏の隠し性格（0〜100、生涯非開示）
    const hidden = {
      skill: this._rand(35, 85),        // 地力（研究の腕・ひらめき）
      scholar: this._rand(20, 80),      // 学者気質（論文・学術偏重）
      deskBound: this._rand(15, 75),    // 実験嫌い（机上派・出張逃げ）
      spender: this._rand(20, 75),      // 浪費癖（外注・高額試薬）
      vanity: this._rand(20, 80),       // 見栄・楽観（80%詐欺）
      social: this._rand(25, 85)        // 社会人力（規定遵守・資料力・挨拶）
    };

    // アーキタイプ指定時は裏の性格コントラストだけ保証し、表の属性（学歴・理/工・学位）はランダムで意外性を出す
    if (archetype === 'solid') {
      hidden.skill = this._rand(65, 85);
      hidden.scholar = this._rand(15, 45);
      hidden.deskBound = this._rand(10, 30);
      hidden.social = this._rand(65, 88);
    } else if (archetype === 'desk_bluffer') {
      hidden.skill = this._rand(25, 50);
      hidden.deskBound = this._rand(72, 95);
      hidden.vanity = this._rand(72, 95);
      hidden.social = this._rand(68, 92); // 挨拶とスライドだけ完璧な口だけマン
    } else if (archetype === 'wild_genius') {
      hidden.skill = this._rand(80, 96);
      hidden.scholar = this._rand(72, 95);
      hidden.social = this._rand(10, 32); // 社会人力ゼロの奇才
      hidden.spender = this._rand(60, 88);
    } else if (archetype === 'elite') {
      // 東京本社期待枠（薩長肥系名門・役員推薦）：50%で真のエース、50%で口だけ見栄っ張りエリート！
      attrs.univ = '国立';
      attrs.degree = Math.random() < 0.7 ? '課程博士' : '修士';
      if (Math.random() < 0.5) {
        hidden.skill = this._rand(80, 94);
        hidden.deskBound = this._rand(12, 32);
        hidden.social = this._rand(65, 88);
        hidden.vanity = this._rand(45, 70);
      } else {
        hidden.skill = this._rand(32, 52);
        hidden.deskBound = this._rand(70, 92);
        hidden.vanity = this._rand(75, 95);
        hidden.spender = this._rand(65, 88);
        hidden.social = this._rand(65, 88);
      }
    }

    const isElite = archetype === 'elite';
    // ミスリード特性（偽陽性）：優秀で真面目な研究員に低確率で付与（怪しいフラグが出るが実は超優秀／条文上正しい！）
    let quirk = null;
    if (hidden.skill >= 70 && hidden.deskBound < 50 && Math.random() < 0.40) {
      const qPool = [];
      if (attrs.faculty === '理学部') qPool.push('comp_chem', 'comp_chem');
      if (attrs.degree === '課程博士' || hidden.skill >= 78) qPool.push('german_note');
      if (hidden.social >= 55) qPool.push('by_the_book');
      if (qPool.length > 0) quirk = this._pick(qPool);
    }
    return {
      id: `m_${id}`,
      name,
      joinedTurn,
      isElite,            // 本社期待枠（薩長肥出身・サブ不可＆C査定で本社横やり）
      faction: isElite ? '薩長肥系名門' : null,
      quirk,              // 'comp_chem' | 'german_note' | 'by_the_book' | null（ミスリード特性）
      quirkRevealed: false, // 視察や1on1で「実は優秀／正しかった」と判明済みか
      highEvalScore: 0,   // S(+2)・A(+1)評価の蓄積（2以上で東京本社から栄転引き抜き発生）
      promoted: false,    // 東京本社・技術企画部へ栄転異動フラグ
      portraitSeed: this._rand(1, 9999),
      attrs,
      hidden,
      motivation: this._rand(62, 78),
      piTrust: 60,
      themeId: null,
      resigned: false,
      transferred: false, // 人事案件による他部署への配置転換フラグ
      watchMonths: 0,     // 毎朝ノート提出の厳重監視残り月数
      // 月報（表の情報）
      lastReport: {
        month: 0,
        claimedProgress: 0,
        text: isElite
          ? '東京本社からの推薦で着任しました（薩長肥系名門出身）。リーダーとして大型テーマを牽引する所存です。'
          : '着任しました。テーマのアサインをお待ちしています。',
        reagentCost: 0,
        outsourceCost: 0,
        travelCost: 0,
        tripEscapes: 0,
        suspiciousFlags: []
      },
      // PIによる視察メモ（最新の確認結果）
      lastInspection: null,
      // 付箋（簡易閻魔帳）＆ 月報会/給湯室の発言クリップ（最新3件）
      tags: [],
      memo: '',
      speechClips: [],
      // 今期（半期ごと）の客観エビデンス（査定画面で表示・半期ごとにリセット）
      periodStats: {
        spend: 0,
        papers: 0,
        conferences: 0,
        patents: 0,
        drCount: 0,
        drPassCount: 0,
        subContrib: 0, // ペア業務のサブ担当（共著・DR支援・共同発明）件数
        ruleViolations: 0,
        piCare: 0,     // PIのお守り回数（徹夜改稿・資料添削・謝罪尻拭い）
        caughtCount: 0 // 今期の現行犯摘発回数
      },
      // AAR用の裏実績トラッキング
      stats: {
        totalTripEscapes: 0,
        totalMonthsNoBench: 0,
        totalRuleViolations: 0,
        totalCaughtCount: 0,
        totalSpend: 0,
        totalPapers: 0,
        totalConferences: 0,
        totalDrCount: 0,
        evalHistory: []
      }
    };
  },

  // 出世志向タイプ判定（学者性低・見栄高・社会人力高）
  isCareerist(m) {
    return Boolean(m && m.hidden && m.hidden.scholar < 45 && m.hidden.vanity >= 62 && m.hidden.social >= 62);
  },

  // 2名の研究員の「表の属性」に基づく相性評価（編成画面で表示＆シミュレーションに反映）
  calcPairCompatibility(m1, m2) {
    let score = 0;
    const notes = [];

    // 学位ヒエラルキー摩擦
    const degs = [m1.attrs.degree, m2.attrs.degree];
    if (degs.includes('課程博士') && degs.includes('社会人博士')) {
      score -= 18;
      notes.push('課程博士×社会人博士の微妙なヒエラルキー摩擦');
    } else if (m1.attrs.degree === '課程博士' && m2.attrs.degree === '課程博士') {
      score -= 8;
      notes.push('博士同士のプライド衝突リスク');
    }

    // 役割の補完（合成系×物性・分析系は最強だが、不仲だと責任転嫁）
    if (m1.attrs.role !== m2.attrs.role) {
      score += 20;
      notes.push('合成×分析の理想的な役割補完');
    } else {
      score -= 4;
      notes.push('同役割で業務が被り気味');
    }

    // 学部文化（理学部×工学部）
    if (m1.attrs.faculty !== m2.attrs.faculty) {
      score -= 6;
      notes.push('理学部(理論) vs 工学部(絨毯爆撃)の手法対立');
    } else {
      score += 6;
      notes.push('同学部文化で話が早い');
    }

    // 出世志向×実務派のミニチーム運営シナジー（段取り・調整力として活かす！）
    const c1 = this.isCareerist(m1) && m2.hidden && m2.hidden.deskBound < 50;
    const c2 = this.isCareerist(m2) && m1.hidden && m1.hidden.deskBound < 50;
    if (c1 || c2) {
      score += 10;
      notes.push('ミニチーム運営＆段取り補完(+10)');
    }

    // 出身大学区分
    if (m1.attrs.univ === m2.attrs.univ) {
      score += 5;
    }

    // 化学専攻（有機×無機）
    if (m1.attrs.field !== m2.attrs.field) {
      score += 4;
      notes.push('有機×無機の異分野ハイブリッド可能性');
    }

    let label = '普通';
    let tone = 'muted';
    if (score >= 16) { label = '良好（補完◎）'; tone = 'ok'; }
    else if (score <= -8) { label = '険悪（摩擦注意）'; tone = 'danger'; }
    else if (score < 4) { label = 'やや不穏'; tone = 'warn'; }

    return { score, label, tone, notes };
  }
};
