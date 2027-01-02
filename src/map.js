// Xarita ma'lumoti ustida tezkor qidiruv: ko'cha nomi, yo'l balandligi, to'siqlar
import { CARS, PARKED, parkedKind } from './cars.js';
import { jihozlar, shoxKind, ustunlar } from './shoxobcha.js';
const S = 20;
const key = (i, j) => i * 10007 + j;

export class Grid {
  constructor() {
    this.m = new Map();
  }
  add(it, x0, z0, x1, z1) {
    const a = Math.floor(Math.min(x0, x1) / S),
      b = Math.floor(Math.max(x0, x1) / S),
      c = Math.floor(Math.min(z0, z1) / S),
      d = Math.floor(Math.max(z0, z1) / S);
    for (let i = a; i <= b; i++)
      for (let j = c; j <= d; j++) {
        const k = key(i, j),
          q = this.m.get(k);
        q ? q.push(it) : this.m.set(k, [it]);
      }
  }
  each(x, z, r, fn) {
    for (let i = Math.floor((x - r) / S); i <= Math.floor((x + r) / S); i++)
      for (let j = Math.floor((z - r) / S); j <= Math.floor((z + r) / S); j++) {
        const q = this.m.get(key(i, j));
        if (q) for (const it of q) fn(it);
      }
  }
}

// Zina va supalarga mashina chiqmaydi. To'siq 0.25 m: mashina (y1 - 0.2) unga uriladi, piyoda (y1 - 0.3) o'tib ketadi
const CAR_ONLY = 0.25;
export function deckEdges({ ax, az, bx, bz, h0, h1, w }) {
  const lo = Math.min(h0, h1),
    hi = Math.max(h0, h1);
  if (hi < 0.2 || lo > 1.4) return []; // yo'lka qirrasi yoki tagidan o'tiladigan ko'prik
  // baland rampaning faqat pastki qismi
  let p = [ax, az],
    q = [bx, bz];
  if (hi > 2.2) {
    const t = (1.4 - lo) / (hi - lo),
      [a, b] = h0 < h1 ? [p, q] : [q, p];
    p = a;
    q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }
  const dx = q[0] - p[0],
    dz = q[1] - p[1],
    l = Math.hypot(dx, dz) || 1,
    ux = (-dz / l) * (w / 2),
    uz = (dx / l) * (w / 2),
    k = [
      [p[0] + ux, p[1] + uz],
      [q[0] + ux, q[1] + uz],
      [q[0] - ux, q[1] - uz],
      [p[0] - ux, p[1] - uz],
    ];
  return k.map((c, i) => [...c, ...k[(i + 1) % 4]]);
}

// Doira devor va ustunlarga tegmaydimi
export function clear(map, x, z, y, r) {
  let ok = true;
  map.walls.each(x, z, r, (w) => {
    if (!ok || y > w.y1 - 0.2 || y + 1.3 < w.y0) return;
    const dx = w.bx - w.ax,
      dz = w.bz - w.az,
      t = Math.max(0, Math.min(1, ((x - w.ax) * dx + (z - w.az) * dz) / (dx * dx + dz * dz || 1)));
    if (Math.hypot(x - w.ax - dx * t, z - w.az - dz * t) < r) ok = false;
  });
  if (ok && y < 3)
    map.posts.each(x, z, r + 1, (p) => {
      if (Math.hypot(x - p.x, z - p.z) < p.r + r) ok = false;
    });
  return ok;
}

