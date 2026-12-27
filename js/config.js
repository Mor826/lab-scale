// ゲームバランス定数・段階的開示スケジュール定義
window.LAB_CONFIG = {
  VERSION: '1.3.1',
  ASSET_VER: '20261227v11',
  TOTAL_MONTHS: 36,          // 3年間（36ターン）
  START_YEAR: 1,
  START_MONTH: 4,            // 1年4月スタート
  INITIAL_BUDGET: 350,       // 初期予算（万円：基礎研の数百万円規模）
  SEMIANNUAL_GRANT: 280,     // 半期ごとの基本配賦予算（信頼度で変動）
  INITIAL_TRUST: 65,         // 初期事業部信頼
  INITIAL_FACTORY: 50,       // 初期工場友好度
  MAX_SLOTS_PER_MONTH: 4,    // 1ヶ月のPIスケジュール枠（4週）
  MAX_MEMBERS: 6,            // 研究員上限
  PATENT_COST: 20,           // 特許出願・弁理士費（万円）

  // 難易度設定（NORMAL / HARD）
  DIFFICULTY: {
    normal: { label: 'NORMAL（標準）', initBudget: 350, grantMult: 1.0, demandProb: 0.35, scoreMult: 1.0 },
    hard:   { label: 'HARD（緊縮予算・高難度）', initBudget: 270, grantMult: 0.85, demandProb: 0.48, scoreMult: 1.3 }
  },

  // 会社側からPIへ課される3年間の部署目標（KPI）
  DEPT_KPI: {
    launched: 3,             // 事業化（顧客スペック全達成・採用）件数
    drCount: 3,              // 製品化会議（DR）開催目標（互換用）
    patents: 4,              // 特許出願数（製品化前に必須）
    pubs: 12                 // 対外発表ポイント目標（国内+1pt / 国際+2pt / 査読論文+3pt / 社内0pt）
  },

  // 予算配分レベル（月額の基本消耗品コスト・進捗倍率）
  BUDGET_LEVELS: {
    low:    { label: '縮小', cost: 6,  mult: 0.65 },
    normal: { label: '通常', cost: 15, mult: 1.00 },
    high:   { label: '重点', cost: 28, mult: 1.38 }
  },

  // 段階的開示のマイルストーン月（1〜36）
  UNLOCK: {
    PAIR_MONTH: 7,           // 1年10月（7ターン目）からペア編成・半期査定解禁
    SCALEUP_WALL_MONTH: 7,   // 7ターン目以降に事業化レビュー本格化
    SOCIAL_TROUBLE_MONTH: 4, // 4ターン目から社会人力トラブル発生
    RECRUIT_MONTHS: [7, 13, 19] // 新メンバー配属タイミング
  },

  // 付箋（簡易閻魔帳）プリセットタグ
  PRESET_TAGS: [
    '実験してない',
    '出張逃げ常習',
    '金食い虫',
    '学者肌',
    '社会人力0',
    '口だけ上手い',
    '実はエース',
    '転職警戒'
  ]
};
