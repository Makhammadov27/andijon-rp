// Shahar geometriyasi (DOM'siz): brauzerdagi o'yin ham, tools/export-city.mjs ham shu moduldan foydalanadi.
import * as THREE from 'three';
import { ajratgich, BOYOQ, RANG } from './kokalam.js';
export const LAYER = {
  house: 0,
  flat: 1,
  office: 2,
  shop: 3,
  metal: 4,
  bitumen: 5,
  fence: 6,
  gate: 7,
  concrete: 8,
  asphalt: 9,
  brick: 10,
  modern: 11,
  classic: 12,
  glass: 13,
  frame: 14,
  garage: 15,
  school: 16,
};
export const G = {
  asphalt: 0,
  paver: 1,
  soil: 2,
  grass: 3,
  concrete: 4,
  gravel: 5,
  paint: 6,
  maysa: 7,
  chim: 8,
  plita: 9,
};
export const C = (h) => {
  const c = new THREE.Color(h);
  return [c.r, c.g, c.b];
};
export const hash = (n) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};
export const pick = (a, n) => a[Math.floor(hash(n) * a.length)];

// ---------- yassi qatlamlar: yer, yo'l, chiziqlar bitta to'rda, chizilish tartibi bilan ----------
export class Flat {
  constructor() {
    this.p = [];
    this.c = [];
    this.i = [];
    this.l = [];
    this.n = 0;
  }
  v(x, z, c) {
    this.p.push(x, 0, z);
    this.c.push(c[0], c[1], c[2]);
    this.l.push(c[3] || 0);
    return this.n++;
  }
  quad(a, b, c, d, col) {
    const k = this.v(a[0], a[1], col);
    this.v(b[0], b[1], col);
    this.v(c[0], c[1], col);
    this.v(d[0], d[1], col);
    this.i.push(k, k + 2, k + 1, k, k + 3, k + 2);
  }
  disc(x, z, r, col, n = 12) {
    const k = this.v(x, z, col);
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * 6.2832;
      this.v(x + Math.cos(a) * r, z + Math.sin(a) * r, col);
      if (i) this.i.push(k, k + i + 1, k + i);
    }
  }
  poly(p, col) {
    const pts = [];
    for (let i = 0; i < p.length; i += 2) pts.push(new THREE.Vector2(p[i], p[i + 1]));
    const t = THREE.ShapeUtils.triangulateShape(pts, []),
      k = this.n;
    pts.forEach((q) => this.v(q.x, q.y, col));
    for (const [a, b, c] of t) {
      const s = (pts[b].x - pts[a].x) * (pts[c].y - pts[a].y) - (pts[c].x - pts[a].x) * (pts[b].y - pts[a].y);
      s > 0 ? this.i.push(k + a, k + c, k + b) : this.i.push(k + a, k + b, k + c);
    }
  }
  // chiziq bo'ylab lenta: off = o'qdan o'ngga siljish
  strip(p, off, w, col, s0 = 0, s1 = 1e9, dash = 0, gap = 0, caps = false) {
    let acc = 0;
    const h = w / 2;
    for (let i = 2; i < p.length; i += 2) {
      const ax = p[i - 2],
        az = p[i - 1],
        dx = p[i] - ax,
        dz = p[i + 1] - az,
        d = Math.hypot(dx, dz);
      if (d < 0.01) continue;
      const ux = dx / d,
        uz = dz / d,
        rx = -uz,
        rz = ux;
      const put = (a, b) => {
        const X = ax + ux * a + rx * off,
          Z = az + uz * a + rz * off,
          X2 = ax + ux * b + rx * off,
          Z2 = az + uz * b + rz * off;
        this.quad(
          [X - rx * h, Z - rz * h],
          [X2 - rx * h, Z2 - rz * h],
          [X2 + rx * h, Z2 + rz * h],
          [X + rx * h, Z + rz * h],
          col,
        );
      };
      const a = Math.max(0, s0 - acc),
        b = Math.min(d, s1 - acc);
      if (b > a) {
        if (!dash) put(a, b);
        else {
          const P = dash + gap;
          for (let s = Math.floor((acc + a) / P) * P; s < acc + b; s += P) {
            const q = Math.max(a, s - acc),
              e = Math.min(b, s + dash - acc);
            if (e > q) put(q, e);
          }
        }
      }
      if (caps) {
        if (i === 2) this.disc(ax, az, h, col);
        this.disc(p[i], p[i + 1], h, col);
      }
      acc += d;
    }
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('lay', new THREE.Float32BufferAttribute(this.l, 1));
    {
      const a = this.i,
        r = new Uint32Array(a.length);
      for (let i = 0, j = a.length - 3; j >= 0; i += 3, j -= 3) {
        r[i] = a[j];
        r[i + 1] = a[j + 1];
        r[i + 2] = a[j + 2];
      }
      g.setIndex(new THREE.BufferAttribute(r, 1));
    } // eng ustki qatlam birinchi: har piksel bir marta bo'yaladi
    const n = new Int8Array(this.n * 4);
    for (let i = 0; i < this.n; i++) n[i * 4 + 1] = 127;
    g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true));
    return new THREE.Mesh(g, mat);
  }
}
export const len = (p) => {
  let s = 0;
  for (let i = 2; i < p.length; i += 2) s += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
  return s;
};
export function groundFlat(d, rp) {
  const f = new Flat(),
    [x0, z0, x1, z1] = d.bounds,
    P = 900;
  const K = (r, g, b, l) => [r, g, b, l],
    soil = K(0.8, 0.84, 0.7, G.soil),
    AC = [
      K(1, 1, 1, G.maysa),
      K(1, 1, 1, G.maysa),
      K(0.86, 1.06, 0.9, G.maysa),
      K(0.12, 0.3, 0.36, G.concrete),
      K(0.85, 0.84, 0.82, G.gravel),
      K(1.05, 1, 0.8, G.grass),
      K(0.9, 0.34, 0.24, G.concrete),
      K(1.06, 1, 0.93, G.paver),
      K(1, 1, 1, G.asphalt),
    ];
  f.quad([x0 - P, z0 - P], [x1 + P, z0 - P], [x1 + P, z1 + P], [x0 - P, z1 + P], soil);
  for (const a of d.areas) f.poly(a.p, AC[a.k]);
  for (let i = 0; i < d.buildings.length; i++) {
    const b = d.buildings[i];
    if (b[0] % 10 !== 2) continue;
    const p = b.slice(3),
      n = p.length;
    f.strip(
      [...p, p[0], p[1]],
      0,
      b[0] > 9 ? 13 : 5.6,
      b[0] > 9 || hash(i) < 0.45 ? K(1, 0.98, 0.95, G.paver) : K(0.98, 0.96, 0.92, G.concrete),
      0,
      1e9,
      0,
      0,
      true,
    );
  } // do'konlar oldi yalang tuproq emas
  const walk = K(1, 1, 1, G.paver),
    path = K(1, 0.98, 0.94, G.plita),
    hoshiya = K(1.12, 1.1, 1.06, G.concrete), // maysa chetidagi oq bordyur
    verge = K(0.92, 0.9, 0.88, G.soil),
    kerb = K(0.9, 0.9, 0.9, G.concrete),
    asph = [
      K(1.34, 1.26, 1.15, 0),
      K(1.42, 1.33, 1.21, 0),
      K(1.58, 1.47, 1.33, 0),
      K(1.95, 1.8, 1.6, 0),
      K(2.15, 1.97, 1.72, 0),
    ],
    white = K(0.86, 0.86, 0.82, G.paint);
  const R = d.roads;
  for (const r of R) if (r.c === 5) f.strip(r.p, 0, r.w + 0.3, hoshiya, 0, 1e9, 0, 0, true);
  for (const r of R) if (r.c === 5) f.strip(r.p, 0, r.w, path, 0, 1e9, 0, 0, true);
  for (const r of R) if (r.c === 3) f.strip(r.p, 0, r.w + 2.4, verge, 0, 1e9, 0, 0, true);
  for (const r of R)
    if (r.c <= 2) f.strip(r.p, 0, r.w + [6.4, 5.4, 4.2][r.c] + 0.3, hoshiya, 0, 1e9, 0, 0, true);
  for (const r of R) if (r.c <= 2) f.strip(r.p, 0, r.w + [6.4, 5.4, 4.2][r.c], walk, 0, 1e9, 0, 0, true);
  for (const r of R) if (r.c <= 2) f.strip(r.p, 0, r.w + 0.5, kerb, 0, 1e9, 0, 0, true);
  for (const p of d.rails) f.strip(p, 0, 4.2, K(0.8, 0.77, 0.74, G.gravel), 0, 1e9, 0, 0, true);
  for (const r of R) if (r.c <= 4) f.strip(r.p, 0, r.w, asph[r.c], 0, 1e9, 0, 0, true);
  if (rp) {
    const P = rp.park,
      pl = K(0.8, 0.8, 0.76, G.paint);
    for (let i = 0; i < P.length; i += 3) {
      const s = Math.sin(P[i + 2]),
        c = Math.cos(P[i + 2]),
        at = (f, l) => [P[i] + s * f + c * l, P[i + 1] + c * f - s * l];
      f.strip([...at(-2.7, 0), ...at(2.7, 0)], 0, 2.72, asph[2]);
      for (const q of [1.33, -1.33]) f.strip([...at(-2.5, q), ...at(2.6, q)], 0, 0.1, pl);
      f.strip([...at(-2.55, -1.33), ...at(-2.55, 1.33)], 0, 0.1, pl);
    }
    for (const q of rp.fountains) f.disc(q[0], q[1], q[2] + 2.2, K(1, 0.98, 0.94, G.plita), 28);
    // keng ajratgich ichi: qora tuproq ustida gul
    for (const m of rp.medians) {
      const A = ajratgich(m);
      if (A) f.strip(m.p, 0, A.en, K(0.2, 0.3, 0.1, G.chim));
    }
    // gulzorlar: oq bordyur, ichida tuproq. Rangi uzoqdan ko'rinadigan gul rangi
    const Q = rp.gulzor || [];
    for (let i = 0; i < Q.length; i += 6) {
      const [x, z, h, L, W, t] = Q.slice(i, i + 6),
        rang = RANG[t].map((k) => [...BOYOQ[k], G.chim]);
      if (L === W) {
        f.disc(x, z, L / 2 + 0.16, hoshiya, 24);
        f.disc(x, z, L / 2, rang[0], 24);
        if (L > 3.5) f.disc(x, z, L / 2 - 1, rang[1], 20);
        continue;
      }
      const o = L / 2,
        p = [x - Math.cos(h) * o, z + Math.sin(h) * o, x + Math.cos(h) * o, z - Math.sin(h) * o],
        e = [
          x - Math.cos(h) * (o + 0.15),
          z + Math.sin(h) * (o + 0.15),
          x + Math.cos(h) * (o + 0.15),
          z - Math.sin(h) * (o + 0.15),
        ];
      f.strip(e, 0, W + 0.3, hoshiya);
      f.strip(p, 0, W, rang[0]);
    }
    // trotuardagi daraxt tagi: to'rtburchak hoshiyali tuproq
    const T = rp.tuvak || [];
    for (let i = 0; i < T.length; i += 3) {
      const s = Math.sin(T[i + 2]),
        c = Math.cos(T[i + 2]);
      for (const [r, k] of [
        [0.68, hoshiya],
        [0.55, K(0.1, 0.14, 0.06, G.chim)],
      ])
        f.strip([T[i] - s * r, T[i + 1] - c * r, T[i] + s * r, T[i + 1] + c * r], 0, r * 2, k);
    }
  }
  // chiziqlar
  for (const r of R) {
    if (r.c > 2) continue;
    const L = len(r.p),
      a = r.a,
      b = L - r.b;
    if (b - a < 4) continue;
    if (!r.o) {
      if (r.c === 0) {
        f.strip(r.p, -0.16, 0.13, white, a, b);
        f.strip(r.p, 0.16, 0.13, white, a, b);
      } else f.strip(r.p, 0, 0.13, white, a, b, 3, 5);
    }
    const lanes = r.o ? r.l : r.l / 2,
      lw = r.w / r.l;
    if (r.o) for (let i = 1; i < lanes; i++) f.strip(r.p, -r.w / 2 + lw * i, 0.13, white, a, b, 3, 5);
    else
      for (let i = 1; i < lanes; i++)
        for (const s of [1, -1]) f.strip(r.p, lw * i * s, 0.13, white, a, b, 3, 5);
    if (r.c <= 1) for (const s of [1, -1]) f.strip(r.p, (r.w / 2 - 0.3) * s, 0.12, white, a, b);
    if (r.b > 0 && L > 25)
      f.strip(r.p, r.o ? 0 : r.w / 4, r.o ? r.w - 0.8 : r.w / 2 - 0.5, white, b - 0.45, b);
    if (r.a > 0 && L > 25 && !r.o) f.strip(r.p, -r.w / 4, r.w / 2 - 0.5, white, a, a + 0.45);
  }
  for (const [x, z, h, w] of d.crossings) {
    const ux = Math.sin(h),
      uz = Math.cos(h);
    for (let o = -w / 2 + 0.6; o < w / 2 - 0.3; o += 1) {
      const X = x - uz * o,
        Z = z + ux * o;
      f.strip([X - ux * 1.9, Z - uz * 1.9, X + ux * 1.9, Z + uz * 1.9], 0, 0.5, white);
    }
  }
  for (const p of d.rails) {
    f.strip(p, 0, 2.5, K(0.62, 0.6, 0.57, G.concrete), 0, 1e9, 0.35, 0.75);
    for (const s of [0.76, -0.76]) f.strip(p, s, 0.13, K(0.2, 0.17, 0.15, G.concrete));
  }
  return f;
}

