// 3段伝言ゲーム・半期査定・事業部無茶振り・スケールアップ判定・AAR生成
window.LabEvents = {
  // 3段伝言ゲーム：部下が立ててきた目標案（曲解）を生成
  generateThemeDraft(req, piGuide, member) {
    const h = member.hidden;
    let mode = 'normal';
    let pushbackLine = '';

    // PIの方針が自由寄りのときほど曲解しやすい
    const freeBonus = piGuide.bias === 'will' ? 14 : (piGuide.bias === 'balance' ? 4 : -6);

    const scores = [
      { mode: 'scholar', val: h.scholar + freeBonus + (member.attrs.faculty === '理学部' ? 10 : 0) },
      { mode: 'desk',    val: h.deskBound + freeBonus },
      { mode: 'spender', val: h.spender + freeBonus + (member.attrs.faculty === '工学部' ? 6 : 0) },
      { mode: 'lowSoc',  val: (100 - h.social) + freeBonus }
    ];
    scores.sort((a, b) => b.val - a.val);

    // 閾値を超えると曲解が発生
    if (scores[0].val >= 66) {
      mode = scores[0].mode;
    }

    const proposalText = req.proposals[mode] || req.proposals.normal;
    const isDistorted = mode !== 'normal';

    if (mode === 'scholar') {
      pushbackLine = `「でも私はこれがやりたいんで。……それは私に${member.attrs.field}の基礎研究をやるなということですか？」`;
    } else if (mode === 'desk') {
      pushbackLine = '「いきなり手を動かすのは非効率です！まずは十分な文献調査と体制づくりが先決では？」';
    } else if (mode === 'spender') {
      pushbackLine = '「今の古い設備じゃ無理ですって！投資をケチって成果だけ求めるんですか？」';
    } else if (mode === 'lowSoc') {
      pushbackLine = '「えっ、この書き方で普通に伝わりませんか？事業部の細かい事情までは知りませんよ。」';
    } else {
      pushbackLine = '「承知しました。事業部のコスト条件と私の専門が重なるラインで進めます。」';
    }

    return {
      req,
      piGuide,
      memberId: member.id,
      mode,
      isDistorted,
      proposalText,
      pushbackLine
    };
  },

  // 4項目顧客要求スペック表の生成（営業暫定値 vs 顧客真値 ＋ 本命/ズレ/空中戦）
  buildCustomerSpecs(req, distortMode) {
    const defLabels = (window.LAB_DATA && window.LAB_DATA.DEFAULT_SPEC_LABELS) || {
      prop: 'コア物性', proc: '加工・工程性', cost: 'コスト目標', dur: '耐久・信頼性'
    };
    const labels = (req && req.specLabels) ? Object.assign({}, defLabels, req.specLabels) : defLabels;
    const isMajor = Boolean(req && req.isMajor);
    const isWartime = Boolean(req && req.isWartime);

    // 案件の正体：本命(solid) / 営業の伝言ゲーム・評価軸ズレ(drift) / 営業の空中戦・無理ゲー(vapor)
    const r = Math.random();
    let customerCase = 'solid';
    if (isWartime) {
      customerCase = r < 0.72 ? 'solid' : 'drift';
    } else {
      customerCase = r < 0.55 ? 'solid' : (r < 0.85 ? 'drift' : 'vapor');
    }

    const keys = ['prop', 'proc', 'cost', 'dur'];
    const baseMin = isMajor ? 74 : 68;
    const specs = keys.map(k => {
      const salesTarget = baseMin + Math.floor(Math.random() * 9); // 68〜76（大型は74〜82）
      const initCur = 18 + Math.floor(Math.random() * 10) - ((distortMode && distortMode !== 'normal' && (k === 'cost' || k === 'proc')) ? 6 : 0);
      return {
        key: k,
        label: labels[k] || defLabels[k],
        salesTarget,
        trueTarget: salesTarget,
        revealed: false, // false時は「営業暫定値」として表示
        current: Math.max(8, initCur),
        claimed: Math.max(8, initCur)
      };
    });

    if (customerCase === 'solid') {
      // 本命：営業理解と顧客本音のズレは小さい（±4）
      specs.forEach(s => {
        const delta = Math.floor(Math.random() * 9) - 4;
        s.trueTarget = Math.max(58, Math.min(88, s.salesTarget + delta));
      });
    } else if (customerCase === 'drift') {
      // 営業の伝言ゲーム：1項目が実はめちゃくちゃ厳しい(+12〜17)、別の1項目は実は緩い(-6〜10)
      const hardPool = ['cost', 'proc', 'dur'];
      const hardKey = hardPool[Math.floor(Math.random() * hardPool.length)];
      const easyPool = keys.filter(k => k !== hardKey);
      const easyKey = easyPool[Math.floor(Math.random() * easyPool.length)];
      specs.forEach(s => {
        if (s.key === hardKey) {
          s.trueTarget = Math.min(92, s.salesTarget + 12 + Math.floor(Math.random() * 6));
        } else if (s.key === easyKey) {
          s.trueTarget = Math.max(55, s.salesTarget - (6 + Math.floor(Math.random() * 5)));
        } else {
          s.trueTarget = Math.max(58, Math.min(88, s.salesTarget + Math.floor(Math.random() * 7) - 3));
        }
      });
    } else {
      // 営業の空中戦（口約束・無理ゲー地雷）：コスト＋もう1項目が+16〜22の鬼基準
      const secondPool = ['prop', 'proc', 'dur'];
      const secondKey = secondPool[Math.floor(Math.random() * secondPool.length)];
      specs.forEach(s => {
        if (s.key === 'cost' || s.key === secondKey) {
          s.trueTarget = Math.min(96, s.salesTarget + 16 + Math.floor(Math.random() * 7));
        } else {
          s.trueTarget = Math.min(90, s.salesTarget + 4 + Math.floor(Math.random() * 6));
        }
      });
    }

    const customerInterest = customerCase === 'solid' ? 42 : (customerCase === 'drift' ? 32 : 18);
    return { specs, customerCase, customerInterest };
  },

  // 旧セーブデータ互換：specsが無いテーマへ自動補完
  ensureThemeSpecs(theme) {
    if (!theme) return null;
    if (Array.isArray(theme.specs) && theme.specs.length === 4) {
      if (!theme.sampleMilestones) theme.sampleMilestones = { m45: theme.trueProgress >= 45, m75: theme.trueProgress >= 75 };
      return theme.specs;
    }
    const req = (window.LAB_DATA && window.LAB_DATA.BUSINESS_REQUESTS || []).find(r => r.id === theme.reqId);
    const built = this.buildCustomerSpecs(req || { isMajor: theme.isMajor }, theme.distortMode || 'normal');
    const progRatio = Math.max(0, Math.min(1, (theme.trueProgress || 0) / 100));
    built.specs.forEach(s => {
      s.current = Math.round(20 + progRatio * 68);
      s.claimed = Math.round(20 + Math.max(progRatio, (theme.claimedProgress || 0) / 100) * 68);
    });
    theme.specs = built.specs;
    theme.customerCase = built.customerCase;
    theme.caseRevealed = false;
    theme.customerInterest = built.customerInterest;
    theme.sampleMilestones = { m45: (theme.trueProgress || 0) >= 45, m75: (theme.trueProgress || 0) >= 75 };
    return theme.specs;
  },

  // テーマを正式に立ち上げ（decision: 'force_must' | 'compromise' | 'allow_will'）
  commitThemeDraft(state, draft, decision) {
    const member = window.LabState.getMemberById(state, draft.memberId);
    if (!member) return null;

    let mustFit = draft.isDistorted ? 38 : 88; // 事業部適合度（0〜100）
    let scaleScore = draft.isDistorted ? 35 : 75; // 量産適性
    let motivDelta = 0;
    let finalGoal = draft.proposalText;
    let decisionLabel = 'そのまま承認';

    if (decision === 'force_must') {
      decisionLabel = '差し戻して事業ニーズへ強制修正';
      mustFit = 88;
      scaleScore = 76;
      finalGoal = draft.req.proposals.normal + '（※PI差し戻しにより修正）';
      if (draft.isDistorted) {
        motivDelta = -18;
        member.piTrust = Math.max(0, member.piTrust - 12);
        window.LabState.addLog(state, `${member.name}の目標案を差し戻し。「${draft.pushbackLine.replace(/[「」]/g, '')}」と強い不満を示した。`, 'warn');
        window.LabState.addAAR(
          state,
          `${member.name}が事業部方針に沿ったテーマ『${draft.req.title}』を開始`,
          `実際は${member.name}が曲解案を差し戻されて激怒し、モチベーションが急落していた`
        );
      }
    } else if (decision === 'compromise') {
      decisionLabel = '折衷案で合意';
      mustFit = draft.isDistorted ? 64 : 85;
      scaleScore = draft.isDistorted ? 58 : 74;
      motivDelta = draft.isDistorted ? -4 : 4;
      window.LabState.addLog(state, `${member.name}と折衷案で『${draft.req.title}』を立ち上げた。`, 'info');
    } else {
      decisionLabel = '本人の目標をそのまま承認';
      motivDelta = draft.isDistorted ? 14 : 6;
      if (draft.isDistorted) {
        window.LabState.addLog(state, `${member.name}の独自解釈テーマを黙認して着工。本人は上機嫌だが事業部ウケが懸念される。`, 'warn');
        window.LabState.addAAR(
          state,
          `『${draft.req.title}』をテーマ承認（本人裁量）`,
          `実際は事業ニーズから大きく逸脱した「${draft.mode}」寄りのアングラ研究になっていた`
        );
      } else {
        window.LabState.addLog(state, `${member.name}が事業ニーズに合致したテーマ『${draft.req.title}』を立ち上げた。`, 'good');
      }
    }

    member.motivation = Math.max(5, Math.min(100, member.motivation + motivDelta));

    const builtSpecs = this.buildCustomerSpecs(draft.req, decision === 'force_must' ? 'normal' : draft.mode);
    const theme = {
      id: `t_${state.nextThemeSeq++}`,
      reqId: draft.req.id,
      title: draft.req.title,
      division: draft.req.division,
      reqField: draft.req.reqField,
      reqRole: draft.req.reqRole,
      potentialProfit: draft.req.potentialProfit,
      isMajor: Boolean(draft.req.isMajor),
      goalText: finalGoal,
      corpMust: draft.req.mustDesc,
      piGuideText: draft.piGuide.label,
      distortMode: decision === 'force_must' ? 'normal' : draft.mode,
      memberIds: [member.id],
      budgetLevel: 'normal',
      trueProgress: 0,
      claimedProgress: 0,
      mustFit,
      scaleScore,
      specs: builtSpecs.specs,               // 4項目顧客要求スペック表（営業暫定 vs 顧客真値）
      customerCase: builtSpecs.customerCase, // 'solid' | 'drift' | 'vapor'
      caseRevealed: false,                   // 案件の本気度・空中戦が判明しているか
      customerInterest: builtSpecs.customerInterest, // 顧客関心度(0〜100)
      sampleMilestones: { m45: false, m75: false },  // サンプルワーク／中間報告の発火済フラグ
      piTranslated: false, // PIが資料添削・通訳済みか
      patentFiled: false,  // 特許出願済みか（製品化会議前に必須）
      strongPatent: false, // 真の進捗75%以上＋理学部/課程博士で出願した「強い基本特許」か
      pairMonths: 0,       // ペア共同研究の継続月数（2ヶ月以上でペア補完・ロット耐性発動）
      rivalPatentTurns: draft.req.isMajor ? (8 + Math.floor(Math.random() * 4)) : (10 + Math.floor(Math.random() * 5)), // 競合の特許先願まで残月数
      rivalPreempted: false, // 競合に特許先願されたか
      status: 'active',    // 'active' | 'launched' | 'dropped'
      launchResult: null,
      stagnantMonths: 0
    };

    // 既存テーマから外す
    state.themes.forEach(t => {
      t.memberIds = t.memberIds.filter(id => id !== member.id);
    });
    member.themeId = theme.id;
    state.themes.push(theme);
    // 同一リクエストの重複立ち上げを防止するため候補リストから即除外
    state.availableRequests = (state.availableRequests || []).filter(id => id !== draft.req.id);

    return { theme, decisionLabel };
  },

  // テーマ自主撤退（損切り）
  dropTheme(state, theme) {
    if (!theme || theme.status !== 'active') return;
    theme.status = 'dropped';
    theme.launchResult = theme.isExecutivePet ? '役員肝いり案件を損切り中止' : 'PI判断で自主撤退（損切り）';
    const trustPen = theme.isExecutivePet ? 12 : 3;
    state.trust = Math.max(0, state.trust - trustPen);
    theme.memberIds.forEach(mid => {
      const m = window.LabState.getMemberById(state, mid);
      if (m) {
        m.motivation = Math.max(5, m.motivation - 8);
        m.themeId = null;
      }
    });
    const extraMsg = theme.isExecutivePet ? '（👑 役員肝いり案件の中止により東京本社から激怒！信頼-12）' : '（事業部信頼-3 / 担当モチベ-8）';
    window.LabState.addLog(state, `🛑 【テーマ自主撤退】『${theme.title}』を損切り中止した${extraMsg}。`, theme.isExecutivePet ? 'danger' : 'warn');
  },

  // DR成功直後の「役員肝いり案件」を即着工（メンバー強制アサイン・特別予算+30万・信頼+6）
  startExecutivePetTheme(state, req, memberIds) {
    const members = (memberIds || []).map(id => window.LabState.getMemberById(state, id)).filter(m => m && !m.resigned);
    if (members.length === 0 || !req) return null;
    const builtSpecs = this.buildCustomerSpecs(req, 'normal');
    // 役員の思いつき案件は「評価軸ズレ」または「空中戦」になりやすい
    if (builtSpecs.customerCase === 'solid' && Math.random() < 0.65) {
      builtSpecs.customerCase = Math.random() < 0.6 ? 'drift' : 'vapor';
      builtSpecs.specs.forEach(s => {
        if (s.key === 'cost' || s.key === 'proc') s.trueTarget = Math.min(94, s.trueTarget + 10);
      });
    }
    const theme = {
      id: `t_${state.nextThemeSeq++}`,
      reqId: req.id,
      title: req.title,
      division: req.division,
      reqField: req.reqField,
      reqRole: req.reqRole,
      potentialProfit: req.potentialProfit,
      isMajor: true,
      isExecutivePet: true,
      goalText: (req.proposals && req.proposals.normal) || req.mustDesc,
      corpMust: req.mustDesc,
      piGuideText: '東京本社役員の鶴の一声（トップダウン特命）',
      distortMode: 'normal',
      memberIds: members.map(m => m.id),
      budgetLevel: 'normal',
      trueProgress: 0,
      claimedProgress: 0,
      mustFit: 72,
      scaleScore: 60,
      specs: builtSpecs.specs,
      customerCase: builtSpecs.customerCase,
      caseRevealed: false,
      customerInterest: builtSpecs.customerInterest,
      sampleMilestones: { m45: false, m75: false },
      piTranslated: false,
      patentFiled: false,
      strongPatent: false,
      pairMonths: 0,
      rivalPatentTurns: 9 + Math.floor(Math.random() * 4),
      rivalPreempted: false,
      status: 'active',
      launchResult: null,
      stagnantMonths: 0
    };
    members.forEach(m => {
      state.themes.forEach(t => { t.memberIds = t.memberIds.filter(id => id !== m.id); });
      m.themeId = theme.id;
    });
    state.themes.push(theme);
    state.trust = Math.min(100, state.trust + 6);
    state.budget += 30;
    window.LabState.addLog(state, `👑 【役員肝いり特命】『${theme.title}』へ${members.map(m => m.name).join('＆')}を強制アサイン（信頼+6 / 特別研究費+30万 / 中止時ペナルティ重）。`, 'warn');
    window.LabState.addAAR(
      state,
      `東京本社役員の鶴の一声で『${theme.title}』を緊急立ち上げ`,
      `DR成功直後の${members.map(m => m.name).join('＆')}が、専門一致度も関係なく役員の思いつき案件へねじ込まれた`
    );
    return theme;
  },

  // 役員視察ツアー（3タイプ：会議室プレゼン重視 / 現場ラボ作業重視 / 技術深掘り）の判定
  resolveExecutiveInspection(state, inspType, memberId) {
    const m = window.LabState.getMemberById(state, memberId);
    if (!m) return { title: '視察終了', text: '視察を終えた。', tone: 'info' };
    const h = m.hidden;
    const viol = m.stats.totalRuleViolations || 0;

    if (inspType === 'boardroom') {
      // 会議室プレゼン重視（文系専務）：資料の綺麗さ・口の上手さ・規定遵守を見る（中身が空でも高評価！）
      const score = h.social * 0.6 + h.vanity * 0.52 - viol * 12;
      if (score >= 72) {
        state.trust = Math.min(100, state.trust + 10);
        state.budget += 35;
        m.motivation = Math.min(100, m.motivation + 10);
        const bluffNote = h.deskBound >= 65 ? '（※実験実態はスカスカだったが、流暢なトークと美しいスライドに専務が完全に魅了された！）' : '';
        const text = `専務：「素晴らしいプレゼンだ！言葉遣いも資料構成も非の打ち所がない！」${m.name}の会議室プレゼンが大絶賛され、信頼+10・特別予算+35万円を獲得！${bluffNote}`;
        window.LabState.addLog(state, `🏛️ 【役員視察・大成功】${m.name}の会議室プレゼンが専務に絶賛された（信頼+10 / 予算+35万）。`, 'good');
        if (h.deskBound >= 65) {
          window.LabState.addAAR(state, `${m.name}が専務視察プレゼンで高評価を獲得`, `裏では実験嫌い${h.deskBound}の口だけマンだったが、会議室スライド芸だけで専務を丸め込んだ`);
        }
        return { title: '会議室プレゼン大絶賛！', text, tone: 'good' };
      } else {
        state.trust = Math.max(0, state.trust - 8);
        const text = `専務：「……君、専門用語ばかりで何が言いたいのかさっぱり分からんぞ。もう少し経営陣向けに資料を作れんのかね」${m.name}の発表が不興を買い、信頼 -8。`;
        window.LabState.addLog(state, `🏛️ 【役員視察・不評】${m.name}の会議室プレゼンが専務に伝わらず苦言を受けた（信頼-8）。`, 'danger');
        return { title: '会議室プレゼン不発…', text, tone: 'danger' };
      }
    } else if (inspType === 'lab_floor') {
      // 現場ラボ作業・安全規律重視（製造担当常務）：ドラフトの中身・実験ノート・安全管理を見る
      const score = (100 - h.deskBound) * 0.65 + h.social * 0.4 - viol * 15;
      if (score >= 68) {
        state.trust = Math.min(100, state.trust + 9);
        state.factoryRel = Math.min(100, state.factoryRel + 10);
        m.motivation = Math.min(100, m.motivation + 10);
        const text = `製造担当常務：「ほう、ドラフトの整理整頓も実験ノートの記載も徹底されているな。これなら工場も安心だ！」${m.name}の堅実な現場対応が絶賛された（信頼+9 / 工場友好+10）！`;
        window.LabState.addLog(state, `🏛️ 【役員視察・現場絶賛】${m.name}の実験室案内とノート管理が製造常務に高評価（信頼+9 / 工場友好+10）。`, 'good');
        return { title: '現場ラボ視察・大好評！', text, tone: 'good' };
      } else {
        state.trust = Math.max(0, state.trust - 10);
        const reason = h.deskBound >= 65 ? '「実験台が新品同様に綺麗すぎるな……本当に手を動かしているのか？」と見抜かれた' : '「試薬瓶にラベルが貼っていないし安全管理がなっとらん！」と激怒された';
        const text = `製造担当常務：${reason}。${m.name}の現場対応が大炎上し、信頼 -10。`;
        window.LabState.addLog(state, `🏛️ 【役員視察・現場炎上】${m.name}のラボ案内で常務に不備を見抜かれた（信頼-10）。`, 'danger');
        window.LabState.addAAR(state, `製造担当常務のラボ視察で厳重指導を受ける`, `現場対応に当てた${m.name}（実験嫌い${h.deskBound}/社会人力${h.social}）のボロがドラフト前で露呈した`);
        return { title: '現場ラボ視察・大炎上！', text, tone: 'danger' };
      }
    } else {
      // 技術深掘り型（技術フェロー・博士役員）：分かる文章は前提で、研究能力の深さを見る
      const score = h.skill * 0.85 + (h.social >= 42 ? 18 : -22);
      if (score >= 76) {
        state.trust = Math.min(100, state.trust + 10);
        state.budget += 40;
        state.pubsCount = (state.pubsCount || 0) + 1;
        m.motivation = Math.min(100, m.motivation + 12);
        const text = `技術フェロー役員：「なるほど、そこまでメカニズムを詰めているか！見事な洞察だ、学会でも堂々と戦えるぞ」${m.name}の深い技術議論が絶賛され、信頼+10・予算+40万・対外発表+1pt！`;
        window.LabState.addLog(state, `🏛️ 【役員視察・技術絶賛】${m.name}が技術フェロー役員の鋭い質問を完璧に捌き絶賛された（信頼+10 / 予算+40万 / 発表+1pt）。`, 'good');
        return { title: '技術フェロー役員が大絶賛！', text, tone: 'good' };
      } else {
        state.trust = Math.max(0, state.trust - 10);
        const reason = h.social < 42 ? '資料が支離滅裂で前提の議論にすら入れず一蹴された' : '鋭い理論質問に1分で化けの皮が剥がれ、しどろもどろになってしまった';
        const text = `技術フェロー役員：「……それ、基礎化学の理解が根本的に怪しくないかね？」${m.name}は${reason}（信頼 -10）。`;
        window.LabState.addLog(state, `🏛️ 【役員視察・公開処刑】${m.name}が技術フェロー役員の深掘り質問に答えられず大失点（信頼-10）。`, 'danger');
        return { title: '技術深掘り視察・大失点…', text, tone: 'danger' };
      }
    }
  },

  // 事業化レビュー（デザインレビュー／製品化会議）＆顧客採用（スペックイン）判定
  evaluateScaleUp(state, theme) {
    this.ensureThemeSpecs(theme);
    const members = theme.memberIds.map(id => window.LabState.getMemberById(state, id)).filter(Boolean);
    const lead = members[0];
    if (!lead) return null;

    // ペア補完が有効か（DR直前レンタル相棒を防止：共同研究2ヶ月以上で有効）
    const pairReady = members.length >= 2 && (theme.pairMonths || 0) >= 2;
    const effectiveMembers = pairReady ? members : [lead];

    // デザインレビュー（製品化会議）への上程回数を客観エビデンス＆部署KPIに記録
    // ※ペア時は先頭（主担当・筆頭）をDR主担当、2人目（サブ）を「支援/共著」として区別
    state.drCount = (state.drCount || 0) + 1;
    members.forEach((m, idx) => {
      if (!m.periodStats) m.periodStats = { spend: 0, papers: 0, conferences: 0, patents: 0, drCount: 0, drPassCount: 0, subContrib: 0, ruleViolations: 0, piCare: 0, caughtCount: 0 };
      if (idx === 0) {
        m.periodStats.drCount += 1;
        m.stats.totalDrCount = (m.stats.totalDrCount || 0) + 1;
      } else {
        m.periodStats.subContrib = (m.periodStats.subContrib || 0) + 1;
      }
    });

    // 1. 真の進捗不足（80%詐欺・未完成のまま上程）
    if (theme.trueProgress < 75) {
      const origClaim = Math.round(theme.claimedProgress);
      state.trust = Math.max(0, state.trust - 14);
      theme.claimedProgress = Math.max(40, Math.round(theme.trueProgress));
      const msg = `事業部レビューで再現性崩壊が発覚！申告進捗は${origClaim}%だったが、実態は${Math.round(theme.trueProgress)}%の未完成データだった。`;
      window.LabState.addLog(state, `【レビュー炎上】『${theme.title}』：${msg}`, 'danger');
      window.LabState.addAAR(
        state,
        `『${theme.title}』を事業部レビューへ上程`,
        `裏では真の進捗が${Math.round(theme.trueProgress)}%しかなく、再現性崩壊が役員の前で露呈した`
      );
      return { outcome: 'fail_fake', title: '再現性崩壊・レビュー炎上', detail: msg, profitGain: 0 };
    }

    // 2. 資料が読めない（社会人力低＋PI未添削 ※ペア補完は共同研究2ヶ月以上のみ有効）
    const maxSocial = Math.max(...effectiveMembers.map(m => m.hidden.social));
    if (maxSocial < 42 && !theme.piTranslated) {
      state.trust = Math.max(0, state.trust - 8);
      theme.trueProgress = Math.min(theme.trueProgress, 78);
      theme.claimedProgress = 78; // 同ターン無限DR連打を防止（85%未満へ差し戻し）
      const msg = `${lead.name}が生のNMRスペクトルと専門用語だらけの資料を役員に提出。「結局これ儲かるの？」と一蹴され差し戻しになった。（※事前のPI「資料添削・通訳」か社会人力の高い相棒が必要！）`;
      window.LabState.addLog(state, `【資料不備】『${theme.title}』：役員に価値が伝わらず差し戻し。`, 'warn');
      window.LabState.addAAR(
        state,
        `『${theme.title}』が事業部レビューで差し戻し`,
        `実は中身は有望だったが、${lead.name}の社会人力不足により資料が解読不能だった`
      );
      return { outcome: 'fail_slide', title: '資料が読めず役員一蹴', detail: msg, profitGain: 0 };
    }

    // 3. 学者暴走・事業ニーズ逸脱（論文にはなるが会社は儲からない）
    if (theme.mustFit < 48) {
      const topSkill = Math.max(...members.map(m => m.hidden.skill));
      if (topSkill >= 86 && Math.random() < 0.45) {
        // 奇才のセレンディピティ大逆転！
        const profitGain = Math.round(theme.potentialProfit * 1.4);
        state.profit = +(state.profit + profitGain).toFixed(1);
        state.trust = Math.min(100, state.trust + 16);
        state.papers += 2;
        state.pubsCount = (state.pubsCount || 0) + 6; // 国際査読論文2報（3pt×2）
        state.launchedCount = (state.launchedCount || 0) + 1;
        theme.status = 'launched';
        theme.launchResult = `奇才の大逆転（+${profitGain}億）`;
        members.forEach((m, idx) => {
          m.motivation = Math.min(100, m.motivation + 18);
          if (m.periodStats) {
            if (idx === 0) { m.periodStats.drPassCount += 1; m.periodStats.papers += 2; m.stats.totalPapers = (m.stats.totalPapers || 0) + 2; }
            else { m.periodStats.subContrib = (m.periodStats.subContrib || 0) + 1; }
          }
          m.themeId = null;
        });
        const msg = `事業部の当初要望とは別物だったが、${lead.name}の突飛な発想が新市場を切り拓く大ブレイクスルーに！役員が手のひらを返して量産決定（見込み利益 +${profitGain}億円）！`;
        window.LabState.addLog(state, `【大逆転事業化】『${theme.title}』が+${profitGain}億円の大型案件に化けた！`, 'good');
        return { outcome: 'miracle', title: 'セレンディピティ大逆転！', detail: msg, profitGain };
      }
      state.papers += 2;
      state.pubsCount = (state.pubsCount || 0) + 6; // 国際査読論文2報（3pt×2）
      state.trust = Math.max(0, state.trust - 6);
      theme.status = 'dropped';
      theme.launchResult = '論文2報のみ（事業化見送り）';
      members.forEach((m, idx) => {
        if (m.periodStats) {
          if (idx === 0) { m.periodStats.papers += 2; m.stats.totalPapers = (m.stats.totalPapers || 0) + 2; }
          else m.periodStats.subContrib = (m.periodStats.subContrib || 0) + 1;
        }
        m.themeId = null;
      });
      const msg = `「学術的には素晴らしいが、コストが現行の4倍で工場では作れない」と事業化見送り。国際論文は2報通ったが利益はゼロに終わった。`;
      window.LabState.addLog(state, `【事業化見送り】『${theme.title}』は論文のみとなりテーマ終了。`, 'warn');
      return { outcome: 'paper_only', title: '学術評価のみ・事業化見送り', detail: msg, profitGain: 0 };
    }

    // 4. 工場スケールアップの壁（量産適性＋工場友好度）
    // ※理学部のみ（工学部不在、またはペア継続2ヶ月未満）だと単一試薬ロットn=3で工場原料に負けるリスクあり
    // ※ただし一度はねられて「品質マージン上方修正（lotMarginImposed）」を受け入れたテーマは次回以降再発しない
    const hasEng = effectiveMembers.some(m => m.attrs.faculty === '工学部');
    const sciOnlyLotFail = !hasEng && !theme.lotMarginImposed && theme.scaleScore < 85 && Math.random() < 0.30;
    const scalePower = theme.scaleScore * 0.6 + state.factoryRel * 0.45 + (pairReady ? 12 : 0) + (hasEng ? 8 : 0);
    if (scalePower < 58 || sciOnlyLotFail) {
      state.factoryRel = Math.max(0, state.factoryRel - 8);
      theme.trueProgress = 80;
      theme.claimedProgress = 82;
      theme.scaleScore += 16; // 次回に向けて改善
      let msg = '';
      if (sciOnlyLotFail) {
        theme.lotMarginImposed = true;
        const propSp = (theme.specs || []).find(s => s.key === 'prop');
        const durSp  = (theme.specs || []).find(s => s.key === 'dur');
        if (propSp) { propSp.trueTarget = Math.min(96, propSp.trueTarget + 6); propSp.revealed = true; }
        if (durSp)  { durSp.trueTarget  = Math.min(96, durSp.trueTarget  + 6); durSp.revealed  = true; }
        msg = `「理論的には正しい挙動です」と高純度・単一試薬ロット（n=3）のデータしか取っていなかったため、工場の安価な工業用原料でブレが発生！品質保証部から「このブレのまま出すなら、マージンを見て【${propSp ? propSp.label : '物性'}】と【${durSp ? durSp.label : '耐久'}】の目標を +6 上方修正して持ってこい！」と差し戻された。（※次回以降はマージン込みスペックを満たせば理学部ソロでも単一ロットで通せます）`;
      } else {
        msg = `フラスコでは99%成功したが、工場のパイロット釜へ入れた瞬間に発熱・ゲル化して配管が詰まった！製造部から差し戻し。（※工場立ち上げ支援・ペア補完で改善可能）`;
      }
      window.LabState.addLog(state, `【工場の壁】『${theme.title}』がスケールアップ試験で差し戻し${sciOnlyLotFail ? '（品質マージン上乗せ：物性・耐久目標+6）' : ''}！`, 'warn');
      return { outcome: 'fail_scale', title: sciOnlyLotFail ? '単一ロットブレ・品質マージン要求' : '工場スケールアップ失敗（差し戻し）', detail: msg, profitGain: 0 };
    }

    // 4.5. 顧客要求スペック（4項目）採用・スペックイン判定
    const failedSpecs = (theme.specs || []).filter(s => Math.round(s.current) < Math.round(s.trueTarget));
    if (failedSpecs.length > 0) {
      failedSpecs.forEach(s => { s.revealed = true; s.claimed = Math.round(s.current); });
      if (theme.customerCase === 'vapor' && failedSpecs.length >= 2) {
        theme.caseRevealed = true;
      }
      state.trust = Math.max(0, state.trust - 5);
      theme.trueProgress = Math.min(theme.trueProgress, 82);
      theme.claimedProgress = 82; // 改良フェーズへ差し戻し（同ターン連打防止）
      const failDetails = failedSpecs.map(s => {
        const salesDiff = s.trueTarget - s.salesTarget;
        const diffNote = salesDiff >= 6 ? `（営業説明は${s.salesTarget}だったが顧客本音は${s.trueTarget}！）` : '';
        return `【${s.label}】実測${Math.round(s.current)} / 顧客要求${s.trueTarget}${diffNote}`;
      }).join('、');
      const vaporNote = (theme.customerCase === 'vapor' && theme.caseRevealed)
        ? ' 💨しかも営業が口約束だけで持ってきた「空中戦案件」だったことが発覚！改良を続けるか損切り撤退か判断が必要だ。'
        : '（※ペア補強・予算変更、またはPIスケジュール「🤝 顧客同行・仕様折衝」で要求緩和を狙えます）';
      const msg = `工場試作は通ったが、顧客評価でスペック未達により不採用（差し戻し）！未達項目：${failDetails}。${vaporNote}`;
      window.LabState.addLog(state, `❌ 【顧客不採用】『${theme.title}』は顧客スペック未達で差し戻し（${failedSpecs.map(s => s.label).join('・')}）。`, 'danger');
      window.LabState.addAAR(
        state,
        `『${theme.title}』が顧客評価で不採用（スペック未達）`,
        `未達：${failedSpecs.map(s => `${s.label}(${Math.round(s.current)}/${s.trueTarget})`).join(' / ')}。案件実態は「${theme.customerCase === 'vapor' ? '営業の空中戦' : (theme.customerCase === 'drift' ? '営業の伝言ズレ' : '本命')}」だった`
      );
      return { outcome: 'fail_customer_spec', title: '顧客評価・不採用（スペック未達）', detail: msg, profitGain: 0 };
    }

    // 5. 工場試作＆顧客スペック4項目を全クリア → 工場で量産検討を進め、1〜2ヶ月後に顧客都合で最終コンペ招集！
    (theme.specs || []).forEach(s => { s.revealed = true; });
    theme.caseRevealed = true;
    if (state.turn >= window.LAB_CONFIG.TOTAL_MONTHS) {
      // 最終36ターン目のみ即コンペへ進出（最終月DRの救済）
      return {
        outcome: 'ready_for_compe',
        scalePower,
        title: '工場＆スペック全クリア → 最終顧客コンペへ！',
        detail: `工場試作（評価 ${Math.round(scalePower)}）と顧客要求スペック4項目をすべてクリア！最終月のため、このまま同盟国化学大手との「最終顧客コンペ」へ臨みます。`,
        profitGain: 0
      };
    }
    const delayMonths = Math.random() < 0.5 ? 1 : 2;
    theme.compePending = true;
    theme.compeScalePower = scalePower;
    theme.compeTurn = Math.min(window.LAB_CONFIG.TOTAL_MONTHS, state.turn + delayMonths);
    window.LabState.addLog(state, `🏭 【DR通過・量産検討入り】『${theme.title}』が工場試作＆スペック4項目を突破！工場で量産検討を進め、近く先方都合で「最終顧客コンペ」に招集されます。`, 'good');
    return {
      outcome: 'dr_passed_wait_compe',
      scalePower,
      title: 'DR通過・工場量産検討へ移行！',
      detail: `工場試作（評価 ${Math.round(scalePower)}）と顧客要求スペック4項目をすべてクリアしました！これから工場で量産検討を進め、1〜2ヶ月後の顧客都合の月の始まりに営業部長から「最終顧客コンペ」の招集がかかります。（※客先未訪問なら今のうちに「🤝 顧客同行」しておくと勝率が大きく上がります）`,
      profitGain: 0
    };
  },

  // 最終顧客コンペの勝率と内訳を算出
  calcCompeRate(state, theme) {
    this.ensureThemeSpecs(theme);
    let rate = 55;
    const factors = ['基礎勝率 55%'];
    if (!theme.visitedCustomer) {
      rate -= 28;
      factors.push('🚨 技術者が一度も客先未訪問 -28%');
    } else {
      factors.push('🤝 技術者の客先訪問実績あり');
    }
    const interestDelta = Math.round(((theme.customerInterest || 30) - 35) * 0.35);
    if (interestDelta !== 0) {
      rate += interestDelta;
      factors.push(`顧客関心度(${Math.round(theme.customerInterest || 30)}) ${interestDelta > 0 ? '+' : ''}${interestDelta}%`);
    }
    const specs = theme.specs || [];
    const avgMargin = specs.length > 0
      ? specs.reduce((acc, s) => acc + Math.max(0, s.current - s.trueTarget), 0) / specs.length
      : 0;
    const marginBonus = Math.min(16, Math.round(avgMargin * 1.2));
    if (marginBonus > 0) {
      rate += marginBonus;
      factors.push(`スペック余裕(差別化) +${marginBonus}%`);
    }
    if (theme.strongPatent) {
      rate += 18;
      factors.push('✨ 強い基本特許 +18%');
    } else if (theme.rivalPreempted) {
      rate -= 20;
      factors.push('🚨 競合に特許先願済 -20%');
    }
    if (theme.customerCase === 'vapor') {
      rate -= 15;
      factors.push('💨 営業の空中戦案件 -15%');
    }
    const clamped = Math.max(10, Math.min(92, rate));
    return { rate: clamped, factors };
  },

  // 最終顧客コンペの決着（一発勝負・再コンペなし！ mode: 'pi' | 'member'）
  resolveFinalCompe(state, theme, mode, scalePower) {
    theme.compePending = false;
    const members = theme.memberIds.map(id => window.LabState.getMemberById(state, id)).filter(Boolean);
    const lead = members[0];
    if (!lead) return null;

    const info = this.calcCompeRate(state, theme);
    let winRate = info.rate;
    let special = null; // 'scholar_click' | 'bluffer_click' | 'catastrophe' | null
    let won = false;

    if (mode === 'pi') {
      winRate = Math.min(96, winRate + 15);
      won = (Math.random() * 100) < winRate;
    } else {
      // 担当研究員任せ（行動枠0消費・大惨事リスクと超稀な意気投合奇跡あり！）
      if (lead.hidden.scholar >= 65 && Math.random() < 0.14) {
        special = 'scholar_click';
        won = true;
      } else if (lead.hidden.deskBound >= 65 && (lead.hidden.vanity >= 65 || lead.hidden.social >= 65) && Math.random() < 0.14) {
        special = 'bluffer_click';
        won = true;
      } else if (lead.hidden.social < 45 && Math.random() < 0.42) {
        special = 'catastrophe';
        won = false;
      } else {
        const isCar = window.LabPersonnel && window.LabPersonnel.isCareerist(lead);
        const memberBonus = isCar ? 14 : (lead.hidden.social >= 65 ? 8 : -5);
        winRate = Math.max(8, Math.min(95, winRate + memberBonus));
        won = (Math.random() * 100) < winRate;
        if (won && isCar) special = 'careerist_shine';
      }
    }

    if (won) {
      let mult = scalePower >= 82 ? 1.15 : 0.9;
      let patentWarn = '';
      if (theme.rivalPreempted) {
        mult *= 0.65;
        patentWarn = ' ⚠️なお、先行して同盟国競合に基本特許を押さえられていたためライセンス料が嵩み、見込み利益が35%減少した。';
      } else if (!theme.patentFiled) {
        mult *= 0.6;
        state.trust = Math.max(0, state.trust - 6);
        patentWarn = ' ⚠️ただし特許未出願のまま製品化したため知財部から厳重注意！競合に即模倣され利益が40%減少した。';
      } else if (theme.strongPatent) {
        mult *= 1.25;
        patentWarn = ' ✨さらに理学部・課程博士の理論的ブレイクスルーにより「強い基本特許」が成立し、見込み利益が+25%上乗せされた！';
      }
      const vaporBonus = theme.customerCase === 'vapor' ? 0.5 : 0;
      const profitGain = +(theme.potentialProfit * mult + vaporBonus).toFixed(1);
      state.profit = +(state.profit + profitGain).toFixed(1);
      state.trust = Math.min(100, state.trust + 14);
      state.budget += 80;
      state.papers += 1;
      state.pubsCount = (state.pubsCount || 0) + 2;
      state.launchedCount = (state.launchedCount || 0) + 1;
      theme.status = 'launched';
      theme.launchResult = `最終コンペ勝利・事業化（+${profitGain}億）`;

      // 学歴ヒエラルキー搾取チェック
      let stealNote = '';
      const leadIsMaster = members.length >= 2 && members[0].attrs.degree === '修士';
      const subIsGreedyPhd = members.length >= 2 && members[1].attrs.degree === '課程博士' && (members[1].hidden.vanity >= 60 || members[1].hidden.social < 48);
      if (leadIsMaster && subIsGreedyPhd && Math.random() < 0.75) {
        const master = members[0];
        const phd = members[1];
        master.motivation = Math.max(5, master.motivation - 14);
        phd.motivation = Math.min(100, phd.motivation + 15);
        if (master.periodStats) master.periodStats.subContrib = (master.periodStats.subContrib || 0) + 1;
        if (phd.periodStats) {
          phd.periodStats.drPassCount += 1;
          phd.periodStats.papers += 1;
          phd.periodStats.stoleCredit = (phd.periodStats.stoleCredit || 0) + 1;
        }
        master.themeId = null;
        phd.themeId = null;
        stealNote = ` 💢なお、サブの${phd.name}（課程博士）が「理論を指導したのは博士の私だ」と主張し、主担当だった${master.name}（修士）の筆頭実績を横取りした！`;
        window.LabState.addLog(state, `💢 【学歴ヒエラルキー搾取】${phd.name}（課程博士）が『${theme.title}』の筆頭実績を${master.name}（修士）から横取りした！`, 'danger');
        window.LabState.addAAR(
          state,
          `『${theme.title}』の筆頭成果者として${phd.name}（課程博士）が表彰`,
          `実際は${master.name}（修士）が泥臭く仕上げた成果だったが、学歴ヒエラルキーを盾に${phd.name}が筆頭を搾取していた`
        );
      } else {
        members.forEach((m, idx) => {
          m.motivation = Math.min(100, m.motivation + 15);
          if (m.periodStats) {
            if (idx === 0) { m.periodStats.drPassCount += 1; m.periodStats.papers += 1; }
            else { m.periodStats.subContrib = (m.periodStats.subContrib || 0) + 1; }
          }
          m.themeId = null;
        });
      }

      let sceneText = '';
      let salesDirComment = '';
      if (special === 'scholar_click') {
        sceneText = `✨ 【奇跡の意気投合！】先方の開発部長もガチの元・大学研究者だった！${lead.name}と反応機構の議論で2時間意気投合し、価格交渉すら飛び越えて一発逆転採用！`;
        salesDirComment = `「いやあ室長、正直途中から何を話してるか1ミリも分かりませんでしたが、先方の開発部長とガッチリ握手して決まりましたよ！技術ってすごいですね！」`;
      } else if (special === 'bluffer_click') {
        sceneText = `✨ 【奇跡のプレゼン共鳴！】先方の購買部長もスライド大好きのプレゼン名人だった！${lead.name}の流暢な横文字トークに完全に意気投合し、一発逆転採用を勝ち取った！`;
        salesDirComment = `「室長！お宅の${lead.name}君、プレゼン上手すぎますよ！今すぐうちの営業部へトレードしてくれません？（笑）」`;
      } else if (special === 'careerist_shine') {
        lead.highEvalScore = (lead.highEvalScore || 0) + 1;
        sceneText = `🌟 【出世志向の本気！】営業部長の前で名前を売る絶好のチャンスと見た${lead.name}が、完璧な気配りと堂々たるプレゼンで最終コンペを制した（栄転スコア +1）！`;
        salesDirComment = `「室長！お宅の${lead.name}君、営業への気配りもクロージングも抜群でしたよ！『ぜひ本社へ』って人事部にも推薦しておきますからね！」`;
      } else if (mode === 'pi') {
        sceneText = `👔 PI自らの出陣が決め手となり、同盟国化学大手との最終コンペを制して正式採用（スペックイン）決定！`;
        salesDirComment = !theme.visitedCustomer
          ? `「一度も事前訪問せずによく取りましたね室長！最後は室長の顔で押し切りましたが、次はせめて1回くらい客先へ同行してくださいよ〜」`
          : `「さすが室長！やっぱり最後は技術のトップが顔を出してくれると客先役員の目の色が違いますな！今夜は銀座で一杯いきましょう！」`;
      } else {
        sceneText = `👤 ${lead.name}が単身で最終コンペを見事に乗り切り、正式採用（スペックイン）を勝ち取った！`;
        salesDirComment = `「いやぁ助かりました！${lead.name}君、堂々とした対応でしたよ。次はぜひ室長も一緒に客先へ行きましょう！」`;
      }

      const vaporMsg = vaporBonus > 0 ? ' 🏆なんと営業の空中戦だった超難関スペックを力技でねじ伏せ、特別評価（+0.5億）を獲得！' : '';
      const msg = `${sceneText} 見込み年間利益 +${profitGain}億円、次期探索ボーナス予算 +80万円を獲得！${vaporMsg}${patentWarn}${stealNote}`;
      window.LabState.addLog(state, `🎉 【最終コンペ勝利・事業化】『${theme.title}』がスペックイン達成（+${profitGain}億円）！`, 'good');
      window.LabState.addAAR(
        state,
        `『${theme.title}』が最終コンペに勝利し事業化成功（+${profitGain}億円）`,
        `担当：${members.map(m => m.name).join('＆')}（${mode === 'pi' ? 'PI出陣' : (special ? '担当の奇跡的意気投合' : '担当単身')}）。工場試作評価${Math.round(scalePower)}で採用を勝ち取った`
      );
      return { outcome: 'success', title: '最終コンペ勝利・顧客採用決定！', detail: msg, salesDirComment, profitGain };
    } else {
      // コンペ敗北（一発勝負・再コンペなし！）
      const isCatastrophe = special === 'catastrophe';
      const secProfit = isCatastrophe ? 0 : 0.4;
      if (secProfit > 0) state.profit = +(state.profit + secProfit).toFixed(1);
      if (isCatastrophe) state.trust = Math.max(0, state.trust - 6);
      state.papers += 1;
      state.pubsCount = (state.pubsCount || 0) + 2; // 論文・技術知見は残る
      theme.status = 'dropped';
      theme.launchResult = isCatastrophe ? '最終コンペ大惨事・失注（0億）' : '最終コンペ敗退（控え枠 +0.4億）';
      members.forEach(m => {
        m.motivation = Math.max(5, m.motivation - (isCatastrophe ? 12 : 8));
        m.themeId = null;
      });

      let sceneText = '';
      let salesDirComment = '';
      if (isCatastrophe) {
        sceneText = `💥 【最終コンペ大惨事!!】単身で向かった${lead.name}（社会人力低）が、顧客役員の前で「その評価規格、物理的にナンセンスですよ」と論破してしまい即刻失注（信頼 -6 / 利益 0億）！`;
        salesDirComment = `「ちょっと室長！！お宅の${lead.name}君、先方の役員に『試験法がおかしい』って言い放ちましたよ！？顔真っ青になって出禁寸前です！！次は絶対、室長が一緒に行ってください！！」`;
      } else {
        sceneText = `🥈 工場試作もスペック4項目も満たしていたが、最終コンペで同盟国化学大手に競り負け主力採用を逃した……（セカンドベンダー少額採用 +0.4億・対外発表 +2ptのみ／事業化KPIは未加算）。`;
        if (!theme.visitedCustomer) {
          salesDirComment = `「室長……一度も技術者が客先に顔を出さずに取れるほど甘い業界じゃないんですよ！ライバル社は毎週のように技術同行に来てましたよ！」`;
        } else if (theme.rivalPreempted) {
          salesDirComment = `「スペックは良かったんですがね……同盟国の大手に基本特許を押さえられてて『法務リスクがある』と落とされました。特許、もう少し早ければなぁ……」`;
        } else if (theme.customerCase === 'vapor') {
          salesDirComment = `「あー……すみません室長、あの案件そもそも先方の購買に予算が降りてなかったみたいです（苦笑）。また次の案件持ってきますんで！」`;
        } else {
          salesDirComment = `「惜しかったです……！性能は並んでいたんですが、最後は実績とコスト競争力で同盟国大手に軍配が上がりました。次はもう少し尖った強みか客先への食い込みが欲しいですね！」`;
        }
      }

      window.LabState.addLog(state, `${isCatastrophe ? '💥 【コンペ大惨事・失注】' : '🥈 【最終コンペ敗退】'}『${theme.title}』は主力採用を逃し終了（${isCatastrophe ? '信頼-6 / 0億' : '控え枠 +0.4億 / KPI未加算'}）。`, 'danger');
      window.LabState.addAAR(
        state,
        `『${theme.title}』が最終コンペで競合に敗退（${isCatastrophe ? '失注' : 'セカンドベンダー落ち'}）`,
        `${isCatastrophe ? `${lead.name}の社会人力不足で顧客役員を激怒させた` : `最終勝率${winRate}%で競り負け（技術者訪問:${theme.visitedCustomer ? '済' : '未訪問'}）`}`
      );
      return { outcome: 'fail_compe', title: isCatastrophe ? '最終コンペ大惨事・失注！' : '最終コンペ敗退（セカンドベンダー落ち）', detail: sceneText, salesDirComment, profitGain: secProfit };
    }
  },

  // 抜き打ち視察での現行犯摘発（過大申告・実験ノート白紙）の処分を実行
  resolveCaughtIncident(state, incident, choice) {
    const m = window.LabState.getMemberById(state, incident.memberId);
    const th = window.LabState.getThemeById(state, incident.themeId);
    if (!m) return;

    m.stats.totalCaughtCount = (m.stats.totalCaughtCount || 0) + 1;
    if (m.periodStats) m.periodStats.caughtCount = (m.periodStats.caughtCount || 0) + 1;
    if (th) {
      th.claimedProgress = Math.round(th.trueProgress);
      (th.specs || []).forEach(s => { s.claimed = Math.round(s.current); });
    }

    if (choice === 'hr_transfer') {
      // 2回目以降の再犯：人事部・コンプラ委員会へ正式エスカレーション（他部署へ配置転換）
      m.resigned = true;
      m.transferred = true;
      if (th) th.memberIds = th.memberIds.filter(id => id !== m.id);
      m.themeId = null;
      // 追放メンバーの未決裁申請を翌月トレイから即除外（幽霊カード防止）
      state.pendingRequests = (state.pendingRequests || []).filter(r => !(r.memberId === m.id && r.status === 'pending'));
      state.trust = Math.max(0, state.trust - 4);
      window.LabState.getActiveMembers(state).forEach(other => {
        other.motivation = Math.min(100, other.motivation + 6);
        other.piTrust = Math.min(100, other.piTrust + 6);
      });
      window.LabState.addLog(state, `🏛️ 【人事案件・配置転換】虚偽報告・ノート不備の再犯により${m.name}を人事部へ報告、他部署へ配置転換した（管理責任で信頼-4 / 現場メンバーの納得感UP）。`, 'danger');
      window.LabState.addAAR(
        state,
        `${m.name}が期中で本社総務部へ異動（配置転換）`,
        `実験ノート不備・過大申告の再犯がPIに摘発され、人事案件としてラボから正式に外された`
      );
    } else if (choice === 'strict_watch') {
      m.watchMonths = 3;
      m.motivation = Math.max(5, m.motivation - 18);
      m.piTrust = Math.max(0, m.piTrust - 12);
      m.stats.totalRuleViolations = (m.stats.totalRuleViolations || 0) + 1;
      if (m.periodStats) m.periodStats.ruleViolations = (m.periodStats.ruleViolations || 0) + 1;
      let scNote = '';
      if (incident.isScholarNoNote) {
        m.hidden.social = Math.min(85, m.hidden.social + 8);
        scNote = '（※研究者としての誇りに刺さり、以後ノート記載規律が改善した）';
      } else if (window.LabPersonnel && window.LabPersonnel.isCareerist(m)) {
        m.hidden.vanity = Math.max(30, m.hidden.vanity - 10);
        scNote = '（※「出世したいなら研究不正はキャリアに致命的なキズになるぞ」との説教が刺さり、以後不正を思いとどまるようになった！）';
      }
      window.LabState.addLog(state, `💢 【厳重注意＆監視】${m.name}の不備・虚偽報告を厳重注意！進捗を真値(${incident.trueProgress}%)へ強制修正し、3ヶ月間の毎朝ノート提出を命じた。${scNote}`, 'danger');
    } else if (choice === 'remove_theme') {
      if (th) th.memberIds = th.memberIds.filter(id => id !== m.id);
      m.themeId = null;
      m.motivation = Math.max(5, m.motivation - 14);
      m.stats.totalRuleViolations = (m.stats.totalRuleViolations || 0) + 1;
      if (m.periodStats) m.periodStats.ruleViolations = (m.periodStats.ruleViolations || 0) + 1;
      let scNote = '';
      if (incident.isScholarNoNote) {
        m.hidden.social = Math.min(85, m.hidden.social + 6);
        scNote = '（※研究者としての誇りに刺さり、以後ノート記載規律が少し改善した）';
      } else if (window.LabPersonnel && window.LabPersonnel.isCareerist(m)) {
        m.hidden.vanity = Math.max(30, m.hidden.vanity - 8);
        scNote = '（※キャリアにキズがつく危機感を覚え、以後過大申告を控えるようになった）';
      }
      window.LabState.addLog(state, `🔄 【担当解除】${m.name}を『${th ? th.title : ''}』の担当から外し、進捗を真値へ修正した。${scNote}`, 'warn');
    } else {
      // ソフト是正
      m.motivation = Math.max(5, m.motivation - 5);
      if (m.periodStats) m.periodStats.piCare = (m.periodStats.piCare || 0) + 1;
      let scNote = '';
      if (incident.isScholarNoNote) {
        m.hidden.social = Math.min(85, m.hidden.social + 5);
        scNote = '（※「記録がなければ科学ではない」との説教が刺さり、ノート記載が少し改善した）';
      } else if (window.LabPersonnel && window.LabPersonnel.isCareerist(m)) {
        m.hidden.vanity = Math.max(30, m.hidden.vanity - 7);
        scNote = '（※「出世したいなら不正は命取りだ、ペアのミニチーム運営で力を活かせ」と諭し、過大申告癖が改善した）';
      }
      window.LabState.addLog(state, `🤝 【ソフト是正】${m.name}と個別面談し進捗を真値へ修正。再発しないよう注意を促した。${scNote}`, 'info');
    }
  },

  // 研究員の「自己評価（S/A/B/C）」と自己PRコメントを生成
  generateSelfEvaluation(state, m) {
    const ps = m.periodStats || { spend: 0, papers: 0, conferences: 0, patents: 0, drCount: 0, drPassCount: 0, subContrib: 0, ruleViolations: 0, piCare: 0, caughtCount: 0 };
    const h = m.hidden;
    const theme = m.themeId ? window.LabState.getThemeById(state, m.themeId) : null;
    const claimP = theme ? Math.round(theme.claimedProgress) : 0;
    const subCnt = ps.subContrib || 0;

    // 客観スコア＋見栄バイアスで自己評価を決定（サブ担当・共著は通常控えめ。見栄っ張りだけ図々しく盛る）
    const subWeight = h.vanity >= 75 ? 20 : 8;
    let selfScore = ps.drPassCount * 36 + ps.drCount * 12 + (ps.patents || 0) * 14 + ps.papers * 16 + ps.conferences * 7 + subCnt * subWeight + (claimP * 0.2);
    selfScore += (h.vanity - 50) * 0.55 + (h.scholar >= 70 && ps.papers > 0 ? 12 : 0);

    let grade = 'B';
    if (selfScore >= 68) grade = 'S';
    else if (selfScore >= 44) grade = 'A';
    else if (selfScore < 18) grade = 'C';

    // 主担当の大型実績（DR通過・筆頭論文・特許）がなく、サブ支援だけの人は見栄っ張り以外Sを主張しない
    if (grade === 'S' && ps.drPassCount === 0 && ps.papers === 0 && h.vanity < 75) {
      grade = 'A';
    }

    // 今期に現行犯摘発（虚偽報告・白紙ノート）を受けていた場合、さすがにSやAは主張できない
    const caught = ps.caughtCount || 0;
    if (caught >= 1) {
      grade = (caught >= 2 || (ps.ruleViolations || 0) >= 2) ? 'C' : 'B';
    }

    let comment = '';
    if (caught >= 1) {
      comment = h.social < 38
        ? '実験ノートの件は認識している。これ以上のコメントはない。'
        : `今期は実験ノート・進捗報告の件でご迷惑をおかけしました……。来期は気を引き締めます（自己評価${grade}）。`;
    } else if (h.social < 38) {
      comment = grade === 'S' || grade === 'A'
        ? 'やった。評価制度のフォーマットが冗長なので詳細は省略。'
        : '特に書くことがない。実験の邪魔をしないでほしい。';
    } else if (h.deskBound >= 65 && h.vanity >= 65) {
      comment = `学会・展示会での発信（${ps.conferences}件）と緻密な先行調査により次世代戦略の礎を築きました。当然${grade}評価と認識しています！`;
    } else if (subCnt > 0 && ps.drPassCount === 0 && ps.papers === 0) {
      comment = h.vanity >= 75
        ? `共著・支援枠（${subCnt}件）ではありますが、実質私が裏で全部回したようなものです！${grade}評価をお願いします！`
        : `今期は主にペア業務のサポート・共著（${subCnt}件）として貢献しました。控えめに自己評価${grade}としています。`;
    } else if (h.scholar >= 68 && ps.papers > 0) {
      comment = `今期は論文${ps.papers}報の成果を出しました。学術的価値は極めて高く、${grade}評価に値すると考えます。`;
    } else if (ps.drPassCount > 0) {
      comment = `デザインレビューを通過し事業化へ繋げられました（DR通過${ps.drPassCount}件）。チームへの貢献を評価いただけると嬉しいです。`;
    } else if (ps.drCount > 0) {
      comment = `製品化会議（DR）へ${ps.drCount}回上程し、量産課題を洗い出しました。妥当な評価をお願いします。`;
    } else {
      comment = `担当テーマの進捗（申告${claimP}%）を着実に積み上げました。来期は製品化会議を目指します。`;
    }

    return { grade, comment, ps };
  },

  // 評価フィードバック（FB）コメント選択肢
  EVAL_FEEDBACKS: [
    { id: 'standard',  label: '特記事項なし（標準伝達）' },
    { id: 'fraud',     label: '研究不正未遂・虚偽報告で高評価がつくわけがない' },
    { id: 'output',    label: '客観的業績の積み上げが足りない（成果不足）' },
    { id: 'roi',       label: '達成成果と投入資源（経費）のバランスで評価' },
    { id: 'rules',     label: '会社の基本ルールを守れない者には高評価不可' },
    { id: 'contrib',   label: '自分の貢献と他人（PI等）の貢献を混同しないように' },
    { id: 'balance',   label: '努力は認めるが部署・全社の相対バランスによる' }
  ],

  // 半期査定の適用（CIC式相対評価バランス ＋ FBコメント適合判定 ＋ 部下のゴネ反応）
  applySemiannualEval(state, grades, selfGrades = {}, feedbacks = {}) {
    // 今月着任したばかりの新人は査定対象外とする
    const active = window.LabState.getActiveMembers(state).filter(m => (m.joinedTurn || 1) < state.turn);
    const messages = [];
    const sMember = active.find(m => grades[m.id] === 'S');
    const rankNum = { S: 4, A: 3, B: 2, C: 1 };
    const balancePt = { S: 2, A: 1, B: 0, C: -1 };

    // 1. CIC式相対評価バランスチェック（合計 > 0 で人事部から指導・PI信頼低下）
    const totalBalance = active.reduce((acc, m) => acc + (balancePt[grades[m.id] || 'B'] || 0), 0);
    if (totalBalance > 0) {
      const trustLoss = totalBalance * 6;
      state.trust = Math.max(0, state.trust - trustLoss);
      messages.push(`🏛️ 【人事部より指導】評価分布が甘すぎます（バランス +${totalBalance}）。相対評価の原則違反としてPI評価が減点された（事業部信頼 -${trustLoss}）。`);
    }

    // 口だけマン（実験嫌い高＆地力低）をSにした場合、他の実務派の士気が下がる
    const unfairS = sMember && sMember.hidden.deskBound >= 68 && sMember.hidden.skill < 55;

    active.forEach(m => {
      const g = grades[m.id] || 'B';
      const sg = selfGrades[m.id] || 'B';
      const fb = feedbacks[m.id] || 'standard';
      const ps = m.periodStats || { spend: 0, papers: 0, conferences: 0, patents: 0, drCount: 0, drPassCount: 0, ruleViolations: 0, piCare: 0 };
      const gap = rankNum[g] - rankNum[sg];

      m.stats.evalHistory.push(`${window.LabState.formatDate(state.turn)}:${g}(自:${sg})`);
      if (g === 'S') {
        m.motivation = Math.min(100, m.motivation + 18);
        m.piTrust = Math.min(100, m.piTrust + 12);
      } else if (g === 'A') {
        m.motivation = Math.min(100, m.motivation + 8);
        m.piTrust = Math.min(100, m.piTrust + 5);
      } else if (g === 'B') {
        m.motivation = Math.max(10, m.motivation - 2);
      } else if (g === 'C') {
        m.motivation = Math.max(5, m.motivation - 22);
        m.piTrust = Math.max(0, m.piTrust - 15);
      }

      // 2. 評価FBの妥当性（正論 vs 外れ）と部下のゴネ・納得リアクション
      let fbHit = 0; // +1=正論で納得/軽減, -1=的外れで逆ギレ, 0=普通
      const totalOutputs = (ps.drCount || 0) + (ps.patents || 0) + (ps.papers || 0);
      if (fb === 'fraud') {
        fbHit = (ps.caughtCount || 0) > 0 ? 1 : -1;
      } else if (fb === 'output') {
        fbHit = (gap < 0 && totalOutputs <= 1) ? 1 : (totalOutputs >= 3 ? -1 : 0);
      } else if (fb === 'roi') {
        if (gap < 0) fbHit = ps.spend >= 120 ? 1 : (ps.spend < 60 ? -1 : 0);
        else if (gap >= 0) fbHit = (ps.spend < 100 && totalOutputs >= 1) ? 1 : 0; // 低経費高成果のプラス評価
      } else if (fb === 'rules') {
        fbHit = (ps.ruleViolations || 0) > 0 ? 1 : -1;
      } else if (fb === 'contrib') {
        fbHit = ((ps.piCare || 0) > 0 || (ps.stoleCredit || 0) > 0 || ((ps.subContrib || 0) > 0 && (ps.drPassCount || 0) === 0)) ? 1 : -1;
      } else if (fb === 'balance') {
        fbHit = (gap < 0 && totalBalance <= 0) ? 1 : 0;
      }

      const isScholarFraudHit = (fb === 'fraud' && fbHit === 1 && m.hidden.scholar >= 65);
      const isScholarFraudFalse = (fb === 'fraud' && fbHit === -1 && m.hidden.scholar >= 65);
      if (isScholarFraudHit) {
        // 学者肌に研究不備・不正を突きつけると科学者としての誇りが折れ深いショックを受ける（ただしPIへの信頼は維持＆自省）
        m.motivation = Math.max(5, m.motivation - 12);
        m.piTrust = Math.min(100, m.piTrust + 4);
        m.hidden.vanity = Math.max(15, m.hidden.vanity - 3);
      } else if (fbHit === 1) {
        m.motivation = Math.min(100, m.motivation + 7);
        m.piTrust = Math.min(100, m.piTrust + 6);
      } else if (fbHit === -1) {
        m.motivation = Math.max(5, m.motivation - (isScholarFraudFalse ? 20 : 10));
        m.piTrust = Math.max(0, m.piTrust - (isScholarFraudFalse ? 25 : 10));
      }

      // 自己評価とのギャップ影響＆部下の面談リアクション（正論でもゴネるやつはゴネる！ただし研究不正未遂だけは反論権ゼロ）
      if (gap >= 1) {
        m.motivation = Math.min(100, m.motivation + 6);
        m.piTrust = Math.min(100, m.piTrust + 6);
        messages.push(`😊 ${m.name}（${g}評価）：「自己評価(${sg})以上の評価をありがとうございます！来期も頑張ります！」`);
      } else if (gap < 0 || fb === 'fraud') {
        if (gap <= -2 && fbHit !== 1) {
          m.motivation = Math.max(5, m.motivation - 10);
          m.piTrust = Math.max(0, m.piTrust - 8);
        }
        // リアクション台詞（性格×FB的中度・バリエーションあり）
        const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
        let reply = '';
        if (fb === 'fraud' && fbHit === 1) {
          // 学者肌は科学者としてのプライドが折れて深いショックを受ける。社会人力極低＆見栄っ張り＆非学者だけは「前の部署では大丈夫だった」と言い訳
          if (isScholarFraudHit) {
            reply = '「……研究者として、一番やってはいけない不備を出してしまいました。返す言葉もありません……」（深いショックを受けている・自省）';
          } else if (m.hidden.scholar < 50 && m.hidden.social < 38 && m.hidden.vanity >= 68) {
            reply = '「え、前の部署ではこれくらい普通に大丈夫でしたよ！？前の室長は何も言いませんでしたけど！？」（それ前の部署がヤバいやつ）';
          } else {
            reply = '「……返す言葉もありません。二度とこのようなことはしません……」（反論権ゼロ・完全沈黙）';
          }
        } else if (fb === 'fraud' && fbHit === -1) {
          reply = isScholarFraudFalse
            ? '「……研究不正の濡れ衣だけは、科学者として絶対に受け入れられません。撤回してください。」（静かな激怒・PIへの信頼が冷え切った）'
            : '「は！？私は不正なんて一切していません！冤罪で評価を下げられるなら人事部に訴えますよ！？」（冤罪FBで激怒）';
        } else if (fbHit === -1) {
          reply = `「は？事実と違くないですか！？ちゃんとエビデンス見て査定してください！」（的外れFBで激怒）`;
        } else if (m.hidden.vanity >= 65 || m.hidden.social < 38) {
          const whines = {
            output:  [
              '「でも私なりに毎日めちゃくちゃ頑張ったんですけど！数字だけで測らないでください！」',
              '「研究はすぐ結果が出るものじゃないんです！プロセスをもっと見てくださいよ！」'
            ],
            roi:     [
              '「いい研究には金がかかるのは当然じゃないですか！ケチな評価ですね！」',
              '「予算をケチって世界と戦えると思ってるんですか！？」'
            ],
            rules:   [
              '「研究の本質と事務手続きって関係あります？細かいことで減点しないでほしいです！」',
              '「いちいち稟議を通していたらスピード感が落ちるんですよ！現場をわかってない！」'
            ],
            contrib: [
              '「いや、原稿のコアアイデアは私ですよ！？室長が少し直しただけで横取り扱いですか！？」',
              '「フォローしてもらったことは感謝してますけど、それを理由に評価を下げるのは酷いです！」'
            ],
            balance: [
              '「なんで私が調整枠なんですか！それ会社の制度がおかしいですよね！？」',
              '「相対評価って結局、声の大きい人が得するだけじゃないですか！」'
            ],
            standard:[
              `「自己評価(${sg})なのに${g}とか納得いきません！来期どうモチベ保てばいいんですか！」`,
              `「明確な理由もなく${g}評価にされるのは納得できません！」`
            ]
          };
          reply = pick(whines[fb] || whines.standard) + (fbHit === 1 ? '（正論を突きつけたが結局ゴネた）' : '');
        } else if (fbHit === 1) {
          reply = `「……悔しいですが、ご指摘の通りですね。来期はその点を改善します。」（納得）`;
        } else {
          reply = `「そうですか……正直もう少し評価されると思っていました。」`;
        }
        messages.push(`💬 ${m.name}（自己${sg}→査定${g}）：${reply}`);
      }

      // S・A評価の蓄積（能力ではなく評価実績で東京本社から栄転引き抜きが来る！ババ押し付け戦術も可能）
      if (g === 'S') m.highEvalScore = (m.highEvalScore || 0) + 2;
      else if (g === 'A') m.highEvalScore = (m.highEvalScore || 0) + 1;
      else m.highEvalScore = Math.max(0, (m.highEvalScore || 0) - 1);

      // 本社期待枠（薩長肥系名門）へC評価をつけると東京本社人事部から激怒の横やり！
      if (m.isElite && g === 'C') {
        state.trust = Math.max(0, state.trust - 10);
        messages.push(`🎖️ 【本社人事からの横やり!!】東京本社期待枠（薩長肥系名門）の${m.name}にC評価をつけたことで本社人事部が激怒！「将来の幹部候補を何だと思っている！」（事業部信頼 -10）`);
        window.LabState.addAAR(
          state,
          `本社期待枠の${m.name}へC査定を下し本社人事部と衝突`,
          `薩長肥閥の役員推薦枠に遠慮なくC評価を付けた結果、東京本社から強烈な圧力（信頼-10）を受けた`
        );
      }

      // 実力があるのにC評価されたら転職危機！（ただし日頃のPI信頼65以上ならギリギリ踏みとどまる）
      const resignThreshold = (m.piTrust || 50) >= 65 ? 20 : 35;
      if (g === 'C' && m.hidden.skill >= 65 && m.motivation <= resignThreshold) {
        m.resigned = true;
        state.resignedCount += 1;
        if (m.themeId) {
          const t = window.LabState.getThemeById(state, m.themeId);
          if (t) t.memberIds = t.memberIds.filter(id => id !== m.id);
          m.themeId = null;
        }
        state.pendingRequests = (state.pendingRequests || []).filter(r => !(r.memberId === m.id && r.status === 'pending'));
        messages.push(`⚠️ ${m.name}がC査定に絶望し、競合化学メーカーへ転職届を提出して退職した！`);
        window.LabState.addAAR(
          state,
          `${m.name}が半期査定（C）後に一身上の都合で退職`,
          `実際は地力${m.hidden.skill}の有力人材だったが、低評価に愛想を尽かしてライバル社へ移籍した`
        );
      }

      if (unfairS && m.id !== sMember.id && m.hidden.deskBound < 45) {
        m.motivation = Math.max(5, m.motivation - 10);
      }

      // 半期エビデンスを次期向けにリセット
      m.periodStats = { spend: 0, papers: 0, conferences: 0, patents: 0, drCount: 0, drPassCount: 0, subContrib: 0, ruleViolations: 0, piCare: 0, caughtCount: 0 };
    });

    if (unfairS) {
      messages.push(`💧 実験しない${sMember.name}へのS査定に、現場でフラスコを振る他メンバーから静かな不満が渦巻いた。`);
      window.LabState.addAAR(
        state,
        `${sMember.name}が半期査定でS評価を獲得`,
        `裏では実験嫌い${sMember.hidden.deskBound}の口だけマンだったため、実務派の士気が大きく低下した`
      );
    }

    // 半期決算の連続赤字チェック（予算配賦前の期末残高で判定：2期連続赤字でPI更迭！）
    if (state.budget < 0) {
      state.consecutiveDeficitPeriods = (state.consecutiveDeficitPeriods || 0) + 1;
      if (state.consecutiveDeficitPeriods >= 2) {
        state.firedForDeficit = true;
        state.gameOver = true;
        state.ending = this.resolveEnding(state);
        messages.unshift(`🚨 【二期連続赤字・PI更迭!!】2期連続の赤字決算を受け、東京本社・取締役会より管理能力欠如による室長解任（更迭）が言い渡された！`);
        window.LabState.addAAR(
          state,
          `二期連続の予算超過（赤字決算）により室長を解任・更迭`,
          `期末残高 ${state.budget.toLocaleString()}万円で2期連続赤字を計上し、経理部・取締役会から即時更迭処分となった`
        );
        messages.forEach(msg => window.LabState.addLog(state, msg, msg.startsWith('🚨') || msg.startsWith('⚠️') || msg.startsWith('🏛️') ? 'danger' : 'info'));
        return messages;
      } else {
        messages.unshift(`🚨 【赤字決算・イエローカード】今期決算が赤字（${state.budget.toLocaleString()}万円）でした！次の半期決算も赤字になると管理責任でPI更迭（解任）されます。倹約令や追加予算稟議で立て直してください！`);
      }
    } else {
      state.consecutiveDeficitPeriods = 0;
    }

    // 半期・年度予算の配賦（単年度会計：4月は前年度残高を回収リセット＋余らせすぎ減額査定）
    const kpi = window.LAB_CONFIG.DEPT_KPI;
    const launchedNow = typeof state.launchedCount === 'number'
      ? state.launchedCount
      : (state.themes || []).filter(t => t.status === 'launched').length;
    const launchGoal = kpi.launched || kpi.drCount || 3;
    const kpiRatio = (
      Math.min(1, launchedNow / launchGoal) +
      Math.min(1, (state.patents || 0) / kpi.patents) +
      Math.min(1, (state.pubsCount || 0) / kpi.pubs)
    ) / 3;
    const kpiBonusMult = 0.90 + kpiRatio * 0.35; // KPI進捗次第で 0.90x 〜 1.25x
    const calMonth = window.LabState.getCalendarMonth(state.turn);

    const diffCfg = (window.LAB_CONFIG.DIFFICULTY && window.LAB_CONFIG.DIFFICULTY[state.difficulty || 'normal']) || { grantMult: 1.0 };
    if (calMonth === 4) {
      // 新年度（4月）：単年度会計により前年度残高は本社経理へ回収（赤字分は天引き）
      const prevBudget = state.budget;
      let surplusPenalty = 1.0;
      let carryNote = '';
      if (prevBudget >= 80) {
        surplusPenalty = 0.85;
        carryNote = `（前年度残高 ${prevBudget.toLocaleString()}万円は本社回収／余剰過多により経理査定 -15%）`;
      } else if (prevBudget > 0) {
        carryNote = `（前年度残高 ${prevBudget.toLocaleString()}万円は単年度会計により本社回収・適正消化◎）`;
      } else if (prevBudget < 0) {
        carryNote = `（前年度赤字 ${Math.abs(prevBudget).toLocaleString()}万円を新年度予算から天引き）`;
      }
      const newGrant = Math.round(window.LAB_CONFIG.SEMIANNUAL_GRANT * diffCfg.grantMult * (0.65 + state.trust / 120) * kpiBonusMult * surplusPenalty);
      state.budget = (prevBudget < 0 ? prevBudget : 0) + newGrant;
      messages.unshift(`💰 【新年度予算】${newGrant.toLocaleString()}万円が配賦されました（KPI倍率 ×${kpiBonusMult.toFixed(2)}）${carryNote}`);
    } else {
      // 同一年度の下期（10月）：上期残高を繰り越し＋下期追加配賦
      const grant = Math.round(window.LAB_CONFIG.SEMIANNUAL_GRANT * 0.85 * diffCfg.grantMult * (0.65 + state.trust / 120) * kpiBonusMult);
      state.budget += grant;
      messages.unshift(`💰 【下期追加予算】${grant.toLocaleString()}万円が配賦されました（上期残高繰越・KPI倍率 ×${kpiBonusMult.toFixed(2)}）。`);
    }
    messages.forEach(msg => window.LabState.addLog(state, msg, msg.startsWith('⚠️') || msg.startsWith('🏛️') ? 'danger' : 'info'));
    return messages;
  },

  // 総合スコア算出（歴代室長番付用）
  computeScore(state) {
    const k = window.LAB_CONFIG.DEPT_KPI;
    const launchedNow = typeof state.launchedCount === 'number'
      ? state.launchedCount
      : (state.themes || []).filter(t => t.status === 'launched').length;
    const launchGoal = k.launched || k.drCount || 3;
    const kpiDone = (launchedNow >= launchGoal ? 1 : 0) + ((state.patents || 0) >= k.patents ? 1 : 0) + ((state.pubsCount || 0) >= k.pubs ? 1 : 0);
    const diffCfg = (window.LAB_CONFIG.DIFFICULTY && window.LAB_CONFIG.DIFFICULTY[state.difficulty || 'normal']) || { scoreMult: 1.0 };
    const raw = Math.round(
      (state.profit || 0) * 140 +
      kpiDone * 200 +
      (state.trust || 0) * 4 +
      launchedNow * 80 +
      (state.patents || 0) * 45 +
      (state.pubsCount || 0) * 15 -
      (state.resignedCount || 0) * 80
    );
    return Math.max(0, Math.round(raw * diffCfg.scoreMult));
  },

  // エンディング判定
  resolveEnding(state) {
    if (state.firedForDeficit) {
      return {
        id: 'budget_fired',
        title: '二期連続赤字・PI更迭',
        desc: '2期連続の赤字決算を計上し、東京本社・経理部と取締役会から管理能力欠如を理由に室長解任（更迭）を言い渡された。後任には本社経理出身の厳格な管理職が送り込まれた。'
      };
    }
    if (state.trust <= 0) {
      return {
        id: 'dissolved',
        title: '中央研・探索グループ解散',
        desc: '事業部からの信頼が完全に失われ、取締役会でグループ解散と全員の工場・営業への配置転換が決定した。'
      };
    }
    const found = window.LAB_DATA.ENDINGS.find(e => e.cond(state));
    return found || window.LAB_DATA.ENDINGS[window.LAB_DATA.ENDINGS.length - 1];
  }
};
