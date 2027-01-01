// Ko'chadagi mashinalar oqimi: yo'l tanlash, svetofor, chorrahada navbat, oldidagini kuzatish.
// Bu faylda faqat mantiq. Chizish: src/traffic-view.js
import { PARKED, parkedKind } from './cars.js';
import { BIG, BUS, KINDS, specOf } from './katta.js';
import { Law } from './game/law.js';
import { RoadGraph, Rail } from './roadgraph.js';
import { Crash } from './avariya.js';
import { Driver } from './erkin.js';
import { clear } from './map.js';
export { clear };

const wrap = (a) => ((((a + Math.PI) % 6.28319) + 6.28319) % 6.28319) - Math.PI;
const V0 = [15.5, 13.5, 12, 8.5]; // yo'l turiga qarab odatdagi tezlik, m/s
const HALF = 0.9; // mashina yarim kengligi, zaxirasi bilan
const PATROL = PARKED.indexOf('malibu');
const LOOK = 95; // oldindan rejalanadigan yo'l, m
const WIDE = 1.25; // avtobus yarim kengligi, zaxirasi bilan
// kuzovni qoplaydigan doiralar markazi (uzunasiga)
const balls = (s) => {
  if (s.balls) return s.balls;
  const a = s.front - s.W / 2,
    b = -s.rear + s.W / 2,
    n = s.big ? Math.ceil((a - b) / (s.W * 0.6)) : 2;
  return (s.balls = Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n));
};