// ---------- binolar ----------
export class Solid {
  constructor() {
    this.p = [];
    this.n = [];
    this.t = [];
    this.c = [];
    this.i = [];
    this.k = 0;
  }
  quad(a, b, c, d, n, uv, layer, col, seed = 0) {
    // a,b past; c,d tepa (soat miliga teskari ko'rinishda a,b,c,d)
    for (const [q, u] of [
      [a, 0],
      [b, 1],
      [c, 2],
      [d, 3],
    ]) {
      this.p.push(q[0], q[1], q[2]);
      this.n.push(n[0] * 127, n[1] * 127, n[2] * 127, 0);
      this.t.push(uv[u * 2], uv[u * 2 + 1], layer, seed);
      this.c.push(col[0] * 255, col[1] * 255, col[2] * 255, 255);
    }
    const k = this.k;
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
    this.k += 4;
  }
  tri(a, b, c, n, uv, layer, col) {
    for (const [q, u] of [
      [a, 0],
      [b, 1],
      [c, 2],
    ]) {
      this.p.push(...q);
      this.n.push(n[0] * 127, n[1] * 127, n[2] * 127, 0);
      this.t.push(uv[u * 2], uv[u * 2 + 1], layer, 0);
      this.c.push(col[0] * 255, col[1] * 255, col[2] * 255, 255);
    }
    this.i.push(this.k, this.k + 1, this.k + 2);
    this.k += 3;
  }
  // devor: A->B, tashqi tomoni (dz,-dx)
  wall(ax, az, bx, bz, y0, y1, uv, layer, col, seed, y0b = y0, y1b = y1) {
    const dx = bx - ax,
      dz = bz - az,
      l = Math.hypot(dx, dz) || 1,
      n = [dz / l, 0, -dx / l];
    this.quad(
      [bx, y0b, bz],
      [ax, y0, az],
      [ax, y1, az],
      [bx, y1b, bz],
      n,
      [uv[1], uv[2], uv[0], uv[2], uv[0], uv[3], uv[1], uv[3]],
      layer,
      col,
      seed,
    );
  }
  box(cx, cy, cz, sx, sy, sz, rot, layer, col) {
    const c = Math.cos(rot),
      s = Math.sin(rot),
      q = (x, z) => [cx + x * c + z * s, cz - x * s + z * c];
    const P = [q(-sx / 2, -sz / 2), q(sx / 2, -sz / 2), q(sx / 2, sz / 2), q(-sx / 2, sz / 2)];
    for (let i = 0; i < 4; i++) {
      const a = P[i],
        b = P[(i + 1) % 4];
      this.wall(a[0], a[1], b[0], b[1], cy - sy / 2, cy + sy / 2, [0, 1, 0, 1], layer, col, 0);
    }
    const y = cy + sy / 2;
    this.quad(
      [P[3][0], y, P[3][1]],
      [P[2][0], y, P[2][1]],
      [P[1][0], y, P[1][1]],
      [P[0][0], y, P[0][1]],
      [0, 1, 0],
      [0, 0, 1, 0, 1, 1, 0, 1],
      layer,
      col,
    );
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.n), 4, true));
    g.setAttribute('auv', new THREE.Float32BufferAttribute(this.t, 4));
    g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(this.c), 4, true));
    g.setIndex(this.i);
    const m = new THREE.Mesh(g, mat);
    m.castShadow = m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    return m;
  }
}
const HOUSE = [0xffffff, 0xf6ead2, 0xe9f0ee, 0xffffff, 0xf0dcbc, 0xe8d6ba, 0xfff4dc, 0xdbe6dc, 0xf3ddd0].map(
    C,
  ),
  BRICKH = [0xd9a07c, 0xcf9270, 0xe0b48e, 0xc98a68, 0xe8c49c].map(C),
  FLATS = [0xffffff, 0xf0efec, 0xfaeed8, 0xe6edee, 0xf6e4d6].map(C),
  OFFICE = [0xffffff, 0xf6ecdc, 0xeef2f4, 0xf6e8d0, 0xfff2e2, 0xe4ecf2].map(C),
  CLASSIC = [0xffffff, 0xfff4e0, 0xf4ead8, 0xf6e2d2, 0xf0f2ea, 0xffe9c4].map(C),
  MODERN = [0xffffff, 0xf4ece0, 0xe6e9ec, 0xfff0dc].map(C);
