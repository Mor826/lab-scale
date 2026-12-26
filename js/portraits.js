// 研究員SVGポートレート自動生成（白衣・メガネ・表情差分）
window.LabPortraits = {
  // 研究員のIDシードとモチベーションからSVG文字列を返す
  renderSVG(member) {
    const seed = member.portraitSeed || 1;
    const skins = ['#fde2c4', '#f7d5b1', '#fbe0c7', '#eec5a1'];
    const hairs = ['#1e293b', '#334155', '#475569', '#3f2e26', '#292524'];
    const bgColors = ['#e0f2fe', '#f1f5f9', '#ecfdf5', '#fef3c7', '#f3e8ff'];

    const skin = skins[seed % skins.length];
    const hair = hairs[(seed >> 2) % hairs.length];
    const bg = bgColors[(seed >> 4) % bgColors.length];
    const hasGlasses = (seed % 3 !== 0) || member.attrs.faculty === '理学部';
    const isLongHair = (seed % 4 === 1);
    const isDoctor = member.attrs.degree !== '修士';

    // モチベーションに応じた口・眉の表情
    let mouth = 'M 20 30 Q 24 33 28 30'; // 通常
    let browOffset = 0;
    if (member.motivation < 35) {
      mouth = 'M 20 32 Q 24 29 28 32'; // 険しい・不満
      browOffset = 1.5;
    } else if (member.motivation >= 75) {
      mouth = 'M 19 29 Q 24 35 29 29'; // 機嫌が良い
    }

    const tieColor = member.attrs.role === '合成系' ? '#0284c7' : '#059669';

    return `
      <svg viewBox="0 0 48 48" width="48" height="48" xmlns="http://www.w3.org/2000/svg">
        <rect width="48" height="48" fill="${bg}" />
        <!-- 白衣と襟 -->
        <path d="M 6 48 Q 8 36 24 36 Q 40 36 42 48 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
        <path d="M 20 36 L 24 44 L 28 36 Z" fill="${tieColor}" />
        ${isDoctor ? '<rect x="31" y="40" width="6" height="3" rx="1" fill="#6b21a8" opacity="0.75"/>' : ''}
        <!-- 髪（後ろ） -->
        ${isLongHair ? `<rect x="11" y="13" width="26" height="22" rx="8" fill="${hair}"/>` : ''}
        <!-- 顔 -->
        <circle cx="24" cy="23" r="11" fill="${skin}" />
        <!-- 髪（前） -->
        <path d="M 13 21 Q 14 10 24 10 Q 34 10 35 21 Q 30 15 24 16 Q 18 15 13 21 Z" fill="${hair}" />
        <!-- 眉 -->
        <line x1="17" y1="${19 + browOffset}" x2="21" y2="${19}" stroke="${hair}" stroke-width="1.3" stroke-linecap="round"/>
        <line x1="27" y1="${19}" x2="31" y2="${19 + browOffset}" stroke="${hair}" stroke-width="1.3" stroke-linecap="round"/>
        <!-- 目 -->
        <circle cx="19.5" cy="23" r="1.4" fill="#0f172a"/>
        <circle cx="28.5" cy="23" r="1.4" fill="#0f172a"/>
        <!-- メガネ -->
        ${hasGlasses ? `
          <rect x="16" y="20.8" width="6.5" height="4.4" rx="1.2" fill="none" stroke="#334155" stroke-width="1.1"/>
          <rect x="25.5" y="20.8" width="6.5" height="4.4" rx="1.2" fill="none" stroke="#334155" stroke-width="1.1"/>
          <line x1="22.5" y1="22.8" x2="25.5" y2="22.8" stroke="#334155" stroke-width="1.1"/>
        ` : ''}
        <!-- 口 -->
        <path d="${mouth}" fill="none" stroke="#475569" stroke-width="1.3" stroke-linecap="round"/>
      </svg>
    `;
  }
};
