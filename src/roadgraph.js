// Yo'llar grafi: mashinalar oqimi, odamlar va patrul shu graf bo'ylab yuradi.
// "Bo'lak" (run): ikki chorraha orasidagi yo'l, bitta yo'nalishda. Nuqtalari o'q chizig'ida.
const key = (x, z) => x + ',' + z;
const CELL = 40;

export class RoadGraph {
  // maxC: eng mayda yo'l turi (3 ko'cha, 4 hovli yo'li, 5 yo'lka)
  constructor(map, { maxC = 3, bridges = true } = {}) {
    this.map = map;
    this.N = []; // tugunlar: { x, z, E: [chiqadigan qirralar], U: Set(qo'shni) }
    this.ids = new Map();
    const roads = this.stitch(
      map.d.roads
        .filter((r) => r.c <= maxC)
        .map((r) => ({ c: r.c, w: r.w, l: r.l || 1, o: r.o, n: r.n, p: r.p.slice() })),
    );
    if (bridges)
      for (const b of map.d.bridges)
        roads.push({ c: 0, w: b.w, l: Math.max(1, Math.round(b.w / 3.4)), o: 1, n: b.n, p: b.p, h: b.h });
    for (const r of roads)
      for (let i = 2; i < r.p.length; i += 2) {
        const a = this.node(r.p[i - 2], r.p[i - 1]),
          b = this.node(r.p[i], r.p[i + 1]),
          l = Math.hypot(r.p[i] - r.p[i - 2], r.p[i + 1] - r.p[i - 1]);
        if (a === b || l < 0.05) continue;
        const h = r.h && [r.h[i / 2 - 1], r.h[i / 2]];
        this.N[a].E.push({ a, b, l, r, h, d: 1 });
        if (!r.o) this.N[b].E.push({ a: b, b: a, l, r, h: h && [h[1], h[0]], d: -1 });
        this.N[a].U.add(b);
        this.N[b].U.add(a);
      }
    this.runs = [];
    this.build();
  }
  node(x, z) {
    const k = key(x, z);
    let i = this.ids.get(k);
    if (i === undefined) {
      this.ids.set(k, (i = this.N.length));
      this.N.push({ x, z, E: [], U: new Set() });
    }
    return i;
  }
  // Uchi boshqa yo'lning o'rtasiga taqalgan (umumiy nuqtasi yo'q) ko'chalar ulanadi
  stitch(roads) {
    const deg = new Map();
    for (const r of roads)
      for (let i = 0; i < r.p.length; i += 2) {
        const k = key(r.p[i], r.p[i + 1]);
        deg.set(k, (deg.get(k) || 0) + 1);
      }
    for (const b of this.map.d.bridges)
      for (const i of [0, b.p.length - 2]) {
        const k = key(b.p[i], b.p[i + 1]);
        deg.set(k, (deg.get(k) || 0) + 1);
      }
    const add = [];
    for (const r of roads)
      for (const end of [0, 1]) {
        const k = end ? r.p.length - 2 : 0,
          x = r.p[k],
          z = r.p[k + 1];
        if (deg.get(key(x, z)) > 1) continue;
        let bd = 5,
          best = null;
        for (const q of roads) {
          if (q === r) continue;
          for (let i = 2; i < q.p.length; i += 2) {
            const ax = q.p[i - 2],
              az = q.p[i - 1],
              dx = q.p[i] - ax,
              dz = q.p[i + 1] - az;
            if (Math.abs(ax - x) > 200 || Math.abs(az - z) > 200) continue;
            const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))),
              X = ax + dx * t,
              Z = az + dz * t,
              d = Math.hypot(x - X, z - Z) - q.w / 2;
            if (d < bd) {
              bd = d;
              best = { q, i, t, X: Math.round(X * 100) / 100, Z: Math.round(Z * 100) / 100 };
            }
          }
        }
        if (best) add.push({ r, end, ...best });
      }
    // bir yo'lga bir nechta nuqta qo'shilsa indekslar surilmasin: oxiridan boshlab
    add.sort((a, b) => b.i - a.i || b.t - a.t);
    const tail = [];
    for (const s of add) {
      let { X, Z } = s;
      if (s.t < 0.02 || s.t > 0.98) {
        const j = s.t < 0.5 ? s.i - 2 : s.i;
        X = s.q.p[j];
        Z = s.q.p[j + 1];
      } else s.q.p.splice(s.i, 0, X, Z);
      tail.push([s.r, s.end, X, Z]);
    }
    for (const [r, end, X, Z] of tail) end ? r.p.push(X, Z) : r.p.unshift(X, Z);
    return roads;
  }
  build() {
    const { N } = this;
    // chorraha: ikkitadan ko'p qo'shnisi bor yoki boshi berk tugun
    this.J = N.map((n) => n.U.size !== 2);
    for (let i = 0; i < N.length; i++) {
      if (!this.J[i]) continue;
      for (const e of N[i].E) {
        const L = [e];
        let q = e;
        while (!this.J[q.b]) {
          const n = N[q.b].E.find((k) => k.b !== q.a);
          if (!n || L.length > 400) break;
          L.push((q = n));
        }
        if (this.J[q.b]) this.addRun(L);
      }
    }
    this.out = N.map(() => []);
    this.grid = new Map();
    for (const r of this.runs) {
      this.out[r.a].push(r);
      for (let i = 0; i < r.n; i += 8) {
        const k = Math.floor(r.X[i] / CELL) * 10007 + Math.floor(r.Z[i] / CELL),
          g = this.grid.get(k);
        g ? g.push([r, i]) : this.grid.set(k, [[r, i]]);
      }
    }
    for (const r of this.runs)
      r.rev = this.out[r.b].find((q) => q.b === r.a && Math.abs(q.len - r.len) < 0.1) || null;
  }
  // 1 metrlik namunalar: X, Z, Y (balandlik), W (yo'l kengligi)
  addRun(L) {
    const len = L.reduce((s, e) => s + e.l, 0),
      n = Math.max(2, Math.round(len)) + 1,
      r = {
        id: this.runs.length,
        a: L[0].a,
        b: L.at(-1).b,
        len,
        n,
        X: new Float32Array(n),
        Z: new Float32Array(n),
        Y: new Float32Array(n),
        W: new Float32Array(n),
        c: Math.max(...L.map((e) => e.r.c)),
        o: L.some((e) => e.r.o) ? 1 : 0,
        l: Math.min(...L.map((e) => e.r.l)),
        bridge: L.some((e) => e.h),
        name: L[0].r.n,
        E: L,
      };
    let k = 0,
      at = 0;
    for (let i = 0; i < n; i++) {
      const s = (len * i) / (n - 1);
      while (k < L.length - 1 && s > at + L[k].l) at += L[k++].l;
      const e = L[k],
        t = Math.max(0, Math.min(1, (s - at) / e.l)),
        A = this.N[e.a],
        B = this.N[e.b];
      r.X[i] = A.x + (B.x - A.x) * t;
      r.Z[i] = A.z + (B.z - A.z) * t;
      r.Y[i] = e.h ? e.h[0] + (e.h[1] - e.h[0]) * t : 0;
      r.W[i] = e.r.w;
    }
    // chiqish va kirish yo'nalishi
    const d = Math.min(n - 1, 8);
    r.h0 = Math.atan2(r.X[d] - r.X[0], r.Z[d] - r.Z[0]);
    r.h1 = Math.atan2(r.X[n - 1] - r.X[n - 1 - d], r.Z[n - 1] - r.Z[n - 1 - d]);
    this.runs.push(r);
  }
  // (x, z) atrofida R0..R oraliqdagi bo'lak nuqtalari
  near(x, z, R0, R, fn) {
    for (let i = Math.floor((x - R) / CELL); i <= Math.floor((x + R) / CELL); i++)
      for (let j = Math.floor((z - R) / CELL); j <= Math.floor((z + R) / CELL); j++)
        for (const [r, k] of this.grid.get(i * 10007 + j) || []) {
          const d = Math.hypot(r.X[k] - x, r.Z[k] - z);
          if (d >= R0 && d <= R) fn(r, k, d);
        }
  }
  // Eng katta o'zaro bog'langan qism: u yerdan boshi berk ko'chaga kirib qolinmaydi
  static core(runs, count) {
    const out = Array.from({ length: count }, () => []),
      inn = Array.from({ length: count }, () => []);
    for (const r of runs) {
      out[r.a].push(r.b);
      inn[r.b].push(r.a);
    }
    const seen = new Uint8Array(count),
      order = [];
    const walk = (s, G, mark, post) => {
      const st = [[s, 0]];
      mark[s] = 1;
      while (st.length) {
        const t = st.at(-1);
        if (t[1] < G[t[0]].length) {
          const v = G[t[0]][t[1]++];
          if (!mark[v]) {
            mark[v] = 1;
            st.push([v, 0]);
          }
        } else {
          post(t[0]);
          st.pop();
        }
      }
    };
    for (let i = 0; i < count; i++) if (!seen[i] && out[i].length) walk(i, out, seen, (v) => order.push(v));
    const m2 = new Uint8Array(count);
    let best = [];
    for (const v of order.reverse())
      if (!m2[v]) {
        const C = [];
        walk(v, inn, m2, (u) => C.push(u));
        if (C.length > best.length) best = C;
      }
    const S = new Set(best);
    return runs.filter((r) => S.has(r.a) && S.has(r.b));
  }
}