const ROOF = [0xffffff, 0xe8e6e2, 0xf4f2ee, 0xdedcd8, 0xc4806a, 0x8fa6be, 0x93b09c, 0xffffff, 0xb77a66].map(
    C,
  ),
  GATE = [0x4e9670, 0x3b6fae, 0x8f5a3a, 0x5a6066, 0xb27f45].map(C),
  FENCE = [0xffffff, 0xf3e4c8, 0xeceae6, 0xf6ead4, 0xe2cfb4].map(C);
const mul = (c, k) => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
// uslub: 0 hovli, 1 g'isht hovli, 2 panel, 3 g'isht ko'p qavatli, 4 zamonaviy, 5 klassik, 6 ofis, 7 oynavand, 8 maktab, 9 garaj/ombor, 10 qurilish
const STY = [
  [LAYER.house, HOUSE, 3.2],
  [LAYER.house, BRICKH, 3.2],
  [LAYER.flat, FLATS, 3.3],
  [LAYER.brick, FLATS, 3.3],
  [LAYER.modern, MODERN, 3.4],
  [LAYER.classic, CLASSIC, 3.3],
  [LAYER.office, OFFICE, 3.4],
  [LAYER.glass, OFFICE, 3.6],
  [LAYER.school, OFFICE, 3.5],
  [LAYER.garage, OFFICE, 4],
  [LAYER.frame, [[1, 1, 1]], 4.2],
];
export const styleOf = (d, i) =>
  d.styles && d.styles[i] !== undefined ? d.styles[i] : [0, 2, 6, 0][d.buildings[i][0] % 10];
