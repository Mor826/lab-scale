// G2共通セーブ基盤（schemaVersion検証・JSONバックアップ・エンディング図鑑・マルチバース連動 mor826_multiverse_v1）
window.LabStorage = {
  KEY: 'lab_scale_save_v01',
  META_KEY: 'lab_scale_meta_v1',
  MULTIVERSE_KEY: 'mor826_multiverse_v1',
  SCHEMA_VERSION: 1,

  save(state) {
    try {
      const payload = Object.assign({ schemaVersion: this.SCHEMA_VERSION }, state);
      localStorage.setItem(this.KEY, JSON.stringify(payload));
    } catch (e) {
      console.warn('セーブ失敗:', e);
    }
  },

  // セーブデータの構造バリデーション（破損JSON読み込み防御）
  validateSave(obj) {
    if (!obj || typeof obj !== 'object') return false;
    if (typeof obj.turn !== 'number' || typeof obj.budget !== 'number' || typeof obj.trust !== 'number') return false;
    if (!Array.isArray(obj.members) || !Array.isArray(obj.themes) || !Array.isArray(obj.schedule)) return false;
    return true;
  },

  load() {
    try {
      const raw = localStorage.getItem(this.KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return this.validateSave(parsed) ? parsed : null;
    } catch (e) {
      return null;
    }
  },

  clear() {
    try { localStorage.removeItem(this.KEY); } catch (e) {}
  },

  exportJSON(state) {
    const payload = Object.assign({ schemaVersion: this.SCHEMA_VERSION }, state);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lab-scale-save-turn${state.turn}.json`;
    a.click();
    URL.revokeObjectURL(url);
  },

  // 永続メタデータ（クリア済みエンディング・白書解放フラグ）
  loadMeta() {
    try {
      const raw = localStorage.getItem(this.META_KEY);
      const def = { clearedCount: 0, endings: [], archiveUnlocked: false };
      return raw ? Object.assign(def, JSON.parse(raw)) : def;
    } catch (e) {
      return { clearedCount: 0, endings: [], archiveUnlocked: false };
    }
  },

  // 全エンディング（解散含む全7種）を図鑑へ記録
  recordEnding(endingId) {
    if (!endingId) return;
    const meta = this.loadMeta();
    if (!meta.endings.includes(endingId)) meta.endings.push(endingId);
    try { localStorage.setItem(this.META_KEY, JSON.stringify(meta)); } catch (e) {}
  },

  recordClear(endingId, isHard = false) {
    const meta = this.loadMeta();
    meta.clearedCount = (meta.clearedCount || 0) + 1;
    meta.archiveUnlocked = true;
    if (endingId && !meta.endings.includes(endingId)) meta.endings.push(endingId);
    try { localStorage.setItem(this.META_KEY, JSON.stringify(meta)); } catch (e) {}

    // 同一オリジン・マルチバース連動（mor826_multiverse_v1）へ記録
    try {
      const raw = localStorage.getItem(this.MULTIVERSE_KEY);
      const base = {
        taisei: { cleared: false, ritsuryo: false },
        td: { cleared: false, hard: false },
        cic: { cleared: false, hard: false },
        labScale: { cleared: false, hard: false }
      };
      const st = raw ? Object.assign({}, base, JSON.parse(raw)) : base;
      st.labScale = Object.assign({ cleared: false, hard: false }, st.labScale, {
        cleared: true,
        hard: Boolean((st.labScale && st.labScale.hard) || isHard),
        updatedAt: Date.now()
      });
      localStorage.setItem(this.MULTIVERSE_KEY, JSON.stringify(st));
    } catch (e) {}
  },

  // 他作品（TD / 大政稟議 / CIC）のクリア状態を読み取り
  getMultiverseStatus() {
    const empty = {
      taisei: { cleared: false, ritsuryo: false },
      td: { cleared: false, hard: false },
      cic: { cleared: false, hard: false },
      labScale: { cleared: false, hard: false }
    };
    try {
      const raw = localStorage.getItem(this.MULTIVERSE_KEY);
      if (!raw) return empty;
      const p = JSON.parse(raw);
      return {
        taisei: Object.assign({ cleared: false, ritsuryo: false }, p && p.taisei),
        td: Object.assign({ cleared: false, hard: false }, p && p.td),
        cic: Object.assign({ cleared: false, hard: false }, p && p.cic),
        labScale: Object.assign({ cleared: false, hard: false }, p && p.labScale)
      };
    } catch (e) {
      return empty;
    }
  }
};
