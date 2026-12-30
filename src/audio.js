// Ovozlar ham kodda yaratiladi: motor, shina, shamol, zarba, signal
export class Sound {
  start() {
    if (this.c) return this.c.resume();
    const c = (this.c = new (window.AudioContext || window.webkitAudioContext)());
    this.out = c.createGain();
    this.out.gain.value = this.muted ? 0 : 0.5;
    this.out.connect(c.destination);
    const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate),
      d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.nb = nb;
    this.eg = c.createGain();
    this.eg.gain.value = 0;
    this.lp = c.createBiquadFilter();
    this.lp.type = 'lowpass';
    this.lp.frequency.value = 400;
    this.eg.connect(this.lp).connect(this.out);
    this.os = [
      [0.5, 'sawtooth', 0.42],
      [1, 'sawtooth', 0.34],
      [2, 'triangle', 0.2],
      [0.25, 'square', 0.14],
    ].map(([k, t, g]) => {
      const o = c.createOscillator(),
        q = c.createGain();
      o.type = t;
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
      s.connect(b).connect(g).connect(this.out);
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
      f = (v.rpm / 60) * 2;
    for (const [o, k] of this.os) o.frequency.setTargetAtTime(f * k, t, 0.03);
    this.eg.gain.setTargetAtTime(0.09 + gas * 0.11, t, 0.06);
    this.lp.frequency.setTargetAtTime(260 + v.rpm * 0.16 + gas * 800, t, 0.06);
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
    s.connect(b).connect(g).connect(this.out);
    s.start(0, Math.random());
    s.stop(c.currentTime + 0.4);
  }
  horn(on) {
    if (!this.c) return;
    if (on && !this.h) {
      this.h = this.c.createGain();
      this.h.gain.value = 0.13;
      this.h.connect(this.out);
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
  mute(m) {
    this.muted = m;
    if (this.out) this.out.gain.value = m ? 0 : 0.5;
  }
  pause(p) {
    if (this.c) p ? this.c.suspend() : this.c.resume();
  }
}