const AC = [0.86, 0.86, 0.83],
  GREY = [0.42, 0.44, 0.45];

// lod: 0 tafsilotli (konditsioner, balkon, soyabon), 1 o'rtacha, 2 uzoqdagi soddalashgan
export function addBuilding(s, b, id, st = 0, lod = 1) {
  const [k, h, lv] = b,
    p = b.slice(3),
    n = p.length / 2,
    P = (i) => [p[(i % n) * 2], p[(i % n) * 2 + 1]];
  if (k >= 10) return;
  if (k === 3) {
    // ayvon
    if (lod < 2)
      for (let i = 0; i < n; i++) {
        const a = P(i);
        s.box(a[0], h / 2, a[1], 0.22, h, 0.22, 0, LAYER.concrete, [0.9, 0.9, 0.9]);
      }
    roofFlat(s, p, h, LAYER.metal, pick(ROOF, id));
    for (let i = 0; i < n; i++) {
      const a = P(i),
        c = P(i + 1);
      s.wall(a[0], a[1], c[0], c[1], h - 0.35, h, [0, 1, 0, 1], LAYER.metal, pick(ROOF, id), 0);
    }
    return;
  }
  const [LY, PAL, bay] = STY[st],
    col = mul(pick(PAL, id), 0.88 + hash(id + 3) * 0.14),
    seed = Math.floor(hash(id + 9) * 90),
    house = k === 0;
  const cap = house || st === 10 ? 0 : 0.7,
    shop = k === 2 && lv <= 6 && st >= 5 && st <= 7,
    cc = st === 5 ? mul(col, 0.98) : mul(col, 0.95);
  let long = 0,
    li = 0;
  for (let i = 0; i < n; i++) {
    const a = P(i),
      c = P(i + 1),
      l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (l < 0.05) continue;
    if (l > long) {
      long = l;
      li = i;
    }
    const nb = l < 1.8 ? 0.02 : Math.max(1, Math.round(l / bay)),
      u0 = l < 1.8 ? 2.02 : (i * 2) % 4,
      top = h - cap;
    if (shop) {
      const g = Math.min(top, 3.5);
      s.wall(
        a[0],
        a[1],
        c[0],
        c[1],
        0,
        g,
        l < 5 ? [0, l, 0, 3.4] : [u0, u0 + nb, i % 4, (i % 4) + 1],
        l < 5 ? LAYER.concrete : LAYER.shop,
        l < 5 ? col : [0.95, 0.95, 0.95],
        seed,
      );
      if (top > g + 0.5)
        s.wall(
          a[0],
          a[1],
          c[0],
          c[1],
          g,
          top,
          [u0, u0 + nb, 0, Math.max(1, Math.round((top - g) / 3.4))],
          LY,
          col,
          seed,
        );
    } else if (st === 9) {
      const g = Math.min(top, 3.7);
      s.wall(
        a[0],
        a[1],
        c[0],
        c[1],
        0,
        g,
        l < 4 ? [0, l, 0, 3.4] : [u0, u0 + nb, (i + id) % 4, ((i + id) % 4) + 1],
        l < 4 ? LAYER.concrete : LAYER.garage,
        l < 4 ? col : [1, 1, 1],
        seed,
      );
      if (top > g + 0.1)
        s.wall(a[0], a[1], c[0], c[1], g, top, [0, l, 0, top - g], LAYER.concrete, col, seed);
    } else
      s.wall(
        a[0],
        a[1],
        c[0],
        c[1],
        0,
        top,
        [u0, u0 + nb, seed % 4, (seed % 4) + Math.max(1, lv)],
        LY,
        col,
        seed,
      );
    if (cap) s.wall(a[0], a[1], c[0], c[1], top, h, [0, l, 0, 0.7], LAYER.concrete, cc, 0);
    if (lod === 0 && l > 2.4) {
      // yaqin tafsilotlar
      const ux = (c[0] - a[0]) / l,
        uz = (c[1] - a[1]) / l,
        nx = uz,
        nz = -ux,
        rot = Math.atan2(-uz, ux),
        at = (t, o) => [a[0] + ux * t + nx * o, a[1] + uz * t + nz * o],
        bw = l / nb,
        fh = (top - (shop ? 3.5 : 0)) / Math.max(1, shop ? lv - 1 : lv),
        y0 = shop ? 3.5 : 0;
      const band = (y, t, o, cl, ly = LAYER.concrete) => {
        const m = at(l / 2, o / 2);
        s.box(m[0], y + t / 2, m[1], l + o, t, o, rot, ly, cl);
      };
      if (cap) band(h - 0.22, 0.24, st === 5 ? 0.42 : 0.16, cc);
      if (st === 5) {
        band(top - 0.15, 0.2, 0.26, cc);
        if (shop) band(3.45, 0.22, 0.22, cc);
      }
      if (!shop && st !== 9 && st !== 10) band(0, house ? 0.35 : 0.6, 0.07, [0.5, 0.48, 0.45]);
      const bal = st === 2 ? 1 : st === 3 || st === 4 ? 0 : -1;
      if (bal >= 0) {
        for (let q = 0; q < nb; q++) {
          const cu = u0 + q;
          if (cu % 2 !== bal) continue;
          for (let f = 1; f < lv; f++) {
            const w = bw * 0.8,
              y = y0 + fh * f + fh * 0.08,
              hh = fh * 0.8,
              cv = (seed % 4) + f,
              A = at((q + 0.1) * bw, 0.85),
              B = at((q + 0.9) * bw, 0.85),
              A0 = at((q + 0.1) * bw, 0),
              B0 = at((q + 0.9) * bw, 0);
            s.wall(
              A[0],
              A[1],
              B[0],
              B[1],
              y,
              y + hh,
              [cu + 0.1, cu + 0.9, cv + 0.08, cv + 0.88],
              LY,
              col,
              seed,
            );
            s.wall(B[0], B[1], B0[0], B0[1], y, y + hh, [0, 0.8, 0, 2], LAYER.concrete, mul(col, 0.9), 0);
            s.wall(A0[0], A0[1], A[0], A[1], y, y + hh, [0, 0.8, 0, 2], LAYER.concrete, mul(col, 0.9), 0);
            const Y = y + hh,
              t4 = [0, 0, 1, 0, 1, 1, 0, 1];
            s.quad(
              [A[0], Y, A[1]],
              [B[0], Y, B[1]],
              [B0[0], Y, B0[1]],
              [A0[0], Y, A0[1]],
              [0, 1, 0],
              t4,
              LAYER.concrete,
              col,
            );
            s.quad(
              [A0[0], y, A0[1]],
              [B0[0], y, B0[1]],
              [B[0], y, B[1]],
              [A[0], y, A[1]],
              [0, -1, 0],
              t4,
              LAYER.concrete,
              mul(col, 0.7),
            );
          }
        }
      }
      if (st !== 9 && st !== 10 && st !== 7)
        for (let q = 0; q < nb; q++)
          for (let f = shop ? 1 : 0; f < lv; f++) {
            const r = hash(id * 1.7 + i * 13.1 + q * 3.3 + f * 7.7);
            if (r < (house ? 0.07 : 0.12) && (house || f > 0) && (bal < 0 || (u0 + q) % 2 !== bal)) {
              const m = at((q + 0.86) * bw, 0.24),
                y = y0 + fh * (shop ? f - 1 : f) + fh * 0.2;
              s.box(m[0], Math.max(1.9, y + 0.3), m[1], 0.82, 0.56, 0.3, rot, LAYER.metal, AC);
            }
          }
      if (i === li && k === 1 && st !== 10)
        for (let q = 1; q < nb; q += 5) {
          const m = at((q + 0.5) * bw, 0.8);
          s.box(m[0], 2.55, m[1], 2.6, 0.16, 1.7, rot, LAYER.concrete, [0.75, 0.74, 0.72]);
          const w = at((q + 0.5) * bw, 0.06);
          s.box(w[0], 1.15, w[1], 1.5, 2.3, 0.12, rot, LAYER.metal, pick(GATE, id + q));
          s.box(m[0], 0.08, m[1], 2.4, 0.16, 1.5, rot, LAYER.concrete, [0.7, 0.69, 0.66]);
        }
      if (shop && l > 6 && hash(id + i * 5) < 0.4) {
        const w = Math.min(l * 0.6, 7),
          m = at(l * (0.3 + 0.4 * hash(id + i)), 0),
          ac = pick([0xa1262b, 0x1f5a3c, 0x28507f, 0xb5651d, 0xd9cdb0].map(C), id + i),
          q = (t, o, y) => [m[0] + ux * t + nx * o, y, m[1] + uz * t + nz * o];
        s.quad(
          q(w / 2, 1.5, 2.35),
          q(-w / 2, 1.5, 2.35),
          q(-w / 2, 0.05, 2.75),
          q(w / 2, 0.05, 2.75),
          [nx * 0.3, 0.95, nz * 0.3],
          [0, 0, 1, 0, 1, 1, 0, 1],
          LAYER.metal,
          ac,
        );
        s.quad(
          q(-w / 2, 1.5, 2.33),
          q(w / 2, 1.5, 2.33),
          q(w / 2, 0.05, 2.73),
          q(-w / 2, 0.05, 2.73),
          [0, -1, 0],
          [0, 0, 1, 0, 1, 1, 0, 1],
          LAYER.metal,
          mul(ac, 0.6),
        );
        s.quad(
          q(w / 2, 1.5, 2.12),
          q(-w / 2, 1.5, 2.12),
          q(-w / 2, 1.5, 2.35),
          q(w / 2, 1.5, 2.35),
          [nx, 0, nz],
          [0, 0, 1, 0, 1, 1, 0, 1],
          LAYER.metal,
          ac,
        );
      }
    }
  }
  if ((house || st === 9) && n === 4) {
    const q = [0, 1, 2, 3].map(P);
    let ok = true;
    for (let i = 0; i < 4; i++) {
      const a = q[i],
        o = q[(i + 1) % 4],
        c = q[(i + 2) % 4];
      if ((o[0] - a[0]) * (c[1] - o[1]) - (o[1] - a[1]) * (c[0] - o[0]) < 0.5) ok = false;
    }
    if (ok) {
      gable(s, q, h, pick(ROOF, id + 5), hash(id + 1) < 0.45, col);
      if (lod === 0 && house) roofBits(s, p, h + 0.5, id, 1);
      return;
    }
  }
  roofFlat(s, p, h, house ? LAYER.metal : LAYER.bitumen, house ? pick(ROOF, id + 5) : [0.95, 0.93, 0.9]);
  if (st === 10) return site(s, p, h, id, lod);
  if (lod === 0) roofBits(s, p, h, id, house ? 1 : 3 + (k === 1 ? 2 : 0), k === 1);
}
const inP = (x, z, p) => {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
    if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i])
      c = !c;
  return c;
};
function spots(p, id, cnt, m) {
  const o = [];
  let x0 = 1e9,
    z0 = 1e9,
    x1 = -1e9,
    z1 = -1e9;
  for (let i = 0; i < p.length; i += 2) {
    x0 = Math.min(x0, p[i]);
    x1 = Math.max(x1, p[i]);
    z0 = Math.min(z0, p[i + 1]);
    z1 = Math.max(z1, p[i + 1]);
  }
  for (let q = 0; q < cnt * 7 && o.length < cnt; q++) {
    const x = x0 + (x1 - x0) * hash(id * 3.1 + q * 1.37),
      z = z0 + (z1 - z0) * hash(id * 5.3 + q * 2.11);
    if (inP(x - m, z - m, p) && inP(x + m, z + m, p) && inP(x + m, z - m, p) && inP(x - m, z + m, p))
      o.push([x, z]);
  }
  return o;
}
function roofBits(s, p, h, id, cnt, flat) {
  // tomdagi konditsioner, suv baki, mo'ri, chiqish xonasi
  const rot = Math.atan2(-(p[3] - p[1]), p[2] - p[0]);
  spots(p, id, cnt, flat ? 1.6 : 0.9).forEach(([x, z], i) => {
    const r = hash(id + i * 9.7);
    if (flat && i < 2) {
      s.box(x, h + 1.1, z, 3, 2.2, 2.6, rot, LAYER.concrete, [0.85, 0.83, 0.8]);
      s.box(x, h + 2.25, z, 3.4, 0.14, 3, rot, LAYER.bitumen, [0.8, 0.8, 0.8]);
    } else if (cnt === 1) {
      if (r < 0.45) s.box(x, h + 0.5, z, 0.45, 1.3, 0.45, rot, LAYER.concrete, [0.78, 0.6, 0.5]);
    } else if (r < 0.5) s.box(x, h + 0.55, z, 1.5, 1.0, 1.0, rot, LAYER.metal, AC);
    else if (r < 0.72) {
      s.box(x, h + 0.2, z, 1.1, 0.4, 1.1, rot, LAYER.concrete, GREY);
      s.box(
        x,
        h + 1.05,
        z,
        1.2,
        1.3,
        1.2,
        rot + 0.785,
        LAYER.metal,
        pick([0x2f6fa8, 0xe8e8e4, 0x33363a].map(C), id + i),
      );
    } else s.box(x, h + 0.6, z, 0.6, 1.2, 0.6, rot, LAYER.concrete, [0.8, 0.78, 0.74]);
  });
}
function site(s, p, h, id, lod) {
  // qurilish: ustun uchlari, armatura, kran
  const rot = Math.atan2(-(p[3] - p[1]), p[2] - p[0]);
  if (lod < 2)
    spots(p, id, 9, 0.8).forEach(([x, z]) => {
      s.box(x, h + 0.7, z, 0.45, 1.4, 0.45, rot, LAYER.concrete, [0.8, 0.79, 0.77]);
      s.box(x, h + 1.75, z, 0.1, 0.9, 0.1, rot, LAYER.concrete, [0.45, 0.25, 0.16]);
    });
  if (h < 12 || hash(id + 2) < 0.35) return;
  let ax = p[0],
    az = p[1];
  const l = Math.hypot(p[2] - ax, p[3] - az) || 1,
    X = ax + ((p[3] - p[1]) / l) * 3,
    Z = az - ((p[2] - p[0]) / l) * 3,
    H = h + 12,
    Y = [0.86, 0.62, 0.12],
    a = hash(id) * 6.28;
  s.box(X, H / 2, Z, 1.1, H, 1.1, a, LAYER.metal, Y);
  const J = (o, L, y, t) => s.box(X + Math.cos(a) * o, y, Z - Math.sin(a) * o, L, t, 0.8, a, LAYER.metal, Y);
  J(12, 34, H + 0.6, 0.8);
  J(0, 1.2, H + 3, 4);
  s.box(X - Math.cos(a) * 5, H, Z + Math.sin(a) * 5, 2, 1.8, 1.4, a, LAYER.concrete, [0.7, 0.7, 0.7]);
  s.box(
    X + Math.cos(a) * 18,
    H - 5,
    Z - Math.sin(a) * 18,
    0.08,
    11,
    0.08,
    a,
    LAYER.concrete,
    [0.2, 0.2, 0.2],
  );
}
export function addFence(s, F, i) {
  const [ax, az, bx, bz, g] = [F[i], F[i + 1], F[i + 2], F[i + 3], F[i + 4]],
    id = Math.floor(ax / 30) * 31 + Math.floor(az / 30),
    l = Math.hypot(bx - ax, bz - az),
    y = g ? 2.35 : 2.0 + hash(id) * 0.25,
    col = g ? GATE[g - 1] : Math.floor(hash(id + 7) * 4) % 2 ? [1, 1, 1] : pick(FENCE, id + 2),
    rw = Math.floor(hash(id + 7) * 4),
    uv = g ? [0, 1, 0, 1] : [0, Math.max(1, Math.round(l / 3)), rw, rw + 1],
    ly = g ? LAYER.gate : LAYER.fence;
  const ex = ((bz - az) / l) * 0.12,
    ez = (-(bx - ax) / l) * 0.12;
  s.wall(ax + ex, az + ez, bx + ex, bz + ez, 0, y, uv, ly, col, 0);
  s.wall(bx - ex, bz - ez, ax - ex, az - ez, 0, y, uv, ly, col, 0);
  s.quad(
    [ax - ex, y, az - ez],
    [bx - ex, y, bz - ez],
    [bx + ex, y, bz + ez],
    [ax + ex, y, az + ez],
    [0, 1, 0],
    [0, 0, 1, 0, 1, 1, 0, 1],
    LAYER.concrete,
    col,
  );
}
export function addKerb(s, Q, i) {
  let [ax, az, bx, bz, sd] = [Q[i], Q[i + 1], Q[i + 2], Q[i + 3], Q[i + 4]];
  if (sd < 0) [ax, az, bx, bz] = [bx, bz, ax, az];
  const l = Math.hypot(bx - ax, bz - az),
    nx = ((bz - az) / l) * 0.09,
    nz = (-(bx - ax) / l) * 0.09,
    h = 0.13,
    kc = [0.95, 0.94, 0.92];
  s.wall(ax + nx, az + nz, bx + nx, bz + nz, 0, h, [0, l, 0, 0.2], LAYER.concrete, [0.8, 0.79, 0.77], 0);
  s.quad(
    [ax - nx, h * 0.6, az - nz],
    [bx - nx, h * 0.6, bz - nz],
    [bx + nx, h, bz + nz],
    [ax + nx, h, az + nz],
    [0, 1, 0],
    [0, 0, l, 0, l, 0.2, 0, 0.2],
    LAYER.concrete,
    kc,
  );
}
// O'rtadagi ajratgich: kulrang-sariq bordyur va to'q panjara (Andijon ko'chalariga xos)
export function addMedian(s, a, b, w, i, lod) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (l < 0.3) return;
  const ux = (b[0] - a[0]) / l,
    uz = (b[1] - a[1]) / l,
    rot = Math.atan2(-uz, ux),
    mx = (a[0] + b[0]) / 2,
    mz = (a[1] + b[1]) / 2,
    kc = i % 2 ? [0.93, 0.76, 0.2] : [0.78, 0.77, 0.74],
    W = Math.max(0.3, w - 0.35);
  if (W < 1.3) s.box(mx, 0.1, mz, l + 0.02, 0.2, Math.min(W, 0.7), rot, LAYER.concrete, kc);
  else
    for (const q of [1, -1])
      s.box(
        mx - uz * (W / 2 - 0.12) * q,
        0.1,
        mz + ux * (W / 2 - 0.12) * q,
        l + 0.02,
        0.2,
        0.24,
        rot,
        LAYER.concrete,
        kc,
      );
  if (lod > 1) return;
  const D = [0.09, 0.1, 0.11],
    M = [0.72, 0.6, 0.24];
  s.box(a[0], 0.62, a[1], 0.08, 1.24, 0.08, rot, LAYER.metal, D);
  for (const y of [1.14, 0.34]) s.box(mx, y, mz, l, 0.045, 0.045, rot, LAYER.metal, D);
  if (lod === 0) {
    const n = Math.max(3, Math.round(l / 0.42));
    for (let q = 1; q < n; q++)
      s.box(
        a[0] + (ux * (l * q)) / n,
        0.74,
        a[1] + (uz * (l * q)) / n,
        0.022,
        0.78,
        0.022,
        rot,
        LAYER.metal,
        M,
      );
  }
}
export function addPipe(s, D, i, lod) {
  // mahallalarning sariq gaz quvuri
  const [ax, az, bx, bz] = [D[i], D[i + 1], D[i + 2], D[i + 3]],
    l = Math.hypot(bx - ax, bz - az),
    rot = Math.atan2(-(bz - az), bx - ax),
    Y = [0.93, 0.7, 0.1];
  s.box((ax + bx) / 2, 2.42, (az + bz) / 2, l, 0.11, 0.11, rot, LAYER.metal, Y);
  s.box(ax, 1.2, az, 0.09, 2.4, 0.09, rot, LAYER.metal, Y);
}
export function addAriq(s, D, i) {
  // ariq: ikki labi va qorong'i tubi
  const [ax, az, bx, bz] = [D[i], D[i + 1], D[i + 2], D[i + 3]],
    l = Math.hypot(bx - ax, bz - az);
  if (l < 0.5) return;
  const nx = -(bz - az) / l,
    nz = (bx - ax) / l,
    rot = Math.atan2(-(bz - az), bx - ax),
    c = [0.8, 0.79, 0.76];
  for (const q of [0.27, -0.27])
    s.box((ax + bx) / 2 + nx * q, 0.06, (az + bz) / 2 + nz * q, l, 0.13, 0.11, rot, LAYER.concrete, c);
  const y = 0.025,
    w = 0.22;
  s.quad(
    [ax + nx * w, y, az + nz * w],
    [bx + nx * w, y, bz + nz * w],
    [bx - nx * w, y, bz - nz * w],
    [ax - nx * w, y, az - nz * w],
    [0, 1, 0],
    [0, 0, l, 0, l, 0.4, 0, 0.4],
    LAYER.concrete,
    [0.13, 0.17, 0.16],
  );
}
function roofFlat(s, p, h, layer, col) {
  const pts = [];
  for (let i = 0; i < p.length; i += 2) pts.push(new THREE.Vector2(p[i], p[i + 1]));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(pts, [])) {
    const A = pts[a],
      B = pts[b],
      D = pts[c],
      q = (B.x - A.x) * (D.y - A.y) - (D.x - A.x) * (B.y - A.y),
      T = q > 0 ? [A, D, B] : [A, B, D];
    s.tri(
      ...T.map((v) => [v.x, h, v.y]),
      [0, 1, 0],
      T.flatMap((v) => (layer === LAYER.metal ? [v.x * 1.333, v.y * 1.333] : [v.x / 2, v.y / 2])),
      layer,
      col,
    );
  }
}
function gable(s, q, h, col, hip, wallC) {
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (d(q[0], q[1]) < d(q[1], q[2])) q = [q[1], q[2], q[3], q[0]];
  const W = (d(q[1], q[2]) + d(q[3], q[0])) / 2,
    L = d(q[0], q[1]),
    rise = Math.min(2.6, W * 0.24),
    mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4,
    cz = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4;
  const o = q.map(([x, z]) => {
    const l = Math.hypot(x - cx, z - cz) || 1;
    return [x + ((x - cx) / l) * 0.5, z + ((z - cz) / l) * 0.5];
  });
  let e0 = mid(o[3], o[0]),
    e1 = mid(o[1], o[2]);
  if (hip) {
    const t = Math.min(0.45, (W * 0.5) / L),
      a = e0,
      b = e1;
    e0 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    e1 = [b[0] + (a[0] - b[0]) * t, b[1] + (a[1] - b[1]) * t];
  }
  const y = h - 0.05,
    Y = h + rise,
    sl = Math.hypot(W / 2, rise) * 1.333,
    side = (a, b, c, e) => {
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        l = Math.hypot(dx, dz) || 1,
        r = W / 2,
        m = Math.hypot(rise, r),
        n = [(dz / l) * (rise / m), r / m, (-dx / l) * (rise / m)];
      s.quad(
        [b[0], y, b[1]],
        [a[0], y, a[1]],
        [e[0], Y, e[1]],
        [c[0], Y, c[1]],
        n,
        [l * 1.333, 0, 0, 0, 0, sl, l * 1.333, sl],
        LAYER.metal,
        col,
      );
    };
  side(o[0], o[1], e1, e0);
  side(o[2], o[3], e0, e1);
  const end = (a, b, e) => {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      l = Math.hypot(dx, dz) || 1,
      n = hip ? [(dz / l) * 0.5, 0.86, (-dx / l) * 0.5] : [dz / l, 0, -dx / l];
    s.tri(
      [b[0], y, b[1]],
      [a[0], y, a[1]],
      [e[0], Y, e[1]],
      n,
      [l * 1.333, 0, 0, 0, l * 0.667, sl],
      hip ? LAYER.metal : LAYER.concrete,
      hip ? col : wallC,
    );
  };
  end(o[1], o[2], e1);
  end(o[3], o[0], e0);
}

