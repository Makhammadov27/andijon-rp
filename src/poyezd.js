// Poyezd: shaharni kesib o'tadigan temiryo'l, jadval, kesishmalar va to'qnashuv. Chizilishi va ovozi: src/poyezd-view.js

// xaritadagi (d.rails) bitta uzluksiz yo'l: shimoldan vokzal yonidan o'tib janubi-g'arbga
const LINE = [31, 29, 63, 58, 56],
  OUT = 420, // xarita chetidan tashqarida shuncha yuradi, tuman ichida paydo bo'ladi
  HALF = 1.5, // vagon enining yarmi
  ARM = 5.2, // kesishma markazidan shlagbaumgacha
  WARN = 16, // poyezddan shuncha soniya oldin yopiladi
  CELL = 20;
export const KINDS = {
  lokomotiv: { L: 17, b: 4.6 }, // b: aravachalar markazdan qancha uzoqda
  vagon: { L: 20, b: 6.8 },
  vagon_yuk: { L: 14, b: 4.4 },
};
const TYPES = [
  { k: 'vagon', n: [4, 6], v: 15, halt: 25 }, // yo'lovchi poyezdi vokzalda to'xtaydi
  { k: 'vagon_yuk', n: [7, 11], v: 11, halt: 0 },
];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Track {
  constructor(d) {
    const P = [];
    for (const i of LINE) {
      const p = d.rails[i];
      for (let k = P.length ? 2 : 0; k < p.length; k += 2) P.push([p[k], p[k + 1]]);
    }
    // har metrda bitta nuqta
    const X = [],
      Z = [];
    let left = 0;
    for (let i = 1; i < P.length; i++) {
      const [ax, az] = P[i - 1],
        dx = P[i][0] - ax,
        dz = P[i][1] - az,
        l = Math.hypot(dx, dz);
      let t = left;
      for (; t < l; t++) {
        X.push(ax + (dx * t) / l);
        Z.push(az + (dz * t) / l);
      }
      left = t - l;
    }
    const [x0, z0, x1, z1] = d.bounds,
      inMap = (_, i) => X[i] > x0 && X[i] < x1 && Z[i] > z0 && Z[i] < z1,
      a = X.findIndex(inMap),
      b = X.findLastIndex(inMap);
    // boshida xaritadagi rels qisqa: qolgani to'g'ri davom etadi
    const px = X[0] - X[8],
      pz = Z[0] - Z[8],
      l = Math.hypot(px, pz),
      head = Math.max(0, OUT - a),
      x = [],
      z = [];
    for (let i = head; i > 0; i--) {
      x.push(X[0] + (px / l) * i);
      z.push(Z[0] + (pz / l) * i);
    }
    const from = Math.max(0, a - OUT);
    this.X = x.concat(X.slice(from, b + OUT));
    this.Z = z.concat(Z.slice(from, b + OUT));
    this.n = this.X.length;
    this.a = a - from + head; // xarita ichidagi qismi
    this.b = b - from + head;
    this.grid = new Map();
    for (let i = 0; i < this.n; i++) {
      const k = Math.floor(this.X[i] / CELL) * 10007 + Math.floor(this.Z[i] / CELL),
        q = this.grid.get(k);
      q ? q.push(i) : this.grid.set(k, [i]);
    }
  }
  // s masofadagi nuqta va yo'nalish
  at(s, o) {
    const i = clamp(Math.floor(s), 0, this.n - 2),
      f = s - i,
      dx = this.X[i + 1] - this.X[i],
      dz = this.Z[i + 1] - this.Z[i],
      l = Math.hypot(dx, dz) || 1;
    o.x = this.X[i] + dx * f;
    o.z = this.Z[i] + dz * f;
    o.ux = dx / l;
    o.uz = dz / l;
    return o;
  }
  // eng yaqin joyi: { s, o } (o: relsdan o'ngga masofa). r dan uzoq bo'lsa null
  near(x, z, r) {
    let b = r * r + 0.5,
      k = -1;
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++)
      for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++)
        for (const q of this.grid.get(i * 10007 + j) || []) {
          const e = (this.X[q] - x) ** 2 + (this.Z[q] - z) ** 2;
          if (e < b) {
            b = e;
            k = q;
          }
        }
    if (k < 0) return null;
    const p = this.at(k, {}),
      dx = x - p.x,
      dz = z - p.z,
      o = -dx * p.uz + dz * p.ux;
    return Math.abs(o) > r ? null : { s: k + dx * p.ux + dz * p.uz, o, ux: p.ux, uz: p.uz };
  }
}

