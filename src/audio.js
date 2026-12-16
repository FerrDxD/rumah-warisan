/**
 * Semua suara dibuat langsung dengan Web Audio API.
 * Tidak ada file audio eksternal, jadi game tidak bergantung pada aset yang hilang.
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.ambienceGain = null;
    this.noiseBuffer = null;
    this.brownBuffer = null;
    this.ready = false;
    this.muted = false;
    this.radio = null;
    this.ambienceNodes = [];
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.85;
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 5;
      comp.attack.value = 0.003;
      comp.release.value = 0.25;
      this.master.connect(comp);
      comp.connect(this.ctx.destination);
      this.noiseBuffer = this._makeNoise(2.5, false);
      this.brownBuffer = this._makeNoise(4.0, true);
      this.ready = true;
    } catch (err) {
      console.warn('Audio tidak tersedia:', err);
      this.ready = false;
    }
  }

  _makeNoise(seconds, brown) {
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (brown) {
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      } else {
        data[i] = white;
      }
    }
    return buffer;
  }

  _now() {
    return this.ctx.currentTime;
  }

  _ok() {
    if (!this.ready || !this.ctx || !this.master) return false;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return true;
  }

  _noiseSource(brown = false) {
    const src = this.ctx.createBufferSource();
    src.buffer = brown ? this.brownBuffer : this.noiseBuffer;
    src.loop = true;
    return src;
  }

  _env(param, t0, attack, peak, decay, sustain = 0.0001) {
    param.cancelScheduledValues(t0);
    param.setValueAtTime(0.0001, t0);
    param.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + attack);
    param.exponentialRampToValueAtTime(Math.max(0.0001, sustain), t0 + attack + decay);
  }

  _tone({ type = 'sine', f0, f1 = null, dur = 0.2, gain = 0.08, attack = 0.008, delay = 0, filter = null, dest = null }) {
    if (!this._ok()) return;
    const t0 = this._now() + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t0);
    if (f1 !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
    }
    const g = this.ctx.createGain();
    this._env(g.gain, t0, attack, gain, dur);
    let node = osc;
    if (filter) {
      const f = this.ctx.createBiquadFilter();
      f.type = filter.type || 'lowpass';
      f.frequency.setValueAtTime(filter.freq || 800, t0);
      if (filter.freqEnd) f.frequency.exponentialRampToValueAtTime(filter.freqEnd, t0 + dur);
      f.Q.value = filter.q || 0.8;
      node.connect(f);
      node = f;
    }
    node.connect(g);
    g.connect(dest || this.master);
    osc.start(t0);
    osc.stop(t0 + dur + attack + 0.05);
  }

  /* ------------------------------------------------------------------ */
  /*  Ambience                                                           */
  /* ------------------------------------------------------------------ */

  startAmbience() {
    if (!this._ok() || this.ambienceGain) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    this.ambienceGain = ctx.createGain();
    this.ambienceGain.gain.setValueAtTime(0.0001, t);
    this.ambienceGain.gain.exponentialRampToValueAtTime(0.7, t + 2.5);
    this.ambienceGain.connect(this.master);

    // Dengung rendah (drone)
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 170;
    droneFilter.Q.value = 0.8;
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.075;
    droneFilter.connect(droneGain);
    droneGain.connect(this.ambienceGain);
    [
      [43.65, 'sawtooth', 0.5],
      [55.0, 'sawtooth', 0.35],
      [32.7, 'sine', 0.9],
    ].forEach(([freq, type, amp]) => {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = amp;
      osc.connect(g);
      g.connect(droneFilter);
      osc.start(t);
      this.ambienceNodes.push(osc);
    });
    const droneLfo = ctx.createOscillator();
    droneLfo.frequency.value = 0.055;
    const droneLfoGain = ctx.createGain();
    droneLfoGain.gain.value = 0.028;
    droneLfo.connect(droneLfoGain);
    droneLfoGain.connect(droneGain.gain);
    droneLfo.start(t);
    this.ambienceNodes.push(droneLfo);

    // Hujan di luar
    const rain = this._noiseSource(false);
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1450;
    rainFilter.Q.value = 0.45;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.052;
    rain.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(this.ambienceGain);
    rain.start(t);
    this.ambienceNodes.push(rain);

    // Angin
    const wind = this._noiseSource(true);
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 320;
    windFilter.Q.value = 0.7;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.07;
    wind.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.ambienceGain);
    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.085;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 0.04;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windGain.gain);
    windLfo.start(t);
    wind.start(t);
    this.ambienceNodes.push(wind, windLfo);

    // Gemuruh jauh
    const rumble = this._noiseSource(true);
    const rumbleFilter = ctx.createBiquadFilter();
    rumbleFilter.type = 'lowpass';
    rumbleFilter.frequency.value = 85;
    const rumbleGain = ctx.createGain();
    rumbleGain.gain.value = 0.09;
    rumble.connect(rumbleFilter);
    rumbleFilter.connect(rumbleGain);
    rumbleGain.connect(this.ambienceGain);
    rumble.start(t);
    this.ambienceNodes.push(rumble);
  }

  setPaused(paused) {
    if (!this._ok() || !this.ambienceGain) return;
    const t = this._now();
    this.ambienceGain.gain.cancelScheduledValues(t);
    this.ambienceGain.gain.setTargetAtTime(paused ? 0.24 : 0.7, t, 0.25);
  }

  setMuted(muted) {
    this.muted = muted;
    if (!this.ready) return;
    const t = this._now();
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(muted ? 0.0001 : 0.85, t, 0.08);
  }

  relaxAmbience() {
    if (!this._ok() || !this.ambienceGain) return;
    const t = this._now();
    this.ambienceGain.gain.cancelScheduledValues(t);
    this.ambienceGain.gain.setTargetAtTime(0.3, t, 1.2);
  }

  /* ------------------------------------------------------------------ */
  /*  Efek permainan                                                     */
  /* ------------------------------------------------------------------ */

  playFootstep() {
    if (!this._ok()) return;
    const t = this._now();
    const src = this._noiseSource(true);
    src.playbackRate.value = 0.9 + Math.random() * 0.3;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 260 + Math.random() * 80;
    const g = this.ctx.createGain();
    this._env(g.gain, t, 0.006, 0.22, 0.13);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + 0.25);
    this._tone({ type: 'sine', f0: 68, f1: 40, dur: 0.1, gain: 0.1 });
  }

  playPickup() {
    this._tone({ type: 'sine', f0: 620, f1: 940, dur: 0.14, gain: 0.075 });
    this._tone({ type: 'triangle', f0: 930, f1: 1240, dur: 0.2, gain: 0.05, delay: 0.09 });
  }

  playUi() {
    this._tone({ type: 'triangle', f0: 300, f1: 240, dur: 0.06, gain: 0.045 });
  }

  playCreak(delay = 0) {
    if (!this._ok()) return;
    const t = this._now() + delay;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(48, t);
    osc.frequency.linearRampToValueAtTime(88, t + 0.35);
    osc.frequency.linearRampToValueAtTime(58, t + 0.95);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 420;
    f.Q.value = 3.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.085, t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);
    osc.connect(f);
    f.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 1.1);
  }

  playRattle() {
    if (!this._ok()) return;
    const t = this._now();
    const src = this._noiseSource(false);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1100;
    f.Q.value = 2.5;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    for (let i = 0; i < 4; i++) {
      g.gain.exponentialRampToValueAtTime(0.12, t + i * 0.07 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.07 + 0.055);
    }
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + 0.4);
  }

  playUnlock() {
    if (!this._ok()) return;
    const t = this._now();
    const src = this._noiseSource(false);
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 1800;
    const g = this.ctx.createGain();
    this._env(g.gain, t, 0.004, 0.16, 0.07);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + 0.15);
    this._tone({ type: 'triangle', f0: 190, f1: 95, dur: 0.13, gain: 0.12, delay: 0.05 });
    this.playCreak(0.16);
  }

  playBeep(freq = 560, dur = 0.08, gain = 0.07, type = 'square') {
    this._tone({ type, f0: freq, dur, gain, attack: 0.004 });
  }

  playError() {
    this._tone({ type: 'square', f0: 210, f1: 170, dur: 0.16, gain: 0.06 });
    this._tone({ type: 'square', f0: 160, f1: 120, dur: 0.22, gain: 0.06, delay: 0.17 });
    this.playWhisper(1.4, 0.7);
  }

  playSuccess() {
    [392, 523.25, 659.25, 783.99].forEach((f, i) => {
      this._tone({ type: 'triangle', f0: f, dur: 0.28, gain: 0.075, delay: i * 0.1 });
      this._tone({ type: 'sine', f0: f * 2, dur: 0.22, gain: 0.025, delay: i * 0.1 });
    });
  }

  playClank() {
    if (!this._ok()) return;
    const t = this._now();
    const src = this._noiseSource(false);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 260;
    f.Q.value = 1.2;
    const g = this.ctx.createGain();
    this._env(g.gain, t, 0.004, 0.4, 0.5);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + 0.8);
    this._tone({ type: 'triangle', f0: 150, f1: 60, dur: 0.45, gain: 0.28 });
    this._tone({ type: 'square', f0: 420, f1: 180, dur: 0.18, gain: 0.055 });
  }

  playDoorCreak() {
    if (!this._ok()) return;
    const t = this._now();
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(42, t);
    osc.frequency.linearRampToValueAtTime(66, t + 0.6);
    osc.frequency.linearRampToValueAtTime(38, t + 1.7);
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 5.2;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 8;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 390;
    f.Q.value = 4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.2, t + 0.3);
    g.gain.exponentialRampToValueAtTime(0.09, t + 1.1);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.85);
    osc.connect(f);
    f.connect(g);
    g.connect(this.master);
    osc.start(t);
    lfo.start(t);
    osc.stop(t + 1.95);
    lfo.stop(t + 1.95);
  }

  playStinger(intensity = 1) {
    if (!this._ok()) return;
    const ctx = this.ctx;
    const t = this._now();
    const k = Math.max(0.2, Math.min(1.5, intensity));

    // ledakan noise
    const src = this._noiseSource(false);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 700;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.exponentialRampToValueAtTime(0.42 * k, t + 0.015);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);
    src.connect(hp);
    hp.connect(ng);
    ng.connect(this.master);
    src.start(t);
    src.stop(t + 1.1);

    // teriakan frekuensi tinggi dengan vibrato
    const scream = ctx.createOscillator();
    scream.type = 'sawtooth';
    scream.frequency.setValueAtTime(1350, t);
    scream.frequency.exponentialRampToValueAtTime(520, t + 0.9);
    const vib = ctx.createOscillator();
    vib.frequency.value = 27;
    const vibGain = ctx.createGain();
    vibGain.gain.value = 65;
    vib.connect(vibGain);
    vibGain.connect(scream.frequency);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1400;
    bp.Q.value = 1.4;
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, t);
    sg.gain.exponentialRampToValueAtTime(0.19 * k, t + 0.035);
    sg.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);
    scream.connect(bp);
    bp.connect(sg);
    sg.connect(this.master);
    scream.start(t);
    vib.start(t);
    scream.stop(t + 1.15);
    vib.stop(t + 1.15);

    // dentuman rendah
    this._tone({ type: 'sine', f0: 82, f1: 30, dur: 0.95, gain: 0.55 * k, attack: 0.01 });
    // kluster dissonan
    [233.1, 246.9, 311.1].forEach((f, i) => {
      this._tone({
        type: 'sawtooth',
        f0: f,
        f1: f * 0.94,
        dur: 0.85,
        gain: 0.05 * k,
        delay: i * 0.01,
        filter: { type: 'lowpass', freq: 1100, q: 0.7 },
      });
    });
  }

  playWhisper(duration = 1.8, volume = 1) {
    if (!this._ok()) return;
    const ctx = this.ctx;
    const t = this._now();
    const src = this._noiseSource(false);
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1500 + Math.random() * 500;
    f.Q.value = 7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    const steps = 16;
    for (let i = 1; i <= steps; i++) {
      const p = i / steps;
      const v = 0.05 * volume * (0.35 + Math.random() * 0.9) * Math.sin(Math.PI * p);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + (duration * i) / steps);
    }
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration + 0.15);
    src.connect(f);
    f.connect(g);
    let out = g;
    if (ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner();
      pan.pan.value = Math.random() * 1.4 - 0.7;
      g.connect(pan);
      out = pan;
    }
    out.connect(this.master);
    src.start(t);
    src.stop(t + duration + 0.3);
  }

  playThunder(delay = 0, strength = 1) {
    if (!this._ok()) return;
    const ctx = this.ctx;
    const t = this._now() + delay;
    const src = this._noiseSource(true);
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(240, t);
    f.frequency.exponentialRampToValueAtTime(70, t + 2.8);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5 * strength, t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.16 * strength, t + 0.9);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + 3.5);
    this._tone({ type: 'sine', f0: 44, f1: 26, dur: 2.2, gain: 0.3 * strength, attack: 0.2, delay });
  }

  playClockTick() {
    if (!this._ok()) return;
    this._tone({ type: 'square', f0: 1250, dur: 0.018, gain: 0.014, attack: 0.002 });
    this._tone({ type: 'square', f0: 890, dur: 0.03, gain: 0.01, attack: 0.002, delay: 0.02 });
  }

  playHeartbeat(times = 4) {
    if (!this._ok()) return;
    const ctx = this.ctx;
    const t0 = this._now() + 0.02;
    for (let i = 0; i < times; i++) {
      const t = t0 + i * 0.72;
      this._thump(t, 0.34, 52);
      this._thump(t + 0.19, 0.22, 46);
    }
  }

  _thump(t, peak, freq) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(32, t + 0.16);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.25);
  }

  setRadio(on) {
    if (!this._ok()) return;
    const ctx = this.ctx;
    const t = this._now();
    if (on && !this.radio) {
      const src = this._noiseSource(false);
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 1900;
      f.Q.value = 0.6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.075, t + 0.25);
      src.connect(f);
      f.connect(g);
      g.connect(this.master);
      src.start(t);
      this.radio = { src, gain: g };
      const crackle = ctx.createOscillator();
      crackle.type = 'square';
      crackle.frequency.value = 7;
      const cg = ctx.createGain();
      cg.gain.value = 0.02;
      crackle.connect(cg);
      cg.connect(g.gain);
      crackle.start(t);
      this.radio.crackle = crackle;
    } else if (!on && this.radio) {
      const { src, gain, crackle } = this.radio;
      this.radio = null;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      try {
        src.stop(t + 0.3);
        crackle.stop(t + 0.3);
      } catch (e) {
        /* sudah berhenti */
      }
    }
  }

  playHonk() {
    this._tone({ type: 'square', f0: 300, dur: 0.4, gain: 0.035, filter: { type: 'lowpass', freq: 900, q: 0.6 } });
    this._tone({ type: 'sawtooth', f0: 228, dur: 0.45, gain: 0.035, filter: { type: 'lowpass', freq: 700, q: 0.6 } });
  }

  playWin() {
    if (!this._ok()) return;
    this.setRadio(false);
    this.relaxAmbience();
    const notes = [293.66, 369.99, 440.0, 587.33, 739.99];
    notes.forEach((f, i) => {
      this._tone({
        type: 'triangle',
        f0: f,
        dur: 1.1,
        gain: 0.06,
        attack: 0.06,
        delay: 0.15 + i * 0.22,
        filter: { type: 'lowpass', freq: 1600, q: 0.5 },
      });
      this._tone({ type: 'sine', f0: f / 2, dur: 1.3, gain: 0.04, attack: 0.08, delay: 0.15 + i * 0.22 });
    });
  }
}
