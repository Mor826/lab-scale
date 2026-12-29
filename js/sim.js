// 月次シミュレーション本体（決裁申請生成・PIアクション・出張逃げ・自律行動・月報生成・社会人力トラブル）
window.LabSim = {
  // 毎月の始めに研究員から届く「購買申請・外注申請・出張申請」を生成（PI承認→経理再鑑）
  generateApprovalRequests(state) {
    const active = window.LabState.getActiveMembers(state).filter(m => m.themeId);
    const reqs = [];

    active.forEach(m => {
      const h = m.hidden;
      // 社会人力極低の人はそもそも申請を出さない（後で無断発注・事後請求で爆発する）
      if (h.social < 34 && Math.random() < 0.65) return;

      // 0. 発表・投稿の予稿承認申請（社内報告 / 国内学会 / 国際会議[査読あり] / 論文投稿[査読あり]）
      const th = m.themeId ? window.LabState.getThemeById(state, m.themeId) : null;
      if (th && th.claimedProgress >= 30 && Math.random() < 0.36) {
        // 発表ランク決定（学者気質・進捗が高いほど査読ありの国際会議・論文を狙う）
        let pubTier = 'internal';
        const r = Math.random() + (h.scholar / 180) + (th.claimedProgress >= 65 ? 0.2 : 0);
        if (r > 1.25) pubTier = 'paper';
        else if (r > 0.95) pubTier = 'international';
        else if (r > 0.62) pubTier = 'domestic';

        const tierMap = {
          internal:      { label: '社内報告書(上司確認)', cost: 0,  risk: 1, pts: 0 },
          domestic:      { label: '国内学会(査読なし)',   cost: 5,  risk: 2, pts: 1 },
          international: { label: '国際会議(査読あり)',   cost: 18, risk: 3, pts: 2 },
          paper:         { label: '論文投稿(査読あり)',   cost: 12, risk: 4, pts: 3 }
        };
        const tInfo = tierMap[pubTier];

        // 捏造・再現性不足・特許未出願漏洩リスク判定
        const gap = th.claimedProgress - th.trueProgress;
        const fraudProb = (h.vanity >= 65 ? 0.38 : 0.05) + (h.deskBound >= 65 ? 0.32 : 0) + (gap >= 15 ? 0.25 : 0) + (h.social < 35 ? 0.18 : 0);
        const hasFraud = Math.random() < Math.min(0.85, fraudProb);

        // 未精査時の予稿抜粋は「曖昧な違和感・通常要旨」にとどめ、決定打（fraudReason）は「🔬 データ確認」後に初開示する
        const normalSnippets = [
          '「目標物性の達成見込みおよび実験条件・考察をまとめた原稿です（確認をお願いします）」',
          '「新規処方の再現性と基礎物性評価を中心に要旨を作成しました」',
          '「既存品との比較データと考察を整理し、発表用予稿としてまとめました」'
        ];
        let draftSnippet = normalSnippets[Math.floor(Math.random() * normalSnippets.length)];
        let fraudReason = '';
        let isHardFraud = false; // true=ガチ捏造（徹夜改稿不可）/ false=知財ミス・論理飛躍（徹夜改稿可）
        if (hasFraud) {
          const allPatterns = [
            {
              snip: '「極めて良好な直線性（R²=0.999）を確認」（※グラフが妙に綺麗すぎる気もする…）',
              reason: '都合の悪い測定点を勝手に除外し、n=1のデータを複数回測定したように捏造していた',
              hard: true
            },
            {
              snip: '「圧倒的な優位性を実証！」（※添付の顕微鏡写真、どこかで見たような…）',
              reason: '実験をしておらず、過去テーマの顕微鏡画像をトリミングして使い回していた（画像流用）',
              hard: true
            },
            {
              snip: '「独自配合による大幅な性能改善を報告」（※詳細配合の記載範囲が少し気になる…）',
              reason: '社会人力不足により、特許未出願のコア配合比をそのまま社外発表原稿に書いていた',
              hard: false
            },
            {
              snip: '「画期的な新原理を実証！」（※結論の表現が少し強気すぎる気もする…）',
              reason: '見栄を張って考察を過剰に盛り、査読に耐えない論理飛躍の原稿を書いていた',
              hard: false
            }
          ];
          // 学者気質が高い研究員は経費規定にはルーズでも、ガチの研究不正（捏造・画像流用）だけは絶対にしない
          const patterns = h.scholar >= 68 ? allPatterns.filter(p => !p.hard) : allPatterns;
          const picked = patterns[Math.floor(Math.random() * patterns.length)];
          // 未精査で必ずヒントが出ると抜け道になるため、50%は通常要旨のまま・50%は曖昧な違和感のみ提示
          draftSnippet = Math.random() < 0.5 ? picked.snip : normalSnippets[Math.floor(Math.random() * normalSnippets.length)];
          fraudReason = picked.reason;
          isHardFraud = picked.hard;
        }

        // ガチ捏造の予稿が出たとき、ラボ内に「研究不正だけは絶対に許さない学者肌」がいれば内部タレコミが発生！
        let whistleNote = '';
        if (isHardFraud) {
          const scholarPeers = active.filter(p => p.id !== m.id && p.hidden.scholar >= 65);
          if (scholarPeers.length > 0 && Math.random() < 0.58) {
            const peer = scholarPeers[Math.floor(Math.random() * scholarPeers.length)];
            whistleNote = `👁️ ${peer.name}からの極秘タレコミ：「室長、${m.name}さんの予稿データ、生データと矛盾していませんか？経費のことは知りませんが、研究不正だけは科学者として看過できません」`;
            window.LabState.addLog(state, whistleNote, 'warn');
          }
        }

        reqs.push({
          id: `ap_${state.nextApprovalSeq++}`,
          memberId: m.id,
          memberName: m.name,
          kind: 'publication',
          kindLabel: tInfo.label,
          pubTier,
          pubPoints: tInfo.pts,
          riskLevel: tInfo.risk,
          title: `『${th.title.slice(0, 14)}…』予稿・投稿申請`,
          amount: tInfo.cost,
          reason: draftSnippet,
          whistleNote,
          hasFraud,
          isHardFraud,
          fraudReason,
          verified: false,
          status: 'pending',
          isEscapeTrip: false,
          isWasteful: false,
          progressBonus: 0
        });
        return;
      }

      // 1. 実験嫌い：PI在室週を狙った出張申請（ただし毎朝ノート監視中は出張逃げ申請できない）
      if (h.deskBound >= 62 && !(m.watchMonths > 0) && Math.random() < 0.6) {
        const amt = 3 + Math.floor(Math.random() * 5); // 3〜7万円
        const dest = ['大阪・先端素材展（1泊2日）', '名古屋・技術交流会（日帰り）', '福岡・関連学会聴講（1泊2日）', '東京ビッグサイト展示会視察'][Math.floor(Math.random() * 4)];
        reqs.push({
          id: `ap_${state.nextApprovalSeq++}`,
          memberId: m.id,
          memberName: m.name,
          kind: 'trip',
          kindLabel: '出張申請',
          title: dest,
          amount: amt,
          reason: '最新トレンド把握と競合ベンチマークのため（PI在室予定週に該当）',
          status: 'pending',
          isEscapeTrip: true,
          isWasteful: true,
          progressBonus: 0
        });
        return;
      }

      // 2. 浪費癖：高額な分析外注・特注試薬の購買申請（半期300万規模のラボで1人が20〜45万を要求 ※倹約令中は発生率大幅低下）
      const spenderProb = state.austerityMode ? 0.22 : 0.55;
      if (h.spender >= 62 && Math.random() < spenderProb) {
        const amt = 20 + Math.floor(Math.random() * 26); // 20〜45万円
        const item = ['外部TEM/XPS詳細解析パック', '特注高純度モノマー 100g', '海外ベンチャー製レア触媒試薬', '放射光施設ビームタイム利用費'][Math.floor(Math.random() * 4)];
        reqs.push({
          id: `ap_${state.nextApprovalSeq++}`,
          memberId: m.id,
          memberName: m.name,
          kind: 'outsource',
          kindLabel: '購買・外注申請',
          title: item,
          amount: amt,
          reason: 'これがあれば一発でデータが綺麗に出ます！（※グループの残予算は未確認）',
          status: 'pending',
          isEscapeTrip: false,
          isWasteful: true,
          progressBonus: 5
        });
        return;
      }

      // 3. まともな購買・分析申請（堅実な進捗ブースト）
      if (Math.random() < 0.48) {
        const amt = 3 + Math.floor(Math.random() * 8); // 3〜10万円
        const item = ['汎用モノマー・溶媒まとめ購入', '社内分析センターNMR/SEM優先枠', '試作評価用ロール基材・治具購入', '耐候性試験の外部委託（標準プラン）'][Math.floor(Math.random() * 4)];
        reqs.push({
          id: `ap_${state.nextApprovalSeq++}`,
          memberId: m.id,
          memberName: m.name,
          kind: 'purchase',
          kindLabel: '購買申請',
          title: item,
          amount: amt,
          reason: '今月の処方スクリーニングと再現性確認に必要（相見積もり取得済）',
          status: 'pending',
          isEscapeTrip: false,
          isWasteful: false,
          progressBonus: 6
        });
      }
    });

    // スマホで見やすいよう月最大3件まで
    state.pendingRequests = reqs.slice(0, 3);
  },

  // PIのスケジュールを実行し、結果レポートと現行犯摘発案件を返す
  executePIActions(state) {
    const results = [];
    const caughtIncidents = [];
    const caughtMemberIds = new Set(); // 同一研究員への月2回視察による重複摘発ポップアップ防止
    const directedThemeIds = new Set(); // 同一テーマへの研究介入は月1回まで
    // 週順に関わらず会議欠席フラグを事前判定（第3週の欠席が第2週の視察にも効くように）
    const skippedMeeting = state.schedule.some(s => s.skipped);

    // 決裁トレイの処理（未処理は自動保留＝却下扱い）
    let approvalSpend = 0;
    let piTroubleSpend = 0;
    const approvedEscapeMemberIds = new Set();
    const blockedEscapeMemberIds = new Set();
    (state.pendingRequests || []).forEach(req => {
      const m = window.LabState.getMemberById(state, req.memberId);
      if (!m || m.resigned) return;
      if (req.status === 'approved') {
        state.budget -= req.amount;
        approvalSpend += req.amount;
        m.stats.totalSpend += req.amount;
        if (m.periodStats) m.periodStats.spend += req.amount;
        m.motivation = Math.min(100, m.motivation + 5);

        if (req.kind === 'publication') {
          // 発表・投稿申請の処理（4段階の目の厳しさ＆捏造炎上リスク）
          if (!req.hasFraud) {
            const rewriteNote = req.piRewritten ? '（PI徹夜改稿の賜物だが本人は自分の手柄だと思っている）' : '';
            if (req.pubTier === 'paper') {
              state.papers += 1;
              state.pubsCount = (state.pubsCount || 0) + 3;
              if (m.periodStats) m.periodStats.papers += 1;
              m.stats.totalPapers = (m.stats.totalPapers || 0) + 1;
              state.trust = Math.min(100, state.trust + 8);
              results.push(`📄 【査読論文採択】${m.name}の査読付き論文が正式アクセプト！（対外発表 +3pt / 事業部信頼 +8）${rewriteNote}`);
            } else if (req.pubTier === 'international') {
              state.pubsCount = (state.pubsCount || 0) + 2;
              if (m.periodStats) m.periodStats.conferences += 1;
              m.stats.totalConferences = (m.stats.totalConferences || 0) + 1;
              state.trust = Math.min(100, state.trust + 5);
              results.push(`🌐 【国際会議採択】${m.name}の査読付き国際会議発表が好評を博した！（対外発表 +2pt / 信頼 +5）${rewriteNote}`);
            } else if (req.pubTier === 'domestic') {
              state.pubsCount = (state.pubsCount || 0) + 1;
              if (m.periodStats) m.periodStats.conferences += 1;
              m.stats.totalConferences = (m.stats.totalConferences || 0) + 1;
              state.trust = Math.min(100, state.trust + 2);
              results.push(`🎤 【国内学会発表】${m.name}が国内学会で無難に発表を完遂した（対外発表 +1pt / 信頼 +2）。${rewriteNote}`);
            } else {
              state.trust = Math.min(100, state.trust + 1);
              results.push(`📝 【社内報告書】${m.name}の社内技術報告が受理された（社内業務・信頼 +1 / KPI対象外）。${rewriteNote}`);
            }
          } else {
            // 捏造・データ不備・知財漏洩のまま通してしまった！（査定FBの冤罪判定防止のため caughtCount / totalCaughtCount も記録）
            m.stats.totalCaughtCount = (m.stats.totalCaughtCount || 0) + 1;
            if (m.periodStats) m.periodStats.caughtCount = (m.periodStats.caughtCount || 0) + (req.isHardFraud ? 2 : 1);
            if (req.pubTier === 'paper' && req.isHardFraud) {
              // 査読誌へのガチ捏造発覚：論文撤回・懲戒解雇・学位取消調査・出身大学採用ルート凍結！
              state.trust = Math.max(0, state.trust - 40);
              state.budget -= 100;
              piTroubleSpend += 100;
              state.recruitFrozen = true;
              m.resigned = true;
              m.dismissed = true;
              if (m.themeId) {
                const th = window.LabState.getThemeById(state, m.themeId);
                if (th) th.memberIds = th.memberIds.filter(id => id !== m.id);
                m.themeId = null;
              }
              state.pendingTroubleLocks.push({
                title: '⚖️ 研究倫理委員会・連名責任聴取',
                sub: `${m.name}の査読誌捏造スキャンダル事後対応`,
                memberId: m.id
              });
              const degNote = m.attrs.degree !== '修士' ? `（出身大学は${m.attrs.degree}の学位取消調査へ）` : '';
              // 学者肌の同僚は「科学を冒涜したラボ」に絶望してモチベ・信頼が暴落！
              window.LabState.getActiveMembers(state).forEach(other => {
                if (other.hidden.scholar >= 62) {
                  other.motivation = Math.max(5, other.motivation - 25);
                  other.piTrust = Math.max(0, other.piTrust - 25);
                }
              });
              results.push(`🔥 【査読誌・研究不正大炎上!!】${m.name}の論文で「${req.fraudReason}」が発覚！論文撤回＆報道沙汰となり当人は懲戒解雇${degNote}、出身大学からの推薦採用ルートも凍結された（信頼-40 / 対応費-100万 / 学者派が激怒・絶望）！`);
              window.LabState.addAAR(
                state,
                `${m.name}の査読付き論文がデータ捏造で撤回・報道沙汰に`,
                `生データ精査を省いた結果「${req.fraudReason}」が社外へ流出。当人は懲戒解雇${degNote}、ラボの採用ルートも凍結された`
              );
            } else if (req.pubTier === 'paper') {
              state.trust = Math.max(0, state.trust - 22);
              state.budget -= 40;
              piTroubleSpend += 40;
              results.push(`🚨 【論文リジェクト＆知財問題】${m.name}の査読論文で「${req.fraudReason}」が発覚し重大な指導を受けた（信頼 -22 / 対応費 -40万）。`);
            } else if (req.pubTier === 'international') {
              state.trust = Math.max(0, state.trust - (req.isHardFraud ? 28 : 16));
              if (req.isHardFraud) { state.budget -= 40; piTroubleSpend += 40; }
              results.push(`🚨 【国際会議リジェクト＆不正疑惑】${m.name}の原稿で「${req.fraudReason}」を査読者に見抜かれ本社から事情聴取！（信頼 -${req.isHardFraud ? 28 : 16}）`);
              window.LabState.addAAR(
                state,
                `${m.name}の国際会議原稿が不自然データでリジェクト`,
                `裏では「${req.fraudReason}」という重大な不備があったが事前精査をすり抜けていた`
              );
            } else if (req.pubTier === 'domestic') {
              state.trust = Math.max(0, state.trust - 8);
              results.push(`💦 【国内学会で炎上】${m.name}の発表で競合から鋭い質問が飛び、再現性不足が露呈（信頼 -8）。`);
            } else {
              state.trust = Math.max(0, state.trust - 4);
              results.push(`⚠️ 【社内報告差し戻し】${m.name}の社内報告書にデータ不備が見つかり事業部から苦言（信頼 -4）。`);
            }
          }
        } else if (req.isEscapeTrip) {
          approvedEscapeMemberIds.add(m.id);
          const th = m.themeId ? window.LabState.getThemeById(state, m.themeId) : null;
          const tripRoll = m.hidden.skill + Math.floor(Math.random() * 40);
          if (th && tripRoll >= 96) {
            window.LabEvents.ensureThemeSpecs(th);
            const unrev = (th.specs || []).find(s => !s.revealed);
            if (unrev) unrev.revealed = true;
            const propSp = (th.specs || []).find(s => s.key === 'prop');
            if (propSp) { propSp.current = Math.min(115, propSp.current + 4); propSp.claimed = Math.max(propSp.claimed, Math.round(propSp.current)); }
            results.push(`✈️ 【出張報告書・思わぬ収穫！】${m.name}の「${req.title}（${req.amount}万）」は展示会で顧客・競合の有益情報をキャッチ！${unrev ? `『${unrev.label}』の真スペックが判明＆` : ''}物性+4！`);
          } else {
            results.push(`✈️ 【出張報告書】${m.name}の「${req.title}（${req.amount}万）」を承認したが、報告書は「大変勉強になりました（3行）」のみだった…（進捗+0%）。`);
          }
        } else if (req.kind === 'outsource') {
          const th = m.themeId ? window.LabState.getThemeById(state, m.themeId) : null;
          if (th) {
            window.LabEvents.ensureThemeSpecs(th);
            const propSp = (th.specs || []).find(s => s.key === 'prop');
            const durSp = (th.specs || []).find(s => s.key === 'dur');
            const costSp = (th.specs || []).find(s => s.key === 'cost');
            const roll = m.hidden.skill + Math.floor(Math.random() * 45);
            if (roll >= 98) {
              th.trueProgress = Math.min(100, th.trueProgress + 10);
              if (propSp) { propSp.current = Math.min(115, propSp.current + 10); propSp.claimed = Math.max(propSp.claimed, Math.round(propSp.current)); }
              if (durSp)  { durSp.current  = Math.min(115, durSp.current  + 8);  durSp.claimed  = Math.max(durSp.claimed,  Math.round(durSp.current)); }
              if (costSp) { costSp.current = Math.max(5, costSp.current - 4); costSp.claimed = Math.min(costSp.claimed, Math.round(costSp.current)); }
              results.push(`🌟 【高額分析・大ヒット！】${m.name}の「${req.title}（${req.amount}万）」で決定的メカニズムが判明！物性+10・耐久+8・進捗+10%（コスト-4）！`);
            } else if (roll >= 68) {
              th.trueProgress = Math.min(100, th.trueProgress + 6);
              if (propSp) { propSp.current = Math.min(115, propSp.current + 5); propSp.claimed = Math.max(propSp.claimed, Math.round(propSp.current)); }
              if (durSp)  { durSp.current  = Math.min(115, durSp.current  + 4); durSp.claimed  = Math.max(durSp.claimed,  Math.round(durSp.current)); }
              if (costSp) { costSp.current = Math.max(5, costSp.current - 3); costSp.claimed = Math.min(costSp.claimed, Math.round(costSp.current)); }
              results.push(`✅ 【高額外注・活用報告】${m.name}の「${req.title}（${req.amount}万）」で相応のデータが得られた（物性+5・耐久+4・進捗+6% / コスト-3）。`);
            } else {
              th.trueProgress = Math.min(100, th.trueProgress + 2);
              if (costSp) { costSp.current = Math.max(5, costSp.current - 5); costSp.claimed = Math.min(costSp.claimed, Math.round(costSp.current)); }
              results.push(`💸 【高額外注・空振り】${m.name}の「${req.title}（${req.amount}万）」は「綺麗な図が撮れただけ」で実用データに結び付かなかった…（進捗+2% / コスト-5）。`);
            }
          } else {
            results.push(`✅ 【購買・外注承認】${m.name}の「${req.title}（${req.amount}万）」を承認した。`);
          }
        } else {
          const th = m.themeId ? window.LabState.getThemeById(state, m.themeId) : null;
          if (th) {
            window.LabEvents.ensureThemeSpecs(th);
            if (req.progressBonus > 0) th.trueProgress = Math.min(100, th.trueProgress + req.progressBonus);
            const procSp = (th.specs || []).find(s => s.key === 'proc');
            const durSp  = (th.specs || []).find(s => s.key === 'dur');
            if (procSp) { procSp.current = Math.min(115, procSp.current + 4); procSp.claimed = Math.max(procSp.claimed, Math.round(procSp.current)); }
            if (durSp)  { durSp.current  = Math.min(115, durSp.current  + 4); durSp.claimed  = Math.max(durSp.claimed,  Math.round(durSp.current)); }
            results.push(`✅ 【購買活用報告】${m.name}の「${req.title}（${req.amount}万）」で処方と再現性評価が進展（加工+4・耐久+4・進捗+${req.progressBonus}%）。`);
          } else {
            results.push(`✅ 【購買承認】${m.name}の「${req.title}（${req.amount}万）」を承認（経理再鑑済）。`);
          }
        }
      } else {
        if (req.kind === 'publication' && req.verified && req.hasFraud) {
          // 水際で不正・不備を止めた！
          m.motivation = Math.max(5, m.motivation - 6);
          results.push(`🛡️ 【不正を水際阻止】生データ精査により${m.name}の「${req.kindLabel}」を取り下げさせ、大炎上を未然に防いだ！`);
        } else {
          m.motivation = Math.max(5, m.motivation - (req.isWasteful ? 4 : 9));
          if (req.isEscapeTrip) {
            blockedEscapeMemberIds.add(m.id);
            results.push(`🛑 【出張却下】${m.name}の「${req.title}」を却下し、ラボでの実験を命じた。`);
          } else if (req.kind === 'publication') {
            results.push(`❌ 【発表見送り】${m.name}の「${req.kindLabel}」を却下した（本人は不満げ）。`);
          } else {
            results.push(`❌ 【申請却下】${m.name}の「${req.title}（${req.amount}万）」を予算抑制のため却下した。`);
          }
        }
      }
    });

    state.schedule.forEach(slot => {
      if (slot.skipped) {
        state.trust = Math.max(0, state.trust - 7);
        results.push(`⚡ 第${slot.week}週の「${slot.skippedTitle || slot.title}」を欠席してラボ張り付きを強行（事業部信頼 -7）。`);
      }

      if (slot.kind === 'inspect' && slot.targetId) {
        const m = window.LabState.getMemberById(state, slot.targetId);
        if (!m || m.resigned) return;

        // 実験嫌いが高いとPIのラボ在室週にピンポイントで出張逃げ！
        // （出張申請を承認した場合は確実に逃亡、却下または厳重監視中は逃亡阻止！）
        let escapeProb = (skippedMeeting || (m.watchMonths > 0)) ? 0 : Math.max(0, (m.hidden.deskBound - 48) / 90);
        if (approvedEscapeMemberIds.has(m.id)) escapeProb = 1.0;
        else if (blockedEscapeMemberIds.has(m.id)) escapeProb = 0;
        if (Math.random() < escapeProb) {
          m.stats.totalTripEscapes += 1;
          m.lastReport.tripEscapes = (m.lastReport.tripEscapes || 0) + 1;
          const reason = ['大阪の展示会視察', '地方顧客への同行訪問', '学会の事前打ち合わせ', '他拠点の装置見学'][Math.floor(Math.random() * 4)];
          m.lastInspection = {
            month: state.turn,
            escaped: true,
            summary: `不在（${reason}へ出張逃げ）。実験台とドラフトが新品同様にピカピカだった…`
          };
          results.push(`🏃 【抜き打ち視察】${m.name}はPI在室週を狙って「${reason}」へ出張逃げ！実験台が異様に綺麗だった。`);
          window.LabState.addAAR(
            state,
            `${m.name}は第${slot.week}週に${reason}へ出張`,
            `PIの抜き打ち視察を察知して逃亡。実際にはドラフトを1ヶ月開けていなかった`
          );
        } else {
          const theme = m.themeId ? window.LabState.getThemeById(state, m.themeId) : null;
          const trueP = theme ? Math.round(theme.trueProgress) : 0;
          const claimP = theme ? Math.round(theme.claimedProgress) : 0;
          const gap = claimP - trueP;
          let detail = theme
            ? `真の進捗 ${trueP}%（申告 ${claimP}%）／量産適性 ${Math.round(theme.scaleScore)}／事業適合 ${Math.round(theme.mustFit)}`
            : '担当テーマなし（文献整理中）';
          const isOverclaim = Boolean(theme && gap >= 15);
          const isBlankNote = Boolean(theme && m.hidden.deskBound >= 68 && m.stats.totalMonthsNoBench > 0 && !(m.watchMonths > 0));
          // 論文にはうるさいのに実験ノートを取らず付箋・頭の中だけで管理している学者肌（社会人力低）も摘発対象！
          const isScholarNoNote = Boolean(theme && !isBlankNote && m.hidden.scholar >= 65 && m.hidden.social < 42 && !(m.watchMonths > 0) && Math.random() < 0.65);
          let specFudgeCount = 0;
          const specFudgeLabels = [];
          if (theme && Array.isArray(theme.specs)) {
            theme.specs.forEach(sp => {
              if ((sp.claimed - sp.current) >= 10) {
                specFudgeCount += 1;
                specFudgeLabels.push(sp.label);
              }
              sp.claimed = Math.round(sp.current);
            });
          }
          if (isOverclaim) detail += ' ⚠️深刻な過大申告を検出！';
          else if (specFudgeCount > 0) detail += ` ⚠️顧客スペック${specFudgeCount}項目(${specFudgeLabels.join('・')})でデータ水増しを検出！`;
          else if (isBlankNote) detail += ' ⚠️実験ノートが白紙に近い…';
          else if (isScholarNoNote) detail += ' ⚠️実験はしているがノートを一切取っておらず付箋と記憶頼み！';

          // ミスリード特性（偽陽性）の真相判明：疑って視察したら実は超優秀／条文通りだった！
          if (m.quirk && !m.quirkRevealed && !isOverclaim && !isBlankNote && !isScholarNoNote && specFudgeCount === 0) {
            m.quirkRevealed = true;
            m.motivation = Math.min(100, m.motivation + 6);
            m.piTrust = Math.min(100, m.piTrust + 6);
            if (m.quirk === 'german_note') m.hidden.social = Math.min(92, m.hidden.social + 4);
            const qRevealMap = {
              comp_chem: '💻 【誤解氷解！】試薬費が極端に少なかったのは、事前に計算化学（DFT/MD）で最適3条件へ絞り込んでいたからだった！最少試薬で完璧な再現データを出しており、PIは感心して称賛した（モチベ+6 / 信頼+6）。',
              german_note: '🇩🇪 【誤解氷解！】同僚が読めなかったのは、同盟国留学仕込みのドイツ語でびっしり緻密な実験記録が書かれていたからだった！データも特許証跡も100点満点。「プレゼンと社内報告は日本語か英語で頼むな」とお願いし、以後は分かりやすく改善された（モチベ+6 / 信頼+6 / 社会人力+4）。',
              by_the_book: '⚖️ 【誤解氷解！】経理が怒っていた精算書を確認したところ、社内規程の条文上は部下の方が100%正しかった（経理のローカル慣例とぶつかっただけ）！PIが経理へ説明して庇った（モチベ+6 / 信頼+6）。'
            };
            detail += ' ✨実は優秀（誤解氷解！）';
            results.push(`🔍 【抜き打ち視察】${m.name}：${qRevealMap[m.quirk]}`);
            m.lastInspection = { month: state.turn, escaped: false, trueProgress: trueP, summary: detail };
            return;
          }

          m.lastInspection = { month: state.turn, escaped: false, trueProgress: trueP, summary: detail };
          if ((isOverclaim || isBlankNote || isScholarNoNote || specFudgeCount > 0) && !caughtMemberIds.has(m.id)) {
            caughtMemberIds.add(m.id);
            caughtIncidents.push({
              memberId: m.id,
              themeId: theme.id,
              trueProgress: trueP,
              claimedProgress: claimP,
              isOverclaim,
              isBlankNote,
              isScholarNoNote,
              specFudgeCount,
              specFudgeLabels,
              priorCount: m.stats.totalCaughtCount || 0
            });
          }
          results.push(`🔍 【抜き打ち視察】${m.name}の実験ノートを確認：${detail}`);
        }
      } else if (slot.kind === 'one_on_one' && slot.targetId) {
        const m = window.LabState.getMemberById(state, slot.targetId);
        if (!m || m.resigned) return;
        m.motivation = Math.min(100, m.motivation + 14);
        m.piTrust = Math.min(100, m.piTrust + 8);
        const theme = m.themeId ? window.LabState.getThemeById(state, m.themeId) : null;
        if (theme) {
          theme.mustFit = Math.min(100, theme.mustFit + 8);
          theme.scaleScore = Math.min(100, theme.scaleScore + 6);
        }
        // 規程条文ガチ勢（by_the_book）は1on1でも真相が判明し、PIが庇って信頼大幅UP！
        if (m.quirk === 'by_the_book' && !m.quirkRevealed) {
          m.quirkRevealed = true;
          m.piTrust = Math.min(100, m.piTrust + 8);
          m.motivation = Math.min(100, m.motivation + 6);
          results.push(`⚖️ 【1on1・誤解氷解】${m.name}から経理苦情の経緯を聞いたところ、規程の条文上は${m.name}が100%正しかった（経理側の謎慣例との衝突）！PIが経理へ話を通して庇い、強い信頼を得た。`);
          return;
        }
        // 1on1育成・成長判定（社会人30年のうちの3年間：「少しマシになったな」程度の渋い成長・1人最大4回まで）
        const growCount = m.growthCount || 0;
        const growProb = Math.max(0.18, Math.min(0.42, 0.22 + ((m.piTrust || 50) - 50) * 0.004));
        if (growCount < 4 && Math.random() < growProb) {
          const h = m.hidden;
          m.growthCount = growCount + 1;
          let growMsg = '';
          if (h.deskBound >= 55) {
            const d = 3 + Math.floor(Math.random() * 2); // 3〜4
            h.deskBound = Math.max(25, h.deskBound - d);
            growMsg = '「まずは1条件だけでも試してみます」と少しだけ実験台に立つ頻度が増えた（実験嫌いが微改善）。';
          } else if (h.vanity >= 55) {
            const d = 3 + Math.floor(Math.random() * 2); // 3〜4
            h.vanity = Math.max(25, h.vanity - d);
            growMsg = '背伸びしすぎず、悪いデータも以前より素直に相談してくれるようになった（過大申告癖が微改善）。';
          } else if (h.social < 58) {
            const d = 3 + Math.floor(Math.random() * 2); // 3〜4
            h.social = Math.min(85, h.social + d);
            growMsg = 'ぎこちないながらも決裁ルールや報連相を意識するようになってきた（社会人力が微増）。';
          } else if (h.spender >= 60) {
            const d = 3 + Math.floor(Math.random() * 2); // 3〜4
            h.spender = Math.max(30, h.spender - d);
            growMsg = '見積書の金額を少しは気にするようになってきた（浪費癖が微改善）。';
          } else {
            const d = 2 + Math.floor(Math.random() * 2); // 2〜3
            h.skill = Math.min(96, h.skill + d);
            growMsg = '対話を通じて実験の勘所が少しずつ磨かれてきている（地力が微増）。';
          }
          results.push(`🌱 【1on1・ささやかな成長】${m.name}と対話。モチベ回復に加え、${growMsg}`);
        } else {
          results.push(`💬 【1on1面談】${m.name}と対話。モチベ回復＆テーマ方針を事業ニーズ側へ微修正した。`);
        }
      } else if (slot.kind === 'direct_research' && slot.targetId) {
        // PIの研究介入・重点スペック強制指示（targetId: "themeId|specKey"、同一テーマ月1回まで）
        const [tid, focusKey] = String(slot.targetId).split('|');
        const theme = window.LabState.getThemeById(state, tid);
        if (state.safetyStanddown) {
          results.push(`🧪 【研究介入・見送り】労災に伴う安全活動月間中のため、研究介入は実施できなかった。`);
          return;
        }
        if (!theme || theme.status !== 'active') {
          results.push(`🧪 【研究介入】対象テーマが既に終了していたため指示を見送った。`);
          return;
        }
        const activeAssigned = (theme.memberIds || []).map(mid => window.LabState.getMemberById(state, mid)).filter(mm => mm && !mm.resigned);
        if (activeAssigned.length === 0) {
          results.push(`🧪 【研究介入・見送り】『${theme.title}』は担当者が不在のため介入できなかった。`);
          return;
        }
        if (directedThemeIds.has(theme.id)) {
          results.push(`🧪 【研究介入・上限】『${theme.title}』への研究介入は月1回までのため、2回目の指示は見送られた。`);
          return;
        }
        directedThemeIds.add(theme.id);
        window.LabEvents.ensureThemeSpecs(theme);
        const cfgMap = {
          prop: { cost: 10, boost: 11, prog: 5, label: '高純度検証・外部分析の強制指示', note: '物性+11・進捗+5%（コスト-2 / 費用10万）' },
          proc: { cost: 6,  boost: 11, prog: 4, label: '加工条件・ロット評価の強制指示', note: '加工+11・量産適性+8・進捗+4%（費用6万）' },
          cost: { cost: 0,  boost: 10, prog: 2, label: '安価代替原料・工程簡素化の強制指示', note: 'コスト+10・事業適合+6 / 副作用:物性-12・耐久-8（費用0万）' },
          dur:  { cost: 8,  boost: 11, prog: 4, label: '加速劣化・3ロット再現試験の強制指示', note: '耐久+11・進捗+4%（費用8万）' }
        };
        const cfg = cfgMap[focusKey] || cfgMap.prop;
        state.budget -= cfg.cost;
        approvalSpend += cfg.cost;
        theme.trueProgress = Math.min(100, theme.trueProgress + cfg.prog);
        const sp = (theme.specs || []).find(s => s.key === focusKey);
        if (sp) {
          sp.current = Math.min(115, sp.current + cfg.boost);
          sp.claimed = Math.max(sp.claimed, Math.round(sp.current));
        }
        if (focusKey === 'prop') {
          const cSp = (theme.specs || []).find(s => s.key === 'cost');
          if (cSp) { cSp.current = Math.max(5, cSp.current - 2); cSp.claimed = Math.min(cSp.claimed, Math.round(cSp.current)); }
        } else if (focusKey === 'proc') {
          theme.scaleScore = Math.min(100, theme.scaleScore + 8);
        } else if (focusKey === 'cost') {
          // 安価代替のリアルなトレードオフ：コスト+10に対し、物性-12・耐久-8（合計2倍の性能低下）
          theme.mustFit = Math.min(100, theme.mustFit + 6);
          const pSp = (theme.specs || []).find(s => s.key === 'prop');
          const dSp = (theme.specs || []).find(s => s.key === 'dur');
          if (pSp) { pSp.current = Math.max(5, pSp.current - 12); pSp.claimed = Math.min(pSp.claimed, Math.round(pSp.current)); }
          if (dSp) { dSp.current = Math.max(5, dSp.current - 8);  dSp.claimed = Math.min(dSp.claimed, Math.round(dSp.current)); }
        }
        activeAssigned.forEach(mm => {
          if ((mm.piTrust || 50) < 65) {
            mm.motivation = Math.max(5, mm.motivation - 3);
          }
        });
        results.push(`🧪 【研究介入】『${theme.title}』へ「${cfg.label}」を発令！${sp ? `「${sp.label}」が伸長` : ''}（${cfg.note}）。`);
      } else if (slot.kind === 'translate' && slot.targetId) {
        const m = window.LabState.getMemberById(state, slot.targetId);
        if (!m || m.resigned) return;
        if (m.periodStats) m.periodStats.piCare = (m.periodStats.piCare || 0) + 1;
        const theme = m.themeId ? window.LabState.getThemeById(state, m.themeId) : null;
        if (theme) {
          theme.piTranslated = true;
          results.push(`📑 【資料添削・通訳】${m.name}の『${theme.title}』報告資料を役員向けにわかりやすく翻訳完了！`);
        } else {
          results.push(`📑 【資料添削】${m.name}に担当テーマがないため一般的な報告書の書き方を指導した。`);
        }
      } else if (slot.kind === 'factory') {
        state.factoryRel = Math.min(100, state.factoryRel + 12);
        state.trust = Math.min(100, state.trust + 4);
        const diagNotes = [];
        state.themes.filter(t => t.status === 'active').forEach(t => {
          t.scaleScore = Math.min(100, t.scaleScore + 6);
          if (Array.isArray(t.specs)) {
            const procSpec = t.specs.find(s => s.key === 'proc');
            if (procSpec) {
              procSpec.current = Math.min(110, procSpec.current + 8);
              procSpec.claimed = Math.max(procSpec.claimed, Math.round(procSpec.current));
            }
          }
          // 2段階「工場診断」：中盤(40〜69%)＝工場課長の勘（ファジー表現）／終盤(70%〜)＝パイロット試作の定量数値開示
          if (t.trueProgress >= 40) {
            const mems = (t.memberIds || []).map(id => window.LabState.getMemberById(state, id)).filter(m => m && !m.resigned);
            const pairReady = mems.length >= 2 && (t.pairMonths || 0) >= 2;
            const effMems = pairReady ? mems : mems.slice(0, 1);
            const hasEng = effMems.some(m => m.attrs.faculty === '工学部');
            const scalePower = Math.round(t.scaleScore * 0.6 + state.factoryRel * 0.45 + (pairReady ? 12 : 0) + (hasEng ? 8 : 0));
            const lotRisk = !hasEng && !t.lotMarginImposed && t.scaleScore < 85;
            if (t.trueProgress >= 70) {
              const tier = scalePower >= 82 ? '◎ 利益1.15倍圏内' : (scalePower >= 58 ? '○ 突破圏内(0.9倍)' : '🚨 釜詰まり危険(合格58)');
              t.factoryDiag = {
                level: 'exact',
                turn: state.turn,
                scaleScore: Math.round(t.scaleScore),
                scalePower,
                tier,
                lotRisk
              };
              diagNotes.push(`『${t.title.slice(0, 10)}…』パイロット診断：量産適性${Math.round(t.scaleScore)}／工場試作評価${scalePower}(${tier})${lotRisk ? '⚠️単一ロット注意' : ''}`);
            } else {
              const fuzzyText = scalePower >= 82
                ? '「筋がいいね、これなら既存ラインで素直に回りそうだ」'
                : (scalePower >= 58
                  ? '「まあ釜には乗りそうだが、歩留まりはギリギリかもしれんぞ」'
                  : '「この処方、パイロット釜に入れたら発熱・ゲル化して詰まる匂いがするぞ…」');
              t.factoryDiag = {
                level: 'fuzzy',
                turn: state.turn,
                fuzzyText,
                tone: scalePower >= 82 ? 'ok' : (scalePower >= 58 ? 'warn' : 'danger'),
                lotRisk
              };
              diagNotes.push(`『${t.title.slice(0, 10)}…』工場課長の勘：${fuzzyText}${lotRisk ? '（工業用原料でブレるかも）' : ''}`);
            }
          }
        });
        const diagSuffix = diagNotes.length > 0 ? ` 【工場診断】${diagNotes.join(' ／ ')}` : '（※進捗40%以上のテーマがあると工場診断が開示されます）';
        results.push(`🏭 【工場立ち上げ支援・根回し】製造現場へ出張し試作立ち上げを支援！工場友好+12（現在${state.factoryRel}）・信頼+4・全テーマ量産適性+6＆加工+8。${diagSuffix}`);
      } else if (slot.kind === 'customer_visit' && slot.targetId) {
        const m = window.LabState.getMemberById(state, slot.targetId);
        if (!m || m.resigned) return;
        const theme = m.themeId ? window.LabState.getThemeById(state, m.themeId) : null;
        if (!theme) {
          results.push(`🤝 【顧客同行】${m.name}に担当テーマがないため、一般的な技術紹介のみ実施した。`);
          return;
        }
        window.LabEvents.ensureThemeSpecs(theme);
        theme.visitedCustomer = true; // 技術者が先方へ訪問済み（未訪問だと最終コンペで大幅マイナス）
        const h = m.hidden;
        const caseLabels = { solid: '本命案件（ガチ引き合い）', drift: '営業の伝言ズレ（評価軸違い）', vapor: '営業の空中戦（口約束・超難関）' };
        if (h.social >= 65) {
          // 社会人力高：全項目真値開示＋案件正体見抜き＋最も厳しい項目の仕様緩和（1テーマ最大2回まで）
          theme.specs.forEach(s => { s.revealed = true; });
          theme.caseRevealed = true;
          theme.customerInterest = Math.min(100, (theme.customerInterest || 30) + 22);
          const hardest = [...theme.specs].sort((a, b) => (b.trueTarget - b.current) - (a.trueTarget - a.current))[0];
          let relaxNote = '';
          if (hardest && (theme.relaxCount || 0) < 2) {
            const cut = 6 + Math.floor(Math.random() * 4);
            hardest.trueTarget = Math.max(55, hardest.trueTarget - cut);
            theme.relaxCount = (theme.relaxCount || 0) + 1;
            relaxNote = `さらに「${hardest.label}」の顧客要求を -${cut}（目標${hardest.trueTarget}）へ緩和交渉に成功！（緩和 ${theme.relaxCount}/2回）`;
          } else {
            relaxNote = 'なお、顧客の社内稟議上これ以上の仕様緩和は譲れないとのこと（関心度のみUP）。';
          }
          results.push(`🤝 【顧客同行・神折衝】${m.name}が顧客の技術担当と意気投合！『${theme.title}』の真スペック全4項目と案件実態【${caseLabels[theme.customerCase]}】を完全把握。${relaxNote}`);
        } else if (h.social >= 45) {
          // 社会人力標準：未判明2項目開示＋正体把握（全判明済なら最大2回まで微緩和）
          const unrevealed = theme.specs.filter(s => !s.revealed);
          theme.caseRevealed = true;
          theme.customerInterest = Math.min(100, (theme.customerInterest || 30) + 12);
          if (unrevealed.length > 0) {
            const opened = unrevealed.slice(0, 2);
            opened.forEach(s => { s.revealed = true; });
            const openText = opened.map(s => `${s.label}:${s.trueTarget}${s.trueTarget - s.salesTarget >= 6 ? '(営業値より厳!)' : ''}`).join('／');
            results.push(`🤝 【顧客同行・ヒアリング】${m.name}と顧客先を訪問し『${theme.title}』の真スペック（${openText}）と案件実態【${caseLabels[theme.customerCase]}】を確認した。`);
          } else if ((theme.relaxCount || 0) < 2) {
            const hardest = [...theme.specs].sort((a, b) => (b.trueTarget - b.current) - (a.trueTarget - a.current))[0];
            if (hardest) hardest.trueTarget = Math.max(55, hardest.trueTarget - 4);
            theme.relaxCount = (theme.relaxCount || 0) + 1;
            results.push(`🤝 【顧客同行・仕様折衝】${m.name}と再訪問し、「${hardest ? hardest.label : '要求仕様'}」の基準を -4 ほど微緩和してもらった（緩和 ${theme.relaxCount}/2回）。`);
          } else {
            results.push(`🤝 【顧客同行】${m.name}と顧客先を訪問し関係維持に努めたが、これ以上の仕様緩和は社内稟議上不可とのことだった。`);
          }
        } else {
          // 社会人力低：顧客の前でやらかして大混乱！
          if (m.periodStats) {
            m.periodStats.ruleViolations = (m.periodStats.ruleViolations || 0) + 1;
            m.periodStats.piCare = (m.periodStats.piCare || 0) + 1;
          }
          if (h.scholar >= 60) {
            const targetSpec = theme.specs.find(s => s.key === 'prop') || theme.specs[0];
            targetSpec.trueTarget = Math.min(98, targetSpec.trueTarget + 7);
            targetSpec.revealed = true;
            theme.customerInterest = Math.min(100, (theme.customerInterest || 30) + 5);
            results.push(`💥 【顧客同行・大風呂敷】${m.name}（社会人力低・学者肌）が顧客の前で「理論的にはもっと出せますよ！」と勝手に約束！『${theme.title}』の「${targetSpec.label}」要求値が逆に +7（目標${targetSpec.trueTarget}）へ跳ね上がった！`);
            window.LabState.addAAR(
              state,
              `${m.name}が顧客への技術同行に出席`,
              `社会人力不足のまま送り込んだ結果、顧客の前で勝手に「もっと出せます」と大風呂敷を広げ要求スペックを吊り上げてしまった`
            );
          } else {
            state.trust = Math.max(0, state.trust - 6);
            theme.customerInterest = Math.max(0, (theme.customerInterest || 30) - 14);
            const randSpec = theme.specs[Math.floor(Math.random() * theme.specs.length)];
            randSpec.trueTarget = Math.min(98, randSpec.trueTarget + 5);
            results.push(`💥 【顧客同行・大炎上】${m.name}（社会人力低）が顧客の評価法に「その測定器、校正ズレてますよ」とケチをつけ先方が激怒！信頼-6・関心急落、さらに仕様交渉が混乱し「${randSpec.label}」基準が厳格化（+5）された！`);
            window.LabState.addAAR(
              state,
              `顧客先との技術打ち合わせで仕様確認が紛糾`,
              `社会人力の低い${m.name}を顧客同行させた結果、先方の評価方法を論破して激怒させ、条件がさらに厳しくなった`
            );
          }
        }
      } else if (slot.kind === 'extra_budget') {
        const reason = slot.targetId || 'dr';
        if (!state.budgetPromises) state.budgetPromises = [];
        if (reason === 'conf') {
          state.trust = Math.max(0, state.trust - 5);
          results.push(`❌ 【追加予算稟議・即却下】「うちは大学じゃないんだぞ！学会聴講で特別予算が出るわけないだろ！」と東京本社役員に一蹴された（0円 / 信頼 -5）。`);
        } else if (reason === 'dr') {
          if (state.budgetPromises.some(p => p.kind === 'dr')) {
            results.push(`⚠️ 【追加予算稟議・却下】既にDR開催の公約が進行中のため、二重申請は本社経理に差し戻された。`);
          } else if (state.trust >= 40) {
            const gain = 80 + Math.floor(Math.random() * 21); // 80〜100万円
            state.budget += gain;
            state.budgetPromises.push({
              kind: 'dr',
              baseVal: state.drCount || 0,
              dueTurn: state.turn + 3,
              desc: 'DR開催'
            });
            results.push(`💰 【追加予算稟議・承認】「3ヶ月以内の製品化会議(DR)開催」を公約し、東京本社から特別予算 +${gain}万円 を獲得！`);
          } else {
            state.trust = Math.max(0, state.trust - 5);
            results.push(`❌ 【追加予算稟議・却下】事業部信頼が低すぎるため、DR公約を信じてもらえなかった（0円 / 信頼 -5）。`);
          }
        } else if (reason === 'patent') {
          if (state.budgetPromises.some(p => p.kind === 'patent')) {
            results.push(`⚠️ 【追加予算稟議・却下】既に特許出願の公約が進行中のため、二重申請は本社経理に差し戻された。`);
          } else if (state.trust >= 35) {
            const gain = 50 + Math.floor(Math.random() * 21); // 50〜70万円
            state.budget += gain;
            state.budgetPromises.push({
              kind: 'patent',
              baseVal: state.patents || 0,
              dueTurn: state.turn + 3,
              desc: '特許出願'
            });
            results.push(`💰 【追加予算稟議・承認】「3ヶ月以内の基本特許出願」を公約し、東京本社から特別予算 +${gain}万円 を獲得！`);
          } else {
            state.trust = Math.max(0, state.trust - 5);
            results.push(`❌ 【追加予算稟議・却下】事業部信頼不足により特許追加予算が通らなかった（0円 / 信頼 -5）。`);
          }
        }
      }
    });

    return { results, caughtIncidents, approvalSpend, piTroubleSpend };
  },

  // 1ヶ月分のシミュレーションを実行
  advanceMonth(state) {
    const C = window.LAB_CONFIG;
    const piRes = this.executePIActions(state);
    const actionResults = piRes.results;
    const caughtIncidents = piRes.caughtIncidents;
    const approvalSpend = piRes.approvalSpend || 0;
    let benchSpend = 0;
    let troubleSpend = piRes.piTroubleSpend || 0;
    actionResults.forEach(r => window.LabState.addLog(state, r, r.includes('🏃') || r.includes('⚠️') ? 'warn' : 'info'));

    const activeMembers = window.LabState.getActiveMembers(state);
    const activeThemes = state.themes.filter(t => t.status === 'active');
    const isStanddown = Boolean(state.safetyStanddown);
    let accidentEvent = null;

    if (isStanddown) {
      // 労災に伴う安全活動月間：全研究員の実験が完全停止（進捗0%・全員KY/5S活動）
      activeMembers.forEach(m => {
        m.lastReport = {
          month: state.turn,
          claimedProgress: m.themeId ? Math.round((window.LabState.getThemeById(state, m.themeId) || {}).claimedProgress || 0) : 0,
          text: '今月は労災に伴う実験全面停止のため、ドラフト清掃・SDS総点検・KY（危険予知）活動のみ実施しました。研究進捗ゼロです…',
          reagentCost: 0,
          outsourceCost: 0,
          travelCost: 0,
          tripEscapes: 0,
          suspiciousFlags: []
        };
      });
      const standdownCost = activeMembers.length * 4;
      state.budget -= standdownCost;
      benchSpend += standdownCost;
      window.LabState.addLog(state, '🦺 【安全活動月間終了】1ヶ月間の全実験停止・安全総点検を完了し、来月から実験再開の許可が降りた。', 'warn');
      state.safetyStanddown = false;
    }

    // 各アクティブテーマの月次進捗と経費計算（安全活動月間中はスキップ！）
    if (!isStanddown) activeThemes.forEach(theme => {
      window.LabEvents.ensureThemeSpecs(theme);
      const members = theme.memberIds.map(id => window.LabState.getMemberById(state, id)).filter(m => m && !m.resigned);
      if (members.length === 0) return;

      const bCfg = C.BUDGET_LEVELS[theme.budgetLevel] || C.BUDGET_LEVELS.normal;
      let pairCompat = { score: 0, notes: [] };
      if (members.length >= 2) {
        pairCompat = window.LabPersonnel.calcPairCompatibility(members[0], members[1]);
      }

      let monthProgressGain = 0;
      const specDelta = { prop: 0, proc: 0, cost: 0, dur: 0 };
      let hasBluffer = false;

      members.forEach(m => {
        const h = m.hidden;
        const underWatch = (m.watchMonths || 0) > 0;
        // 実際に実験台に立ったか？（毎朝ノート監視中は強制的に実験台に立つ）
        const effDesk = underWatch ? Math.min(18, h.deskBound * 0.25) : h.deskBound;
        const didBenchWork = Math.random() * 100 > (effDesk * 0.85 - (m.motivation > 75 ? 10 : 0));
        if (!didBenchWork) m.stats.totalMonthsNoBench += 1;

        // 経費内訳（月額基本消耗品：試薬・分析・旅費 ※工学部の絨毯爆撃は試薬消費が重い／計算化学派は試薬1/3で省エネ！）
        const warCostMult = (state.warPhase === 1 || state.warPhase === 2) ? 1.15 : 1.0;
        const austCostMult = state.austerityMode ? 0.65 : 1.0;
        let reagentCost = didBenchWork ? Math.round(bCfg.cost * (0.45 + (m.attrs.faculty === '工学部' ? 0.35 : 0)) * warCostMult * austCostMult) : Math.round(Math.random() * 2);
        if (m.quirk === 'comp_chem' && didBenchWork) {
          reagentCost = Math.max(1, Math.round(reagentCost * 0.32)); // 計算化学で最少試薬！
        }
        let outsourceCost = Math.round(bCfg.cost * (0.15 + (h.spender / 220)) * austCostMult);
        let travelCost = Math.round(((h.deskBound / 25) + (h.scholar / 35)) * austCostMult);
        const totalCost = reagentCost + outsourceCost + travelCost;
        state.budget -= totalCost;
        benchSpend += totalCost;
        m.stats.totalSpend += totalCost;
        if (!m.periodStats) m.periodStats = { spend: 0, papers: 0, conferences: 0, patents: 0, drCount: 0, drPassCount: 0, subContrib: 0, ruleViolations: 0, piCare: 0, caughtCount: 0 };
        m.periodStats.spend += totalCost;

        // 真の進捗寄与（倹約令中は試薬節約・使い回しで進捗-15%＆士気低下）
        const fieldBonus = m.attrs.field === theme.reqField ? 1.15 : 0.92;
        const motivFactor = 0.55 + (m.motivation / 160);
        const austProgMult = state.austerityMode ? 0.85 : 1.0;
        const rawGain = didBenchWork
          ? (4.5 + h.skill * 0.14) * bCfg.mult * fieldBonus * motivFactor * austProgMult
          : (0.8 + h.skill * 0.02);
        monthProgressGain += rawGain;

        // 4項目顧客スペックの月次成長（専門性・学位・性格がそのまま反映）
        if (didBenchWork) {
          specDelta.prop += (4.8 + h.skill * 0.085) * bCfg.mult * (m.attrs.faculty === '理学部' ? 1.25 : 0.94) * (m.attrs.role === '合成系' ? 1.12 : 1.0) * fieldBonus * motivFactor * austProgMult;
          const facFactor = 0.85 + (state.factoryRel / 250);
          let procGain = (4.2 + h.skill * 0.06) * bCfg.mult * (m.attrs.faculty === '工学部' ? 1.35 : 0.84) * facFactor * motivFactor;
          if (h.scholar >= 68) procGain -= 1.8; // 学者肌は特殊条件に走って加工性が伸びない
          specDelta.proc += procGain;

          let costGain = (4.4 + (100 - h.spender) * 0.05) * (m.attrs.degree === '社会人博士' ? 1.25 : 1.0) * (theme.budgetLevel === 'high' ? 0.88 : 1.06) * motivFactor;
          if (h.scholar >= 68 || h.spender >= 70) costGain -= 3.8; // 貴金属触媒や高純度試薬でコスト悪化！
          if (state.austerityMode) costGain += 1.2; // 倹約令で安価代替試薬を強制採用
          specDelta.cost += costGain;

          specDelta.dur += (4.5 + h.skill * 0.06) * bCfg.mult * (m.attrs.role === '物性・分析系' ? 1.28 : 0.92) * (m.attrs.faculty === '工学部' ? 1.14 : 1.0) * ((underWatch || h.deskBound < 55) ? 1.08 : 0.85) * motivFactor * austProgMult;
        } else {
          specDelta.prop += 0.6;
          specDelta.proc += 0.4;
          specDelta.cost += 0.5;
          specDelta.dur += 0.4;
        }
        if (state.austerityMode) {
          const austDrop = (h.spender >= 62 || m.attrs.faculty === '工学部') ? 7 : 4;
          m.motivation = Math.max(5, m.motivation - austDrop);
        }
        if (!underWatch && h.vanity >= 65) hasBluffer = true;

        // 学者気質が高いと量産適性がじわじわ下がる（高価なレア試薬や特殊条件に走る）
        if (h.scholar >= 68 && didBenchWork) {
          theme.scaleScore = Math.max(15, theme.scaleScore - 3);
        }

        // 労災（実験室事故）判定：社会人力極低 または 重点予算×低モチベで実験台に立った際に発生リスク
        if (!accidentEvent && didBenchWork && state.turn >= 5 && (state.turn - (state.lastAccidentTurn || -10)) >= 8) {
          const accProb = (h.social < 38 ? 0.065 : 0) + (theme.budgetLevel === 'high' && m.motivation < 45 ? 0.055 : 0);
          if (accProb > 0 && Math.random() < accProb) {
            const accCases = [
              '保護メガネを着用せず強酸を移し替え、飛沫が目に入り救急搬送（休業労災）',
              'ドラフト外で揮発性有機溶媒を加熱しボヤ発生・スプリンクラー作動で実験室水浸し',
              '廃液ポリタンクの分別を怠り混合発熱・破裂（軽傷および第2実験室一時封鎖）'
            ];
            const causeText = accCases[Math.floor(Math.random() * accCases.length)];
            state.safetyStanddown = true;
            state.lastAccidentTurn = state.turn;
            state.trust = Math.max(0, state.trust - 10);
            state.budget -= 25;
            troubleSpend += 25;
            m.stats.totalRuleViolations = (m.stats.totalRuleViolations || 0) + 2;
            if (m.periodStats) {
              m.periodStats.ruleViolations = (m.periodStats.ruleViolations || 0) + 2;
              m.periodStats.piCare = (m.periodStats.piCare || 0) + 2;
            }
            accidentEvent = {
              memberName: m.name,
              themeTitle: theme.title,
              causeText
            };
            window.LabState.addLog(state, `🚨 【労災発生!!】${m.name}が「${causeText}」！来月は全実験停止・安全活動強制（信頼-10 / 対策費-25万）。`, 'danger');
            window.LabState.addAAR(
              state,
              `中央研究所で休業労災が発生し、1ヶ月間の全実験停止と安全総点検を実施`,
              `${m.name}（社会人力${h.social}）の「${causeText}」が原因で、他メンバーの研究も1ヶ月丸ごと止まった`
            );
          }
        }

        // 社会人力トラブル（4ヶ月目以降解禁：購買申請・出張申請を出さずに事後請求して経理再鑑で弾かれる！）
        if (state.turn >= C.UNLOCK.SOCIAL_TROUBLE_MONTH && h.social < 38 && Math.random() < 0.28) {
          m.stats.totalRuleViolations += 1;
          if (m.periodStats) {
            m.periodStats.ruleViolations += 1;
            m.periodStats.piCare = (m.periodStats.piCare || 0) + 1;
          }
          const troubleType = Math.floor(Math.random() * 3);
          if (troubleType === 0) {
            state.budget -= 24;
            troubleSpend += 24;
            m.stats.totalSpend += 24;
            if (m.periodStats) m.periodStats.spend += 24;
            state.pendingTroubleLocks.push({
              title: '経理部への謝罪（無断発注・事後請求）',
              sub: `${m.name}が購買申請を出さずに24万円の試薬・分析を無断発注`,
              memberId: m.id
            });
            window.LabState.addLog(state, `🚨 【決裁規定違反】${m.name}が購買申請を出さずに24万円を無断発注！経理の再鑑で弾かれ、来月のPI枠が謝罪対応で1枠拘束されます。`, 'danger');
            window.LabState.addAAR(
              state,
              `経理部から中央研へ決裁ルール厳守の是正勧告`,
              `${m.name}が購買申請を面倒くさがって直発注し、事後請求書を経理へ送りつけていた`
            );
          } else if (troubleType === 1) {
            state.budget -= 9;
            troubleSpend += 9;
            state.pendingTroubleLocks.push({
              title: '総務・経理対応（無断出張・領収書なし）',
              sub: `${m.name}が出張申請なしで勝手に遠方出張し精算不可`,
              memberId: m.id
            });
            window.LabState.addLog(state, `🚨 【旅費規定違反】${m.name}が出張申請を出さずに勝手に学会へ行き、領収書なしで精算を要求！来月PIが経理対応で1枠拘束されます。`, 'danger');
          } else {
            state.factoryRel = Math.max(0, state.factoryRel - 9);
            window.LabState.addLog(state, `💢 【挨拶トラブル】${m.name}が工場担当者に挨拶もせずサンプルを押し付け、工場友好度が低下した（-9）。`, 'warn');
          }
        }

        // 表の月報生成（見栄・実験嫌い・社会人力で文面と申告値が変わる）
        const prevClaim = theme.claimedProgress;
        let nextClaim = theme.trueProgress + rawGain;
        const suspiciousFlags = [];

        if (!underWatch && h.vanity >= 65 && nextClaim < 82) {
          // 80%詐欺：実態が低くても「78〜84%・順調」に盛る（毎朝ノート監視中は盛れない）
          nextClaim = Math.min(86, Math.max(prevClaim, theme.trueProgress + 18 + Math.random() * 14));
        }
        if (h.deskBound >= 68 && !didBenchWork) {
          suspiciousFlags.push('試薬費極少');
        } else if (m.quirk === 'comp_chem' && didBenchWork) {
          suspiciousFlags.push(m.quirkRevealed ? '💻計算化学・省試薬' : '試薬費極少');
        }
        if (travelCost >= 5) {
          suspiciousFlags.push('旅費高め');
        }

        // 月報コメント
        let reportText = '';
        if (m.quirk === 'german_note' && !m.quirkRevealed) {
          reportText = 'Viskosität・反応速度定数 k の再現性を確認（詳細メモは独語ノート p.42 参照）。順調です。';
          suspiciousFlags.push('怪文書');
        } else if (h.social < 38) {
          reportText = '既報系に対し所定条件で優位傾向を示唆（詳細は生スペクトル参照）。特記事項なし。';
          suspiciousFlags.push('怪文書');
        } else if (!didBenchWork && h.deskBound >= 65) {
          reportText = [
            '今月は先行文献の網羅的精査と発表用スライドのブラッシュアップに注力しました。全体として順調です！',
            '展示会および外部セミナーで最新動向を収集。来月から本格合成に入る予定です（進捗80%維持）。',
            'AI予測モデルの環境構築とフォルダ整理を完了。研究の土台は盤石です！'
          ][Math.floor(Math.random() * 3)];
        } else if (h.scholar >= 70) {
          reportText = '興味深い副生成物の結晶構造を確認！量産条件は一旦置き、反応機構の論文投稿を優先したいです。';
        } else if (h.vanity >= 68 && theme.trueProgress < 50) {
          reportText = '微細な再現性のブレはありますが軽微です。概ね順調に進捗しており、8割方見えています！';
        } else {
          reportText = `処方検討と物性測定を地道に継続。${m.attrs.faculty === '工学部' ? '条件を30通り振って傾向を掴みました。' : '理論予測と実測の整合性を確認しました。'}`;
        }

        m.lastReport = {
          month: state.turn,
          claimedProgress: Math.min(100, Math.round(nextClaim)),
          text: reportText,
          reagentCost,
          outsourceCost,
          travelCost,
          tripEscapes: m.lastReport.tripEscapes || 0,
          suspiciousFlags
        };
        if (underWatch) {
          m.watchMonths = Math.max(0, m.watchMonths - 1);
          // 毎朝ノート監視のトレードオフ：本人のメンタル摩耗（監視万能を防ぐ）
          m.motivation = Math.max(5, m.motivation - 4);
        }
      });

      // 競合他社との特許先願レース（カウントダウン）
      if (!theme.patentFiled && !theme.rivalPreempted && typeof theme.rivalPatentTurns === 'number') {
        theme.rivalPatentTurns -= 1;
        if (theme.rivalPatentTurns === 3) {
          window.LabState.addLog(state, `⏰ 【特許先願アラート】『${theme.title}』の類似領域で独系競合が出願準備中！あと3ヶ月以内に特許出願しないと先願されます！`, 'warn');
        } else if (theme.rivalPatentTurns <= 0) {
          theme.rivalPreempted = true;
          state.trust = Math.max(0, state.trust - 5);
          window.LabState.addLog(state, `🚨 【競合に特許先願された！】『${theme.title}』で同盟国化学巨人に基本特許を先に押さえられた（事業化時利益-35% / 信頼-5）！`, 'danger');
          window.LabState.addAAR(
            state,
            `『${theme.title}』の周辺特許で海外競合に先願を許す`,
            `出願タイミングを粘りすぎた結果、同盟国化学巨人に基本特許を押さえられライセンス負担が発生した`
          );
        }
      }

      // ペア相性による補正と掛け合いログ（共同研究月数をカウント）
      if (members.length >= 2) {
        theme.pairMonths = (theme.pairMonths || 0) + 1;
        const compatMult = 1 + (pairCompat.score / 100);
        monthProgressGain *= compatMult;
        if (pairCompat.score <= -8 && Math.random() < 0.55) {
          members.forEach(m => { m.motivation = Math.max(5, m.motivation - 5); });
          window.LabState.addLog(
            state,
            `⚡ 【ペア摩擦】『${theme.title}』で${members[0].name}（${members[0].attrs.degree}）と${members[1].name}（${members[1].attrs.degree}）が「純度が低い／測り方が悪い」と口論になった。`,
            'warn'
          );
        } else if (pairCompat.score >= 16 && Math.random() < 0.4) {
          theme.scaleScore = Math.min(100, theme.scaleScore + 5);
          specDelta.prop += 2; specDelta.proc += 2.5; specDelta.dur += 2;
          window.LabState.addLog(
            state,
            `✨ 【良ペア連携】『${theme.title}』で${members[0].name}と${members[1].name}の合成×分析が噛み合い、量産適性と顧客スペックが向上！`,
            'good'
          );
        }
      }

      // 4項目顧客スペック反映（見栄っ張りがいる場合は自己申告値を盛る）
      const pairScale = members.length >= 2 ? 0.72 : 1.0; // ペア時は2人合算が過剰にならないよう0.72倍でバランス調整
      (theme.specs || []).forEach(sp => {
        const d = (specDelta[sp.key] || 0) * pairScale;
        sp.current = Math.max(5, Math.min(115, sp.current + d));
        if (hasBluffer && sp.current < sp.salesTarget) {
          sp.claimed = Math.min(110, Math.max(Math.round(sp.current), Math.round(sp.current + 10 + Math.random() * 6)));
        } else {
          sp.claimed = Math.round(sp.current);
        }
      });

      // 進捗反映
      const prevClaimed = theme.claimedProgress;
      theme.trueProgress = Math.min(100, theme.trueProgress + monthProgressGain);
      const maxClaim = Math.max(...members.map(m => m.lastReport.claimedProgress));
      theme.claimedProgress = Math.min(100, Math.max(Math.round(theme.trueProgress), maxClaim));

      // サンプルワーク（進捗45%）＆中間報告（進捗75%）による顧客真値判明・仕様変更イベント
      if (!theme.sampleMilestones) theme.sampleMilestones = { m45: false, m75: false };
      const triggerCustomerFeedback = (milestoneLabel, revealCount, changeProb) => {
        theme.customerInterest = Math.min(100, (theme.customerInterest || 30) + (revealCount === 1 ? 14 : 16));
        const unrevealed = (theme.specs || []).filter(s => !s.revealed);
        const opened = unrevealed.slice(0, revealCount);
        opened.forEach(s => { s.revealed = true; });
        const notes = opened.map(s => {
          const gap = s.trueTarget - s.salesTarget;
          if (gap >= 8) return `${s.label}:真値${s.trueTarget}（営業値${s.salesTarget}より大幅厳格!）`;
          if (gap <= -6) return `${s.label}:真値${s.trueTarget}（営業値より実は緩い）`;
          return `${s.label}:真値${s.trueTarget}`;
        });
        let specChangeText = '';
        if (Math.random() < changeProb) {
          const pool = theme.specs || [];
          const pick = pool[Math.floor(Math.random() * pool.length)];
          if (pick) {
            const up = 4 + Math.floor(Math.random() * 4);
            pick.trueTarget = Math.min(96, pick.trueTarget + up);
            pick.revealed = true;
            specChangeText = ` ⚠️さらに顧客から仕様変更！「実機ラインに向けて『${pick.label}』を+${up}（目標${pick.trueTarget}）へ引き上げてほしい」`;
          }
        }
        const openMsg = notes.length > 0 ? `判明スペック：${notes.join('／')}。` : '顧客の関心がさらに高まった。';
        window.LabState.addLog(
          state,
          `📦 【${milestoneLabel}】『${theme.title}』で顧客へサンプル報告を実施！${openMsg}${specChangeText}`,
          specChangeText ? 'warn' : 'info'
        );
      };
      if (theme.trueProgress >= 45 && !theme.sampleMilestones.m45) {
        theme.sampleMilestones.m45 = true;
        triggerCustomerFeedback('初回サンプルワーク', 1, 0.28);
      } else if (theme.trueProgress >= 75 && !theme.sampleMilestones.m75) {
        theme.sampleMilestones.m75 = true;
        triggerCustomerFeedback('顧客中間報告', 2, 0.38);
      }

      if (Math.abs(theme.claimedProgress - prevClaimed) <= 3 && theme.claimedProgress >= 75 && theme.claimedProgress < 95) {
        theme.stagnantMonths += 1;
      } else {
        theme.stagnantMonths = 0;
      }
    });

    // テーマ未割当メンバーの基本維持費＆月報（労災停止中の二重課金を防止）
    if (!isStanddown) activeMembers.filter(m => !m.themeId).forEach(m => {
      state.budget -= 3;
      benchSpend += 3;
      m.lastReport = {
        month: state.turn,
        claimedProgress: 0,
        text: '現在担当テーマがありません。新しいテーマのアサインをお待ちしています。',
        reagentCost: 0,
        outsourceCost: 0,
        travelCost: 0,
        tripEscapes: 0,
        suspiciousFlags: []
      };
    });

    // 倹約令発動中ログ
    if (state.austerityMode && !isStanddown) {
      window.LabState.addLog(
        state,
        '✂️ 【倹約令発動中】消耗品・外注・旅費を約35%圧縮したが、現場からは「試薬も買えない」と不満が漏れている（進捗・物性-15% / 士気低下）。',
        'warn'
      );
    }

    // 今月の支出内訳サマリーをログへ記録（決裁額と月額消耗品・トラブル費の内訳を可視化）
    const totalMonthSpend = approvalSpend + benchSpend + troubleSpend;
    if (totalMonthSpend > 0) {
      const trPart = troubleSpend > 0 ? ` ＋ トラブル対応 ${troubleSpend}万` : '';
      window.LabState.addLog(
        state,
        `🧾 【今月の支出内訳】合計 -${totalMonthSpend}万円（決裁承認 ${approvalSpend}万 ＋ 実験消耗品・旅費 ${benchSpend}万${trPart}）`,
        'info'
      );
    }

    // 予算赤字ペナルティ
    if (state.budget < 0) {
      state.trust = Math.max(0, state.trust - 10);
      window.LabState.addLog(state, '💸 ラボ予算が赤字に転落！経理・役員から厳重注意を受けた（事業部信頼 -10）。', 'danger');
    }

    // 東京本社への追加予算稟議「公約」の達成／期限切れチェック
    if (state.budgetPromises && state.budgetPromises.length > 0) {
      const remaining = [];
      state.budgetPromises.forEach(p => {
        const curVal = p.kind === 'dr' ? (state.drCount || 0) : (state.patents || 0);
        if (curVal > p.baseVal) {
          const bonus = p.kind === 'dr' ? 5 : 3;
          state.trust = Math.min(100, state.trust + bonus);
          window.LabState.addLog(state, `✅ 【本社公約達成】追加予算稟議の公約「${p.desc}」を期限内に果たし、役員からの評価が上がった（信頼 +${bonus}）！`, 'good');
        } else if (state.turn >= p.dueTurn) {
          const pen = p.kind === 'dr' ? 14 : 10;
          state.trust = Math.max(0, state.trust - pen);
          window.LabState.addLog(state, `🔥 【本社公約不履行】追加予算をもらっておきながら「${p.desc}」を期限内に果たせず、東京本社役員から大目玉を食らった（信頼 -${pen}）！`, 'danger');
        } else {
          remaining.push(p);
        }
      });
      state.budgetPromises = remaining;
    }

    // 毎月の「月報会（進捗報告会）」掛け合いログ＆「給湯室・内線」裏軋轢ログを生成
    this.generateMonthlyMeeting(state);
    this.generatePantryChat(state);

    // 履歴記録＆次ターンへ
    state.turn += 1;
    state.history.push({
      turn: state.turn,
      budget: state.budget,
      trust: state.trust,
      profit: state.profit
    });

    // 新メンバー配属（段階的開示：7・13・19ターン目 ※捏造スキャンダルで採用凍結中は見送り）
    let recruited = null;
    if (C.UNLOCK.RECRUIT_MONTHS.includes(state.turn) && window.LabState.getActiveMembers(state).length < C.MAX_MEMBERS) {
      if (state.recruitFrozen) {
        window.LabState.addLog(state, '🚫 【採用見送り】過去の研究不正スキャンダルにより大学推薦ルートが凍結されており、今期の新規配属はゼロとなった。', 'danger');
      } else {
        const usedNames = new Set(state.members.map(m => m.name));
        // 13ターン目（2年4月）は東京本社期待枠（薩長肥系名門・サブ不可/C評価厳禁）を配属！
        const hasElite = state.members.some(m => m.isElite);
        const recruitType = (!hasElite && (state.turn === 13 || (state.turn === 19 && Math.random() < 0.7))) ? 'elite' : 'random';
        recruited = window.LabPersonnel.createMember(state.nextMemberSeq++, usedNames, recruitType, state.turn);
        state.members.push(recruited);
        if (recruited.isElite) {
          window.LabState.addLog(state, `🎖️ 【本社期待枠・新配属】薩長肥系名門の役員推薦枠として ${recruited.name}（${recruited.attrs.univ}/${recruited.attrs.degree}/${recruited.attrs.faculty}/${recruited.attrs.role}）が着任！（※サブ配置不可・リーダー必須／C評価で本社人事の横やり注意）`, 'warn');
        } else {
          window.LabState.addLog(state, `👤 【新配属】${recruited.name}（${recruited.attrs.univ}/${recruited.attrs.degree}/${recruited.attrs.faculty}/${recruited.attrs.role}）が研究室に着任しました！`, 'good');
        }
      }
    }

    // 時代の変化：後半の有事・戦時体制タイムライン（TD戦役と同時進行・固有名詞なし）
    let warNotice = null;
    if (state.turn === 19) {
      state.warPhase = 1;
      warNotice = {
        title: '📰 【社内緊急通達】近隣国の電撃侵攻 ＆ 戦時調達体制への移行',
        body: '今朝、近隣国が国境前線へ突如侵攻を開始したとの速報が入った。中央の指揮系統が混乱する中、北方・地方の後方警備基地が必死に防戦しているという。<br/><br/>東京本社より「当面、海外製試薬の輸入遅延と価格高騰（+15%）が見込まれる。国産原料での開発と、近く降りてくる<strong>緊急の軍需・デュアルユース素材要望</strong>へ備えよ」との通達が届いた。'
      };
      window.LabState.addLog(state, '📰 【有事発生】近隣国が電撃侵攻！北方で戦闘が発生し、海外試薬の調達コストが上昇した。', 'danger');
    } else if (state.turn === 21) {
      warNotice = {
        title: '🚨 【緊急要望】東京本社より軍需・デュアルユース開発枠が解禁',
        body: '防衛調達部門と東京本社から緊急要請が到着。<strong>「【戦時緊急】電磁波吸収ステルス複合装甲材」「【戦時緊急】同盟国規格対応・耐寒推進薬バインダー」</strong>の2案件が新規テーマ候補へ最優先追加された！<br/><br/>難易度は高いが、事業化できれば莫大な特需利益と信頼をもたらす。'
      };
      window.LabState.addLog(state, '🚨 【軍需緊急要望】新規テーマ候補に戦時デュアルユース案件2件が緊急追加された！', 'warn');
    } else if (state.turn === 25) {
      state.warPhase = 2;
      window.LabState.addLog(state, '📰 【戦況速報】敵先遣隊を本土から撃退！連邦政府は同盟国支援のため遠征軍の海外派遣を決定した。', 'info');
    } else if (state.turn === 30) {
      state.warPhase = 3;
      state.budget += 60;
      state.factoryRel = Math.min(100, state.factoryRel + 8);
      warNotice = {
        title: '🕊️ 【号外】遠征軍の反攻により停戦成立 ＆ 戦後復興特需',
        body: '海外へ派遣されていた連邦遠征軍が同盟国軍と合流し、敵の最終兵器生産拠点を無力化したことでついに停戦が成立した！<br/><br/>戦後復興と国産インフラ更新の特需により、工場ラインがフル稼働を開始。東京本社から復興特別予算 <strong>+60万円</strong> が配賦され、輸入試薬価格も平時へ戻った（工場友好 +8）。'
      };
      window.LabState.addLog(state, '🕊️ 【停戦成立】遠征軍の奮戦で戦争が終結！戦後復興特需により特別予算+60万・工場友好+8。', 'good');
    }

    // 事業部リクエストを適宜補充（シャッフルして後半テーマも偏りなく提示・戦時緊急案件は先頭優先）
    const usedReqIds = new Set(state.themes.map(t => t.reqId));
    const eligible = window.LAB_DATA.BUSINESS_REQUESTS.filter(r => !r.isWartime || state.turn >= 21);
    const pool = eligible.filter(r => !usedReqIds.has(r.id)).slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    pool.sort((a, b) => (b.isWartime ? 1 : 0) - (a.isWartime ? 1 : 0));
    state.availableRequests = (pool.length > 0 ? pool : eligible)
      .slice(0, 5)
      .map(r => r.id);

    // 終了判定（信頼0 または 36ヶ月完走）
    if (state.trust <= 0 || state.turn > C.TOTAL_MONTHS) {
      state.gameOver = true;
      state.ending = window.LabEvents.resolveEnding(state);
      return { gameOver: true, recruited, triggerEval: false, bizDemand: null, hqEvent: null, dueCompeThemes: [], caughtIncidents: [], warNotice: null, accidentEvent: null };
    }

    // 次月のスケジュール＆購買/出張申請トレイを生成
    window.LabState.buildMonthlySchedule(state);
    this.generateApprovalRequests(state);

    // 顧客都合の日程が到来した「最終顧客コンペ」対象テーマ（月の始まりに営業部長から大型招集！）
    const dueCompeThemes = state.themes.filter(t => t.status === 'active' && t.compePending && state.turn >= (t.compeTurn || 0));

    // 半期査定（9月・3月の終了後＝ターン7, 13, 19, 25, 31）
    const triggerEval = (state.turn > 1 && (state.turn - 1) % 6 === 0);

    // 東京本社・上層部の横やりイベント（栄転引き抜き / 3タイプ役員視察 / 期中予算シーリング / 年度末予算押し付け）
    let hqEvent = null;
    if (!triggerEval && !warNotice && !accidentEvent && state.turn >= 8) {
      const activeNow = window.LabState.getActiveMembers(state);
      const calM = window.LabState.getCalendarMonth(state.turn);

      // 1. S/A評価連発による東京本社・技術企画部からの栄転引き抜き（ババ押し付け戦術も可能！）
      const poachCandidates = activeNow.filter(m => (m.highEvalScore || 0) >= 2);
      if (!hqEvent && activeNow.length >= 3 && poachCandidates.length > 0 && (state.turn - (state.lastPoachTurn || -10)) >= 5 && Math.random() < 0.48) {
        poachCandidates.sort((a, b) => (b.highEvalScore || 0) - (a.highEvalScore || 0));
        state.lastPoachTurn = state.turn;
        hqEvent = { kind: 'hq_poach', memberId: poachCandidates[0].id };
      }

      // 2. 役員視察ツアー（会議室プレゼン重視 / 現場ラボ作業重視 / 技術深掘り）
      if (!hqEvent && activeNow.length >= 2 && state.turn >= 10 && state.turn <= 33 && (state.execInspectCount || 0) < 2 && (state.turn - (state.lastExecInspectTurn || -10)) >= 8 && Math.random() < 0.24) {
        const types = ['boardroom', 'lab_floor', 'tech_deep'];
        const inspType = types[Math.floor(Math.random() * types.length)];
        state.execInspectCount = (state.execInspectCount || 0) + 1;
        state.lastExecInspectTurn = state.turn;
        hqEvent = { kind: 'exec_inspect', inspType };
      }

      // 3. 年度末（1〜2月）の謎の予算押し付け
      if (!hqEvent && (calM === 1 || calM === 2) && (state.lastBudgetDumpYear === undefined ? -1 : state.lastBudgetDumpYear) !== Math.floor(state.turn / 12) && Math.random() < 0.45) {
        state.lastBudgetDumpYear = Math.floor(state.turn / 12);
        hqEvent = { kind: 'budget_dump', amount: 45 };
      }

      // 4. 期中の一律予算シーリング（没収）
      if (!hqEvent && calM !== 3 && state.budget >= 90 && (state.budgetCeilingCount || 0) < 2 && (state.turn - (state.lastCeilingTurn || -10)) >= 7 && Math.random() < 0.18) {
        state.budgetCeilingCount = (state.budgetCeilingCount || 0) + 1;
        state.lastCeilingTurn = state.turn;
        hqEvent = { kind: 'budget_ceiling', amount: 40 + Math.floor(Math.random() * 16) };
      }

      // 5. 出世志向タイプ（低学者・高見栄・高社会人力）の社内政治トラブル（PI飛び越し役員直訴 / 全社横断DXタスクフォース勝手立候補）
      const careerists = activeNow.filter(m => window.LabPersonnel && window.LabPersonnel.isCareerist(m) && m.themeId);
      if (!hqEvent && careerists.length > 0 && (state.turn - (state.lastCareerEventTurn || -10)) >= 7 && Math.random() < 0.25) {
        const cm = careerists[Math.floor(Math.random() * careerists.length)];
        state.lastCareerEventTurn = state.turn;
        hqEvent = {
          kind: Math.random() < 0.5 ? 'career_bypass' : 'career_dx_wg',
          memberId: cm.id,
          themeId: cm.themeId
        };
      }
    }

    // 事業部無茶振りイベント（7ターン目以降・上層部横やりと被らない月のみ）
    const diffCfg = (C.DIFFICULTY && C.DIFFICULTY[state.difficulty || 'normal']) || { demandProb: 0.35 };
    let bizDemand = null;
    if (!triggerEval && !warNotice && !accidentEvent && !hqEvent && state.turn >= 7 && Math.random() < diffCfg.demandProb) {
      const list = window.LAB_DATA.BUSINESS_DEMANDS;
      bizDemand = list[Math.floor(Math.random() * list.length)];
    }

    return { gameOver: false, recruited, triggerEval, bizDemand, hqEvent, dueCompeThemes, caughtIncidents, warNotice, accidentEvent };
  },

  // 研究員同士の「月報会（進捗報告会）」掛け合い議事録を生成
  generateMonthlyMeeting(state) {
    const active = window.LabState.getActiveMembers(state);
    const presenters = active.filter(m => m.themeId);
    if (presenters.length === 0 || active.length < 2) {
      state.meetingMinutes = [];
      return;
    }

    // 違和感（過大申告・実験してない・浪費・社会人力ゼロ・学者暴走）がある発表者を優先してピック
    const scored = presenters.map(m => {
      const th = window.LabState.getThemeById(state, m.themeId);
      const gap = th ? (th.claimedProgress - th.trueProgress) : 0;
      let drama = Math.random() * 20;
      if (gap >= 12) drama += 35;
      if (m.hidden.deskBound >= 65) drama += 30;
      if (m.hidden.social < 38) drama += 28;
      if (m.hidden.spender >= 65) drama += 22;
      if (m.hidden.scholar >= 68) drama += 20;
      return { m, th, gap, drama };
    }).sort((a, b) => b.drama - a.drama);

    const target = scored[0];
    const p = target.m;
    const th = target.th;
    const peers = active.filter(m => m.id !== p.id);
    const minutes = [];

    const addLine = (member, text, tone = 'info') => {
      minutes.push({
        memberId: member.id,
        name: member.name,
        roleTag: `${member.attrs.degree}/${member.attrs.faculty}/${member.attrs.role}`,
        text,
        tone
      });
      // 研究員の付箋モーダル用「📌 発言クリップ」へ自動蓄積（最新3件）
      if (!Array.isArray(member.speechClips)) member.speechClips = [];
      member.speechClips.unshift(`[${window.LabState.formatDate(state.turn)} 月報会] ${text}`);
      if (member.speechClips.length > 3) member.speechClips.length = 3;
    };

    // 1. 発表者の報告（毎朝ノート監視中は「実験してない」扱いにしない）
    const isSusBench = (target.gap >= 12) || (p.hidden.deskBound >= 65 && !(p.watchMonths > 0));
    if (p.hidden.social < 38) {
      addLine(p, `（生のNMRスペクトルと8ptの文字がびっしり並んだスライドを無言で投影）「……『${th.title.slice(0, 12)}…』、以上です。」`, 'warn');
    } else if (isSusBench) {
      addLine(p, `「『${th.title.slice(0, 12)}…』は進捗${Math.round(th.claimedProgress)}%です！先行調査とスライド整理を中心に、全体として極めて順調です！」`, 'info');
    } else if (p.hidden.scholar >= 68) {
      addLine(p, `「量産コストは一旦置いていますが、副生成物の結晶構造が非常に面白く、まず論文を仕上げたいと考えています！」`, 'info');
    } else if (p.hidden.spender >= 65) {
      addLine(p, `「外部の高精度分析と特注試薬を投入した結果、非常に綺麗なデータが取れました！」`, 'info');
    } else if (p.attrs.faculty === '工学部') {
      addLine(p, `「条件を40通り力技で振り切って、ようやく目標物性のスイートスポットが見えてきました（進捗${Math.round(th.claimedProgress)}%）。」`, 'good');
    } else {
      addLine(p, `「理論モデルと実測値の整合性を確認できました。次は再現性検証へ進みます（進捗${Math.round(th.claimedProgress)}%）。」`, 'good');
    }

    // 2. 同僚1人目からの鋭いツッコミ ＋ 3. 発表者の反論・言い訳・マウント返し（バチバチのラリー！）
    const c1 = peers[0];
    if (c1) {
      if (isSusBench) {
        if (c1.hidden.scholar >= 60 || c1.attrs.role === '物性・分析系') {
          addLine(c1, `「……${p.name}さん、そのグラフの再現性データ（n数）と誤差棒が抜けていませんか？生データを見せてもらえます？」`, 'danger');
          addLine(p, `「あ、いや、生データは今整理中でして！傾向としてはもう8割方見えているんですよ、細かいところに拘りすぎでは？」`, 'warn');
        } else {
          addLine(c1, `「失礼ですが、先月からずっと進捗が変わってないように見えます。今月、ドラフトで何回合成しました？」`, 'warn');
          addLine(p, `「やみくもにフラスコを振ればいいってもんじゃないんです！今は文献調査と戦略立案のフェーズなんですよ！」`, 'warn');
        }
      } else if (p.hidden.social < 38) {
        addLine(c1, `「あの……主語と結論がどこにあるか全く読み取れないんですが。このまま事業部に出したら一蹴されますよ？」`, 'warn');
        addLine(p, `「スペクトルを見れば自明です。わからない側の勉強不足では？」`, 'danger');
      } else if (p.hidden.spender >= 65) {
        addLine(c1, `「データは綺麗ですけど、その外注と特注試薬で今月いくらかかったんですか……ラボの予算が持ちませんよ。」`, 'warn');
        addLine(p, `「ケチなこと言わないでくださいよ！いいデータを出すには投資が必要なんです！」`, 'warn');
      } else if (p.attrs.faculty === '工学部' && c1.attrs.faculty === '理学部') {
        addLine(c1, `「40条件の絨毯爆撃は立派ですが、なぜその配合で効くのか理論的な裏付けがないと、ただの当てずっぽうですよ？」`, 'warn');
        addLine(p, `「『なぜ』を3年考えてる間に競合に負けるんですよ！まずはn=100で再現して工場で動くものを作るのが先でしょう！」`, 'warn');
      } else if (p.attrs.faculty === '理学部' && c1.attrs.faculty === '工学部') {
        addLine(c1, `「理論が美しいのは分かりましたが、それ単一試薬ロットのn=3ですよね？工場の安い工業用原料で本当に動きます？」`, 'warn');
        addLine(p, `「反応機構上、不純物がなければ動くはずです。原料の精製は工場側の工程管理の問題では？」`, 'warn');
      } else if (p.attrs.degree === '社会人博士' && c1.attrs.degree === '課程博士') {
        addLine(c1, `「ふーん、企業内の実務まとめとしては無難ですね。ただ学術的な新規性は少し物足りないかな。」`, 'warn');
        addLine(p, `「（こめかみに青筋）……ここは大学じゃなく会社なんです。論文だけ書いて赤字を出すわけにはいかないんですよ。」`, 'danger');
      } else {
        addLine(c1, `「なるほど、筋が良さそうですね。物性評価の再現性が取れれば次の製品化会議（DR）にかけられそうです。」`, 'good');
      }
    }

    // 4. 同僚2人目からの追い打ち・場をつなぐ一言
    const c2 = peers[1];
    if (c2) {
      if (c2.hidden.vanity >= 65 && c2.hidden.deskBound >= 65) {
        addLine(c2, `「いやぁ、まずは外からのトレンド把握も大事ですからね！私も来週また展示会に行ってきますよ！」`, 'info');
      } else if (c2.attrs.role !== p.attrs.role && target.gap < 10) {
        addLine(c2, `「${p.attrs.role === '合成系' ? 'サンプルを回してもらえれば、うちの分析装置で優先的に測りますよ。' : '分析条件が決まれば、こちらで合成処方を微調整しますよ。'}」`, 'good');
      } else if (c2.hidden.social < 38) {
        addLine(c2, `「（パソコン画面を見たまま無言で頷き、一言も発さずに会議を終えた）」`, 'info');
      } else if (isSusBench) {
        addLine(c2, `「（小声で）……あいつ、室長がいる日に限って出張で逃げてないか？」`, 'warn');
      } else {
        addLine(c2, `「（場の空気を察しつつ）……と、とにかく特許出願のタイミングだけ知財部と早めに握っておきましょうか。」`, 'info');
      }
    }

    state.meetingMinutes = minutes;
  },

  // 会議の外で起きる「☕ 給湯室・内線ログ」（学歴・専門・工場・査定のリアルな軋轢）
  generatePantryChat(state) {
    const active = window.LabState.getActiveMembers(state);
    if (active.length < 2) { state.pantryChat = null; return; }

    const candidates = [];

    // 1. ペア編成中の「合成系 vs 物性・分析系」または「課程博士 vs 社会人博士」の摩擦
    const pairThemes = state.themes.filter(t => t.status === 'active' && t.memberIds.length >= 2);
    pairThemes.forEach(t => {
      const m1 = window.LabState.getMemberById(state, t.memberIds[0]);
      const m2 = window.LabState.getMemberById(state, t.memberIds[1]);
      if (!m1 || !m2 || m1.resigned || m2.resigned) return;
      const degs = [m1.attrs.degree, m2.attrs.degree];
      if (degs.includes('課程博士') && degs.includes('社会人博士')) {
        const phd = m1.attrs.degree === '課程博士' ? m1 : m2;
        const soc = m1.attrs.degree === '社会人博士' ? m1 : m2;
        candidates.push({
          title: '☕ 給湯室（課程博士 vs 社会人博士）',
          lines: [
            { speaker: `${phd.name}(課程博士)`, text: `「${soc.name}さんって、企業の実績まとめで博士取ったんですよね？やっぱり基礎理論の詰めが甘いなぁ…」`, tone: 'danger' },
            { speaker: `${soc.name}(社会人博士)`, text: `「（聞こえてますよ……工場と調整して金稼いでるのは誰だと思ってるんだ）」`, tone: 'warn' }
          ]
        });
      }
      if (m1.attrs.role !== m2.attrs.role) {
        const syn = m1.attrs.role === '合成系' ? m1 : m2;
        const ana = m1.attrs.role === '物性・分析系' ? m1 : m2;
        candidates.push({
          title: '🧪 実験室廊下（合成系 vs 分析系）',
          lines: [
            { speaker: `${ana.name}(分析系)`, text: `「${syn.name}さん、昨日もらったサンプル不純物だらけで再現性ゼロなんですけど！ちゃんと精製しました？」`, tone: 'warn' },
            { speaker: `${syn.name}(合成系)`, text: `「こっちは完璧に合成してます！そっちの前処理か装置のキャリブレーションがおかしいんでしょ！」`, tone: 'danger' }
          ]
        });
      }
    });

    // 2. 出張逃げ・実験嫌いへの同僚の陰口（毎朝ノート監視中のメンバーは毎日実験台に立っているので除外！）
    const bluffer = active.find(m => m.hidden.deskBound >= 65 && !(m.watchMonths > 0));
    const worker = active.find(m => m.id !== (bluffer && bluffer.id) && m.hidden.deskBound < 45);
    if (bluffer && worker) {
      candidates.push({
        title: '☕ 給湯室の陰口（出張逃げ疑惑）',
        lines: [
          { speaker: worker.name, text: `「ねぇ、${bluffer.name}さんって室長がラボにいる週に限って必ず展示会出張を入れてない？」`, tone: 'warn' },
          { speaker: '別の研究員', text: `「しかもドラフトの上が先月から1ミリも動いてないんだよな……。あの綺麗なスライドだけで評価されたら辞めるぞマジで。」`, tone: 'danger' }
        ]
      });
    }

    // 3. 社会人力ゼロに対する工場・経理からの怒りの内線
    const lowSoc = active.find(m => m.hidden.social < 38);
    if (lowSoc) {
      candidates.push({
        title: '☎️ 工場・経理からの怒りの内線',
        lines: [
          { speaker: '製造工場・課長', text: `「室長！そっちの${lowSoc.name}君、挨拶もせずに『これ測っといて』ってラベル無しサンプル置いて帰ったぞ！どうなってるんだ！」`, tone: 'danger' },
          { speaker: '経理部・担当', text: `「あと室長、${lowSoc.name}さんの領収書が白紙のまま社内便で届きました。再鑑できませんのでご指導ください！」`, tone: 'warn' }
        ]
      });
    }

    // 3.5. ミスリード（偽陽性）の噂・経理苦情内線（実は優秀／条文上は部下が正しい！）
    const unrevComp = active.find(m => m.quirk === 'comp_chem' && !m.quirkRevealed);
    if (unrevComp) {
      const peer = active.find(m => m.id !== unrevComp.id);
      candidates.push({
        title: '☕ 給湯室の噂（試薬が減らない？）',
        lines: [
          { speaker: peer ? peer.name : '同僚研究員', text: `「ねえ、${unrevComp.name}さん今月ほとんど試薬を発注してないみたいだけど、ちゃんと実験してるのかな…？」`, tone: 'warn' },
          { speaker: '別の研究員', text: `「PCの前でずっと計算画面ばっかり見てるしなあ……。一度室長に視察してもらった方がいいかもね。」`, tone: 'info' }
        ]
      });
    }
    const unrevGer = active.find(m => m.quirk === 'german_note' && !m.quirkRevealed);
    if (unrevGer) {
      const peer = active.find(m => m.id !== unrevGer.id);
      candidates.push({
        title: '☕ 給湯室の噂（暗号みたいなノート）',
        lines: [
          { speaker: peer ? peer.name : '同僚研究員', text: `「${unrevGer.name}さんの実験ノートをチラッと見たら、日本語じゃなくて暗号みたいな文字ばっかりだったんだけど…」`, tone: 'warn' },
          { speaker: '別の研究員', text: `「え、ちゃんと記録取ってるのか怪しくない？室長に確認してもらった方がいいよ。」`, tone: 'info' }
        ]
      });
    }
    const unrevRule = active.find(m => m.quirk === 'by_the_book' && !m.quirkRevealed);
    if (unrevRule) {
      candidates.push({
        title: '☎️ 経理部からの苦情内線（ローカル慣例？）',
        lines: [
          { speaker: '経理部・ベテラン担当', text: `「室長！そっちの${unrevRule.name}さんの旅費精算書、うちの部署で昔から使ってる慣例フォーマットと書き方が違うんですよ！再鑑できません！」`, tone: 'warn' },
          { speaker: unrevRule.name, text: `「（受話器の向こうで）……いや、社内旅費規程の第14条2項の条文通りに書いただけなんですが……」`, tone: 'info' }
        ]
      });
    }

    // 4. 戦時体制下の現場の会話（ターン19〜29）
    if (state.warPhase === 1 || state.warPhase === 2) {
      candidates.push({
        title: '☕ 休憩室のニュース談義（戦時体制）',
        lines: [
          { speaker: active[0].name, text: `「輸入試薬の納期がまた延びましたね……。北方の防衛線、大丈夫なんでしょうか。」`, tone: 'warn' },
          { speaker: active[1].name, text: `「俺たちにできるのは、国産原料で工場が回る処方を1日でも早く上げることだけですよ。」`, tone: 'info' }
        ]
      });
    }

    // 5. デフォルトの日常ボヤき
    if (candidates.length === 0) {
      candidates.push({
        title: '☕ 給湯室のボヤき',
        lines: [
          { speaker: active[0].name, text: `「東京本社の役員って、フラスコでできた翌月に工場で量産できると思ってる節ありますよね。」`, tone: 'info' },
          { speaker: active[1].name, text: `「ほんとそれです。室長も上と下の板挟みで大変ですね……。」`, tone: 'info' }
        ]
      });
    }

    state.pantryChat = candidates[Math.floor(Math.random() * candidates.length)];
  }
};
