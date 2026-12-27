// 化学・素材R&Dの静的データ定義（属性・事業リクエスト・曲解テンプレ・月報・エンディング）
window.LAB_DATA = {
  // 表の属性定義
  ATTRS: {
    univ: ['国立', '私立'],
    degree: ['修士', '課程博士', '社会人博士'],
    faculty: ['理学部', '工学部'],
    role: ['合成系', '物性・分析系'],
    field: ['有機専攻', '無機専攻']
  },

  // 姓・名プール（研究員生成用）
  LAST_NAMES: ['佐藤', '高橋', '伊藤', '渡辺', '中村', '小林', '加藤', '吉田', '山田', '佐々木', '松本', '井上', '木村', '林', '斎藤', '清水'],
  FIRST_NAMES: ['健一', '美咲', '誠', '智子', '大輔', '直樹', '裕子', '拓也', '真由美', '翔太', '理恵', '剛', '陽介', '彩', '浩二', '恵'],

  // 顧客要求スペック表のデフォルト項目名（4項目）
  DEFAULT_SPEC_LABELS: {
    prop: 'コア物性',
    proc: '加工・工程性',
    cost: 'コスト目標',
    dur:  '耐久・信頼性'
  },

  // 事業部からの大枠リクエスト（Must）
  BUSINESS_REQUESTS: [
    {
      id: 'pfas_coat',
      division: '機能材料事業部',
      title: '欧州PFAS規制対応・低コスト撥水コーティング',
      mustDesc: '既存ロールコーターで塗工可能、原料コスト現行比1.2倍以内のフッ素フリー撥水樹脂を開発せよ。同盟国（ドイツ系）化学大手より先に特許を押さえること。',
      reqField: '有機専攻',
      reqRole: '合成系',
      potentialProfit: 1.8, // 事業化成功時の見込み年間利益（億円）
      specLabels: { prop: '撥水角', proc: '塗工性', cost: '原料コスト', dur: '耐摩耗性' },
      piGuides: [
        { id: 'pragmatic', label: '既存設備とコスト最優先で代替樹脂を3処方絞ってくれ', bias: 'must' },
        { id: 'balanced',  label: '性能と量産性のバランスを見て実用候補を探してほしい', bias: 'balance' },
        { id: 'free',      label: '君の専門を活かして面白いアプローチを提案してくれ', bias: 'will' }
      ],
      proposals: {
        normal:  '既存ロールコーター適性を前提としたシリコーン変性アクリル3処方の試作とコスト試算',
        scholar: '超撥水表面における水滴接触角の非平衡熱力学モデル構築と国際誌への論文投稿',
        desk:    '国内外PFAS規制動向の網羅的ベンチマーク調査およびAI物性予測基盤の要件定義',
        spender: '最新型マルチチャンバー蒸着装置（1,200万円）導入を前提としたナノ階層膜の100条件探索',
        lowSoc:  '新規フルオロ代替系における既報比優位性の検証（詳細条件およびコストは追って検討）'
      }
    },
    {
      id: 'ev_tim',
      division: 'モビリティ事業部',
      title: 'EVバッテリー向け・レアメタルフリー高放熱樹脂',
      mustDesc: '希土類フィラーを使わず熱伝導率5W/mK以上、工場の押出機で成形できる放熱シート材料。',
      reqField: '無機専攻',
      reqRole: '物性・分析系',
      potentialProfit: 2.4,
      specLabels: { prop: '熱伝導率', proc: '押出成形性', cost: 'フィラー原価', dur: '熱衝撃1000h' },
      piGuides: [
        { id: 'pragmatic', label: '安価な汎用無機フィラーの配合最適化で量産性を確保して', bias: 'must' },
        { id: 'balanced',  label: '界面設計と成形性の両立を目指して条件を詰めてくれ', bias: 'balance' },
        { id: 'free',      label: '次世代のブレイクスルーを狙う新コンセプトで考えて', bias: 'will' }
      ],
      proposals: {
        normal:  '汎用アルミナ・窒化ホウ素の粒度配合最適化と押出成形時の粘度・放熱特性評価',
        scholar: '結晶界面フォノン散乱の第一原理計算による究極の熱輸送理論の解明',
        desk:    '競合EVメーカーの放熱部材特許マップ作成と外部展示会ヒアリングによる市場調査',
        spender: '超高純度単層カーボンナノチューブと特注表面処理剤を用いた極限放熱コンポジット開発',
        lowSoc:  '高熱伝導フィラー分散系の諸物性評価（工場の押出機仕様は未確認）'
      }
    },
    {
      id: 'semi_film',
      division: '電子材料事業部',
      title: '次世代半導体・高周波レーダー用 超低誘電フィルム',
      mustDesc: '民生通信および戦後の国産C4I防衛装備向けにも転用可能な低誘電・高耐熱ポリイミドフィルム。地方工場の既存ラインで歩留まり90%以上を達成せよ。',
      reqField: '有機専攻',
      reqRole: '物性・分析系',
      potentialProfit: 3.0,
      specLabels: { prop: '低誘電率', proc: '製膜歩留まり', cost: 'モノマー原価', dur: '耐熱・低CTE' },
      piGuides: [
        { id: 'pragmatic', label: '既存モノマーの共重合で歩留まりと低誘電を両立させて', bias: 'must' },
        { id: 'balanced',  label: '分子設計とフィルム評価を並行して進めてほしい', bias: 'balance' },
        { id: 'free',      label: '現行の常識にとらわれない新規骨格に挑んでみよう', bias: 'will' }
      ],
      proposals: {
        normal:  '既存イミド骨格のフッ素低減共重合設計と高周波誘電率・熱膨張係数の系統評価',
        scholar: '新規大環状モノマーの12段階全合成と単結晶X線構造解析による立体配座研究',
        desk:    '高周波測定規格の文献精査と外部シミュレーションソフト導入に向けた比較検討書作成',
        spender: '海外ベンチャー独占試薬の大量輸入および最新THz分光装置購入による超高精度評価',
        lowSoc:  '低誘電ポリマーに関する基礎検討（添付生データ参照・目標物性値は今後設定）'
      }
    },
    {
      id: 'bio_barrier',
      division: 'ライフサイエンス事業部',
      title: '食品包装向け・生分解性ガスバリア膜',
      mustDesc: '既存のインフレーション成形機で加工でき、酸素透過率を現行比半分に抑えるバイオ由来フィルム。',
      reqField: '有機専攻',
      reqRole: '合成系',
      potentialProfit: 1.5,
      specLabels: { prop: 'ガスバリア性', proc: 'インフレ成形', cost: '現行比コスト', dur: '生分解・衛生' },
      piGuides: [
        { id: 'pragmatic', label: '既存成形機で破れずに巻ける加工性とコストを最優先に', bias: 'must' },
        { id: 'balanced',  label: '生分解性とバリア性のトレードオフを現実的に解いて', bias: 'balance' },
        { id: 'free',      label: '環境素材の未来を切り拓く独創的な設計に任せるよ', bias: 'will' }
      ],
      proposals: {
        normal:  '市販PLA/PBATブレンドへの天然層状鉱物添加によるバリア性向上と既存機での製膜確認',
        scholar: '海洋微生物酵素による新規ポリエステルの分解速度論と学会招待講演の準備',
        desk:    '欧州環境規制のホワイトペーパー翻訳とサステナビリティ推進部との定例会議立ち上げ',
        spender: '特注バイオリアクター導入による独自モノマー発酵生産と多層共押出ラインの新設検討',
        lowSoc:  'バイオ系膜のガス透過抑制検討（食品衛生法適合チェックは後回し）'
      }
    },
    {
      id: 'solid_elec',
      division: 'エネルギー事業部',
      title: '全固体電池向け・大気安定型固体電解質粉体',
      mustDesc: 'ドライルーム不要で扱える耐湿性を持ち、キログラム単位で焼成できる酸化物系電解質。',
      reqField: '無機専攻',
      reqRole: '合成系',
      potentialProfit: 3.5,
      specLabels: { prop: 'イオン伝導度', proc: '連続炉焼成', cost: '原料単価', dur: '大気耐湿性' },
      piGuides: [
        { id: 'pragmatic', label: '焼成温度を下げて工場の連続炉で量産できる処方に絞って', bias: 'must' },
        { id: 'balanced',  label: 'イオン伝導度と耐湿性の妥協点を見極めてほしい', bias: 'balance' },
        { id: 'free',      label: '世界最高伝導度を更新する勢いで自由に設計してくれ', bias: 'will' }
      ],
      proposals: {
        normal:  '低温焼結助剤のスクリーニングによる連続炉対応・耐湿性酸化物電解質のkg試作',
        scholar: '未知の超イオン伝導体結晶相の探索と放射光施設でのオペランド回折実験',
        desk:    '全固体電池関連論文500本のレビュー資料作成と国内外学会トレンドの定期報告',
        spender: '高価な希少元素ドープと超高圧ホットプレス装置購入による世界記録狙いのペレット作製',
        lowSoc:  '酸化物粉体の合成およびインピーダンス測定（大気暴露テストは未実施）'
      }
    },
    {
      id: 'catalyst_co2',
      division: 'カーボンニュートラル推進室',
      title: 'CO2資源化向け・長寿命メタン化触媒',
      mustDesc: '排ガス中の硫黄分に被毒されにくく、連続1,000時間劣化しない低コスト担持触媒。',
      reqField: '無機専攻',
      reqRole: '合成系',
      potentialProfit: 2.2,
      specLabels: { prop: 'メタン化活性', proc: '担持・造粒性', cost: '貴金属削減', dur: '耐硫黄1000h' },
      piGuides: [
        { id: 'pragmatic', label: '貴金属を減らしつつ耐被毒性を上げる実用触媒を作って', bias: 'must' },
        { id: 'balanced',  label: '活性と寿命のバランスを実排ガス模擬条件で検証して', bias: 'balance' },
        { id: 'free',      label: '新しい触媒設計指針を打ち出すチャレンジを歓迎する', bias: 'will' }
      ],
      proposals: {
        normal:  'ニッケル系触媒への安価助触媒添加による耐硫黄被毒性の改善と連続耐久試験',
        scholar: '単原子触媒の電子状態密度に関する量子化学計算とトップジャーナル投稿',
        desk:    '他社CCU実証プラントの公開資料収集と社内広報向け解説スライドの作成',
        spender: 'プラチナ・ロジウム高担持触媒と特注マイクロリアクター群による網羅的スクリーニング',
        lowSoc:  'メタン化活性の初期確認（硫黄含有ガスでの試験は装置が汚れるため省略）'
      }
    },
    {
      id: 'h2_cfrp',
      division: 'エネルギー事業部',
      title: '高圧水素タンク用・高靭性炭素繊維マトリクス樹脂',
      mustDesc: '70MPa水素サイクル試験でマイクロクラックが出ず、既存フィラメントワインディング機で巻けるエポキシ樹脂。',
      reqField: '有機専攻',
      reqRole: '合成系',
      potentialProfit: 2.8,
      specLabels: { prop: '破壊靭性', proc: '巻回粘度', cost: '樹脂コスト', dur: '70MPa耐疲労' },
      piGuides: [
        { id: 'pragmatic', label: '既存硬化剤ベースで粘度と靭性を工場基準に収めてくれ', bias: 'must' },
        { id: 'balanced',  label: '界面密着性と成形速度のバランスを探ってほしい', bias: 'balance' },
        { id: 'free',      label: '次世代水素インフラを制する斬新な樹脂設計を任せる', bias: 'will' }
      ],
      proposals: {
        normal:  '既存エポキシへのコアシェルゴム微粒子分散による耐クラック性向上と巻回粘度最適化',
        scholar: '極低温下における架橋高分子鎖の破壊力学シミュレーションと理論論文執筆',
        desk:    '国内外水素ステーション規格の調査レポートと関連省庁シンポジウムへの連続参加',
        spender: '特注ナノフィラー大量購入と高圧水素実機試験の全面外部委託（年間120万）',
        lowSoc:  'エポキシ硬化物の引張試験（水素透過試験は危険なので未計画）'
      }
    },
    {
      id: 'euv_resist',
      division: '電子材料事業部',
      title: '【大型案件】次世代EUV露光向け・金属酸化物フォトレジスト',
      mustDesc: '線幅2nm世代向けの高感度・低ラインエッジラフネス感光性材料。同盟国・欧州競合との熾烈な特許戦を制せよ。',
      reqField: '無機専攻',
      reqRole: '合成系',
      potentialProfit: 4.8,
      isMajor: true,
      specLabels: { prop: 'EUV解像感度', proc: '現像液適性', cost: '錯体原価', dur: '保存安定性' },
      piGuides: [
        { id: 'pragmatic', label: '半導体工場の既存現像液で使える安定処方を最優先に', bias: 'must' },
        { id: 'balanced',  label: '感度と保存安定性の両立を合成・分析連携で解いてくれ', bias: 'balance' },
        { id: 'free',      label: '会社の命運を懸けた大型案件だ、最高の分子設計を見せてくれ', bias: 'will' }
      ],
      proposals: {
        normal:  'スズオキソクラスター配位子の最適化による高感度EUVレジスト設計と保存安定性評価',
        scholar: '極端紫外線照射下の二次電子散乱ダイナミクス解明と国際学会基調講演狙い',
        desk:    '半導体ファウンドリ各社のロードマップ整理と市場規模推計スライドの拡充',
        spender: '海外先端露光装置のレンタル枠確保と超高純度金属錯体の特注合成ラッシュ',
        lowSoc:  '金属錯体溶液の塗布試験（パーティクル管理とメタルコンタミ対策は未記載）'
      }
    },
    {
      id: 'optical_lens',
      division: '機能材料事業部',
      title: '車載カメラ向け・超高屈折率ポリチオウレタンレンズ樹脂',
      mustDesc: '屈折率1.74以上・低複屈折で、射出成形時に黄変しない光学樹脂。臭気対策も工場から厳命されている。',
      reqField: '有機専攻',
      reqRole: '物性・分析系',
      potentialProfit: 2.0,
      specLabels: { prop: '高屈折率', proc: '射出成形・臭気', cost: 'モノマー原価', dur: '耐黄変性' },
      piGuides: [
        { id: 'pragmatic', label: '工場の臭気クレームが出ない低臭モノマー設計を徹底して', bias: 'must' },
        { id: 'balanced',  label: '屈折率と耐熱黄変のバランスを系統評価してくれ', bias: 'balance' },
        { id: 'free',      label: 'ガラスレンズを駆逐する革新的光学ポリマーに挑んでほしい', bias: 'will' }
      ],
      proposals: {
        normal:  '低臭気チオールモノマー選定と酸化防止剤処方による成形黄変抑制・光学物性評価',
        scholar: '高硫黄含有高分子の分子分極率に関する密度汎関数理論計算と論文投稿',
        desk:    '車載ADASカメラの光学仕様ベンチマーク調査と光学学会展示会の視察報告',
        spender: '特注精密金型の丸ごと外注と最新エリプソメータ解析の外注連発',
        lowSoc:  '高屈折樹脂の試作（硫黄臭で工場からクレームが来る件は現場で換気してほしい）'
      }
    },
    {
      id: 'aerogel_space',
      division: '先端事業開発室',
      title: '【大型案件】航空宇宙・極低温向け 超軽量柔軟エアロゲル断熱材',
      mustDesc: '超臨界乾燥を使わず常圧乾燥で量産でき、折り曲げても粉落ちしない次世代断熱シート。',
      reqField: '無機専攻',
      reqRole: '合成系',
      potentialProfit: 4.5,
      isMajor: true,
      specLabels: { prop: '超断熱性能', proc: '常圧乾燥適性', cost: '乾燥プロセス費', dur: '耐屈曲・粉落' },
      piGuides: [
        { id: 'pragmatic', label: '常圧乾燥で割れない低コスト量産プロセスを確立してくれ', bias: 'must' },
        { id: 'balanced',  label: '断熱性能と柔軟性の両立を狙うハイブリッド設計で頼む', bias: 'balance' },
        { id: 'free',      label: '宇宙産業に名を刻む夢の素材を自由に設計してみてくれ', bias: 'will' }
      ],
      proposals: {
        normal:  '有機架橋シリカ骨格の常圧乾燥プロセス最適化と耐屈曲・断熱性能の再現性検証',
        scholar: 'メソ多孔体内部のクヌッセン拡散理論の再構築とトップジャーナル投稿',
        desk:    '国内外宇宙ベンチャーの断熱材採用事例ヒアリングと展示会ブース巡り',
        spender: '特注超臨界乾燥オートクレーブの外部借上げと超高純度アルコキシド大量購入',
        lowSoc:  'シリカゲルの乾燥検討（粉落ちと常圧乾燥コストは後ほど考える）'
      }
    },
    {
      id: 'thermoelectric',
      division: 'カーボンニュートラル推進室',
      title: '工場廃熱回収向け・レアアース不使用 熱電変換セラミックス',
      mustDesc: '300〜500℃の工場排ガスから発電でき、既存の焼結炉で量産できる安価な酸化物系熱電材料。',
      reqField: '無機専攻',
      reqRole: '物性・分析系',
      potentialProfit: 2.3,
      specLabels: { prop: '熱電指数ZT', proc: '焼結炉適性', cost: 'レアアースレス', dur: '電極接合耐久' },
      piGuides: [
        { id: 'pragmatic', label: '安価な汎用酸化物で既存焼結炉に乗る組成に絞ってくれ', bias: 'must' },
        { id: 'balanced',  label: '発電効率と電極接合の信頼性をバランスよく詰めてほしい', bias: 'balance' },
        { id: 'free',      label: '熱電性能指数ZTの記録更新を狙う攻めの組成を探してくれ', bias: 'will' }
      ],
      proposals: {
        normal:  '汎用酸化物セラミックスの粒界制御による熱伝導低減と電極接合耐久テスト',
        scholar: 'トポロジカル絶縁体におけるゼーベック係数の異常増大現象の理論解明',
        desk:    '自社工場の廃熱温度分布アンケート集計と省エネ補助金制度の調査まとめ',
        spender: '希少元素テルル・ビスマス系特注ターゲット購入と外部薄膜成膜の大量外注',
        lowSoc:  '焼結ペレットのゼーベック係数測定（発電モジュール化は自分の担当外）'
      }
    },
    {
      id: 'cnf_auto',
      division: 'モビリティ事業部',
      title: 'バイオマス由来・CNF複合軽量自動車外板樹脂',
      mustDesc: '木材由来のセルロースナノファイバーをPP樹脂へ均一分散させ、射出成形で反りが出ない軽量化材料。',
      reqField: '有機専攻',
      reqRole: '物性・分析系',
      potentialProfit: 2.1,
      specLabels: { prop: '比剛性・軽量', proc: '混練・反り抑制', cost: '分散剤コスト', dur: '耐衝撃・耐熱' },
      piGuides: [
        { id: 'pragmatic', label: '既存の二軸押出機で凝集せず混練できる分散剤を見つけて', bias: 'must' },
        { id: 'balanced',  label: '軽量化・剛性・成形反りのトレードオフを実測で解いてくれ', bias: 'balance' },
        { id: 'free',      label: '環境対応モビリティの看板になる素材を自由に提案して', bias: 'will' }
      ],
      proposals: {
        normal:  '変性ポリプロピレン相溶化剤のスクリーニングと二軸混練・射出成形反り評価',
        scholar: '植物細胞壁ミクロフィブリルの階層構造解析とバイオ系国際誌への投稿',
        desk:    '自動車メーカー各社のLCA（ライフサイクル評価）基準の比較表作成',
        spender: '海外特注表面修飾CNFの輸入と大型成形試験の全面外注',
        lowSoc:  'CNF入り樹脂の曲げ試験（成形時の焼け・臭気は現場条件の問題）'
      }
    },
    {
      id: 'subsea_cable',
      division: 'インフラ材料事業部',
      title: '洋上風力・海底ケーブル向け 超高耐水絶縁シース材料',
      mustDesc: '30年間の海底浸漬で水トリー劣化を起こさず、連続押出できる架橋ポリエチレン系絶縁材。',
      reqField: '有機専攻',
      reqRole: '合成系',
      potentialProfit: 2.5,
      specLabels: { prop: '絶縁破壊強度', proc: '押出スコーチ', cost: '添加剤コスト', dur: '30年耐水トリー' },
      piGuides: [
        { id: 'pragmatic', label: '既存の連続架橋ラインでスコーチ（焼け）しない配合を最優先に', bias: 'must' },
        { id: 'balanced',  label: '長期耐水トリー性と押出加工性の両立を目指して', bias: 'balance' },
        { id: 'free',      label: '洋上インフラの寿命を伸ばす新添加剤アプローチを任せる', bias: 'will' }
      ],
      proposals: {
        normal:  '新規水トリー抑制添加剤の配合最適化と加速劣化試験・押出スコーチ評価',
        scholar: '高電界下における非晶高分子中の空間電荷蓄積メカニズムの物理モデル化',
        desk:    '欧州洋上風力プロジェクトの入札要件調査と電力会社向け提案書ドラフト作成',
        spender: '高圧課電試験設備の長期外部チャーターと特注架橋剤ロットの丸買い',
        lowSoc:  '架橋シートの絶縁破壊測定（工場の押出スコーチ対策は未検討）'
      }
    },
    {
      id: 'li_adsorbent',
      division: 'エネルギー事業部',
      title: '地熱かん水向け・リチウム直接選択吸着イオン交換体',
      mustDesc: 'ナトリウム・マグネシウム過剰のかん水からLiのみを95%選択回収し、酸脱離で溶出しない粒状吸着材。',
      reqField: '無機専攻',
      reqRole: '合成系',
      potentialProfit: 2.6,
      specLabels: { prop: 'Li選択吸着率', proc: 'カラム造粒強度', cost: '吸着材原価', dur: '100回耐酸溶出' },
      piGuides: [
        { id: 'pragmatic', label: '造粒強度と耐酸溶解性を確保してカラム連続運転に耐える形へ', bias: 'must' },
        { id: 'balanced',  label: '吸着容量と繰り返し寿命のバランスを実液模擬で検証して', bias: 'balance' },
        { id: 'free',      label: '資源小国を救う国産リチウム回収材料を自由に設計してくれ', bias: 'will' }
      ],
      proposals: {
        normal:  'マンガン系スピネル吸着体のバインダー造粒最適化と100サイクル酸脱離耐久評価',
        scholar: '層状酸化物インターカレーションのイオン選択性に関する結晶化学論文執筆',
        desk:    '南米塩湖および国内地熱発電所のリチウム資源量データベース構築と学会聴講',
        spender: 'ICP-MS微量元素分析の外部丸投げと特注高圧カラム試験機の購入申請',
        lowSoc:  '粉体状態でのLi吸着確認（カラムに詰めると目詰まりするが造粒は別部署の仕事）'
      }
    },
    {
      id: 'bipolar_sep',
      division: 'モビリティ事業部',
      title: '全樹脂バイポーラ電池向け・超薄膜高耐熱セパレータ',
      mustDesc: '厚さ10μm以下で200℃でも熱収縮せず、高速ロール塗工でピンホールゼロを実現する複合セパレータ。',
      reqField: '無機専攻',
      reqRole: '物性・分析系',
      potentialProfit: 3.1,
      specLabels: { prop: '低抵抗・薄膜', proc: 'ピンホール0', cost: 'スラリー原価', dur: '200℃熱収縮' },
      piGuides: [
        { id: 'pragmatic', label: 'ピンホールゼロの塗工スラリー安定性と低コスト化を最優先で', bias: 'must' },
        { id: 'balanced',  label: '薄膜化・耐熱性・イオン透過性の三立を狙ってくれ', bias: 'balance' },
        { id: 'free',      label: '電池の安全基準を塗り替える新構造セパレータを考えてみて', bias: 'will' }
      ],
      proposals: {
        normal:  'アルミナ微粒子スラリーの分散安定化による薄膜コートと熱収縮・抵抗値評価',
        scholar: '多孔膜内リチウムイオン泳動の3次元トモグラフィー解析と学会発表',
        desk:    '国内外電池メーカーのセパレータ特許クレーム一覧表の作成と定期勉強会',
        spender: '海外特注ナノセラミック分散液の輸入と精密ロールコーター試作の外部委託',
        lowSoc:  '手塗りバーコーターでの耐熱確認（ロール塗工のピンホールは現場で調整してほしい）'
      }
    },
    {
      id: 'defense_stealth',
      division: '特需・防衛素材タスクフォース',
      title: '【戦時緊急】国産機甲・航空向け 電磁波吸収ステルス複合装甲材',
      mustDesc: '有事緊急調達案件。国産原料のみで量産でき、広帯域レーダー波を吸収する軽量フェライト複合樹脂を大至急立ち上げよ。',
      reqField: '有機専攻',
      reqRole: '合成系',
      potentialProfit: 4.2,
      isMajor: true,
      isWartime: true,
      specLabels: { prop: '電波吸収帯域', proc: 'プレス成形性', cost: '国産原料原価', dur: '戦場耐候・衝撃' },
      piGuides: [
        { id: 'pragmatic', label: '戦線が待っている。既存工場ラインで今すぐ量産できる処方最優先だ', bias: 'must' },
        { id: 'balanced',  label: '吸収性能と耐候・量産性のバランスを最速で詰めてくれ', bias: 'balance' },
        { id: 'free',      label: '前線の兵士を守る画期的な電波吸収材料を君の腕に託す', bias: 'will' }
      ],
      proposals: {
        normal:  '国産磁性フェライト微粒子の高充填エポキシ処方と既存プレス成形ライン適性の緊急評価',
        scholar: 'メタマテリアル周期構造による完全電波吸収の電磁気学論文執筆（戦時下でも基礎が重要）',
        desk:    '各国ステルス機の外装材公開文献レビューと安全保障シンポジウムへの出張聴講',
        spender: '希少希土類磁性体の緊急空輸と大型電波暗室の全面チャーター（予算超過確実）',
        lowSoc:  'フェライト混練板の反射減衰測定（戦場での耐熱・耐衝撃試験は未実施）'
      }
    },
    {
      id: 'defense_propellant',
      division: '特需・防衛素材タスクフォース',
      title: '【戦時緊急】同盟国規格対応・極寒地向け高信頼推進薬バインダー',
      mustDesc: '遠征軍と同盟国軍の規格差異を吸収し、氷点下30℃でも割れない国産高弾性バインダーポリマーを緊急開発せよ。',
      reqField: '無機専攻',
      reqRole: '物性・分析系',
      potentialProfit: 3.8,
      isMajor: true,
      isWartime: true,
      specLabels: { prop: '低温弾性', proc: '注型・硬化性', cost: '調達コスト', dur: '同盟国-30℃規格' },
      piGuides: [
        { id: 'pragmatic', label: '同盟国の評価規格にも合うよう、低温物性と安全性を徹底確認して', bias: 'must' },
        { id: 'balanced',  label: '極寒脆化の防止と成形性の両立を急ピッチで進めてくれ', bias: 'balance' },
        { id: 'free',      label: '遠征軍の兵站を支える決定打を自由に設計してみてくれ', bias: 'will' }
      ],
      proposals: {
        normal:  '耐寒シリコーン変性バインダーの低温脆化試験および同盟国規格治具での相互評価',
        scholar: '極低温下での高分子鎖ガラス転移ダイナミクスに関する中性子散乱研究',
        desk:    '防衛調達仕様書の翻訳作業と東京本社・装備部門との定例オンライン会議運営',
        spender: '特注極低温引張試験機の緊急発注と海外専門機関への分析丸投げ',
        lowSoc:  '室温での粘度確認のみ実施（氷点下30℃の試験は冷凍庫が空いていなかった）'
      }
    }
  ],

  // 東京本社役員の思いつき「トップダウン肝いり案件」（DR成功直後にねじ込まれる）
  EXECUTIVE_PET_REQUESTS: [
    {
      id: 'exec_supercond',
      division: '東京本社・常務肝いり特命',
      title: '【常務肝いり】AI駆動・次世代超低損失メタマテリアル基板',
      mustDesc: '常務が昨日の連邦経済新聞で読んで感銘を受けた先端素材。「成功させた君たちなら既存ラインで安く作れるだろう」と直々に指名された。',
      reqField: '無機専攻',
      reqRole: '物性・分析系',
      potentialProfit: 3.4,
      isMajor: true,
      isExecutivePet: true,
      specLabels: { prop: '超低損失特性', proc: '既存ライン適性', cost: '常務希望原価', dur: '長期環境安定' },
      proposals: { normal: '常務特命メタマテリアル複合処方の探索および既存基板ラインでの試作検証' }
    },
    {
      id: 'exec_selfheal',
      division: '東京本社・専務肝いり特命',
      title: '【専務肝いり】自己修復・超耐久スマート外装コーティング',
      mustDesc: '専務が海外視察で一目惚れしたバズワード素材。「傷が10秒で消えて現行塗料と同じ値段で作れ」との無茶な鶴の一声。',
      reqField: '有機専攻',
      reqRole: '合成系',
      potentialProfit: 3.0,
      isMajor: true,
      isExecutivePet: true,
      specLabels: { prop: '自己修復速度', proc: 'スプレー塗工性', cost: '現行塗料並原価', dur: '屋外10年耐候' },
      proposals: { normal: '動的共有結合ポリマーを用いた自己修復塗膜の処方開発と耐候性評価' }
    },
    {
      id: 'exec_circular',
      division: '東京本社・副社長肝いり特命',
      title: '【副社長肝いり】完全ケミカルリサイクル対応・超高強度バイオ樹脂',
      mustDesc: '東京本社の株主総会向け目玉ネタ。「金属並みの強度で、お湯で100%モノマーに戻り、しかも安い夢の樹脂」を大至急立ち上げよ。',
      reqField: '有機専攻',
      reqRole: '合成系',
      potentialProfit: 3.2,
      isMajor: true,
      isExecutivePet: true,
      specLabels: { prop: '金属代替強度', proc: '射出成形性', cost: '量産原価目標', dur: '易分解リサイクル' },
      proposals: { normal: '易解重合バイオエンジニアリングプラスチックの合成と成形・強度バランス評価' }
    }
  ],

  // 事業部の定例無茶振りイベント
  BUSINESS_DEMANDS: [
    {
      title: '営業部からの「特急サンプルワーク」ねじ込み',
      desc: '「大手顧客に『来週サンプル出せます』と約束しちゃいました！ラボで至急500g合成してもらえますか？」',
      choices: [
        { label: '引き受ける（信頼+8 / 研究員モチベ-10・進捗遅延）', trust: 8, budget: 0, motiv: -10, factory: 0 },
        { label: '「安全と品質のため無理」と突っぱねる（信頼-7 / 現場は安堵）', trust: -7, budget: 0, motiv: 4, factory: 3 }
      ]
    },
    {
      title: '東京連邦特別市・本社役員からの「AI・DXってテーマ名に入れて」指令',
      desc: '「来月の東京本社・取締役会向けに、地方研の全テーマのタイトルに『AI駆動』か『DX』って言葉を入れといてくれない？」',
      choices: [
        { label: '忖度してタイトルだけ書き換える（信頼+6 / 学者肌のモチベ-8）', trust: 6, budget: 0, motiv: -6, factory: 0 },
        { label: '「中身が伴わないので」と丁寧に断る（信頼-5 / 研究員信頼+4）', trust: -5, budget: 0, motiv: 5, factory: 0 }
      ]
    },
    {
      title: '同盟国（ドイツ系）化学メーカーとの「規格ズレ」共同評価トラブル',
      desc: '「150年来の盟友国の大手メーカーと試作品を相互評価したが、評価治具の規格がミリ単位で噛み合わず再測定が必要になった！」',
      choices: [
        { label: '追加予算20万円で自社治具を合わせて再測定する（信頼+6 / 工場友好+6 / 予算-20万）', trust: 6, budget: -20, motiv: 0, factory: 6 },
        { label: '「JIS（連邦規格）準拠なのでそちらが合わせてくれ」と突っぱねる（信頼-4 / 現場は喝采）', trust: -4, budget: 0, motiv: 5, factory: 0 }
      ]
    },
    {
      title: '経理部からの「今期予算15%緊急シーリング」通達',
      desc: '「全社業績が厳しく、中央研の経費を至急50万円圧縮してください。試薬や外注は計画的に使ってくださいね。」',
      choices: [
        { label: '泣く泣く50万円返納する（予算-50万 / 信頼+5）', trust: 5, budget: -50, motiv: -5, factory: 0 },
        { label: '「評価が止まる」と必死に抵抗する（予算-15万 / 信頼-6）', trust: -6, budget: -15, motiv: 3, factory: 0 }
      ]
    },
    {
      title: '製造工場からの「ラボの試作品、現場で詰まった」クレーム',
      desc: '「中央研から来たレシピ通りに混ぜたら配管がゲル化して止まりました。現場を知らない人は困ります！」',
      choices: [
        { label: 'PIが菓子折りを持って工場へ謝罪出張に行く（工場友好+12 / 予算-5万）', trust: 2, budget: -5, motiv: 0, factory: 12 },
        { label: '「手順書の温度管理ミスでは？」と反論（工場友好-12 / 信頼-3）', trust: -3, budget: 0, motiv: 2, factory: -12 }
      ]
    },
    {
      title: '安全衛生委員会「ドラフトチャンバー風速不足で使用停止」',
      desc: '「定期点検で第3実験室のドラフトが法定風速を満たしていません。修繕するまで合成実験を一部制限します！」',
      choices: [
        { label: '即座に緊急修繕費25万円を拠出して復旧（予算-25万 / 信頼+4）', trust: 4, budget: -25, motiv: 4, factory: 0 },
        { label: '「来期予算まで既存ドラフトを譲り合って使え」と凌ぐ（予算0 / 全員モチベ-8）', trust: -2, budget: 0, motiv: -8, factory: 0 }
      ]
    },
    {
      title: '購買部からの「主要モノマー供給元火災・原料高騰」緊急連絡',
      desc: '「取引先の化学工場で火災が発生し、試薬と汎用モノマーの調達単価が急騰しています！」',
      choices: [
        { label: '代替サプライヤーから緊急確保する（予算-30万 / 工場友好+5）', trust: 3, budget: -30, motiv: 2, factory: 5 },
        { label: '「手持ち在庫でやりくりしろ」と節約令を出す（予算-5万 / 全員モチベ-7）', trust: -1, budget: -5, motiv: -7, factory: -3 }
      ]
    },
    {
      title: '東京本社広報部「採用パンフ用に笑顔の白衣写真を撮って」',
      desc: '「就活生向けに『自由で明るい中央研究所』をアピールしたいので、青い液体入りフラスコを持って笑顔で撮影協力お願いします！」',
      choices: [
        { label: '「青い液体なんて使ってないが…」と思いつつ協力（信頼+5 / 学者肌モチベ-5）', trust: 5, budget: 0, motiv: -4, factory: 0 },
        { label: '「安全保護メガネなしのヤラセ撮影は不可」と断る（信頼-4 / 現場は拍手）', trust: -4, budget: 0, motiv: 6, factory: 0 }
      ]
    },
    {
      title: '営業部からの「来週の展示会モックアップ3日で作って」依頼',
      desc: '「東京ビッグサイトの展示会ブースが寂しいんです！見栄えのいいサンプル瓶とパネルを至急お願いします！」',
      choices: [
        { label: '急ピッチで展示用サンプルを作る（信頼+7 / 予算-10万 / モチベ-6）', trust: 7, budget: -10, motiv: -6, factory: 0 },
        { label: '「特許出願前の未公開品は出せない」と正論で却下（信頼-5 / 知財安全）', trust: -5, budget: 0, motiv: 4, factory: 0 }
      ]
    },
    {
      title: '製造工場からの「定期修理に合わせて試作ライン前倒し」打診',
      desc: '「来月の定修前に1日だけパイロット釜が空きます。今ここで試作をねじ込めれば量産化が一気に近づきますよ！」',
      choices: [
        { label: '予算20万円を投じて前倒し試作を敢行（工場友好+14 / 予算-20万 / 信頼+4）', trust: 4, budget: -20, motiv: 5, factory: 14 },
        { label: '「準備不足なので見送ります」と慎重に辞退（工場友好-4）', trust: 0, budget: 0, motiv: 0, factory: -4 }
      ]
    },
    {
      title: '知財部からの「欧州競合が類似クレームを出願準備中」速報',
      desc: '「同盟国（ドイツ系）大手化学メーカーが我が社と酷似した領域で国際出願の動きを見せています！先行調査を急ぎますか？」',
      choices: [
        { label: '弁理士へ緊急先行文献調査を依頼（予算-25万 / 信頼+5 / 現場安心）', trust: 5, budget: -25, motiv: 5, factory: 0 },
        { label: '「自前検索で十分」と経費を浮かせる（信頼-4 / モチベ-3）', trust: -4, budget: 0, motiv: -3, factory: 0 }
      ]
    },
    {
      title: '本社役員からの「今年は若手学会賞を必ず1本獲れ」指令',
      desc: '「競合他社ばかり学会賞を獲っていて株主総会で突っ込まれた。中央研の技術力を対外アピールしてくれ！」',
      choices: [
        { label: '発表準備費を少し割いて応募を支援（予算-15万 / 信頼+6 / モチベ+6）', trust: 6, budget: -15, motiv: 6, factory: 0 },
        { label: '「事業化と利益が最優先です」と冷静に返す（信頼-5 / 実務派は納得）', trust: -5, budget: 0, motiv: 2, factory: 3 }
      ]
    }
  ],

  // エンディング定義（部署KPI達成度・利益・信頼・退職者を総合評価）
  ENDINGS: [
    {
      id: 'legend_lab',
      title: '伝説の中央研',
      cond: (st) => {
        const k = window.LAB_CONFIG.DEPT_KPI;
        const launchedNow = typeof st.launchedCount === 'number'
          ? st.launchedCount
          : (st.themes || []).filter(t => t.status === 'launched').length;
        const launchGoal = k.launched || k.drCount || 3;
        const kpiHit = (launchedNow >= launchGoal ? 1 : 0) + ((st.patents || 0) >= k.patents ? 1 : 0) + ((st.pubsCount || 0) >= k.pubs ? 1 : 0);
        return st.profit >= 5.0 && st.trust >= 65 && st.resignedCount <= 1 && kpiHit >= 2;
      },
      desc: '複数の大型テーマを工場量産へ乗せ、部署KPIと事業部信頼、研究員の誇りをすべて両立した名PI。社史と技術史に名が刻まれた。'
    },
    {
      id: 'solid_pi',
      title: '堅実なる現場の守護者',
      cond: (st) => st.profit >= 2.5 && st.trust >= 25,
      desc: '数々の無茶振り・規定違反・出張逃げを捌き切り、確かな利益を会社にもたらした。胃薬の消費量だけが過去最高を記録。'
    },
    {
      id: 'nobel_red',
      title: 'ノーベル賞候補、会社は赤字',
      cond: (st) => (st.pubsCount || 0) >= 12 && st.profit < 2.5,
      desc: '学会発表と国際論文は量産されたが、工場で売れる製品はほぼ出なかった。学会では称賛され、東京本社の取締役会では冷ややかな拍手が起きた。'
    },
    {
      id: 'slide_empire',
      title: 'スライドの帝国',
      cond: (st) => st.resignedCount >= 2 && st.profit < 2.5,
      desc: '地道にフラスコを振る実務派が次々と競合へ転職し、残ったのは綺麗なパワポと展示会出張が大好きな面々だけだった。'
    },
    {
      id: 'patent_fortress',
      title: '知財要塞の建築家',
      cond: (st) => (st.patents || 0) >= 5 && st.profit < 2.5,
      desc: '事業化こそ間に合わなかったが、同盟国化学巨人の進路を塞ぐ強固な特許網を構築。のちに巨額のライセンス収入で会社を救うことになる。'
    },
    {
      id: 'survived',
      title: 'なんとか生き延びた3年間',
      cond: () => true,
      desc: '大ヒットも大炎上も紙一重で回避しつつ、3年間の任期を完走。次の異動辞令には「東京連邦特別市 本社・技術企画部」と書かれていた。'
    }
  ]
};
