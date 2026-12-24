export class TacticalAudio {
  constructor() {
    this.ctx = null;
    this.noiseBuf = null;
    this.master = null;
    this.muted = false;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.72;
    this.master.connect(this.ctx.destination);

    // Precompute 2s white noise buffer
    const sr = this.ctx.sampleRate;
    const len = sr * 2;
    this.noiseBuf = this.ctx.createBuffer(1, len, sr);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  _noiseSource(duration = 0.3) {
    if (!this.ctx || !this.noiseBuf) return null;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = false;
    return src;
  }

  playGunshot(weaponType = 'rifle', distance = 0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const atten = distance <= 0 ? 1.0 : Math.max(0.08, 1.0 / (1.0 + distance * 0.14));

    // 1. Sharp supersonic crack
    const crack = this._noiseSource();
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(weaponType === 'rifle' ? 2100 : 1650, now);
    bp.Q.value = 0.9;

    const crackGain = this.ctx.createGain();
    const peak = (weaponType === 'rifle' ? 0.95 : 0.75) * atten;
    crackGain.gain.setValueAtTime(peak, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + (weaponType === 'rifle' ? 0.24 : 0.17));

    crack.connect(bp);
    bp.connect(crackGain);
    crackGain.connect(this.master);
    crack.start(now);
    crack.stop(now + 0.28);

    // 2. Low-end chest thump
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(weaponType === 'rifle' ? 145 : 180, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.11);

    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.65 * atten, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(oscGain);
    oscGain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.13);

    // 3. Indoor CQB tail reverb
    const tail = this._noiseSource();
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(650, now);
    const tailGain = this.ctx.createGain();
    tailGain.gain.setValueAtTime(0.01, now);
    tailGain.gain.linearRampToValueAtTime(0.24 * atten, now + 0.04);
    tailGain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    tail.connect(lp);
    lp.connect(tailGain);
    tailGain.connect(this.master);
    tail.start(now);
    tail.stop(now + 0.68);
  }

  playDryFire() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.025);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  playReload() {
    this.init();
    if (!this.ctx) return;
    const clicks = [0.05, 0.52, 0.92, 1.15];
    const freqs = [550, 420, 780, 1150];
    clicks.forEach((t, idx) => {
      const now = this.ctx.currentTime + t;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freqs[idx], now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.045);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.055);
    });
  }

  playDoorOpen() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.linearRampToValueAtTime(140, now + 0.22);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  playDoorBreach() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.26);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.9, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.3);

    const crack = this._noiseSource();
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1200, now);
    const cg = this.ctx.createGain();
    cg.gain.setValueAtTime(0.75, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    crack.connect(lp);
    lp.connect(cg);
    cg.connect(this.master);
    crack.start(now);
    crack.stop(now + 0.34);
  }

  playFlashbang(distance = 5) {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const atten = Math.max(0.25, 1.0 / (1.0 + distance * 0.08));

    // Heavy concussion blast
    const bang = this._noiseSource();
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2800, now);
    const bg = this.ctx.createGain();
    bg.gain.setValueAtTime(1.1 * atten, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    bang.connect(lp);
    lp.connect(bg);
    bg.connect(this.master);
    bang.start(now);
    bang.stop(now + 0.95);

    // Sub-bass shock
    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(95, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.45);
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.9 * atten, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    sub.connect(sg);
    sg.connect(this.master);
    sub.start(now);
    sub.stop(now + 0.52);

    // Tinnitus ring if close
    if (distance < 8.5) {
      const ring = this.ctx.createOscillator();
      ring.type = 'sine';
      ring.frequency.setValueAtTime(4200, now);
      const rg = this.ctx.createGain();
      rg.gain.setValueAtTime(0.11 * atten, now + 0.05);
      rg.gain.exponentialRampToValueAtTime(0.0005, now + 2.8);
      ring.connect(rg);
      rg.connect(this.master);
      ring.start(now);
      ring.stop(now + 2.85);
    }
  }

  playFootstep(sprint = false) {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const src = this._noiseSource();
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(sprint ? 420 : 300, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(sprint ? 0.14 : 0.075, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + 0.1);
  }

  playHit(isPlayerDamage = false) {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = isPlayerDamage ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(isPlayerDamage ? 160 : 310, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.09);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(isPlayerDamage ? 0.45 : 0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playRadioChirp() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const tones = [1220, 1580];
    tones.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.045);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.09, now + idx * 0.045);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.04);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.045);
    });
  }

  speak(phrase, pitch = 0.92, rate = 1.15) {
    try {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(phrase);
        u.pitch = pitch;
        u.rate = rate;
        u.volume = 0.85;
        window.speechSynthesis.speak(u);
      }
    } catch (_) {
      // Ignore if speech synthesis unavailable in WebView
    }
  }
}