export function buildBridge(d, s) {
  const con = [0.86, 0.85, 0.82];
  for (const b of d.bridges) {
    const n = b.h.length,
      { L, R } = b;
    for (let i = 1; i < n; i++) {
      const h0 = b.h[i - 1],
        h1 = b.h[i],
        lo = (h) => (h < 3.4 ? -0.1 : h - 1.25),
        pr = (h) => h + Math.min(0.95, h * 3);
      for (const [E, f] of [
        [L, 1],
        [R, 0],
      ]) {
        const a = f ? E[i - 1] : E[i],
          c = f ? E[i] : E[i - 1],
          ha = f ? h0 : h1,
          hc = f ? h1 : h0;
        s.wall(
          a[0],
          a[1],
          c[0],
          c[1],
          lo(ha),
          pr(ha),
          [0, 6, 0, 1.6],
          LAYER.concrete,
          con,
          0,
          lo(hc),
          pr(hc),
        );
        s.wall(c[0], c[1], a[0], a[1], hc, pr(hc), [0, 6, 0, 0.9], LAYER.concrete, con, 0, ha, pr(ha));
      }
      if (h0 >= 3.4 || h1 >= 3.4)
        s.quad(
          [L[i - 1][0], lo(h0), L[i - 1][1]],
          [L[i][0], lo(h1), L[i][1]],
          [R[i][0], lo(h1), R[i][1]],
          [R[i - 1][0], lo(h0), R[i - 1][1]],
          [0, -1, 0],
          [0, 0, 2, 0, 2, 3, 0, 3],
          LAYER.concrete,
          con,
        );
      const road = (o0, o1, y, col) => {
        const m = (E0, E1, t) => [E0[0] + (E1[0] - E0[0]) * t, E0[1] + (E1[1] - E0[1]) * t],
          a = m(L[i - 1], R[i - 1], o0),
          c = m(L[i], R[i], o0),
          e = m(L[i], R[i], o1),
          g = m(L[i - 1], R[i - 1], o1);
        s.quad(
          [g[0], h0 + y, g[1]],
          [e[0], h1 + y, e[1]],
          [c[0], h1 + y, c[1]],
          [a[0], h0 + y, a[1]],
          [0, 1, 0],
          [o1 * 9.6, i * 6, o1 * 9.6, i * 6 + 6, o0 * 9.6, i * 6 + 6, o0 * 9.6, i * 6],
          y ? LAYER.concrete : LAYER.asphalt,
          col,
        );
      };
      road(0, 1, 0, [1, 1, 1]);
      if (i % 2)
        for (const t of [0.345, 0.655])
          road(
            t - 0.008,
            t + 0.008,
            0.03,
            [1.35, 1.35, 1.3].map((v) => Math.min(1, v)),
          );
      road(0.045, 0.058, 0.03, [1, 1, 1]);
      road(0.942, 0.955, 0.03, [1, 1, 1]);
    }
    for (let i = 6; i < n - 6; i += 5)
      if (b.h[i] > 3.6) {
        const x = b.p[i * 2],
          z = b.p[i * 2 + 1],
          r = Math.atan2(b.p[i * 2 + 2] - b.p[i * 2 - 2], b.p[i * 2 + 3] - b.p[i * 2 - 1]),
          H = b.h[i] - 1.25;
        s.box(x, (H - 0.8) / 2, z, 1.2, H - 0.8, 1.1, r, LAYER.concrete, con);
        s.box(x, H - 0.4, z, 8.2, 0.8, 1.3, r, LAYER.concrete, con);
      }
  }
}
