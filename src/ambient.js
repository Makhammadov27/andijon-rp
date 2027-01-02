// Shahar ovozi, qadam va pul tovushlari, mashina radiosi. Hammasi kodda yaratiladi, tayyor yozuv yo'q.
import { S, saveSettings } from './settings.js';

const hz = (m) => 440 * 2 ** ((m - 69) / 12),
  near = (d, r) => Math.max(0, 1 - d / r) ** 1.5;

// ---------- radio: chords yarim ton (MIDI), beat soniya, scale kuy tovushlari ----------
const STATIONS = [
  {
    n: 'Sokin kuy',
    beat: 0.42,
    chords: [
      [53, 57, 60, 64],
      [52, 55, 59, 62],
      [50, 53, 57, 60],
      [48, 52, 55, 59],
    ],
    scale: [72, 74, 76, 79, 81, 84],
    lead: 'bell',
    dense: 0.34,
  },
  {
    n: 'Tungi yo‘l',
    beat: 0.35,
    chords: [
      [45, 57, 60, 64],
      [41, 53, 57, 60],
      [48, 55, 60, 64],
      [43, 55, 59, 62],
    ],
    scale: [69, 72, 74, 76, 79],
    lead: 'soft',
    dense: 0.28,
    drum: true,
  },
  {
    n: 'Dutor',
    beat: 0.24,
    chords: [
      [50, 57],
      [50, 57],
      [48, 55],
      [50, 57],
    ],
    scale: [62, 64, 65, 67, 69, 71, 72, 74],
    lead: 'dutor',
    dense: 0.62,
  },
];