// Bo'laklar ketma-ketligidan silliq yo'l. s metrda, har metrda bitta nuqta.
// off: o'q chizig'idan o'ngga siljish. Burilishlar o'rtacha olib yumaloqlanadi.
const W = 5;
export class Rail {
  constructor() {
    this.rx = [];
    this.rz = [];
    this.ro = [];
    this.ry = [];
    this.x = []; // tayyor nuqtalar
    this.z = [];
    this.y = [];
    this.v = []; // burilishdagi tezlik chegarasi
    this.base = 0; // tashlab yuborilgan boshidagi nuqtalar soni
  }
  get end() {
    return this.base + this.x.length - 1;
  }
  get raw() {
    return this.base + this.rx.length;
  }
  add(run, off, from = 0) {
    for (let i = from ? from : this.rx.length ? 1 : 0; i < run.n; i++) {
      this.rx.push(run.X[i]);
      this.rz.push(run.Z[i]);
      this.ry.push(run.Y[i]);
      this.ro.push(typeof off === 'number' ? off : off[i]);
    }
    this.fill();
  }
  fill(last = false) {
    const n = this.rx.length,
      to = last ? n : n - W - 2;
    const C = (i, A) => {
      let s = 0;
      for (let k = -W; k <= W; k++) s += A[Math.max(0, Math.min(n - 1, i + k))];
      return s / (2 * W + 1);
    };
    for (let i = this.x.length; i < to; i++) {
      const x0 = C(i - 1, this.rx),
        z0 = C(i - 1, this.rz),
        x1 = C(i + 1, this.rx),
        z1 = C(i + 1, this.rz),
        l = Math.hypot(x1 - x0, z1 - z0) || 1,
        o = C(i, this.ro);
      this.x.push((x0 + x1) / 2 - ((z1 - z0) / l) * o);
      this.z.push((z0 + z1) / 2 + ((x1 - x0) / l) * o);
      this.y.push(this.ry[i]);
      this.v.push(99);
      const j = i - 3;
      if (j >= 3) {
        const a = Math.atan2(this.x[j] - this.x[j - 3], this.z[j] - this.z[j - 3]),
          b = Math.atan2(this.x[i] - this.x[j], this.z[i] - this.z[j]);
        let t = Math.abs(b - a);
        if (t > Math.PI) t = 2 * Math.PI - t;
        const k = t / Math.max(1, Math.hypot(this.x[i] - this.x[j], this.z[i] - this.z[j]));
        if (k > 0.004) this.v[j] = Math.max(3.8, Math.sqrt(3.4 / k));
      }
    }
  }
  // yo'l nuqtasi, oraliqda chiziqli
  at(s, o) {
    const u = Math.max(0, Math.min(this.x.length - 1.001, s - this.base)),
      i = Math.floor(u),
      t = u - i;
    o.x = this.x[i] + (this.x[i + 1] - this.x[i]) * t;
    o.z = this.z[i] + (this.z[i + 1] - this.z[i]) * t;
    o.y = this.y[i] + (this.y[i + 1] - this.y[i]) * t;
    return o;
  }
  // o'tib ketilgan qismini tashlash
  trim(s) {
    const n = Math.min(Math.floor(s) - this.base, this.x.length - 2);
    if (n < 60) return 0;
    for (const A of [this.rx, this.rz, this.ro, this.ry, this.x, this.z, this.y, this.v]) A.splice(0, n);
    this.base += n;
    return n;
  }
}