// Oqim yuradigan yo'llar: polosalar, svetofor chiziqlari, zebralar, chorrahalar
export class Streets {
  constructor(map, rp, signals) {
    this.map = map;
    this.signals = signals;
    const G = (this.G = new RoadGraph(map));
    for (const r of G.runs) r.lanes = this.lanes(r);
    const ok = G.runs.filter((r) => r.lanes.length);
    for (const r of ok)
      r.next = G.out[r.b].filter(
        (q) => q.lanes.length && q.b !== r.a && Math.abs(wrap(q.h0 - r.h1)) < 2.5 && this.turnOk(r, q),
      );
    // faqat aylanib yuraverish mumkin bo'lgan bo'laklar qoladi
    const at = new Map(ok.map((r, i) => [r, i])),
      E = ok.flatMap((r) => r.next.map((q) => ({ a: at.get(r), b: at.get(q) }))),
      live = new Set();
    for (const e of RoadGraph.core(E, ok.length)) live.add(ok[e.a]).add(ok[e.b]);
    this.runs = [...live];
    for (const r of this.runs) {
      r.on = true;
      r.next = r.next.filter((q) => live.has(q));
      r.stops = [];
    }
    this.sigs = new Law(map, { junctions: [], signals: rp.signals }, signals).S;
    this.lights(rp);
    this.zebras(map.d.crossings || []);
    this.zones();
    this.waits();
    this.large(rp);
  }
  // Avtobus va yuk mashinasi sig'adigan yo'llar, burilishlar va bekatlar
  large(rp) {
    const ok = this.runs.filter((r) => {
      if (r.c > 2 || (r.o ? r.W[0] : r.W[0] / 2) / r.lanes.length < 2.7) return false;
      const L = this.lanes(r, WIDE);
      return !!L.length && !!(r.broad = L.at(-1));
    });
    const at = new Map(ok.map((r, i) => [r, i])),
      // chetki polosadan chapga burilish ham mumkin, lekin boshqa yo'l bo'lsa tanlanmaydi (choose)
      fit = (a, b) => at.has(b) && Math.abs(wrap(b.h0 - a.h1)) < 1.9 && this.turnOk(a, b, true);
    for (const r of ok) r.wide = r.next.filter((q) => fit(r, q));
    const E = ok.flatMap((r) => r.wide.map((q) => ({ a: at.get(r), b: at.get(q) }))),
      live = new Set();
    for (const e of RoadGraph.core(E, ok.length)) live.add(ok[e.a]).add(ok[e.b]);
    for (const r of ok) r.wide = live.has(r) ? r.wide.filter((q) => live.has(q)) : null;
    this.big = [...live];
    // bekatlar: o'ng tomondagi eng yaqin yo'lga
    this.halts = 0;
    for (let i = 0; i < rp.bus.length; i += 3) {
      const [x, z] = [rp.bus[i], rp.bus[i + 1]];
      let best = null,
        bd = 1e9;
      this.G.near(x, z, 0, 40, (r, k0) => {
        if (!r.wide) return;
        for (let k = Math.max(16, k0 - 8); k <= Math.min((r.hold ?? r.n) - 22, k0 + 8); k++) {
          const l = Math.hypot(r.X[k + 1] - r.X[k - 1], r.Z[k + 1] - r.Z[k - 1]) || 1,
            dx = x - r.X[k],
            dz = z - r.Z[k],
            side = (-dx * (r.Z[k + 1] - r.Z[k - 1]) + dz * (r.X[k + 1] - r.X[k - 1])) / l,
            d = Math.hypot(dx, dz);
          if (side > 0 && d < r.W[k] / 2 + 8 && d < bd) {
            bd = d;
            best = [r, k];
          }
        }
      });
      if (!best) continue;
      (best[0].halts ||= []).push(best[1] + 3);
      (best[0].sheds ||= []).push([x, z, rp.bus[i + 2]]);
      this.halts++;
    }
  }
  // Har polosa uchun o'qdan siljish (metrma-metr): turgan mashina bo'lsa chetlab o'tadi
  // R: yarim kenglik; keng transport uchun kattaroq olinadi
  lanes(r, R = HALF) {
    const w = r.W[0],
      out = [];
    if (r.c > 3 || w < 5) return out;
    const n = r.o ? Math.max(1, Math.min(3, r.l)) : Math.max(1, Math.floor(r.l / 2)),
      half = w / 2;
    for (let k = 0; k < n; k++) {
      const want = r.o ? w * ((k + 0.5) / n - 0.5) : (half * (k + 0.5)) / n,
        lo = r.o ? want - 1.3 : Math.max(R + 0.1, want - 1.6),
        off = new Float32Array(r.n);
      let good = true;
      for (let i = 0; i < r.n && good; i++) {
        const a = Math.max(0, i - 1),
          b = Math.min(r.n - 1, i + 1),
          l = Math.hypot(r.X[b] - r.X[a], r.Z[b] - r.Z[a]) || 1,
          ux = (r.X[b] - r.X[a]) / l,
          uz = (r.Z[b] - r.Z[a]) / l;
        good = false;
        for (let o = Math.max(want, lo); o >= lo - 1e-6; o -= 0.2)
          if (clear(this.map, r.X[i] - uz * o, r.Z[i] + ux * o, r.Y[i], R)) {
            off[i] = o;
            good = true;
            break;
          }
        // chorraha ichidagi ustun burilishda tekshiriladi
        if (!good && (i < 5 || i > r.n - 6)) {
          off[i] = want;
          good = true;
        }
      }
      if (!good) continue;
      // chetlash oldindan boshlanadi: eng kichigi atrofga yoyiladi
      const m = off.map((_, i) => {
        let q = 99;
        for (let j = Math.max(0, i - 7); j <= Math.min(r.n - 1, i + 7); j++) q = Math.min(q, off[j]);
        return q;
      });
      // keyin ravon qilinadi; ravoni tegib qolsa, polosa yopiladi
      const e = m.map((_, i) => {
        let q = 0;
        for (let j = -5; j <= 5; j++) q += m[Math.max(0, Math.min(r.n - 1, i + j))];
        return q / 11;
      });
      // (mashina burilishni o'qlari orasidagi vatar bo'ylab kesib o'tadi)
      const q = (i) => {
        const l = Math.hypot(r.X[i + 1] - r.X[i - 1], r.Z[i + 1] - r.Z[i - 1]) || 1;
        return [
          r.X[i] - ((r.Z[i + 1] - r.Z[i - 1]) / l) * e[i],
          r.Z[i] + ((r.X[i + 1] - r.X[i - 1]) / l) * e[i],
        ];
      };
      for (let i = 6; i < r.n - 6 && good; i++) {
        const [ax, az] = q(i - 2),
          [bx, bz] = q(i + 2);
        good =
          clear(this.map, ...q(i), r.Y[i], R - 0.05) &&
          clear(this.map, (ax + bx) / 2, (az + bz) / 2, r.Y[i], R - 0.05);
      }
      if (good) out.push(e);
    }
    return out;
  }
  // Burilishda mashina ajratgich, ustun yoki burchakdagi uyga tegmaydimi
  turnOk(a, b, big) {
    const R = new Rail(),
      cut = (r, o, i0, i1) => ({
        n: i1 - i0,
        X: r.X.subarray(i0, i1),
        Z: r.Z.subarray(i0, i1),
        Y: r.Y.subarray(i0, i1),
        o: o.subarray(i0, i1),
      }),
      e = wrap(b.h0 - a.h1),
      A = cut(a, big ? a.broad : a.lanes[e < -0.5 ? a.lanes.length - 1 : 0], Math.max(0, a.n - 26), a.n),
      B = cut(b, big ? b.broad : b.lanes[e > 0.5 ? 0 : b.lanes.length - 1], 0, Math.min(b.n, 26));
    R.add(A, A.o);
    R.add(B, B.o);
    R.fill(true);
    for (let i = 4; i < R.x.length - 4; i++) if (!clear(this.map, R.x[i], R.z[i], R.y[i], 0.84)) return false;
    // uzun kuzov burilishni vatar bo'ylab kesadi, dumi va burni tashqariga chiqadi
    if (big)
      for (let i = 8; i < R.x.length - 8; i++) {
        const dx = R.x[i + 2] - R.x[i - 2],
          dz = R.z[i + 2] - R.z[i - 2],
          l = Math.hypot(dx, dz) || 1;
        for (const q of [-3.4, -1.7, 0, 1.7, 2.6])
          if (
            !clear(
              this.map,
              (R.x[i + 2] + R.x[i - 2]) / 2 + (dx / l) * q,
              (R.z[i + 2] + R.z[i - 2]) / 2 + (dz / l) * q,
              R.y[i],
              1.2,
            )
          )
            return false;
      }
    return true;
  }
  lights(rp) {
    for (let i = 0; i < rp.signals.length; i += 4) {
      const [x, z, h, j] = rp.signals.slice(i, i + 4),
        fx = Math.sin(h),
        fz = Math.cos(h);
      for (const r of this.runs) {
        const o = r.lanes[0][0];
        let was = null;
        for (let k = 0; k < r.n; k++) {
          const dx = r.X[k] - x,
            dz = r.Z[k] - z;
          if (Math.abs(dx) > 40 || Math.abs(dz) > 40) {
            was = null;
            continue;
          }
          const a = dx * fx + dz * fz;
          if (was !== null && was > 0 && a <= 0) {
            const q = Math.max(1, k),
              l = Math.hypot(r.X[q] - r.X[q - 1], r.Z[q] - r.Z[q - 1]) || 1,
              ux = (r.X[q] - r.X[q - 1]) / l,
              uz = (r.Z[q] - r.Z[q - 1]) / l,
              s = -(dx - uz * o) * fz + (dz + ux * o) * fx;
            if (ux * fx + uz * fz < -0.82 && s > 0 && s < (r.o ? r.W[k] + 2 : r.W[k] / 2 + 1.8))
              r.stops.push({ s: k - 1.5, sig: j });
          }
          was = a;
        }
      }
    }
  }
  zebras(C) {
    this.Z = C.map(([x, z, h, w], id) => ({ id, x, z, h, w, busy: 0 }));
    for (const r of this.runs)
      for (const q of this.Z) {
        let bd = r.W[0] / 2,
          at = -1;
        for (let k = 0; k < r.n; k++) {
          const d = Math.hypot(r.X[k] - q.x, r.Z[k] - q.z);
          if (d < bd) {
            bd = d;
            at = k;
          }
        }
        if (at >= 0) r.stops.push({ s: at - 3.2, zebra: q });
      }
    for (const r of this.runs) r.stops.sort((a, b) => a.s - b.s);
  }
  // Chorrahalar: yaqin turgan tugunlar bitta hududga birlashadi
  zones() {
    const U = new Map();
    for (const r of this.runs)
      for (const [a, b] of [
        [r.a, r.b],
        [r.b, r.a],
      ]) {
        const u = U.get(a) || { n: new Set(), w: 0 };
        u.n.add(b);
        u.w = Math.max(u.w, r.W[0]);
        U.set(a, u);
      }
    const L = [];
    for (const [i, u] of U)
      if (u.n.size > 2) L.push({ x: this.G.N[i].x, z: this.G.N[i].z, r: u.w / 2 + 4.5, up: L.length });
    const root = (i) => (L[i].up === i ? i : (L[i].up = root(L[i].up)));
    for (let i = 0; i < L.length; i++)
      for (let j = 0; j < i; j++)
        if (Math.hypot(L[i].x - L[j].x, L[i].z - L[j].z) < L[i].r + L[j].r + 3) L[root(i)].up = root(j);
    this.zg = new Map(); // katak -> doiralar
    L.forEach((c, i) => {
      c.id = root(i);
      for (let a = Math.floor((c.x - c.r) / 20); a <= Math.floor((c.x + c.r) / 20); a++)
        for (let b = Math.floor((c.z - c.r) / 20); b <= Math.floor((c.z + c.r) / 20); b++) {
          const k = a * 10007 + b,
            q = this.zg.get(k);
          q ? q.push(c) : this.zg.set(k, [c]);
        }
    });
  }
  // Chorraha oldida kutadigan joy: burni qo'shni ko'cha polosasiga chiqib turmasin
  waits() {
    const at = (r, k, o) => {
      const a = Math.max(0, k - 1),
        b = Math.min(r.n - 1, k + 1),
        l = Math.hypot(r.X[b] - r.X[a], r.Z[b] - r.Z[a]) || 1;
      return [r.X[k] - ((r.Z[b] - r.Z[a]) / l) * o[k], r.Z[k] + ((r.X[b] - r.X[a]) / l) * o[k]];
    };
    for (const r of this.runs) {
      if (r.n < 22) continue;
      let s = r.n - 1;
      while (s > 0 && r.lanes.some((o) => this.zoneAt(...at(r, s, o), r.Y[s]) >= 0)) s--;
      if (s === r.n - 1) continue;
      for (const p of r.stops) if (p.sig !== undefined && p.s > s - 20) s = Math.min(s, Math.floor(p.s));
      const low = Math.max(9, s - 16),
        busy = (k) =>
          r.lanes.some((o) => {
            const [x, z] = at(r, k, o);
            let hit = false;
            this.G.near(x, z, 0, 9, (q, i) => {
              if (hit || !q.on || q === r || q.rev === r || r.rev === q || Math.abs(q.Y[i] - r.Y[k]) > 2)
                return;
              hit = q.lanes.some((w) => {
                const [X, Z] = at(q, i, w);
                return (X - x) ** 2 + (Z - z) ** 2 < 5.8;
              });
            });
            return hit;
          });
      while (s > low && busy(s)) s--;
      r.hold = s;
      for (const p of r.stops) if (p.sig !== undefined && p.s > s && p.s < s + 20) p.s = s;
    }
  }
  zoneAt(x, z, y) {
    if (y > 2) return -1;
    for (const c of this.zg.get(Math.floor(x / 20) * 10007 + Math.floor(z / 20)) || [])
      if (Math.hypot(c.x - x, c.z - z) < c.r) return c.id;
    return -1;
  }
}