class Radio {
  constructor(snd) {
    this.snd = snd;
    this.pl = {};
  }
  // keyingi to'lqin; oxiridan keyin o'chadi. Ekran uchun matn qaytaradi
  next() {
    S.station = (S.station + 1) % (STATIONS.length + 1);
    saveSettings();
    this.i = 0;
    this.at = 0;
    this.motif = null;
    this.cut();
    return S.station ? `Radio: ${STATIONS[S.station - 1].n}` : 'Radio o‘chdi';
  }
  cut() {
    const c = this.snd.c;
    if (this.g && c) {
      this.g.gain.setTargetAtTime(0, c.currentTime, 0.06);
      const g = this.g;
      setTimeout(() => g.disconnect(), 600);
    }
    this.g = null;
  }
  open() {
    const c = this.snd.c,
      g = (this.g = c.createGain()),
      d = c.createDelay(1),
      f = c.createGain(),
      l = c.createBiquadFilter();
    g.gain.value = 0.9;
    // yengil aks-sado
    d.delayTime.value = 0.29;
    f.gain.value = 0.28;
    l.type = 'lowpass';
    l.frequency.value = 1800;
    g.connect(this.snd.bus.radio.gate);
    g.connect(d);
    d.connect(l).connect(f).connect(d);
    f.connect(this.snd.bus.radio.gate);
  }
  note(m, t, len, vol, type = 'sine', attack = 0.02) {
    const c = this.snd.c,
      o = c.createOscillator(),
      g = c.createGain();
    o.type = type;
    o.frequency.value = hz(m);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.setTargetAtTime(0, t + attack + len * 0.35, len * 0.3);
    o.connect(g).connect(this.g);
    o.start(t);
    o.stop(t + attack + len * 2);
  }
  // torli cholg'u tovushi (Karplus-Strong)
  pluck(m, t, vol) {
    const c = this.snd.c;
    if (!this.pl[m]) {
      const sr = c.sampleRate,
        n = Math.floor(sr * 1.3),
        b = c.createBuffer(1, n, sr),
        d = b.getChannelData(0),
        p = Math.round(sr / hz(m));
      let q = 0;
      for (let i = 0; i < p; i++) d[i] = q += (Math.random() * 2 - 1 - q) * 0.55;
      for (let i = p; i < n; i++) d[i] = (d[i - p] + d[i - p + (i > p ? -1 : 0)]) * 0.4975;
      for (let i = 0; i < n; i++) d[i] *= Math.min(1, (n - i) / (sr * 0.2));
      this.pl[m] = b;
    }
    const s = c.createBufferSource(),
      g = c.createGain();
    s.buffer = this.pl[m];
    g.gain.value = vol;
    s.connect(g).connect(this.g);
    s.start(t);
  }
  hiss(t, len, vol, f) {
    const c = this.snd.c,
      s = c.createBufferSource(),
      b = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = this.snd.nb;
    b.type = 'highpass';
    b.frequency.value = f;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    s.connect(b).connect(g).connect(this.g);
    s.start(t, Math.random());
    s.stop(t + len);
  }
  // 16 qadamlik kuy bo'lagi: bir necha marta takrorlanadi, keyin sal o'zgaradi
  compose(q) {
    let k = Math.floor(q.scale.length / 2);
    const one = () => {
      k += Math.floor(Math.random() * 5) - 2;
      k = Math.max(0, Math.min(q.scale.length - 1, k));
      return k;
    };
    if (!this.motif)
      this.motif = Array.from({ length: 16 }, (_, i) =>
        Math.random() < q.dense * (i % 4 ? 0.8 : 1.7) ? one() : -1,
      );
    else
      for (let i = 0; i < 3; i++) {
        const j = Math.floor(Math.random() * 16);
        this.motif[j] = Math.random() < q.dense ? one() : -1;
      }
  }
  step(on) {
    const c = this.snd.c,
      q = STATIONS[S.station - 1];
    if (!q || !on) {
      if (this.g) this.cut();
      return;
    }
    if (!this.g) {
      this.open();
      this.at = 0;
    }
    if (this.at < c.currentTime) this.at = c.currentTime + 0.06;
    while (this.at < c.currentTime + 0.35) {
      const i = (this.i = (this.i || 0) + 1) - 1,
        s = i % 16,
        ch = q.chords[Math.floor(i / 16) % q.chords.length],
        t = this.at;
      if (s === 0 && i % 32 === 0) this.compose(q);
      if (q.lead === 'dutor') {
        // zarb: pastki tor va ikki yuqori zarba
        if (s % 6 === 0) this.pluck(ch[0], t, 0.34);
        if (s % 6 === 0 || s % 6 === 3 || s % 6 === 4) this.pluck(ch[1], t + 0.012, 0.2);
      } else if (s === 0) {
        ch.forEach((m, j) => j && this.note(m, t, q.beat * 11, 0.055, 'triangle', 0.5));
        this.note(ch[0] - (ch[0] > 47 ? 12 : 0), t, q.beat * 9, 0.16, 'sine', 0.05);
      }
      if (q.drum) {
        if (s % 8 === 0) this.note(33, t, 0.12, 0.26, 'sine', 0.004);
        if (s % 8 === 4) this.hiss(t, 0.12, 0.05, 1800);
        if (s % 2 === 0) this.hiss(t, 0.035, 0.018, 7000);
      }
      const k = this.motif[s];
      if (k >= 0) {
        const m = q.scale[k];
        if (q.lead === 'dutor') this.pluck(m, t, 0.3);
        else if (q.lead === 'bell') {
          this.note(m, t, 0.9, 0.09, 'sine', 0.006);
          this.note(m + 12, t, 0.35, 0.018, 'sine', 0.004);
        } else this.note(m, t, 0.8, 0.075, 'triangle', 0.05);
      }
      this.at += q.beat;
    }
  }
}

