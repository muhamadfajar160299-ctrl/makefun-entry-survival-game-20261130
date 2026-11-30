// Lumen Hollow — every sound is synthesized live with the Web Audio
// API. No audio files exist anywhere in the game.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.fireNodes = null;
    this.droneNodes = null;
    this.crackleTimer = 0;
  }

  // Browsers only allow audio after a user gesture; call from one.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol || 0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noiseBurst(dur, vol, filterFreq) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 1200;
    const gain = this.ctx.createGain();
    gain.gain.value = vol || 0.25;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t);
  }

  pickup() { this.tone(660, 0.09, 'sine', 0.22, 990); }
  chop() { this.noiseBurst(0.08, 0.3, 300); this.tone(140, 0.08, 'triangle', 0.25, 70); }
  gatherDone() { this.tone(520, 0.1, 'sine', 0.2, 780); this.tone(780, 0.12, 'sine', 0.16, 1040); }
  swing() { this.noiseBurst(0.14, 0.18, 2400); }
  wispPop() { this.tone(880, 0.16, 'sine', 0.22, 220); this.noiseBurst(0.1, 0.14, 3200); }
  hurt() { this.tone(180, 0.25, 'sawtooth', 0.22, 60); }
  eat() { this.tone(440, 0.07, 'triangle', 0.2, 660); this.tone(660, 0.08, 'triangle', 0.16, 880); }
  build() { this.chop(); this.tone(220, 0.15, 'triangle', 0.2, 330); }
  feedFire() { this.noiseBurst(0.25, 0.2, 900); }
  dawnChime() {
    this.tone(523, 0.5, 'sine', 0.2);
    this.tone(659, 0.5, 'sine', 0.18);
    this.tone(784, 0.7, 'sine', 0.2);
  }
  winFanfare() {
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.5, 'triangle', 0.2), i * 140);
    });
  }
  loseDrone() { this.tone(110, 1.2, 'sine', 0.25, 55); }

  // A looping low drone while it is night.
  setNightDrone(on) {
    if (!this.ctx) return;
    if (on && !this.droneNodes) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 55;
      gain.gain.value = this.muted ? 0 : 0.05;
      osc.connect(gain);
      gain.connect(this.master);
      osc.start();
      this.droneNodes = { osc, gain };
    } else if (!on && this.droneNodes) {
      this.droneNodes.osc.stop();
      this.droneNodes = null;
    }
  }

  // Fire crackle: schedule random pops while a campfire burns.
  update(dt, fireLit) {
    if (!this.ctx || !fireLit) return;
    this.crackleTimer -= dt;
    if (this.crackleTimer <= 0) {
      this.crackleTimer = 0.08 + Math.random() * 0.25;
      if (!this.muted) this.noiseBurst(0.03 + Math.random() * 0.05, 0.05 + Math.random() * 0.1, 800 + Math.random() * 1600);
    }
  }
}