const A = {},
  B = {};
export class Traffic {
  // crash: to'qnashuvlar (src/avariya.js); onMan(tezlik): piyoda o'yinchiga tegdi
  constructor(streets, { rng = Math.random, max = 34 } = {}) {
    Object.assign(this, { S: streets, map: streets.map, rng, max, cars: [], n: 0, last: null });
    this.H = new Map();
    this.R = { spawn: 150, gone: 270, view: 215 };
    this.patrols = 2;
    this.bigs = [3, 2]; // avtobus, yuk mashinasi
    this.onMan = () => {};
    this.crash = new Crash(this);
    this.driver = new Driver(this);
  }
  // ---------- yo'l rejasi ----------
  // k: turgan polosasi. Chetki polosadan o'ngga, ichkisidan chapga buriladi
  choose(r, k, big) {
    let sum = 0;
    const n = r.lanes.length,
      L = (big && r.wide) || r.next,
      W = L.map((q) => {
        const e = wrap(q.h0 - r.h1),
          d = Math.abs(e),
          bad = (e < -0.5 && k < n - 1) || (e > 0.5 && k > 0),
          w = [7, 6, 5, 1.6][q.c] * (d < 0.5 ? 2.2 : d > 2.2 ? 0.1 : 1) * (bad ? 1e-4 : 1);
        sum += w;
        return w;
      });
    let u = this.rng() * sum;
    for (let i = 0; i < W.length; i++) if ((u -= W[i]) <= 0) return L[i];
    return L.at(-1) || null;
  }
  push(c, r) {
    const n = r.lanes.length,
      was = c.plan.at(-1)?.r,
      e = was ? wrap(r.h0 - was.h1) : 0,
      lane = (c.lane = c.spec.big
        ? n - 1
        : !was
          ? Math.floor(this.rng() * n)
          : e < -0.5
            ? n - 1
            : e > 0.5
              ? 0
              : Math.min(n - 1, c.lane)),
      // route: src/avtobus.js bergan yo'nalish
      q = c.route?.length ? c.route.shift() : this.choose(r, lane, c.spec.big),
      s0 = c.rail.raw ? c.rail.raw - 1 : 0;
    c.rail.add(r, (c.spec.big && r.broad) || r.lanes[lane]);
    c.plan.push({ r, s: s0 });
    for (const p of r.stops) if (p.zebra && s0 + p.s > c.s + 2) c.stops.push({ s: s0 + p.s, zebra: p.zebra });
    for (const p of r.stops)
      if (p.rail && s0 + p.s > c.s + 2) c.stops.push({ s: s0 + p.s, rail: p.rail, out: p.out });
    if (c.kind === BUS)
      for (const k of r.halts || [])
        if (s0 + k > c.s + 12) c.stops.push({ s: s0 + k, stay: 6 + this.rng() * 5, r, at: k });
    this.lamps(c);
    c.next = q;
    // chorraha hududlari; to'xtash chizig'i hudud ichida bo'lsa, hudud chiziqdan boshlanadi
    for (; c.zi <= c.rail.end; c.zi++) {
      const i = c.zi - c.rail.base,
        id = this.S.zoneAt(c.rail.x[i], c.rail.z[i], c.rail.y[i]),
        l = c.zones.at(-1);
      if (id < 0) continue;
      if (l && l.id === id && c.zi - l.b < 8) l.b = c.zi;
      else c.zones.push({ id, a: c.zi, b: c.zi, r, ok: false });
    }
    for (const q of c.zones)
      if (!q.ok)
        for (const p of c.plan)
          if (p.r.hold && q.a > p.s + p.r.hold && q.a < p.s + p.r.n + 12) q.a = Math.ceil(p.s + p.r.hold) + 1;
    for (const q of c.zones)
      if (!q.ok)
        for (const p of c.stops) {
          // chiqishdagi zebra hududni tugatadi: bo'lmasa qolgan 1-2 metr uchun yana ruxsat kutib, yo'lni to'sadi
          if (p.zebra && p.s > q.a + 1 && p.s < q.b && q.b - p.s < 6) q.b = Math.floor(p.s);
          else if (p.s > q.a - 1 && p.s < q.a + 16 && p.s < q.b) q.a = Math.ceil(p.s + 1);
        }
  }
  // haqiqiy yo'l qaysi svetofor chizig'ini kesadi (qoida law.js dagi bilan bir xil)
  lamps(c) {
    const R = c.rail,
      i0 = Math.max(c.li ?? 1, R.base + 1);
    // yangi bo'lak atrofidagi chiziqlargina tekshiriladi
    let x0 = 1e9,
      x1 = -1e9,
      z0 = 1e9,
      z1 = -1e9;
    for (let i = i0; i < R.end; i++) {
      const k = i - R.base;
      x0 = Math.min(x0, R.x[k]);
      x1 = Math.max(x1, R.x[k]);
      z0 = Math.min(z0, R.z[k]);
      z1 = Math.max(z1, R.z[k]);
    }
    const near = this.S.sigs.filter((g) => {
      const e = g.w + 5;
      return g.x > x0 - e && g.x < x1 + e && g.z > z0 - e && g.z < z1 + e;
    });
    for (let i = near.length ? i0 : R.end; i < R.end; i++) {
      const k = i - R.base,
        x = R.x[k],
        z = R.z[k],
        px = R.x[k - 1],
        pz = R.z[k - 1];
      if (R.y[k] > 2) continue;
      for (const g of near) {
        const a = (x - g.x) * g.fx + (z - g.z) * g.fz;
        if (a > 0 || a < -3 || (px - g.x) * g.fx + (pz - g.z) * g.fz <= 0) continue;
        const l = -(x - g.x) * g.fz + (z - g.z) * g.fx;
        if (
          l < -0.5 ||
          l > g.w + 0.5 ||
          (x - px) * g.fx + (z - pz) * g.fz > -0.75 * Math.hypot(x - px, z - pz)
        )
          continue;
        let at = i - 1.5;
        for (const p of c.plan)
          if (p.r.hold && at > p.s + p.r.hold && at < p.s + p.r.hold + 20) at = p.s + p.r.hold;
        if (i > c.s + 2) c.stops.push({ s: at, line: i - 1.5, sig: g.j });
      }
    }
    c.li = R.end;
    c.stops.sort((p, q) => p.s - q.s);
  }
  clear(c, x, z) {
    return clear(this.map, x, z, c.y, c.spec.W / 2);
  }
  blank(kind, k = 0) {
    const spec = specOf(kind);
    return {
      id: this.n++,
      kind,
      spec,
      rail: new Rail(),
      plan: [],
      stops: [],
      zones: [],
      zi: 0,
      s: k,
      v: 0,
      lane: 0,
      color: Math.floor(this.rng() * 100),
      mood: (0.88 + this.rng() * 0.24) * (spec.big ? 0.8 : 1),
      acc: spec.big ? 1.3 : 1.9,
      wait: 0,
      stuck: 0,
      shift: 0,
      shiftTo: 0,
      dx: 0,
      dz: 0,
      dh: 0,
      kx: 0,
      kz: 0,
      kh: 0,
      hold: 0,
      brake: false,
      spin: 0,
      x: 0,
      y: 0,
      z: 0,
      h: 0,
      pitch: 0,
    };
  }
  // route: shu yo'llardan yuradi (r dan keyingilari), tugasa o'zi tanlaydi
  spawn(r, k, kind, route) {
    const c = this.blank(kind, k),
      { spec } = c;
    if (route) c.route = [...route];
    this.push(c, r);
    while (c.next && c.rail.end - c.s < LOOK) this.push(c, c.next);
    // chorraha ichida paydo bo'lmasin
    if (c.zones.some((q) => q.a - 6 < k && q.b + 6 > k)) return null;
    if (c.stops.some((p) => p.s > k - 2 && p.s < k + 35)) return null;
    c.rail.at(k, A);
    if (this.S.X?.some((q) => Math.hypot(q.x - A.x, q.z - A.z) < 18)) return null; // rels ustida ham
    c.v = this.speed(c, k) * 0.7;
    this.pose(c);
    const room = (q) => 13 + (spec.big ? 3 : 0) + (q.spec.big ? 3 : 0);
    if (this.cars.some((q) => Math.hypot(q.x - c.x, q.z - c.z) < room(q) && Math.abs(q.y - c.y) < 3))
      return null;
    this.cars.push(c);
    return c;
  }
  speed(c, s) {
    let r = c.plan[0].r;
    for (const p of c.plan) if (p.s <= s) r = p.r;
    return V0[r.c] * c.mood;
  }
  // o'yinchi atrofini to'ldirish. fill: hammasi birdan (o'yin boshi, ko'chib o'tish)
  populate(env, fill) {
    const { x, z } = env,
      { spawn, gone, view } = this.R;
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const c = this.cars[i],
        d = Math.hypot(c.x - x, c.z - z);
      if (c.loose ? d < gone || c.siren : c.free || c.keep) continue; // keep: o'yinchi kutayotgan yoki minib ketayotgan avtobus
      if (d > gone || (c.dead && (d > view || !env.sees(c.x, c.z, 4)))) this.remove(i);
    }
    let left = fill ? 500 : 2;
    // patrul kamaysa, oqim to'la bo'lsa ham o'rniga yangisi chiqadi
    const few = () => this.cars.filter((c) => c.police).length < this.patrols;
    const count = () => this.cars.reduce((n, c) => n + !c.parked, 0);
    while ((count() < this.max || few()) && left-- > 0) {
      const a = this.rng() * 6.283,
        R = fill ? 45 + this.rng() * (gone - 60) : spawn + this.rng() * (gone - 15 - spawn),
        X = x + Math.sin(a) * R,
        Z = z + Math.cos(a) * R;
      let best = null,
        bd = 30;
      this.S.G.near(X, Z, 0, 30, (r, k, d) => {
        // katta ko'chada mashina ko'proq
        const e = d + r.c * 5 + this.rng() * 14;
        if (r.on && k > 10 && k < r.n - 10 && e < bd) {
          bd = e;
          best = [r, k];
        }
      });
      if (!best) continue;
      const [r, k] = best,
        d = Math.hypot(r.X[k] - x, r.Z[k] - z);
      if (!fill && d < view && env.sees(r.X[k], r.Z[k], 6)) continue;
      if (d < 35 || d > gone - 8) continue;
      const cop = few(),
        big = !cop && r.wide && this.large(),
        c = this.spawn(
          r,
          k,
          cop ? PATROL : big ? KINDS.indexOf(big) : parkedKind(this.rng() * 900, this.rng() * 900),
        );
      if (c?.kind === BUS) c.paint = 0xf4f4f0;
      if (c && cop) {
        c.police = true;
        c.paint = 0xf4f4f0;
      }
    }
  }
  // atrofda nechta avtobus va yuk mashinasi yetishmayotgani
  large() {
    return BIG.find((id, i) => this.cars.filter((c) => c.spec.id === id).length < this.bigs[i]);
  }
  // erkin yurgan patrul yana oqimga qo'shiladi
  rejoin(c, r, k) {
    const old = { rail: c.rail, plan: c.plan, stops: c.stops, zones: c.zones };
    Object.assign(c, {
      rail: new Rail(),
      plan: [],
      stops: [],
      zones: [],
      zi: 0,
      li: 1,
      s: k + 1,
      next: null,
      lane: 0,
    });
    Object.assign(c, { dx: 0, dz: 0, dh: 0, kx: 0, kz: 0, kh: 0, shift: 0, shiftTo: 0 });
    this.push(c, r);
    while (c.next && c.rail.end - c.s < LOOK) this.push(c, c.next);
    c.rail.at(c.s, A);
    c.rail.at(c.s + 1, B);
    const dx = c.x - A.x,
      dz = c.z - A.z,
      dh = wrap(c.h - Math.atan2(B.x - A.x, B.z - A.z));
    if (Math.hypot(dx, dz) > 4 || Math.abs(dh) > 1 || c.zones.some((q) => q.a - 6 < c.s && q.b + 6 > c.s)) {
      Object.assign(c, old);
      return false;
    }
    Object.assign(c, {
      free: false,
      haz: false,
      dx,
      dz,
      dh,
      wide: 4,
      stuck: 0,
      wait: 0,
      hold: 0,
      gap: undefined,
    });
    return true;
  }
  remove(i) {
    const c = this.cars[i];
    for (const q of c.zones) this.free(c, q);
    this.crash.gone(c);
    this.cars.splice(i, 1);
  }
  free(c, q) {
    if (!q.ok) return;
    const H = this.held(q.id),
      k = H.findIndex((e) => e.q === q);
    if (k >= 0) H.splice(k, 1);
    q.ok = false;
  }
  // ---------- chorraha ----------
  // hozir shu hududdan o'tayotganlar
  held(id) {
    let q = this.H.get(id);
    if (!q) this.H.set(id, (q = []));
    return q;
  }
  // ikki mashinaning hudud ichidagi yo'li kesishadimi
  // near: yonma-yon polosalar hisobga kirmaydi, faqat yo'li ustma-ust tushsa
  cross(c, q, o, p, near) {
    const a0 = Math.max(q.a, c.s - c.spec.rear),
      b0 = Math.max(p.a, o.s - o.spec.rear),
      R = near
        ? ((c.spec.W + o.spec.W) / 2) ** 2
        : c.spec.big || o.spec.big
          ? ((c.spec.W + o.spec.W) / 2 + 0.7) ** 2
          : 5.3;
    for (let i = Math.ceil(a0); i <= q.b + 1; i += 1.5) {
      c.rail.at(i, A);
      for (let j = Math.ceil(b0); j <= p.b + 1; j += 1.5) {
        o.rail.at(j, B);
        if ((A.x - B.x) ** 2 + (A.z - B.z) ** 2 < R) return true;
      }
    }
    return false;
  }
  // o turib qolgan va navbatda c ning orqasidami
  after(o, c) {
    for (let w = o, i = 0; i < 8; i++) {
      if (w.v > 0.3 || !(w.gap < 3) || !w.who?.zones) return false;
      w = w.who;
      if (w === c) return true;
    }
    return false;
  }
  ask(c, q) {
    // orasiga mashina sig'maydigan ketma-ket chorrahalar birga band qilinadi, bo'lmasa bir-birini kutib qolinadi
    const all = [q];
    for (const p of c.zones)
      if (p.a > q.a && !p.ok && p.a - all.at(-1).b < c.spec.L + 4 && all.length < 4) all.push(p);
    if (!all.every((p) => this.may(c, p, p === all.at(-1)))) return false;
    for (const p of all) {
      p.ok = true;
      this.held(p.id).push({ c, q: p });
    }
    return true;
  }
  may(c, q, last) {
    c.full = false;
    const H = this.held(q.id);
    for (const h of H) {
      if (h.c === c) continue;
      // bir tomondan kelganlar bir-birini oddiy kuzatadi. Avtobus chetki polosadan chapga burilsa,
      // yonidagining yo'lini kesadi: u holda keyingisi kutadi, bo'lmasa ikkalasi bir-birini kutib qoladi
      if (h.q.r === q.r && h.c.s < h.q.b + 4) {
        if (h.c.lane !== c.lane && (h.c.spec.big || c.spec.big) && this.cross(c, q, h.c, h.q, true))
          return false;
        continue;
      }
      // u aynan shu mashinaning orqasida turib qolgan: kutilsa ikkalasi ham qimirlamaydi
      if (this.after(h.c, c)) continue;
      if (this.cross(c, q, h.c, h.q)) return false;
    }
    // chiqishda joy bo'lmasa kirilmaydi: keyingi to'xtash joyigacha hamma sig'ishi kerak
    if (last && !this.room(c, q)) {
      c.full = true;
      return false;
    }
    // uzoq kutganning yo'lini yangi kelgan to'smaydi
    for (const o of this.cars)
      if (
        o !== c &&
        o.asks &&
        o.wait > 7 &&
        !o.full &&
        o.wait > c.wait &&
        !o.red &&
        o.go?.id === q.id &&
        !o.go.ok &&
        o.go.r !== q.r
      )
        if (this.cross(c, q, o, o.go)) return false;
    // kichik ko'chadan chiqayotgan kattadagiga yo'l beradi
    if (c.wait < 9)
      for (const o of this.cars) {
        if (o === c || !o.go || o.go.id !== q.id || o.go.ok || o.go.r === q.r || o.red) continue;
        const near = o.go.a - o.s;
        if (o.go.r.c < q.r.c && near < o.v * 3 + 6 && o.v > 2 && this.cross(c, q, o, o.go)) return false;
      }
    return true;
  }
  room(c, q) {
    let end = q.b + 45;
    for (const p of c.zones) if (p.a > q.b && !p.ok) end = Math.min(end, p.a);
    for (const p of c.stops)
      if (p.s > q.b && p.sig !== undefined && this.S.signals.phase(p.sig, this.t) !== 2)
        end = Math.min(end, p.s);
    let free = end - q.b - c.spec.L - 0.8;
    if (free < 0) return end > q.b + 40;
    for (const o of this.cars) {
      if (o === c || Math.abs(o.y - c.y) > 2 || Math.hypot(o.x - c.x, o.z - c.z) > end - c.s + 6) continue;
      for (let i = Math.max(c.s + 3, q.a - 2); i <= end; i += 1.5) {
        c.rail.at(i, A);
        if ((A.x - o.x) ** 2 + (A.z - o.z) ** 2 > 3) continue;
        // yaqin orada to'xtash joyi bo'lmasa, yurib ketayotgani xalaqit bermaydi
        if (end < q.b + 40 || o.v < 1.2) free -= end < q.b + 40 ? o.spec.L + 1.8 : i < q.b + 7 ? 99 : 0;
        break;
      }
      if (free < 0) return false;
    }
    return true;
  }
  // ---------- qadam ----------
  // env: { x, z, sees(x,z,r), v: o'yinchi mashinasi, drive: bool, man, block: [[x,z,r], ...] }
  step(dt, t, env) {
    const jump = !this.last || Math.hypot(env.x - this.last[0], env.z - this.last[1]) > 120;
    this.last = [env.x, env.z];
    this.populate(env, jump);
    this.t = t;
    this.tick = (this.tick || 0) + 1;
    const { cars } = this;
    for (const c of cars) if (!c.free) this.look(c, t, dt, env);
    this.give(dt, env.siren);
    // navbat: avval katta ko'chadagi va uzoq kutgani
    const Q = cars.filter((c) => {
      if (c.free) return false;
      const d = c.go ? c.go.a - c.s : 99;
      if (!c.go || c.red || d > c.v * c.v * 0.22 + 14) return false;
      // oldida navbatda turgan bo'lsa, avval u o'tadi
      const w = c.who;
      return !w?.zones || c.gap + c.spec.front > d || w.zones.some((q) => q.ok && q.id === c.go.id);
    });
    for (const c of cars) c.asks = false;
    for (const c of Q) c.asks = true;
    Q.sort((a, b) => a.go.r.c * 6 - a.wait - (b.go.r.c * 6 - b.wait));
    for (const c of Q) if (this.ask(c, c.go)) c.wait = 0;
    for (const c of cars) this.drive(c, dt, env);
    this.crash.step(dt, env);
    this.driver.calm(dt, env);
    if (env.man) this.bump(env);
  }
  // ---------- sirenaga yo'l berish ----------
  // Sirenali mashinaning yo'lidagilar chetga suriladi, kesib o'tadiganlari to'xtab turadi
  // men: o'yinchi haydayotgan tez yordam
  give(dt, men) {
    const L = [];
    for (const s of men ? [...this.cars, men] : this.cars) {
      if (!s.siren || !s.free || s.loose || s.fade || (s.aid && s.aid.st === 'work')) continue;
      // o'zi turib qolgan bo'lsa kutilmaydi: bo'lmasa ikkalasi bir-birini kutib qoladi
      s.stay = s.v < 2 ? (s.stay || 0) + dt : Math.max(0, (s.stay || 0) - dt);
      const P = [s.x, s.z];
      if (s.path?.length > 3) for (const l of [7, 15, 24, 36]) P.push(...this.driver.ahead(s, l));
      else P.push(s.x + Math.sin(s.h) * 16, s.z + Math.cos(s.h) * 16);
      L.push([s, P]);
    }
    for (const c of this.cars) {
      if (c.free) continue;
      if (c.give > 0 && (c.give -= dt) <= 0) {
        c.shiftTo = 0;
        c.slow = false;
      }
      for (const [s, P] of L) {
        const dx = c.x - s.x,
          dz = c.z - s.z;
        if (dx * dx + dz * dz > 48 * 48 || Math.abs(c.y - s.y) > 2.5) continue;
        // orqada qolgani tinch yuraveradi
        if (dx * Math.sin(s.h) + dz * Math.cos(s.h) < -3 - c.spec.L / 2) continue;
        let bd = 1e9,
          u = null;
        for (let i = 2; i < P.length; i += 2) {
          const ax = P[i] - P[i - 2],
            az = P[i + 1] - P[i - 1],
            l = Math.hypot(ax, az);
          if (l < 0.5) continue;
          const t = Math.max(0, Math.min(1, ((c.x - P[i - 2]) * ax + (c.z - P[i - 1]) * az) / (l * l))),
            ex = c.x - P[i - 2] - ax * t,
            ez = c.z - P[i - 1] - az * t,
            d = Math.hypot(ex, ez);
          if (d >= bd) continue;
          bd = d;
          u = [ax / l, az / l, ex, ez];
        }
        if (!u) continue;
        const sn = Math.sin(c.h),
          k = Math.cos(c.h),
          along = u[0] * sn + u[1] * k,
          need = (s.spec.W + c.spec.W) / 2 + 0.45;
        if (Math.abs(along) < 0.6) {
          // kesib o'tmoqchi: yo'liga kirmay kutadi
          const f = -(u[2] * sn + u[3] * k);
          if (bd > need && f > 0 && bd < 13 && s.stay < 1) c.hold = Math.max(c.hold, 0.35);
          continue;
        }
        if (bd > need) {
          if (bd < need + 1.2) c.slow = !!(c.give = Math.max(c.give || 0, 0.5));
          continue;
        }
        // yo'l chizig'ining qaysi yonida tursa shu tomonga, o'rtasida bo'lsa o'ngga
        const r = -u[2] * k + u[3] * sn, // o'ngga musbat
          to = r < -0.5 ? -1 : 1;
        if (!(c.give > 0) || Math.sign(c.shiftTo) !== to)
          for (const m of [need - Math.abs(r), 1.2, 0.7]) {
            const o = to * Math.min(2.2, Math.max(0.4, m));
            if (!this.beside(c, c.shift + o)) continue;
            c.shiftTo = c.shift + o;
            break;
          }
        c.shiftEnd = c.s + 60;
        c.give = 0.9;
        c.slow = true;
      }
    }
  }
  // c o'z yo'lidan o metr yonga surilsa joy bormi
  beside(c, o) {
    for (const i of [-1.4, 1.4, 4]) {
      c.rail.at(c.s + i, A);
      c.rail.at(c.s + i + 1, B);
      const l = Math.hypot(B.x - A.x, B.z - A.z) || 1;
      if (!clear(this.map, A.x - ((B.z - A.z) / l) * o, A.z + ((B.x - A.x) / l) * o, A.y, 0.95)) return false;
    }
    const s = Math.sin(c.h),
      k = Math.cos(c.h);
    return !this.cars.some((q) => {
      if (q === c || q.hook || Math.abs(q.y - c.y) > 2) return false;
      const dx = q.x - c.x,
        dz = q.z - c.z,
        r = -dx * k + dz * s,
        m = o - c.shift;
      return (
        Math.abs(dx * s + dz * k) < (c.spec.L + q.spec.L) / 2 + 0.6 &&
        r * m > 0 &&
        Math.abs(r) < Math.abs(m) + (c.spec.W + q.spec.W) / 2 + 0.2
      );
    });
  }
  look(c, t, dt) {
    if (!c.next) c.dead = c.rail.end - c.s < 12;
    else
      while (c.next && c.rail.end - c.s < LOOK) {
        this.push(c, c.next);
      }
    c.rail.trim(c.s - 20);
    while (c.plan.length > 1 && c.plan[1].s < c.s - 8) c.plan.shift();
    while (c.zones.length && c.zones[0].b < c.s - c.spec.rear - 0.5) this.free(c, c.zones.shift());
    c.go = c.zones.find((q) => !q.ok) || null;
    // svetofor va zebra
    const f = c.s + c.spec.front;
    c.halt = Infinity;
    c.red = false;
    while (c.stops.length && (c.stops[0].line ?? c.stops[0].s) < f - 1.2) c.stops.shift();
    for (const p of c.stops) {
      // kutish joyidan o'tib ketgan bo'lsa, chiziqning o'zida to'xtaydi
      const d = (p.line && p.s < f - 1.2 ? p.line : p.s) - f;
      if (d > 60) break;
      if (p.sig !== undefined) {
        const ph = this.S.signals.phase(p.sig, t);
        // sariqda o'tmoqchi edi-yu, chorraha band bo'lib sekinlashdi: endi to'xtaydi
        if (p.pass && c.v * c.v < 14 * Math.max(0.6, d)) p.pass = false;
        if (ph === 2) p.pass = p.no = false;
        else if (!p.pass) {
          // sariqda to'xtay olmasa o'tib ketadi
          if (
            ph === 1 &&
            !p.no &&
            d < 0.8 * (c.v + Math.min(c.v, c.rail.v[Math.floor(p.s) - c.rail.base] ?? 99)) - 1
          )
            p.pass = true;
          else {
            p.no = true;
            c.halt = Math.min(c.halt, d);
            if (d < c.halt + 1 && (!c.go || p.s < c.go.a + 14)) c.red = true;
            break;
          }
        }
      } else if (p.stay !== undefined) {
        // bekat: to'xtab, yo'lovchi olib ketadi
        if (p.stay <= 0) continue;
        c.halt = Math.min(c.halt, d);
        if (c.v < 0.3 && d < 1.5) p.stay -= dt;
        break;
      } else if (p.rail) {
        // temiryo'l (src/poyezd.js): yopiq bo'lsa yoki narigi tomonida joy bo'lmasa, relsga chiqmaydi
        const q = p.rail,
          w = c.who,
          full = w && c.lead < 1.5 && c.gap > d && c.gap < d + p.out + c.spec.L + 1.5 && (w.zones || q.due);
        if (!q.shut) p.pass = false;
        else if (p.pass === false && c.v * c.v > 11 * Math.max(0.3, d)) p.pass = true; // to'xtay olmaydi
        if (full || (q.shut && !p.pass)) {
          p.pass = null;
          c.halt = Math.min(c.halt, d);
          if (d < c.halt + 1 && (!c.go || p.s < c.go.a + 14)) c.red = true;
          break;
        }
      } else if (p.zebra.busy > 0 && c.v * c.v < 2 * 5.5 * Math.max(0.3, d)) {
        c.halt = Math.min(c.halt, d);
        break;
      }
    }
    // qizilda turib chorrahani band qilib turmaydi
    if (c.halt < 90) for (const q of c.zones) if (q.ok && q.a > f + c.halt) this.free(c, q);
    // hududga kirmay turib qolgan bo'lsa, navbatini bo'shatadi
    if (c.v < 0.3 && c.who) for (const q of c.zones) if (q.ok && q.a > f) this.free(c, q);
    c.go = c.zones.find((q) => !q.ok) || null;
    if (c.go) {
      // yo'lovchisi bor avtobusga (keep) tezroq yo'l beriladi
      if (c.go.a - c.s < c.v * c.v * 0.22 + 14 && !c.red) c.wait += c.keep ? dt * 3 : dt;
    }
  }
  // oldidagi to'siqqacha: [masofa, uning tezligi, turi]
  ahead(c, env, D) {
    let gap = D,
      lead = 0,
      who = null;
    const f = c.s + c.spec.front - 0.4,
      half = c.spec.W / 2,
      n = Math.ceil(D),
      P = (this.P ||= []);
    let made = -1;
    const scan = (x, z, r, vx, vz, o, y) => {
      if (Math.abs(y - c.y) > 2.2) return;
      const e = half + r;
      if ((x - c.x) ** 2 + (z - c.z) ** 2 > (D + 8) ** 2) return;
      for (let i = 0; i <= n && i < gap; i++) {
        if (i > made) {
          const q = (P[i] ||= {});
          c.rail.at(f + i, q);
          c.rail.at(f + i + 1, A);
          const l = Math.hypot(A.x - q.x, A.z - q.z) || 1;
          q.ux = (A.x - q.x) / l;
          q.uz = (A.z - q.z) / l;
          // chetlab o'tayotganda yo'li qiyshayib boradi
          const e = c.shift + (c.shiftTo - c.shift) * Math.min(1, (i + 1) / 5);
          q.x -= q.uz * e;
          q.z += q.ux * e;
          made = i;
        }
        const q = P[i],
          dx = x - q.x,
          dz = z - q.z;
        if (dx * dx + dz * dz < e * e) {
          const u = Math.max(0, vx * q.ux + vz * q.uz),
            g = Math.max(0, i - 0.6);
          if (g < gap) {
            gap = g;
            lead = u;
            who = o;
          }
          return;
        }
      }
    };
    const sn = Math.sin(c.h),
      cs = Math.cos(c.h);
    for (const o of this.cars) {
      if (o === c || o === c.past || o.hook === c) continue;
      const dx = o.x - c.x,
        dz = o.z - c.z;
      if (dx * sn + dz * cs < -6 || dx * dx + dz * dz > (D + 6 + o.spec.L / 1.5) ** 2) continue;
      const s = Math.sin(o.h),
        k = Math.cos(o.h),
        face = s * sn + k * cs < -0.5,
        r = o.spec.W / 2 + (face ? -0.05 : 0.2);
      for (const q of balls(o.spec)) scan(o.x + s * q, o.z + k * q, r, s * o.v, k * o.v, o, o.y);
    }
    const v = env.v;
    if (v) {
      const s = Math.sin(v.h),
        k = Math.cos(v.h),
        // qarshidan kelayotganda boshqa mashinalarga qanday joy qoldirsa, o'yinchiga ham shuncha: bo'lmasa tor ko'cha qulflanadi
        face = s * sn + k * cs < -0.5,
        r = v.spec.W / 2 + (face ? 0 : 0.25);
      for (const [q] of v.p.CIRC) scan(v.x + s * q, v.z + k * q, r, v.vx, v.vz, 'v', v.y);
    }
    if (env.man) scan(env.man.x, env.man.z, 0.75, 0, 0, 'man', env.man.y);
    for (const b of env.block || []) scan(b[0], b[1], b[2], 0, 0, 'odam', 0);
    return [gap, lead, who];
  }
  drive(c, dt, env) {
    if (c.free) return; // patrul quvayotganda o'zi boshqaradi
    // biroz turishi kerak
    if (c.hold > 0) c.hold -= dt;
    const D = Math.min(55, 9 + c.v * 1.2 + (c.v * c.v) / 5),
      f = c.s + c.spec.front;
    // uzoqdagi mashina oldini har ikkinchi kadrda qaraydi
    let gap, lead, who;
    if (
      dt < 0.025 &&
      (this.tick + c.id) & 1 &&
      c.gap !== undefined &&
      Math.hypot(c.x - env.x, c.z - env.z) > 40
    )
      [gap, lead, who] = [Math.max(0, c.gap - Math.max(0, c.v - c.lead) * dt), c.lead, c.who];
    else [gap, lead, who] = this.ahead(c, env, D);
    c.lead = lead;
    let v0 = this.speed(c, c.s) * (env.wet ? 0.85 : 1);
    if (c.slow) v0 = Math.min(v0, 3.5);
    else if (c.shiftTo && Math.abs(c.shiftTo - c.shift) > 0.4) v0 = Math.min(v0, 1.7);
    // oldindagi burilish
    const i0 = Math.max(0, Math.floor(c.s) - c.rail.base),
      V = c.rail.v;
    for (let i = i0; i < V.length && i < i0 + 40; i += 2)
      if (V[i] < 90) v0 = Math.min(v0, Math.sqrt(V[i] ** 2 + 2 * 2.2 * Math.max(0, i - i0 - 2)));
    const U = c.acc;
    let a = U * (1 - (c.v / Math.max(0.5, v0)) ** 4);
    const idm = (g, u, s0) => {
      const s = s0 + c.v * 1.1 + (c.v * (c.v - u)) / (2 * Math.sqrt(U * 2.6));
      a = Math.min(a, U * (1 - (c.v / Math.max(0.5, v0)) ** 4 - (Math.max(0, s) / Math.max(0.1, g)) ** 2));
    };
    if (who) idm(gap, lead, who === 'man' || who === 'odam' ? 1.6 : who === 'v' && !c.shiftTo ? 4.6 : 1.7);
    const stop = (d) => {
      // aniq chiziqda to'xtash
      if (d <= 0.25) a = Math.min(a, -6);
      else
        a = Math.min(
          a,
          U,
          d > 3 + c.v * c.v * 0.2
            ? 9
            : -(c.v * c.v) / (2 * Math.max(0.2, d - 0.2)) + (c.v < 0.8 && d > 0.8 ? 0.7 : 0),
        );
    };
    if (c.halt < 90) stop(c.halt);
    if (c.go && !c.go.ok) stop(c.go.a - f - 0.3);
    if (!c.next) stop(c.rail.end - f - 2);
    if (c.hold > 0) a = Math.min(a, -4);
    a = Math.max(-7.5, a);
    c.brake = a < -0.6 || (c.v < 0.3 && a < 0.2);
    c.v = Math.max(0, c.v + a * dt);
    c.who = who;
    c.gap = gap;
    // birlashish joyida ikki mashina bir-birini kutib qolsa, tumshug'i oldinda turgani o'tib ketadi
    if (c.past && (c.pastT -= dt) < 0) c.past = null;
    if (who?.zones && who.who === c && c.v < 0.1 && who.v < 0.1 && !who.past) {
      const lead = (who.x - c.x) * Math.sin(c.h) + (who.z - c.z) * Math.cos(c.h);
      if ((c.tie = (c.tie || 0) + dt) > (lead < 0 ? 1.5 : 3)) {
        c.past = who;
        c.pastT = 5;
        c.tie = 0;
      }
    } else c.tie = 0;
    // tiqilib qolish
    // qizilda yoki qizilda turganning ortida navbat kutish tiqilish emas
    c.queue = c.red || c.halt < 50 || (who?.zones && who.queue && c.v < 1 && who.who !== c);
    const idle = c.v < 0.25 && !c.queue;
    c.stuck = idle ? c.stuck + dt : Math.max(0, c.stuck - dt * 4);
    // patrul oqimni boshqarib turgan joyda kutib o'tirilmaydi
    const rule = c.stuck > 0.8 && this.rule?.some((q) => Math.hypot(q.x - c.x, q.z - c.z) < q.R);
    if (
      c.stuck > (rule ? 0.8 : 3) &&
      !c.shiftTo &&
      (who === 'v' || who === 'man' || (who === 'odam' && c.stuck > 6) || who?.hold > 0 || who?.free)
    )
      this.overtake(c, env, gap, rule);
    if (c.stuck > (rule ? 7 : 40)) c.dead = true;
    if (c.shiftTo && c.s > c.shiftEnd) c.shiftTo = 0;
    c.shift +=
      Math.max(-dt * 1.7, Math.min(dt * 1.7, c.shiftTo - c.shift)) *
      Math.max(c.give > 0 ? 0.7 : c.stuck > 6 ? 0.4 : 0, Math.min(1, c.v / 2));
    c.s += c.v * dt;
    c.spin += (c.v * dt) / c.spec.R;
    this.pose(c, dt);
  }
  // to'xtab turgan to'siqni chetlab o'tish: bo'sh tomoni topilsa
  overtake(c, env, gap, rule) {
    const f = c.s + c.spec.front;
    for (const o of [-2.7, 2.7, -3.3]) {
      let ok = true;
      for (let i = 1; ok && i < gap + 13; i += 1.5) {
        c.rail.at(f + i, A);
        c.rail.at(f + i + 1, B);
        const l = Math.hypot(B.x - A.x, B.z - A.z) || 1,
          k = Math.min(1, i / Math.max(3, gap)) * o,
          x = A.x - ((B.z - A.z) / l) * k,
          z = A.z + ((B.x - A.x) / l) * k;
        ok = clear(this.map, x, z, A.y, 0.95);
        if (ok && env.v && i > gap) ok = Math.hypot(env.v.x - x, env.v.z - z) > 1.75 || i > gap + 6;
      }
      if (ok)
        for (const q of this.cars) {
          if (q === c) continue;
          const dx = q.x - c.x,
            dz = q.z - c.z,
            a = dx * Math.sin(c.h) + dz * Math.cos(c.h),
            b = -(dx * -Math.cos(c.h) + dz * Math.sin(c.h)); // chapga musbat
          const side = -b;
          // bir tomonga ketayotgani to'smaydi, qarshidan kelayotgani uzoqdan hisobga olinadi
          const far = rule && Math.cos(q.h - c.h) > 0 ? gap + 9 : 45;
          if (a > -7 && a < far && Math.abs(side - o) < 1.9 && q !== c.who) ok = false;
        }
      if (!ok) continue;
      c.shiftTo = o;
      c.shiftEnd = f + gap + 9;
      c.v = Math.max(c.v, 0.6);
      return;
    }
  }
  pose(c, dt = 0) {
    c.rail.at(c.s + c.spec.zf, A);
    c.rail.at(c.s + c.spec.zr, B);
    const l = Math.hypot(A.x - B.x, A.z - B.z) || 1,
      ux = (A.x - B.x) / l,
      uz = (A.z - B.z) / l,
      k = -c.spec.zr / (c.spec.zf - c.spec.zr);
    // urilishdan surilgan bo'lsa sekin joyiga qaytadi
    if (c.kx || c.kz || c.kh || c.dx || c.dz || c.dh) {
      c.dx += c.kx * dt;
      c.dz += c.kz * dt;
      c.dh += c.kh * dt;
      const m = Math.hypot(c.dx, c.dz);
      const R = c.wide || 1.5;
      if (m > R) {
        c.dx *= R / m;
        c.dz *= R / m;
      }
      const H = c.wide ? 1 : 0.5;
      c.dh = Math.max(-H, Math.min(H, c.dh));
      const e = Math.exp(-dt * 4);
      c.kx *= e;
      c.kz *= e;
      c.kh *= e;
      if (c.hold <= 0) {
        const b = Math.exp((-dt * c.v) / 5);
        c.dx *= b;
        c.dz *= b;
        c.dh *= b;
        if (Math.abs(c.dx) + Math.abs(c.dz) + Math.abs(c.dh) < 0.01)
          c.dx = c.dz = c.dh = c.kx = c.kz = c.kh = 0;
      }
    }
    c.x = B.x + (A.x - B.x) * k - uz * c.shift + c.dx;
    c.z = B.z + (A.z - B.z) * k + ux * c.shift + c.dz;
    c.y = B.y + (A.y - B.y) * k;
    c.h = Math.atan2(ux, uz) + c.dh + (c.shiftTo - c.shift) * -0.09 * Math.min(1, c.v / 3);
    c.pitch = -Math.atan2(A.y - B.y, l);
    c.rail.at(c.s + c.spec.zf + 1.5, B);
    c.steer = wrap(Math.atan2(B.x - A.x, B.z - A.z) - Math.atan2(ux, uz)) * 1.4;
  }
  // piyoda o'yinchi: mashina ichiga kirmaydi
  bump({ man }) {
    for (const c of this.cars) {
      if (Math.hypot(c.x - man.x, c.z - man.z) > 1.8 + c.spec.L / 2 || Math.abs(c.y - man.y) > 1.4) continue;
      const s = Math.sin(c.h),
        k = Math.cos(c.h),
        dx = man.x - c.x,
        dz = man.z - c.z,
        l = dx * k - dz * s,
        f = dx * s + dz * k,
        L = c.spec.W / 2 + 0.3 - Math.abs(l),
        F = f > 0 ? c.spec.front + 0.3 - f : c.spec.rear + 0.3 + f;
      if (L <= 0 || F <= 0) continue;
      const g =
          L < F
            ? [k * Math.sign(l || 1) * L, -s * Math.sign(l || 1) * L]
            : [s * Math.sign(f) * F, k * Math.sign(f) * F],
        sp = c.loose ? Math.hypot(c.vx, c.vz) : c.v;
      man.x += g[0];
      man.z += g[1];
      if (sp > 2.5 && (f > 0 || c.loose)) this.onMan(sp, c);
      if (!c.loose) c.v = Math.min(c.v, 0.5);
    }
  }
}