export class Ambient {
  // h: { map, rp, world, man, dr, v, game, api, traffic }
  constructor(snd, h) {
    Object.assign(this, { snd, h, r: new Radio(snd), T: 0, bird: 2, foot: 0, money: h.game.state.money });
    const spots = (re) => h.rp.businesses.filter((b) => re.test(b.type)).map((b) => b.interaction.p);
    this.crowd = spots(/^(bozor|savdo-markazi|vokzal|avtovokzal)$/);
    this.parks = spots(/^park$/);
    const t = (...f) => {
      this.quiet = 0.5; // shu paytda pul tovushi qo'shilmasin
      snd.tone(...f);
    };
    const EV = {
      low: () => t(300, 240),
      order: () => t(620, 620, 820),
      board: () => t(700),
      drop: () => t(660, 880),
      done: () => t(660, 880, 1100),
      late: () => t(260, 200),
      red: () => t(880, 440),
      radar: () => t(880, 440),
      lost: () => t(300, 220, 160),
      evict: () => t(300, 220, 160),
      quest: () => t(523, 659, 784, 1046),
      daily: () => t(523, 659, 784),
      warn: () => t(740, 740),
      gapir: () => t(360),
      bob: () => t(440, 554, 659),
      kotardi: () => t(330),
      qoydi: () => t(392, 523),
      nuqta: () => t(660, 880),
      topdi: () => t(784, 988, 1175),
      oldi: () => t(700),
      yiqildi: () => t(260, 200),
      ustabitdi: () => t(523, 784),
      bobtamom: () => t(523, 659, 784, 1046),
    };
    h.api.on('game', (e) => EV[e.t]?.());
    addEventListener('click', (e) => e.target.closest?.('button') && this.tick(), true);
    addEventListener(
      'keydown',
      (e) => {
        if (e.repeat) return;
        const open = document.querySelector('#hud:not([hidden]) :is(#phone, #panel):not([hidden])');
        if (/^(KeyP|KeyE)$/.test(e.code) || (open && /^(Digit|Numpad)\d$/.test(e.code))) this.tick();
      },
      true,
    );
  }
  radio() {
    return this.r.next();
  }
  loop(type, f, Q = 0.7, out = this.snd.bus.city.gate, pan = 0) {
    const c = this.snd.c,
      s = c.createBufferSource(),
      b = c.createBiquadFilter(),
      g = c.createGain(),
      p = c.createStereoPanner();
    s.buffer = this.snd.nb;
    s.loop = true;
    s.playbackRate.value = 0.9 + Math.random() * 0.2;
    b.type = type;
    b.frequency.value = f;
    b.Q.value = Q;
    g.gain.value = 0;
    p.pan.value = pan;
    s.connect(b).connect(g).connect(p).connect(out);
    s.start(0, Math.random());
    return g;
  }
  build() {
    const c = this.snd.c,
      city = this.snd.bus.city.gate;
    this.hum = this.loop('lowpass', 210);
    this.air = this.loop('lowpass', 520);
    this.pass = this.loop('lowpass', 640, 0.5); // yondan o'tayotgan mashinalar
    this.motor = this.loop('lowpass', 150, 0.8); // avtobus ichida
    this.rain = this.loop('bandpass', 2600, 0.35);
    this.water = this.loop('bandpass', 1700, 0.5);
    // odamlar g'ala-g'ovuri: nutq chastotasidagi bir nechta tasodifiy to'lqin
    this.talk = [320, 520, 760, 1150, 1700].map((f, i) => this.loop('bandpass', f, 5, city, (i - 2) * 0.3));
    // chigirtka: tez titragan baland tovush
    this.night = [
      [4150, 27, 1.7, -0.5],
      [4620, 31, 1.25, 0.5],
    ].map(([f, a, b, pan]) => {
      const o = c.createOscillator(),
        m1 = c.createGain(),
        m2 = c.createGain(),
        g = c.createGain(),
        p = c.createStereoPanner();
      o.frequency.value = f;
      m1.gain.value = m2.gain.value = 0.5;
      for (const [q, w, to] of [
        [a, 'sine', m1],
        [b, 'triangle', m2],
      ]) {
        const l = c.createOscillator(),
          d = c.createGain();
        l.type = w;
        l.frequency.value = q;
        d.gain.value = 0.5;
        l.connect(d).connect(to.gain);
        l.start();
      }
      g.gain.value = 0;
      p.pan.value = pan;
      o.connect(m1).connect(m2).connect(g).connect(p).connect(city);
      o.start();
      return g;
    });
  }
  tick() {
    if (!this.snd.c) return;
    this.puff(2600, 0.03, 0.09, 'bandpass', this.snd.bus.fx.gate, 3);
  }
  puff(f, len, vol, type, out, Q = 1) {
    const c = this.snd.c,
      t = c.currentTime,
      s = c.createBufferSource(),
      b = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = this.snd.nb;
    b.type = type;
    b.frequency.value = f;
    b.Q.value = Q;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    s.connect(b).connect(g).connect(out);
    s.start(t, Math.random() * 1.5);
    s.stop(t + len);
  }
  // yumshoq, sekin so'nadigan nota
  nota(f, len, vol) {
    const c = this.snd.c,
      t = c.currentTime,
      o = c.createOscillator(),
      g = c.createGain();
    o.type = 'triangle';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0004, t + len);
    o.connect(g).connect(this.snd.bus.fx.gate);
    o.start(t);
    o.stop(t + len);
  }
  chirp(vol) {
    const c = this.snd.c,
      p = c.createStereoPanner(),
      f0 = 2500 + Math.random() * 1900,
      n = 2 + Math.floor(Math.random() * 5),
      gap = 0.09 + Math.random() * 0.09,
      up = Math.random() < 0.5 ? 1.22 : 0.82;
    p.pan.value = Math.random() * 1.6 - 0.8;
    p.connect(this.snd.bus.city.gate);
    for (let i = 0; i < n; i++) {
      const o = c.createOscillator(),
        g = c.createGain(),
        t = c.currentTime + i * gap,
        f = f0 * (1 + (Math.random() - 0.5) * 0.08);
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * up, t + gap * 0.6);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0004, t + gap * 0.75);
      o.connect(g).connect(p);
      o.start(t);
      o.stop(t + gap);
    }
    setTimeout(() => p.disconnect(), 2000);
  }
  // play: o'yin ketyapti; menyuda jim turadi
  step(dt, play, act) {
    const { snd, h } = this;
    if (!snd.c || snd.c.state !== 'running') return;
    this.r.step(play && act === 'drive');
    if (!play) return;
    if (!this.hum) this.build();
    const m = act === 'drive' ? h.v : act === 'drone' ? h.dr : h.man,
      day = h.world.time === 'day' ? 1 : h.world.time === 'dusk' ? 0.55 : 0;

    // pul
    const q = h.game.state.money;
    this.quiet = Math.max(0, (this.quiet || 0) - dt);
    if (h.game.g.quyish?.band) this.quiet = 0.5; // litr sari yechilgan pul jiringlamasin
    if (Math.abs(q - this.money) >= 1 && !this.quiet)
      q > this.money ? snd.tone(880, 1320) : snd.tone(660, 550);
    this.money = q;

    // qadam: oyoq har yerga tekkanda
    if (act === 'walk') {
      const k = Math.floor(h.man.ph / Math.PI),
        run = h.man.fwd > 4;
      if (k !== this.foot && !h.man.air && h.man.fwd > 0.6)
        this.puff(run ? 420 : 330, run ? 0.09 : 0.075, run ? 0.34 : 0.2, 'lowpass', snd.bus.fx.gate, 0.8);
      if (this.fly && !h.man.air) this.puff(240, 0.14, 0.5, 'lowpass', snd.bus.fx.gate);
      this.foot = k;
      this.fly = h.man.air;
    }

    // servis: bolg'a va gayka kaliti zarbasi, past ovozda
    const usta = h.world.room?.usta?.ovoz || {},
      nasos =
        h.game.g.quyish?.faza === 'oqim' && act !== 'drone' && near(Math.hypot(h.v.x - m.x, h.v.z - m.z), 30);
    if (usta.zarb && (this.zarb = (this.zarb || 0) - dt) <= 0) {
      const b = usta.zarb === 'bolga';
      this.puff(b ? 1250 : 2100, b ? 0.11 : 0.05, b ? 0.16 : 0.1, 'bandpass', snd.bus.fx.gate, b ? 5 : 3);
      this.zarb = b ? 0.7 : 0.14 + (Math.random() < 0.12 ? 0.9 : 0);
    }
    // kino va teatr: sekin kuy va qarsak
    if (usta.musiqa && (this.kuy = (this.kuy || 0) - dt) <= 0) {
      const n = (this.kuyN = (this.kuyN || 0) + 1),
        L = [0, 2, 4, 7, 9, 7, 4, 2, 4, 0, -3, 0];
      this.nota(262 * 2 ** (L[n % 12] / 12), 1.6, 0.05);
      if (n % 4 === 0) this.nota(131 * 2 ** (L[(n * 5) % 12] / 12), 2.6, 0.045);
      this.kuy = n % 4 === 3 ? 0.95 : 0.48;
    }
    if (usta.qarsak && (this.qars = (this.qars || 0) - dt) <= 0) {
      this.puff(
        1300 + Math.random() * 900,
        0.05,
        0.05 + Math.random() * 0.05,
        'bandpass',
        snd.bus.fx.gate,
        2,
      );
      this.qars = 0.02 + Math.random() * 0.06;
    }
    // atrof: sekundiga 5 marta yetadi
    if ((this.T -= dt) > 0) return;
    this.T = 0.2;
    const t = snd.c.currentTime,
      set = (g, v, s = 0.5) => g.gain.setTargetAtTime(v, t, s),
      high = Math.min(1, Math.max(0, (m.y - 12) / 70)), // dron balandligi
      low = (1 - high * 0.85) * (h.world.room ? 0.3 : 1), // xona ichida ko'cha bo'g'iq eshitiladi
      road = h.map.nearestRoad(m.x, m.z, 90, 2),
      R = road ? near(Math.max(0, road.d), 90) : 0,
      D = (L) => L.reduce((b, p) => Math.min(b, Math.hypot(p[0] - m.x, p[1] - m.z)), 1e9);
    set(this.hum, (0.1 + 0.2 * R) * (day ? 1 : 0.45) * low);
    set(this.air, 0.018 + high * 0.13);
    set(
      this.water,
      usta.suv ? 0.13 : 0.16 * near(Math.min(...h.rp.fountains.map((f) => D([f]) - f[2])), 45) * low,
    );
    const C = near(D(this.crowd), 130) * (day ? 1 : 0.15) * low;
    for (const g of this.talk) set(g, C * (0.1 + Math.random() ** 2 * 0.62), 0.07);
    for (const g of this.night) set(g, day ? 0 : 0.016 * low, 1.5);
    this.bird -= 0.2;
    let P = 0;
    let bus = 0;
    for (const c of h.traffic?.cars || []) {
      if (c.keep && act === 'bus') {
        bus = 0.1 + Math.min(1, c.v / 12) * 0.16;
        continue;
      }
      P += near(Math.hypot(c.x - m.x, c.z - m.z, c.y - m.y), 38) * Math.min(1, Math.abs(c.v) / 12);
    }
    set(this.motor, Math.max(bus, usta.motor ? 0.14 : 0, nasos ? 0.05 * nasos : 0), 0.4);
    set(this.pass, Math.min(0.16, P * 0.11) * low, 0.25);
    set(this.rain, 0.09 * (h.world.rain || 0) * low);
    if (this.bird <= 0 && day && !(h.world.rain > 0.3)) {
      const P = near(D(this.parks), 220);
      this.chirp((0.02 + 0.035 * P + Math.random() * 0.02) * low);
      this.bird = (1.2 + Math.random() * 6) * (1 - P * 0.6) * (day < 1 ? 1.8 : 1);
    }
  }
}
