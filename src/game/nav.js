// GPS: yo'llar grafi va A* qidiruv
export class Nav {
  constructor(map) {
    this.map = map;
    this.ids = new Map();
    this.X = [];
    this.Z = [];
    this.E = []; // [tugun, uzunlik, teskari yo'nalishmi]
    const link = (p, o) => {
      for (let i = 2; i < p.length; i += 2) {
        const a = this.id(p[i - 2], p[i - 1]),
          b = this.id(p[i], p[i + 1]),
          l = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
        this.E[a].push([b, l, false]);
        this.E[b].push([a, l, !!o]);
      }
    };
    for (const r of map.d.roads) if (r.c <= 4) link(r.p, r.o);
    for (const b of map.d.bridges) link(b.p, 1);
    this.stitch();
    // devor ustidan yoki xarita chetidan o'tadigan bo'laklar: faqat boshqa yo'l bo'lmasa
    const [x0, z0, x1, z1] = map.d.bounds,
      rim = (i) => Math.min(this.X[i] - x0, x1 - this.X[i], this.Z[i] - z0, z1 - this.Z[i]) < 12;
    this.E.forEach((L, i) => {
      for (const e of L) {
        const q = [this.X[i], this.Z[i], this.X[e[0]], this.Z[e[0]]];
        if (rim(i) || rim(e[0]) || this.blocked(...q) || this.posted(...q)) e[1] += 600;
      }
    });
  }
  // Uchi boshqa yo'lning o'rtasiga taqalgan (umumiy nuqtasi yo'q) ko'chalarni ulaydi
  stitch() {
    const join = (i, j, l, rev) => {
        this.E[i].push([j, l, rev[0]]);
        this.E[j].push([i, l, rev[1]]);
      },
      ends = [];
    for (const r of this.map.d.roads)
      if (r.c <= 4)
        for (const k of [0, r.p.length - 2]) {
          const i = this.id(r.p[k], r.p[k + 1]);
          // ikki kirish yo'lining umumiy uchi ham uch hisoblanadi
          if (new Set(this.E[i].map((e) => e[0])).size === 1) ends.push([i, r]);
        }
    for (const [i, r] of ends) {
      const x = this.X[i],
        z = this.Z[i];
      let bd = Infinity,
        best = null;
      this.map.road.each(x, z, 14, (q) => {
        if (q.r === r || (q.ax === x && q.az === z) || (q.bx === x && q.bz === z)) return;
        if (q.h0 !== undefined && Math.max(q.h0, q.h1) > 0.6) return;
        const dx = q.bx - q.ax,
          dz = q.bz - q.az,
          t = Math.max(0, Math.min(1, ((x - q.ax) * dx + (z - q.az) * dz) / (dx * dx + dz * dz || 1))),
          d = Math.hypot(x - q.ax - dx * t, z - q.az - dz * t) - q.r.w / 2;
        if (d < bd) {
          bd = d;
          best = { q, x: q.ax + dx * t, z: q.az + dz * t };
        }
      });
      if (!best || bd > 5) continue;
      const { q } = best,
        a = this.id(q.ax, q.az),
        b = this.id(q.bx, q.bz),
        m = this.id(best.x, best.z),
        one = !!q.r.o;
      join(i, m, Math.hypot(best.x - x, best.z - z), [false, false]);
      if (m !== a) join(a, m, Math.hypot(best.x - q.ax, best.z - q.az), [false, one]);
      if (m !== b) join(m, b, Math.hypot(best.x - q.bx, best.z - q.bz), [false, one]);
    }
  }
  id(x, z) {
    const k = x + ',' + z;
    let i = this.ids.get(k);
    if (i === undefined) {
      this.ids.set(k, (i = this.X.length));
      this.X.push(x);
      this.Z.push(z);
      this.E.push([]);
    }
    return i;
  }
  snap(x, z, y = null) {
    return this.map.nearestRoad(x, z, 60, 4, y) || this.map.nearestRoad(x, z, 220, 4);
  }
  // Kesma past devor, panjara yoki ajratgichni kesib o'tadimi
  // y: ko'prik ustidagi kabi balandlik. Berilmasa yerdagi devorlar
  blocked(ax, az, bx, bz, y = 0) {
    const rx = bx - ax,
      rz = bz - az;
    let hit = false;
    this.map.walls.each((ax + bx) / 2, (az + bz) / 2, Math.hypot(rx, rz) / 2 + 1, (w) => {
      if (hit || (y > 1.5 ? y > w.y1 - 0.2 || y + 1 < w.y0 : w.y1 < 0.3 || w.y0 > 1)) return;
      const sx = w.bx - w.ax,
        sz = w.bz - w.az,
        den = rx * sz - rz * sx;
      if (Math.abs(den) < 1e-6) return;
      const a = ((w.ax - ax) * sz - (w.az - az) * sx) / den,
        b = ((w.ax - ax) * rz - (w.az - az) * rx) / den;
      hit = a > 0 && a < 1 && b >= 0 && b <= 1;
    });
    return hit;
  }
  // Yo'l o'rtasida turgan ustun (masalan, yer usti o'tish yo'li tayanchi)
  posted(ax, az, bx, bz) {
    const dx = bx - ax,
      dz = bz - az,
      L = dx * dx + dz * dz || 1;
    let hit = false;
    this.map.posts.each((ax + bx) / 2, (az + bz) / 2, Math.sqrt(L) / 2 + 2, (p) => {
      const t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / L));
      if (Math.hypot(p.x - ax - dx * t, p.z - az - dz * t) < p.r + 0.7) hit = true;
    });
    return hit;
  }
  // Joy yaqinidagi yo'l cheti: yo'lovchi shu yerda turadi. Tor yo'lakdan ko'ra ko'cha afzal.
  curb(x, z, tx = x, tz = z) {
    for (const q of [this.map.nearestRoad(x, z, 45, 3, 0), this.map.nearestRoad(x, z, 60, 4, 0)]) {
      if (!q || q.d > 45) continue;
      const s = (tx - q.x) * -q.uz + (tz - q.z) * q.ux >= 0 ? 1 : -1;
      for (const o of [s * (q.q.r.w / 2 + 1), -s * (q.q.r.w / 2 + 1), s * (q.q.r.w / 2 - 0.4)]) {
        const [X, Z] = this.map.free(q.x - q.uz * o, q.z + q.ux * o, 0.4);
        if (Math.hypot(X - q.x, Z - q.z) < q.q.r.w / 2 + 3 && !this.blocked(q.x, q.z, X, Z))
          return { x: X, z: Z };
      }
    }
    return null;
  }
  // walk: piyoda uchun bir tomonlama yo'l cheklovi yo'q. h: mashina yo'nalishi, orqaga burilish oxirgi chora. Qaytaradi: { p: [x,z,...], len } yoki null
  route(ax, az, bx, bz, { walk = false, y = null, by = 0, h = null } = {}) {
    const A = this.snap(ax, az, y),
      B = this.snap(bx, bz, by || 0);
    if (!A || !B) return null;
    const n = (q, e) => this.ids.get(e ? q.q.bx + ',' + q.q.bz : q.q.ax + ',' + q.q.az),
      a0 = n(A, 0),
      a1 = n(A, 1),
      b0 = n(B, 0),
      b1 = n(B, 1),
      d = (i, q) => Math.hypot(this.X[i] - q.x, this.Z[i] - q.z),
      out = (p) => {
        let len = 0;
        for (let i = 2; i < p.length; i += 2) len += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
        return { p, len };
      };
    if (a0 === undefined || b0 === undefined) return null;
    const oneA = A.q.r.o && !walk,
      oneB = B.q.r.o && !walk;
    // bitta bo'lakning o'zida
    if (A.q === B.q && (!oneA || (B.x - A.x) * A.ux + (B.z - A.z) * A.uz >= 0))
      return out([A.x, A.z, B.x, B.z]);
    const goal = new Map([[b0, d(b0, B)]]);
    if (!oneB) goal.set(b1, d(b1, B));
    const G = new Map(),
      from = new Map(),
      done = new Set(),
      heap = [],
      push = (i, g, f) => {
        if (g >= (G.get(i) ?? Infinity)) return;
        G.set(i, g);
        from.set(i, f);
        let c = heap.length;
        const it = [g + Math.hypot(this.X[i] - B.x, this.Z[i] - B.z), i];
        heap.push(it);
        while (c) {
          const u = (c - 1) >> 1;
          if (heap[u][0] <= it[0]) break;
          heap[c] = heap[u];
          c = u;
        }
        heap[c] = it;
      },
      pop = () => {
        const top = heap[0],
          it = heap.pop();
        if (heap.length) {
          let c = 0;
          for (;;) {
            let k = 2 * c + 1;
            if (k >= heap.length) break;
            if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++;
            if (heap[k][0] >= it[0]) break;
            heap[c] = heap[k];
            c = k;
          }
          heap[c] = it;
        }
        return top;
      };
    const fwd = h === null ? 0 : A.ux * Math.sin(h) + A.uz * Math.cos(h);
    push(a1, d(a1, A) + (fwd < -0.3 ? 120 : 0), -1);
    if (!oneA) push(a0, d(a0, A) + (fwd > 0.3 ? 120 : 0), -1);
    let best = Infinity,
      end = -1;
    while (heap.length) {
      const [f, i] = pop();
      if (f >= best) break;
      if (done.has(i)) continue;
      done.add(i);
      const g = G.get(i);
      if (goal.has(i) && g + goal.get(i) < best) {
        best = g + goal.get(i);
        end = i;
      }
      for (const [j, l, rev] of this.E[i]) if (!done.has(j) && (walk || !rev)) push(j, g + l, i);
    }
    if (end < 0) return null;
    const p = [B.z, B.x];
    for (let i = end; i >= 0; i = from.get(i)) p.push(this.Z[i], this.X[i]);
    p.push(A.z, A.x);
    return out(p.reverse());
  }
}
// Yo'ldan qancha uzoqlashilgan va qancha qolgan
export function along(p, x, z) {
  let bd = Infinity,
    left = 0,
    total = 0,
    at = 0;
  for (let i = 2; i < p.length; i += 2) {
    const dx = p[i] - p[i - 2],
      dz = p[i + 1] - p[i - 1],
      l = Math.hypot(dx, dz),
      t = l ? Math.max(0, Math.min(1, ((x - p[i - 2]) * dx + (z - p[i - 1]) * dz) / (l * l))) : 0,
      d = Math.hypot(x - p[i - 2] - dx * t, z - p[i - 1] - dz * t);
    if (d < bd) {
      bd = d;
      at = total + l * t;
    }
    total += l;
  }
  left = total - at;
  return { off: bd, left };
}
