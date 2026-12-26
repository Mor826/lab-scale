// G2共通オーディオ基盤（TD由来：DynamicsCompressor＋ローパス/ディレイBGMバス＋Lo-FiオフィスBGM＋永続設定）
window.LabAudio = {
  PREF_KEY: 'lab_scale_audio_pref_v1',
  ctx: null,
  masterGain: null,
  compressor: null,
  bgmBus: null,
  enabled: true,
  bgmEnabled: true,
  seEnabled: true,
  volume: 0.85,
  bgmTimer: null,
  bgmStep: 0,

  initPrefs() {
    try {
      const raw = localStorage.getItem(this.PREF_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (typeof p.enabled === 'boolean') this.enabled = p.enabled;
        if (typeof p.bgmEnabled === 'boolean') this.bgmEnabled = p.bgmEnabled;
        if (typeof p.seEnabled === 'boolean') this.seEnabled = p.seEnabled;
        if (typeof p.volume === 'number') this.volume = Math.max(0, Math.min(1, p.volume));
      }
    } catch (e) {}
  },

  savePrefs() {
    try {
      localStorage.setItem(this.PREF_KEY, JSON.stringify({
        enabled: this.enabled,
        bgmEnabled: this.bgmEnabled,
        seEnabled: this.seEnabled,
        volume: this.volume
      }));
    } catch (e) {}
  },

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number(v) || 0));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    }
    this.savePrefs();
  },

  setBgmEnabled(on) {
    this.bgmEnabled = Boolean(on);
    if (!this.bgmEnabled) this.stopBgm();
    else if (this.enabled) this.startBgm();
    this.savePrefs();
  },

  setSeEnabled(on) {
    this.seEnabled = Boolean(on);
    this.savePrefs();
  },

  _ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();

      // 出力段にコンプレッサーを挟んで同時発音時のクリッピングを防止
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.ratio.value = 6;
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      // BGM専用バス（ローパスフィルタ＋控えめディレイ残響で聴き疲れ軽減）
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;
      const delay = this.ctx.createDelay(0.5);
      delay.delayTime.value = 0.24;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.22;
      const bgmGain = this.ctx.createGain();
      bgmGain.gain.value = 0.28;

      filter.connect(bgmGain);
      filter.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(bgmGain);
      bgmGain.connect(this.masterGain);
      this.bgmBus = filter;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  },

  playTone(freq, duration = 0.08, type = 'sine', gainVal = 0.06, delay = 0, useBgmBus = false) {
    if (!useBgmBus && !this.seEnabled) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(useBgmBus && this.bgmBus ? this.bgmBus : this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  },

  // 控えめなオフィス／Lo-Fi風アンビエントBGM（4コード循環）
  startBgm() {
    if (!this.enabled || !this.bgmEnabled) return;
    if (this.bgmTimer) return;
    const chords = [
      [261.63, 329.63, 392.00, 493.88], // Cmaj7
      [220.00, 261.63, 329.63, 392.00], // Am7
      [174.61, 220.00, 261.63, 329.63], // Fmaj7
      [196.00, 246.94, 293.66, 349.23]  // G7
    ];
    const playStep = () => {
      if (!this.enabled || !this.bgmEnabled) return;
      const chord = chords[Math.floor(this.bgmStep / 4) % chords.length];
      const beat = this.bgmStep % 4;
      if (beat === 0) {
        // 柔らかいエレピ和音
        chord.forEach((f, i) => this.playTone(f, 1.3, 'triangle', 0.032, i * 0.03, true));
      } else if (beat === 2) {
        // 控えめな単音アルペジオ
        const note = chord[(this.bgmStep + 1) % chord.length] * 2;
        this.playTone(note, 0.55, 'sine', 0.024, 0, true);
      }
      this.bgmStep = (this.bgmStep + 1) % 16;
    };
    playStep();
    this.bgmTimer = setInterval(playStep, 760);
  },

  stopBgm() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  },

  toggleAll() {
    this.enabled = !this.enabled;
    if (!this.enabled) this.stopBgm();
    else if (this.bgmEnabled) this.startBgm();
    this.savePrefs();
    return this.enabled;
  },

  click() { this.playTone(620, 0.04, 'triangle', 0.045); },
  stamp() { this.playTone(180, 0.09, 'square', 0.055); this.playTone(120, 0.08, 'sine', 0.05, 0.03); },
  alert() { this.playTone(440, 0.09, 'sawtooth', 0.045); this.playTone(330, 0.12, 'sawtooth', 0.045, 0.1); },
  success() {
    this.playTone(523, 0.09, 'sine', 0.06, 0);
    this.playTone(659, 0.09, 'sine', 0.06, 0.09);
    this.playTone(784, 0.16, 'sine', 0.06, 0.18);
  }
};
window.LabAudio.initPrefs();
