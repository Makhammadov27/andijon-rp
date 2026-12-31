// Ovozlar ham kodda yaratiladi: motor, shina, shamol, zarba, signal. Shahar ovozi va radio: ambient.js
import { S } from './settings.js';

// surgich qiymati -> kuchi; boshlang'ich qiymatda natija k0 ga teng
const level = (v, v0, k0 = 1) => (v / v0) ** 2 * k0;

export class Sound {
  start() {
    if (this.c) return this.c.resume();
    const c = (this.c = new (window.AudioContext || window.webkitAudioContext)());
    this.out = c.createGain();
    this.out.gain.value = 0;
    // yo'llar: har birining o'z balandligi (vol) va sahnaga qarab ochilishi (gate) bor
    this.bus = {};
    for (const k of ['engine', 'city', 'radio', 'fx']) {
      const gate = c.createGain(),
        vol = c.createGain();
      gate.gain.value = k === 'fx' ? 1 : 0;
      gate.connect(vol).connect(this.out);
      this.bus[k] = { gate, vol };
    }
    // bir nechta ovoz ustma-ust tushganda xirillamasin
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -9;
    lim.ratio.value = 8;
    this.out.connect(lim).connect(c.destination);
    this.volume();
    this.scene(...(this.at || [false, 'walk']));
    document.addEventListener('visibilitychange', () => (document.hidden ? c.suspend() : c.resume()));
    // geympad bilan boshlanganda brauzer ovozga birinchi bosishdan keyin ruxsat beradi
    for (const t of ['pointerdown', 'keydown'])
      addEventListener(t, () => c.state === 'suspended' && !document.hidden && c.resume());
    const car = this.bus.engine.gate;
    const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate),
      d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.nb = nb;
    this.eg = c.createGain();
    this.eg.gain.value = 0;
    this.lp = c.createBiquadFilter();
    this.lp.type = 'lowpass';
    this.lp.frequency.value = 400;
    this.eg.connect(this.lp).connect(car);
    // motor: yumshoq garmonikalar, sal farqli ikki ovoz va past g'o'ng'illash
    const warm = c.createPeriodicWave(
      new Float32Array(7),
      new Float32Array([0, 1, 0.5, 0.26, 0.12, 0.05, 0.02]),
    );
    this.os = [
      [1, 0.42],
      [1.006, 0.3],
      [0.5, 0.3],
    ].map(([k, g]) => {
      const o = c.createOscillator(),
        q = c.createGain();
      o.setPeriodicWave(warm);
      q.gain.value = g;
      o.connect(q).connect(this.eg);
      o.start();
      return [o, k];
    });
    const noise = (type, f, Q) => {
      const s = c.createBufferSource();
      s.buffer = nb;
      s.loop = true;
      const b = c.createBiquadFilter();
      b.type = type;
      b.frequency.value = f;
      b.Q.value = Q;
      const g = c.createGain();
      g.gain.value = 0;
      s.connect(b).connect(g).connect(car);
      s.start();
      return [g, b];
    };
    [this.sk] = noise('bandpass', 1050, 5);
    [this.wd, this.wf] = noise('lowpass', 380, 0.6);
  }
  update(v) {
    if (!this.c) return;
    const t = this.c.currentTime,
      gas = Math.max(v.in.gas, v.rev ? v.in.brake : 0),
      // aylanish oshganda ovoz chiyillamasin: balandligi sekinroq ko'tariladi
      f = 50 + (v.rpm - 850) * 0.021;
    for (const [o, k] of this.os) o.frequency.setTargetAtTime(f * k, t, 0.09);
    this.eg.gain.setTargetAtTime(0.05 + gas * 0.035, t, 0.14);
    this.lp.frequency.setTargetAtTime(260 + v.rpm * 0.05 + gas * 120, t, 0.14);
    const s = Math.abs(v.fwd);
    this.sk.gain.setTargetAtTime(v.slip * 0.3, t, 0.05);
    this.wd.gain.setTargetAtTime(Math.min(0.4, s * s * 0.00025 + s * 0.004), t, 0.1);
    this.wf.frequency.setTargetAtTime(250 + s * 18, t, 0.1);
  }
  hit(p) {
    if (!this.c || p < 1) return;
    const c = this.c,
      s = c.createBufferSource(),
      g = c.createGain(),
      b = c.createBiquadFilter();
    s.buffer = this.nb;
    b.type = 'lowpass';
    b.frequency.value = 500 + p * 90;
    g.gain.setValueAtTime(Math.min(0.9, p * 0.09), c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.35);
    s.connect(b).connect(g).connect(this.bus.engine.gate);
    s.start(0, Math.random());
    s.stop(c.currentTime + 0.4);
  }
  horn(on) {
    if (!this.c) return;
    if (on && !this.h) {
      this.h = this.c.createGain();
      this.h.gain.value = 0.13;
      this.h.connect(this.bus.engine.gate);
      this.ho = [415, 523].map((f) => {
        const o = this.c.createOscillator();
        o.type = 'square';
        o.frequency.value = f;
        o.connect(this.h);
        o.start();
        return o;
      });
    } else if (!on && this.h) {
      this.ho.forEach((o) => o.stop());
      this.h.disconnect();
      this.h = null;
    }
  }
  // burilish chirog'i relesi: mayin chiqillash
  tick(hi) {
    if (!this.c) return;
    const c = this.c,
      t = c.currentTime,
      o = c.createOscillator(),
      g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(hi ? 1250 : 950, t);
    o.frequency.exponentialRampToValueAtTime(hi ? 700 : 520, t + 0.03);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    o.connect(g).connect(this.bus.engine.gate);
    o.start(t);
    o.stop(t + 0.06);
  }
  mute(m) {
    this.muted = m;
    this.volume();
  }
  // sozlamadagi balandliklar
  volume() {
    if (!this.c) return;
    const t = this.c.currentTime,
      set = (g, v) => g.gain.setTargetAtTime(v, t, 0.03);
    set(this.out, this.muted ? 0 : level(S.all, 80, 0.5));
    const low = this.low ? 0.35 : 1; // diktor gapirayotganda radio pasayadi
    set(this.bus.engine.vol, level(S.engine, 70) * (this.low ? 0.7 : 1));
    set(this.bus.city.vol, level(S.city, 70));
    set(this.bus.radio.vol, level(S.radio, 60) * low);
  }
  duck(on) {
    this.low = on;
    this.volume();
  }
  // play: o'yin ketyaptimi, act: walk, drive, drone
  scene(play, act) {
    this.at = [play, act];
    if (!this.c) return;
    const t = this.c.currentTime,
      set = (k, v) => this.bus[k].gate.gain.setTargetAtTime(v, t, 0.12),
      drive = play && act === 'drive';
    set('engine', drive ? 1 : 0);
    set('radio', drive ? 1 : 0);
    set('city', play ? (drive ? 0.45 : 1) : 0);
  }
  // qisqa tovushlar: notalar ketma-ket
  tone(...f) {
    if (!this.c) return;
    const c = this.c;
    f.forEach((q, i) => {
      const o = c.createOscillator(),
        g = c.createGain(),
        t = c.currentTime + i * 0.09;
      o.type = 'triangle';
      o.frequency.value = q;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.2, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      o.connect(g).connect(this.bus.fx.gate);
      o.start(t);
      o.stop(t + 0.3);
    });
  }
}