export class Railway {
  // map: to'siqlar qo'shiladigan CityMap, S: Streets (oqim to'xtaydigan chiziqlar)
  constructor(map, S, { rng = Math.random, station } = {}) {
    this.map = map;
    this.rng = rng;
    const T = (this.track = map.track ||= new Track(map.d));
    this.station = station ? T.near(station[0], station[1], 160).s : null;
    this.X = this.crossings(map.d.roads);
    this.barriers();
    if (S) this.lines(S);
    this.train = null;
    this.pause = 15;
    this.turn = 0;
  }
  // ko'chalar bilan kesishgan joylar
  crossings(roads) {
    const T = this.track,
      L = [];
    for (const r of roads) {
      if (r.c > 4) continue;
      let was = null;
      for (let i = 2; i < r.p.length; i += 2) {
        const x = r.p[i - 2],
          z = r.p[i - 1],
          dx = r.p[i] - x,
          dz = r.p[i + 1] - z,
          l = Math.hypot(dx, dz);
        if (!l) continue;
        for (let k = 0; k <= l; k += 0.5) {
          const q = T.near(x + (dx * k) / l, z + (dz * k) / l, 3);
          if (q && was && was.o * q.o <= 0 && q.s > T.a && q.s < T.b && !L.some((c) => c.r === r)) {
            // rels o'qi bilan kesishgan aniq nuqta
            const at = k - 0.5 + (0.5 * was.o) / (was.o - q.o || 1),
              ux = dx / l,
              uz = dz / l,
              p = { x: x + ux * at, z: z + uz * at };
            L.push({
              ...{ r, s: q.s, x: p.x, z: p.z, ux, uz, w: r.w, o: !!r.o },
              arm: this.arms(p, ux, uz, Math.abs(ux * q.uz - uz * q.ux)),
              ...{ shut: false, due: false, t: 0, a: 0, out: 0 },
            });
          }
          was = q;
        }
      }
    }
    return L;
  }
  // shlagbaum kesishma markazidan qancha uzoqda: { 1: yo'l bo'ylab kelganga, -1: qarshidan kelganga }.
  // yonma-yon relslar bo'lsa hammasidan oldinda, qiyshiq kesishmada uzoqroq turadi
  arms(p, ux, uz, sin) {
    const L = [];
    for (const t of this.map.d.rails)
      for (let i = 2; i < t.length; i += 2) {
        // yo'l o'qiga nisbatan: f bo'ylama, o ko'ndalang
        const f = (k) => (t[k] - p.x) * ux + (t[k + 1] - p.z) * uz,
          o = (k) => (t[k] - p.x) * -uz + (t[k + 1] - p.z) * ux,
          a = o(i - 2),
          b = o(i);
        if (a * b > 0 || a === b) continue;
        L.push(f(i - 2) + ((f(i) - f(i - 2)) * a) / (a - b));
      }
    const far = (e) => {
      let m = 0;
      for (const v of L.map((v) => -v * e).sort((a, b) => a - b)) if (v > m && v - m < 9) m = v;
      return m + ARM / Math.max(0.6, sin);
    };
    return { 1: far(1), '-1': far(-1) };
  }
  // shlagbaumlar: harakat yo'nalishining o'ng chetida, bir tomonlama ko'chada ikki chetida
  barriers() {
    this.bars = [];
    for (const c of this.X)
      for (const e of c.o ? [1] : [1, -1]) {
        const ux = c.ux * e,
          uz = c.uz * e,
          arm = c.arm[e];
        for (const side of c.o ? [1, -1] : [1]) {
          const w = c.w / 2 + 0.75,
            x = c.x - ux * arm - uz * w * side,
            z = c.z - uz * arm + ux * w * side,
            len = c.o ? w - 0.15 : w - 0.3, // tayoq uzunligi
            tx = x + uz * len * side,
            tz = z - ux * len * side,
            wall = { ax: x, az: z, bx: tx, bz: tz, y0: -1, y1: -1, solid: false };
          this.map.posts.add({ x, z, r: 0.25, y1: 3.2 }, x, z, x, z);
          this.map.walls.add(wall, x, z, tx, tz);
          this.bars.push({ c, arm, x, z, ux, uz, side, len, wall });
        }
      }
  }
  // oqim uchun to'xtash chiziqlari
  lines(S) {
    S.X = this.X;
    for (const c of this.X)
      for (const r of S.runs) {
        let bd = 1.5,
          at = -1;
        for (let k = 0; k < r.n; k++) {
          const e = Math.hypot(r.X[k] - c.x, r.Z[k] - c.z);
          if (e < bd && r.Y[k] < 2) {
            bd = e;
            at = k;
          }
        }
        if (at < 0) continue;
        const k = Math.max(1, at),
          arm = c.arm[(r.X[k] - r.X[k - 1]) * c.ux + (r.Z[k] - r.Z[k - 1]) * c.uz > 0 ? 1 : -1];
        r.stops.push({ s: Math.max(1, at - arm - 1.4), rail: c, out: arm + 1.4 + 3.2 });
        r.stops.sort((a, b) => a.s - b.s);
        c.runs = (c.runs || 0) + 1;
      }
  }
  // yangi poyezd
  send(type = TYPES[this.turn % 2], dir = this.turn % 4 < 2 ? 1 : -1) {
    this.turn++;
    const n = type.n[0] + Math.floor(this.rng() * (type.n[1] - type.n[0] + 1)),
      cars = [];
    let L = 0;
    for (const k of ['lokomotiv', ...Array(n).fill(type.k)]) {
      cars.push({ k, off: L + KINDS[k].L / 2, tint: Math.floor(this.rng() * 5) });
      L += KINDS[k].L;
    }
    const stop = this.station !== null && type.halt ? this.station + (dir * L) / 2 : null;
    this.train = {
      ...{ dir, cars, L, V: type.v, v: type.v, stop, halt: type.halt },
      s: dir > 0 ? L + 1 : this.track.n - L - 2,
    };
    return this.train;
  }
  // relsdagi s nuqta poyezd oldida necha metrda: musbat oldinda, 0..-L ustida
  gap(s) {
    const t = this.train;
    return (s - t.s) * t.dir;
  }
  // you: { v, man } dan qaysi biri o'yinchi (shlagbaum ustiga tushib qolmasin)
  step(dt, you = []) {
    const t = this.train;
    if (!t) {
      if ((this.pause -= dt) <= 0) this.send();
    } else {
      let v = t.V;
      if (t.stop !== null) {
        const d = (t.stop - t.s) * t.dir;
        if (d < 0.4) {
          v = 0;
          if ((t.halt -= dt) <= 0) {
            t.stop = null;
            t.horn = true;
          }
        } else v = Math.min(v, Math.sqrt(2 * 0.45 * d) + 0.15);
      }
      t.v = v < t.v ? Math.max(v, t.v - 0.9 * dt) : Math.min(v, t.v + 0.4 * dt);
      t.s += t.v * dt * t.dir;
      if (t.dir > 0 ? t.s > this.track.n - 2 : t.s < 1) {
        this.train = null;
        this.pause = 35 + this.rng() * 45;
      }
    }
    for (const c of this.X) {
      const g = this.train ? this.gap(c.s) : -1e9,
        on = this.train && g > -this.train.L - 5;
      c.due = !!on && g < 45 * Math.max(5, this.train.v);
      c.shut = !!on && g < WARN * Math.max(5, this.train.v) + 8;
      c.t = c.shut ? c.t + dt : 0;
      // chiroq 2.5 s yonib turgach tayoq tushadi
      c.a = clamp(c.a + (c.shut ? (c.t > 2.5 ? dt / 3 : 0) : -dt / 3), 0, 1);
    }
    for (const b of this.bars) {
      const w = b.wall;
      if (b.c.a < 0.6) w.y1 = -1;
      else if (w.y1 < 0 && !you.some((p) => p && this.under(b, p))) w.y1 = 1.1;
    }
  }
  under(b, p) {
    const dx = p.x - b.c.x,
      dz = p.z - b.c.z;
    return Math.abs(dx * b.ux + dz * b.uz + b.arm) < 3.4 && Math.abs(-dx * b.uz + dz * b.ux) < b.c.w / 2 + 2;
  }
  // piyoda shu yo'nalishda yursa poyezd oldiga chiqib qoladimi
  holds(x, z, ux, uz) {
    if (!this.train) return false;
    const q = this.track.near(x, z, 4.6);
    if (!q || Math.abs(q.o) < 2.4) return false;
    const g = this.gap(q.s);
    if (g > this.train.v * 10 + 12 || g < -this.train.L - 2) return false;
    return (-ux * q.uz + uz * q.ux) * q.o < -0.1;
  }
  // (x, z) dagi r radiusli narsa poyezdga tegsa: { n: tashqariga, pen, g, side }
  touch(x, z, r) {
    if (!this.train) return null;
    const q = this.track.near(x, z, HALF + r);
    if (!q) return null;
    const g = this.gap(q.s),
      pen = HALF + r - Math.abs(q.o);
    if (pen <= 0 || g > r || g < -this.train.L - r) return null;
    const side = q.o < 0 ? -1 : 1;
    return { nx: -q.uz * side, nz: q.ux * side, pen, g, side, ux: q.ux, uz: q.uz };
  }
  // odam yoki erkin mashinani relsdan chetga suradi. Oldidan urilgan bo'lsa true
  shove(p, r) {
    const q = this.touch(p.x, p.z, r);
    if (!q) return false;
    p.x += q.nx * (q.pen + 0.05);
    p.z += q.nz * (q.pen + 0.05);
    return q.g > -3 && this.train.v > 2;
  }
  // haydaladigan mashina. Qaytadi: zarba tezligi (0: tegmadi)
  bump(v, dt, drive) {
    const t = this.train;
    if (!t || v.y > 3) return 0;
    const s = Math.sin(v.h),
      c = Math.cos(v.h);
    let hit = 0;
    for (const [o, R] of v.p.CIRC) {
      const cx = v.x + s * o,
        cz = v.z + c * o,
        q = this.touch(cx, cz, R);
      if (!q) continue;
      if (q.g > -3 && t.v > 1) {
        // oldidan: poyezd surib, chetga otib yuboradi
        const dx = q.ux * t.dir,
          dz = q.uz * t.dir;
        hit = Math.max(hit, Math.hypot(v.vx - dx * t.v, v.vz - dz * t.v), 2);
        v.vx = dx * t.v * 0.9 + q.nx * 5;
        v.vz = dz * t.v * 0.9 + q.nz * 5;
        const k = Math.min(R - q.g, t.v * dt + 0.25);
        v.x += dx * k;
        v.z += dz * k;
        if (!drive) {
          v.x += q.nx * 5 * dt;
          v.z += q.nz * 5 * dt;
        }
        return hit;
      }
      if (drive) v.push(q.nx, q.nz, q.pen, s * o - q.nx * (R - q.pen), c * o - q.nz * (R - q.pen));
      else {
        v.x += q.nx * q.pen;
        v.z += q.nz * q.pen;
      }
    }
    return hit;
  }
  // yopiq kesishmadan o'tib ketdimi (jarima)
  jump(v) {
    const q = v.y < 2 && this.track.near(v.x, v.z, 6),
      was = this.was;
    this.was = q ? q.o : null;
    if (!q || was === null || was === undefined || was * q.o > 0) return false;
    return this.X.some((c) => c.shut && c.t > 5 && Math.abs(c.s - q.s) < c.w);
  }
  // kamera nuri vagonga kirmasin: (x, z) dan (tx, tz) gacha ochiq ulushi
  sight(x, z, tx, tz) {
    if (!this.train || !this.track.near(x, z, 14)) return 1;
    for (let i = 1; i <= 16; i++)
      if (this.touch(x + ((tx - x) * i) / 16, z + ((tz - z) * i) / 16, 0.3)) return (i - 1) / 16;
    return 1;
  }
  // (x, z) dan poyezdgacha masofa
  far(x, z) {
    const t = this.train;
    if (!t) return 1e9;
    let d = 1e9;
    for (let k = 0; k <= t.L; k += 10) {
      const i = clamp(Math.round(t.s - k * t.dir), 0, this.track.n - 1);
      d = Math.min(d, Math.hypot(this.track.X[i] - x, this.track.Z[i] - z));
    }
    return d;
  }
}