export class CityMap {
  constructor(d, rp = null, man = {}) {
    this.d = d;
    this.bld = new Grid();
    this.walk = new Grid();
    this.walls = new Grid();
    this.posts = new Grid();
    this.road = new Grid();
    this.deck = new Grid();
    this.cars = {}; // turgan mashinalarning devorlari: qo'zg'alganda o'chadi
    const wall = (ax, az, bx, bz, y0, y1, solid, car) => {
      const w = { ax, az, bx, bz, y0, y1, solid };
      if (car !== undefined) {
        w.car = car;
        (this.cars[car] ||= []).push(w);
      }
      this.walls.add(w, ax, az, bx, bz);
    };
    for (const b of d.buildings) {
      if (b[0] === 3) continue;
      {
        let x0 = 1e9,
          z0 = 1e9,
          x1 = -1e9,
          z1 = -1e9;
        for (let i = 3; i < b.length; i += 2) {
          x0 = Math.min(x0, b[i]);
          x1 = Math.max(x1, b[i]);
          z0 = Math.min(z0, b[i + 1]);
          z1 = Math.max(z1, b[i + 1]);
        }
        this.bld.add(b, x0, z0, x1, z1);
      }
      for (let i = 3, n = b.length; i < n; i += 2) {
        const j = i + 2 < n ? i + 2 : 3;
        wall(b[i], b[i + 1], b[j], b[j + 1], -1, b[1], true);
      }
    }
    for (let i = 0; i < d.fences.length; i += 5)
      wall(d.fences[i], d.fences[i + 1], d.fences[i + 2], d.fences[i + 3], -1, 2.2, false);
    for (let i = 0; i < d.trees.length; i += 4)
      this.posts.add(
        { x: d.trees[i], z: d.trees[i + 1], r: 0.28 * d.trees[i + 3] },
        d.trees[i],
        d.trees[i + 1],
        d.trees[i],
        d.trees[i + 1],
      );
    for (let i = 0; i < d.lamps.length; i += 3)
      this.posts.add(
        { x: d.lamps[i], z: d.lamps[i + 1], r: 0.12 },
        d.lamps[i],
        d.lamps[i + 1],
        d.lamps[i],
        d.lamps[i + 1],
      );
    for (let i = 0; i < d.poles.length; i += 3)
      this.posts.add(
        { x: d.poles[i], z: d.poles[i + 1], r: 0.16 },
        d.poles[i],
        d.poles[i + 1],
        d.poles[i],
        d.poles[i + 1],
      );
    for (let i = 0; i < d.parked.length; i += 4) {
      const x = d.parked[i],
        z = d.parked[i + 1],
        s = Math.sin(d.parked[i + 2]),
        c = Math.cos(d.parked[i + 2]),
        k = CARS[PARKED[parkedKind(x, z)]],
        w = k.W / 2 - 0.04,
        F = k.front - 0.06,
        R = 0.06 - k.rear,
        q = [
          [F, w],
          [F, -w],
          [R, -w],
          [R, w],
        ].map(([f, l]) => [x + s * f + c * l, z + c * f - s * l]);
      q.forEach((a, j) => {
        const b = q[(j + 1) % 4];
        wall(a[0], a[1], b[0], b[1], -1, 1.15, false, i);
      });
    }
    if (rp) {
      // landmark to'siqlari, ajratgichlar, ustunlar va zinalar
      const post = (x, z, r, y1) => this.posts.add({ x, z, r, y1 }, x - r, z - r, x + r, z + r);
      // zaryad ustunlari va shoxobcha jihozlari (src/shoxobcha.js)
      for (const b of rp.businesses.filter(shoxKind)) {
        if (shoxKind(b) === 'tok') for (const u of ustunlar(b)) post(u.x, u.z, 0.28, 1.7);
        for (const [, x, z, , , tos] of jihozlar(b)) if (tos) post(x, z, 0.25, 1.4);
      }
      for (const l of rp.landmarks) {
        const m = man[l.id];
        if (!m) continue;
        for (const c of m.col)
          if (c[0] === 'c') post(l.x + c[1], l.z + c[2], c[3], c[4]);
          else wall(l.x + c[1], l.z + c[2], l.x + c[3], l.z + c[4], c[5], c[6], true);
        for (const q of m.deck) {
          const e = {
              ax: l.x + q[0],
              az: l.z + q[1],
              bx: l.x + q[2],
              bz: l.z + q[3],
              h0: q[4],
              h1: q[5],
              w: q[6],
            },
            w = q[6] / 2 + 1;
          this.walk.add(
            e,
            Math.min(e.ax, e.bx) - w,
            Math.min(e.az, e.bz) - w,
            Math.max(e.ax, e.bx) + w,
            Math.max(e.az, e.bz) + w,
          );
          for (const c of deckEdges(e)) wall(...c, -1, CAR_ONLY, false); // qism-shahar
        }
      }
      for (const m of rp.medians)
        for (let i = 2; i < m.p.length; i += 2)
          wall(m.p[i - 2], m.p[i - 1], m.p[i], m.p[i + 1], -1, 1.15, false);
      for (let i = 0; i < rp.signals.length; i += 4) post(rp.signals[i], rp.signals[i + 1], 0.12, 3.3);
      for (let i = 0; i < rp.billboards.length; i += 4)
        post(rp.billboards[i], rp.billboards[i + 1], 0.25, 3.6);
      for (const f of rp.fountains) post(f[0], f[1], f[2] + 0.2, 0.6);
      for (let i = 0; i < rp.bus.length; i += 3) {
        const [x, z, h] = rp.bus.slice(i, i + 3),
          at = (s, o) => [x + Math.cos(h) * s + Math.sin(h) * o, z - Math.sin(h) * s + Math.cos(h) * o];
        wall(...at(-2.6, -0.87), ...at(2.6, -0.87), -1, 2.5, false);
      }
    }
    for (const r of d.roads)
      if (r.c <= 4)
        for (let i = 2; i < r.p.length; i += 2)
          this.road.add(
            { r, ax: r.p[i - 2], az: r.p[i - 1], bx: r.p[i], bz: r.p[i + 1] },
            r.p[i - 2],
            r.p[i - 1],
            r.p[i],
            r.p[i + 1],
          );
    for (const b of d.bridges) {
      const n = b.h.length,
        L = [],
        R = [];
      for (let i = 0; i < n; i++) {
        const i0 = Math.max(0, i - 1),
          i1 = Math.min(n - 1, i + 1);
        let dx = b.p[i1 * 2] - b.p[i0 * 2],
          dz = b.p[i1 * 2 + 1] - b.p[i0 * 2 + 1];
        const l = Math.hypot(dx, dz);
        dx /= l;
        dz /= l;
        L.push([b.p[i * 2] + (dz * b.w) / 2, b.p[i * 2 + 1] - (dx * b.w) / 2]);
        R.push([b.p[i * 2] - (dz * b.w) / 2, b.p[i * 2 + 1] + (dx * b.w) / 2]);
      }
      b.L = L;
      b.R = R;
      for (let i = 1; i < n; i++) {
        const q = {
          r: { c: 0, n: b.n, w: b.w, o: 1 },
          ax: b.p[i * 2 - 2],
          az: b.p[i * 2 - 1],
          bx: b.p[i * 2],
          bz: b.p[i * 2 + 1],
          h0: b.h[i - 1],
          h1: b.h[i],
          w: b.w,
        };
        this.deck.add(q, q.ax - 6, q.az - 6, q.bx + 6, q.bz + 6);
        this.deck.add(q, q.ax + 6, q.az - 6, q.bx - 6, q.bz + 6);
        this.road.add(q, q.ax, q.az, q.bx, q.bz);
        const h = (b.h[i - 1] + b.h[i]) / 2;
        if (h < 0.12) continue;
        for (const E of [L, R])
          wall(E[i - 1][0], E[i - 1][1], E[i][0], E[i][1], h < 3.4 ? -1 : h - 1.3, h + 1, false);
      }
      for (let i = 6; i < n - 6; i += 5)
        if (b.h[i] > 3.6)
          this.posts.add(
            { x: b.p[i * 2], z: b.p[i * 2 + 1], r: 0.7, y1: b.h[i] - 1.3 },
            b.p[i * 2],
            b.p[i * 2 + 1],
            b.p[i * 2],
            b.p[i * 2 + 1],
          );
    }
  }
  // y: mashinaning hozirgi balandligi (ko'prik ostida yoki ustida ekanini bilish uchun)
  height(x, z, y) {
    let best = 0,
      bd = 1e9;
    this.deck.each(x, z, 0.1, (q) => {
      const dx = q.bx - q.ax,
        dz = q.bz - q.az,
        l = dx * dx + dz * dz,
        t0 = ((x - q.ax) * dx + (z - q.az) * dz) / l;
      if (t0 < -0.15 || t0 > 1.15) return;
      const t = Math.max(0, Math.min(1, t0)),
        d = Math.hypot(x - q.ax - dx * t, z - q.az - dz * t);
      if (d < q.w / 2 + 0.3 && d < bd) {
        const h = q.h0 + (q.h1 - q.h0) * t;
        if (y > h - 1.2) {
          bd = d;
          best = h;
        }
      }
    });
    return best;
  }
  // piyoda uchun: zina va yer usti o'tish yo'llari ham hisobga olinadi
  ground(x, z, y) {
    let best = this.height(x, z, y);
    this.walk.each(x, z, 0.1, (q) => {
      const dx = q.bx - q.ax,
        dz = q.bz - q.az,
        l = dx * dx + dz * dz,
        t = ((x - q.ax) * dx + (z - q.az) * dz) / l;
      if (t < 0 || t > 1) return;
      if (Math.hypot(x - q.ax - dx * t, z - q.az - dz * t) > q.w / 2) return;
      const h = q.h0 + (q.h1 - q.h0) * t;
      if (y > h - 0.6 && h > best) best = h;
    });
    return best;
  }
  // atrofida r masofada to'siq yo'q (yerda)
  open(x, z, r) {
    let ok = true;
    this.walls.each(x, z, r, (w) => {
      if (!ok || w.y0 > 1.3 || w.y1 < 0.2) return;
      const dx = w.bx - w.ax,
        dz = w.bz - w.az,
        t = Math.max(0, Math.min(1, ((x - w.ax) * dx + (z - w.az) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(x - w.ax - dx * t, z - w.az - dz * t) < r) ok = false;
    });
    this.posts.each(x, z, r + 1, (p) => {
      if (Math.hypot(x - p.x, z - p.z) < p.r + r) ok = false;
    });
    return ok;
  }
  // to'rt devorli to'siq: rasta, do'koncha, konteyner
  addBox(x, z, h, w, d, y1) {
    const s = Math.sin(h),
      c = Math.cos(h),
      q = [
        [w / 2, d / 2],
        [w / 2, -d / 2],
        [-w / 2, -d / 2],
        [-w / 2, d / 2],
      ].map(([a, b]) => [x + c * a + s * b, z - s * a + c * b]);
    q.forEach(([ax, az], i) => {
      const [bx, bz] = q[(i + 1) % 4];
      this.walls.add({ ax, az, bx, bz, y0: -1, y1, solid: false }, ax, az, bx, bz);
    });
  }
  inside(x, z) {
    let hit = null;
    this.bld.each(x, z, 0.1, (b) => {
      if (hit === b) return;
      let c = false;
      for (let i = 3, j = b.length - 2; i < b.length; j = i, i += 2)
        if (
          b[i + 1] > z !== b[j + 1] > z &&
          x < ((b[j] - b[i]) * (z - b[i + 1])) / (b[j + 1] - b[i + 1]) + b[i]
        )
          c = !c;
      if (c) hit = b;
    });
    return hit;
  }
  free(x, z, r = 0.5) {
    for (let R = 0; R < 60; R += 1.2)
      for (let a = 0; a < 6.28; a += R ? Math.max(0.25, 1.5 / R) : 7) {
        const X = x + Math.cos(a) * R,
          Z = z + Math.sin(a) * R;
        if (this.inside(X, Z)) continue;
        let ok = true;
        this.walls.each(X, Z, r, (w) => {
          const dx = w.bx - w.ax,
            dz = w.bz - w.az,
            L = dx * dx + dz * dz || 1,
            t = Math.max(0, Math.min(1, ((X - w.ax) * dx + (Z - w.az) * dz) / L));
          if (w.y0 < 1.5 && Math.hypot(X - w.ax - dx * t, Z - w.az - dz * t) < r) ok = false;
        });
        this.posts.each(X, Z, r + 2, (p) => {
          if (Math.hypot(X - p.x, Z - p.z) < p.r + r) ok = false;
        });
        if (ok) return [X, Z];
      }
    return [x, z];
  }
  nearestRoad(x, z, r = 40, maxC = 4, y = null) {
    let best = null,
      bd = 1e9;
    this.road.each(x, z, r, (q) => {
      if (q.r.c > maxC) return;
      if (y !== null && y > 2.5 && q.h0 === undefined) return;
      const dx = q.bx - q.ax,
        dz = q.bz - q.az,
        l = dx * dx + dz * dz || 1,
        t = Math.max(0, Math.min(1, ((x - q.ax) * dx + (z - q.az) * dz) / l));
      if (y !== null && q.h0 !== undefined && Math.abs(q.h0 + (q.h1 - q.h0) * t - y) > 2.5) return;
      const px = q.ax + dx * t,
        pz = q.az + dz * t,
        d = Math.hypot(x - px, z - pz) - q.r.w / 2;
      if (d < bd) {
        bd = d;
        best = {
          q,
          x: px,
          z: pz,
          d,
          ux: dx / Math.sqrt(l),
          uz: dz / Math.sqrt(l),
          y: q.h0 === undefined ? 0 : q.h0 + (q.h1 - q.h0) * t,
        };
      }
    });
    return best;
  }
  // Kamera bilan mashina orasida bino bormi: 0..1 ulush
  sight(ax, az, bx, bz, y) {
    let t = 1;
    const rx = bx - ax,
      rz = bz - az,
      r = Math.hypot(rx, rz);
    this.walls.each((ax + bx) / 2, (az + bz) / 2, r / 2 + 1, (w) => {
      if (w.y1 < y) return;
      const sx = w.bx - w.ax,
        sz = w.bz - w.az,
        den = rx * sz - rz * sx;
      if (Math.abs(den) < 1e-6) return;
      const a = ((w.ax - ax) * sz - (w.az - az) * sx) / den,
        b = ((w.ax - ax) * rz - (w.az - az) * rx) / den;
      if (a > 0 && a < t && b >= 0 && b <= 1) t = a;
    });
    return t;
  }
}
