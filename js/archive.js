// クリア特典アーカイブ（動的ロード専用：開く瞬間だけ読み込まれる）
window.LabArchive = {
  open() {
    const mv = window.LabStorage.getMultiverseStatus();
    const tdBonus = mv.td && mv.td.cleared
      ? `<div class="compat-note" style="background:#eff6ff;border-color:#93c5fd"><strong>🔗 マルチバース連動メモ（『TACTICAL COMMAND』完走確認）：</strong>叔父の書斎には、北ドイツ連邦のクラウス准将から贈られた「規格が25%しか合わなかったボルト」の文鎮が今も飾られている。</div>`
      : '';
    const cicBonus = mv.cic && mv.cic.cleared
      ? `<div class="compat-note" style="background:#fef3c7;border-color:#fcd34d"><strong>🔗 マルチバース連動メモ（『CIC』完走確認）：</strong>もし1868年に急進革命が起きていたなら、この一族の伯父は戸籍を失った独立市民連邦の司令室で、やはり同じようにゼロサム相対評価と戦っていただろう。</div>`
      : '';
    const ereBonus = mv.taisei && mv.taisei.cleared
      ? `<div class="compat-note" style="background:#ecfdf5;border-color:#6ee7b7"><strong>🔗 マルチバース連動メモ（『大政稟議』完走確認）：</strong>もし律令OSが延命されていたなら、この室長は地方の化学工房の親方として、息子・次郎の元服を見守っていたかもしれない。</div>`
      : '';

    const bodyHtml = `
      <div class="manual-content">
        <div class="badge" style="margin-bottom:6px">大栄化学工業株式会社 技術企画部 編纂（社内限）</div>
        <h4>第1章：なぜ「本社は東京連邦特別市、研究所は地方」なのか</h4>
        <p>1868〜1871年の「本気の戊辰戦争」と五稜郭の勅使和解を経て成立した<strong>日本立憲連邦（JPN）</strong>では、政治・金融・軍令部の中枢が<strong>東京連邦特別市</strong>へ集中する一方、重化学工業の工場と中央研究所の多くは、水資源と旧幕府・北越・奥羽自治邦の職人層を活かして地方工業地帯へ配置された。</p>
        <p>そのため150年後の現代でも、東京本社からは「テーマ名にAI・DXを入れろ」「相対評価はゼロサムでCをつけろ」という号令が降り、現場の室長（PI）は購買申請→PI承認→東京本社・経理再鑑の狭間で胃薬を消費し続けている。</p>

        <h4>第2章：プロイセン流「学位ヒエラルキー」と Why vs How</h4>
        <p>ドイツ流の厳格な官僚制と大学講座制を導入したこの国では、民間の中央研究所にも軍の階級制度と同じ序列が根付いている。<strong>課程博士</strong>はアカデミアの正統を自負して<strong>社会人博士</strong>を内心下に見がちであり、<strong>理学部（Why：なぜそうなるか・強い基本特許）</strong>と<strong>工学部（How：n=100の絨毯爆撃・工業用原料ロット耐性）</strong>は毎月の月報会で衝突する。</p>
        <p>そしてどれほど地力が高くても、購買申請を出さず直発注する・工場担当に挨拶しない・役員資料に生スペクトルを貼るといった「社会人力の欠如」が一発で致命傷になる。</p>

        <h4>第3章：150年来の盟友（ドイツ系化学巨人）と「規格ズレ」</h4>
        <p>先の大戦（リヴァイアサン戦役）で、連邦軍と同盟国軍は150年の同盟関係にありながら戦車のボルト1本すら規格を統一していなかった。化学産業でもまったく同じ現象が起きており、欧州の同盟国系巨大化学メーカーと共同評価を行うたびに「評価治具の規格がミリ単位で噛み合わない」トラブルが頻発している。</p>

        <h4>第4章：裏記録 ―― 退役した叔父と、週末の愚痴</h4>
        <p>地方中央研究所の室長（PI）は、週末になると退役した年長の親族（叔父）のもとを訪ね、東京本社と工場の板挟みの愚痴をこぼすのを密かな習慣にしていた。かつて後方警備基地から国を救った老将は、ただ静かにグラスを傾け、「軍令部も東京本社も、昔から変わらんな」と笑うだけだったという。</p>

        ${tdBonus}${cicBonus}${ereBonus}
      </div>
    `;

    window.LabUI.showEventModal(
      '📘 日本立憲連邦（JPN）産業R&D白書 ＆ 室長実務録',
      bodyHtml,
      '<button id="btnCloseArchive" class="btn-primary btn-block">閉じる</button>',
      true
    );
    const restoreIfGameOver = () => {
      if (window.LabApp && window.LabApp.state && window.LabApp.state.gameOver) {
        window.LabUI.showEndingAAR(window.LabApp.state);
      } else {
        window.LabUI.hideEventModal();
      }
    };
    const btnClose = document.getElementById('btnCloseArchive');
    if (btnClose) btnClose.onclick = restoreIfGameOver;
    const xBtn = document.getElementById('btnCloseEvent');
    if (xBtn) xBtn.onclick = restoreIfGameOver;
  }
};
