// Yuradigan odamlar: trotuar bo'ylab yuradi, zebradan o'tadi, mashinadan qochadi.
// Bu faylda faqat mantiq. Chizish: src/people-view.js
import { clear } from './traffic.js';
import { KINDS, kindOf } from './odamlar.js';
import { SELLER } from './rasta.js';
import { Track } from './poyezd.js';

const R = 0.32, // odam radiusi
  WANT = 1.7, // yo'l chetidan qancha ichkarida yuriladi
  CELL = 30,
  wrap = (a) => ((((a + Math.PI) % 6.28319) + 6.28319) % 6.28319) - Math.PI;

// Trotuarlar: yo'llarning ikki cheti va yo'lkalar. Yaqin kelinganda bo'lak-bo'lak quriladi.
export class Walks {
  constructor(map, zebras = []) {
    this.map = map;
    this.L = []; // chiziqlar: { X, Z, n, c }
    this.grid = new Map();
    this.todo = new Map(); // katak -> hali qurilmagan yo'llar
    this.Z = zebras;
    if (map.d.rails) this.rail = map.track ||= new Track(map.d);
    map.d.roads.forEach((r) => {
      const q = { r, done: false },
        seen = new Set();
      for (let i = 0; i < r.p.length; i += 2) {
        const k = Math.floor(r.p[i] / 120) * 10007 + Math.floor(r.p[i + 1] / 120);
        if (seen.has(k)) continue;
        seen.add(k);
        const T = this.todo.get(k);
        T ? T.push(q) : this.todo.set(k, [q]);
      }
    });
  }
  // atrofdagi yo'llarni quradi. ms: shundan ko'p vaqt olmaydi. Hammasi tayyor bo'lsa true
  prepare(x, z, r, ms = 2) {
    const t0 = performance.now();
    for (let i = Math.floor((x - r) / 120); i <= Math.floor((x + r) / 120); i++)
      for (let j = Math.floor((z - r) / 120); j <= Math.floor((z + r) / 120); j++) {
        const k = i * 10007 + j,
          T = this.todo.get(k);
        if (!T) continue;
        while (T.length) {
          const q = T.pop();
          if (q.done) continue;
          q.done = true;
          this.road(q.r);
          if (performance.now() - t0 > ms) return false;
        }
        this.todo.delete(k);
      }
    return true;
  }
  ok(x, z, c) {
    if (!clear(this.map, x, z, 0, R + 0.1) || this.map.inside(x, z)) return false;
    // boshqa yo'lning ustiga tushib qolmasin (hovli yo'lida yursa bo'ladi)
    const q = this.map.nearestRoad(x, z, 9, c === 5 ? 3 : 4, 0);
    return !q || q.d > 0.35;
  }
  // temiryo'lni faqat ko'ndalang kesib o'tsa bo'ladi, rels ustida yurilmaydi
  along(x, z, ux, uz) {
    const q = this.rail?.near(x, z, 2.4);
    return !!q && Math.abs(ux * q.uz - uz * q.ux) < 0.6;
  }
  road(r) {
    const p = r.p,
      S = [];
    // 1 metrli nuqtalar
    for (let i = 2; i < p.length; i += 2) {
      const dx = p[i] - p[i - 2],
        dz = p[i + 1] - p[i - 1],
        l = Math.hypot(dx, dz);
      if (l < 0.05) continue;
      const n = Math.max(1, Math.round(l));
      for (let k = i === 2 ? 0 : 1; k <= n; k++)
        S.push([p[i - 2] + (dx * k) / n, p[i - 1] + (dz * k) / n, dx / l, dz / l]);
    }
    const sides = r.c === 5 ? [0] : r.o ? [1] : [1, -1];
    for (const s of sides) {
      const e = r.c === 5 ? 0 : r.w / 2,
        want = s ? e + WANT : 0;
      let L = null,
        was = want;
      const end = () => {
        if (L && L.X.length > 14) this.add(L);
        L = null;
        was = want;
      };
      for (const [x, z, ux, uz] of S) {
        let best = null;
        for (let k = 0; k < 13; k++) {
          const o = want + (k & 1 ? 1 : -1) * Math.ceil(k / 2) * 0.3;
          if (s && o < e + 0.7) continue;
          if (L && Math.abs(o - was) > 0.65) continue;
          if (
            this.ok(x - uz * o * (s || 1), z + ux * o * (s || 1), r.c) &&
            !this.along(x - uz * o * (s || 1), z + ux * o * (s || 1), ux, uz)
          ) {
            best = o;
            break;
          }
        }
        if (best === null) {
          end();
          continue;
        }
        L ||= { X: [], Z: [], c: r.c };
        was = best;
        L.X.push(x - uz * best * (s || 1));
        L.Z.push(z + ux * best * (s || 1));
      }
      end();
    }
  }
  add(L) {
    L.n = L.X.length;
    L.id = this.L.length;
    this.L.push(L);
    for (let i = 0; i < L.n; i++) {
      const k = Math.floor(L.X[i] / CELL) * 10007 + Math.floor(L.Z[i] / CELL),
        q = this.grid.get(k);
      q ? q.push([L, i]) : this.grid.set(k, [[L, i]]);
    }
  }
  near(x, z, r, fn) {
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++)
      for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++)
        for (const [L, k] of this.grid.get(i * 10007 + j) || []) {
          const d = Math.hypot(L.X[k] - x, L.Z[k] - z);
          if (d <= r) fn(L, k, d);
        }
  }
  // ikki nuqta orasida to'siq va yo'l yo'qmi. road: yo'lni kesib o'tsa ham bo'ladi
  line(ax, az, bx, bz, road) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.6) || 1;
    for (let i = 1; i < n; i++) {
      const x = ax + ((bx - ax) * i) / n,
        z = az + ((bz - az) * i) / n;
      if (road ? !clear(this.map, x, z, 0, R) || this.map.inside(x, z) : !this.ok(x, z, 5)) return false;
    }
    return true;
  }
  // zebraning ikki uchi
  ends(q) {
    if (q.ends) return q.ends;
    const ux = Math.sin(q.h),
      uz = Math.cos(q.h),
      o = q.w / 2 + 0.9;
    return (q.ends = [
      [q.x - uz * o, q.z + ux * o],
      [q.x + uz * o, q.z - ux * o],
    ]);
  }
  // zebradan o'tish yo'li: [[x, z, zebra], ...] va qaysi trotuarga chiqishi; bo'lmasa null
  crossing(q, x, z) {
    const E = this.ends(q),
      a = Math.hypot(E[0][0] - x, E[0][1] - z) < Math.hypot(E[1][0] - x, E[1][1] - z) ? 0 : 1,
      P = [[...E[a], null]];
    let cur = q,
      out = E[1 - a];
    if (!this.line(x, z, ...E[a], true)) return null;
    for (let k = 0; k < 3; k++) {
      if (!this.line(P.at(-1)[0], P.at(-1)[1], ...out, true)) return null;
      P.push([...out, cur]);
      let to = null,
        bd = 7;
      this.near(...out, 7, (L, i, d) => {
        if (d < bd && this.line(...out, L.X[i], L.Z[i], false)) {
          bd = d;
          to = [L, i];
        }
      });
      if (to) return { P, to };
      // ajratgichli ko'cha: narigi yarmining zebrasi
      const nx = this.Z.find((e) => {
        if (e === cur || P.some((p) => p[2] === e)) return false;
        const F = this.ends(e);
        return F.some((f) => Math.hypot(f[0] - out[0], f[1] - out[1]) < 7);
      });
      if (!nx) return null;
      const F = this.ends(nx),
        b =
          Math.hypot(F[0][0] - out[0], F[0][1] - out[1]) < Math.hypot(F[1][0] - out[0], F[1][1] - out[1])
            ? 0
            : 1;
      if (!this.line(...out, ...F[b], true)) return null;
      P.push([...F[b], null]);
      out = F[1 - b];
      cur = nx;
    }
    return null;
  }
}

export class People {
  // kinds: modeli bor odam turlari
  constructor(walks, { rng = Math.random, max = 40, kinds = ['erkak'] } = {}) {
    Object.assign(this, { W: walks, map: walks.map, rng, max, kinds, all: [], n: 0 });
    this.R = { spawn: 62, gone: 135, view: 118 };
    this.onHit = () => {}; // (odam, tezlik): o'yinchi mashinasi urdi
    this.last = null;
    this.idle = new Map(); // turgan odam raqami -> odam
    this.S = null;
  }
  // Bizneslar oldida turganlar. D: [x, z, h, raqam, y, ...], cells: 60 metrli kataklar
  statics(D, cells) {
    this.S = { D, cells };
  }
  dress(p) {
    const K = KINDS[(p.kind = kindOf(p.look, this.kinds))];
    p.size *= K.size;
    p.sp *= K.sp;
    p.kid = p.kind === 'bola';
    return p;
  }
  idlers(x, z) {
    if (!this.S || (this.sx !== undefined && Math.hypot(x - this.sx, z - this.sz) < 7)) return;
    this.sx = x;
    this.sz = z;
    const { D, cells } = this.S,
      r = 105;
    for (let i = Math.floor((x - r) / 60); i <= Math.floor((x + r) / 60); i++)
      for (let j = Math.floor((z - r) / 60); j <= Math.floor((z + r) / 60); j++)
        for (const o of cells.get(i * 10007 + j) || []) {
          if (this.idle.has(o) || Math.hypot(D[o] - x, D[o + 1] - z) > r) continue;
          const p = {
            id: this.n++,
            o1: o,
            x: D[o],
            z: D[o + 1],
            y: D[o + 4] || 0,
            h: D[o + 2],
            v: 0,
            ph: 0,
            st: 'idle',
            fall: 0,
            look: D[o + 3],
            react: 0.12 + ((D[o + 3] * 13) % 10) / 9,
            size: 0.94 + ((D[o + 3] * 37) % 10) / 100,
            sp: 1.3,
            side: 0.3,
            o: 0,
            d: 1,
            seen: new Set(),
          };
          this.idle.set(o, p);
          this.all.push(this.dress(p));
        }
  }
  spawn(L, k) {
    const { rng } = this,
      p = {
        id: this.n++,
        x: L.X[k],
        z: L.Z[k],
        y: 0,
        h: 0,
        L,
        k,
        d: rng() < 0.5 ? 1 : -1,
        o: 0, // chiziqdan yon tomonga siljish
        side: 0.15 + rng() * 0.45,
        sp: 1.05 + rng() * 0.55,
        v: 0,
        ph: rng() * 6,
        st: 'walk',
        t: 0,
        fall: 0, // 0 tik, 1 yotibdi
        look: Math.floor(rng() * 1000),
        react: 0.12 + rng() * 1.1, // mashinani qancha oldin payqaydi, s
        size: 0.93 + rng() * 0.12,
        seen: new Set(),
      };
    if (k < 3) p.d = 1;
    if (k > L.n - 4) p.d = -1;
    p.h = Math.atan2(this.dir(p)[0], this.dir(p)[1]);
    this.all.push(this.dress(p));
    return p;
  }
  dir(p) {
    const { L } = p,
      a = Math.max(0, Math.min(L.n - 2, Math.floor(p.k))),
      dx = L.X[a + 1] - L.X[a],
      dz = L.Z[a + 1] - L.Z[a],
      l = Math.hypot(dx, dz) || 1;
    return [(dx / l) * p.d, (dz / l) * p.d];
  }
  populate(env, fill) {
    const { x, z } = env,
      { spawn, gone, view } = this.R;
    for (let i = this.all.length - 1; i >= 0; i--) {
      const p = this.all[i],
        d = Math.hypot(p.x - x, p.z - z);
      if (d > (p.st === 'idle' ? 118 : gone) || fill) this.remove(i);
    }
    this.idlers(x, z);
    let left = fill ? 300 : 1;
    // har uchinchi odam zebra tomon yuradi, aks holda chekkadagi o'tish joylari bo'm-bo'sh qoladi
    const Z0 = this.W.Z.filter((q) => {
      const l = Math.hypot(q.x - x, q.z - z);
      return l > (fill ? 0 : spawn - 12) && l < gone - 6;
    });
    while (this.all.length - this.idle.size < this.max && left-- > 0) {
      const a = this.rng() * 6.283,
        q = fill ? 8 + this.rng() * (view - 10) : spawn + this.rng() * (gone - 8 - spawn),
        aim = Z0.length && this.rng() < 0.33 ? Z0[Math.floor(this.rng() * Z0.length)] : null,
        far = aim ? aim.w / 2 + 6 + this.rng() * 14 : 0,
        X = aim ? aim.x + Math.sin(a) * far : x + Math.sin(a) * q,
        Z = aim ? aim.z + Math.cos(a) * far : z + Math.cos(a) * q;
      let best = null,
        bd = 99;
      this.W.near(X, Z, 16, (L, k, d) => {
        const e = d + [0, 0, 2, 5, 11, 4][L.c] + this.rng() * 8;
        if (e < bd) {
          bd = e;
          best = [L, k];
        }
      });
      if (!best) continue;
      const [L, k] = best,
        d = Math.hypot(L.X[k] - x, L.Z[k] - z);
      if (d < 6 || d > gone - 4 || (!fill && d < view && env.sees(L.X[k], L.Z[k], 1))) continue;
      if (this.all.some((p) => Math.hypot(p.x - L.X[k], p.z - L.Z[k]) < 2)) continue;
      const p = this.spawn(L, k);
      if (aim && k > 3 && k < L.n - 5) {
        const [ux, uz] = this.dir(p);
        if (ux * (aim.x - p.x) + uz * (aim.z - p.z) < 0) {
          p.d = -p.d;
          p.h += Math.PI;
        }
      }
    }
  }
  remove(i) {
    this.release(this.all[i]);
    if (this.all[i].o1 !== undefined) this.idle.delete(this.all[i].o1);
    this.all.splice(i, 1);
  }
  release(p) {
    if (p.zebra) p.zebra.busy--;
    p.zebra = null;
  }
  // env: { x, z, sees, v, drive, man, cars, block }. block ga yo'ldagi odamlar yoziladi
  step(dt, t, env) {
    const ready = this.W.prepare(env.x, env.z, 125, this.last ? 2 : 400),
      jump = !this.last || Math.hypot(env.x - this.last[0], env.z - this.last[1]) > 120;
    if (jump) this.sx = undefined;
    this.last = [env.x, env.z];
    if (jump && !ready) this.W.prepare(env.x, env.z, 125, 400);
    this.populate(env, jump);
    env.block.length = 0;
    for (const p of this.all) {
      this.threat(p, env);
      if (p.st !== 'idle') this[p.st](p, dt, env);
      if (p.road || p.st === 'lie') env.block.push([p.x, p.z, 0.55]);
    }
  }
  // yaqinlashayotgan mashina: qochish yoki yiqilish
  threat(p, env) {
    if (p.st === 'lie' || p.y > 0.5 || p.look >= SELLER) return;
    const go = (c, vx, vz, s, k, spec, mine) => {
      const dx = p.x - c.x,
        dz = p.z - c.z;
      if (dx * dx + dz * dz > 900) return;
      const sp = Math.hypot(vx, vz),
        a = dx * s + dz * k,
        b = dx * k - dz * s,
        w = spec.W / 2 + 0.3;
      if (mine && a < spec.front + 0.3 && a > -spec.rear - 0.3 && Math.abs(b) < w) {
        // bolani urib bo'lmaydi: har doim chetga sakraydi
        if (sp > 2.2 && !p.kid) return this.knock(p, vx, vz, sp, c === env.v ? null : c);
        const o = (w - Math.abs(b)) * Math.sign(b || 1);
        p.x += k * o;
        p.z -= s * o;
        return;
      }
      if (sp < 3.5 || p.st === 'flee') return;
      // harakat yo'nalishi bo'yicha
      const ux = vx / sp,
        uz = vz / sp,
        f = dx * ux + dz * uz - spec.front,
        q = dx * uz - dz * ux;
      if (
        f > -1 &&
        f / sp < (mine ? (p.kid ? 1.8 : p.react) : 0.7) &&
        Math.abs(q) < w + (mine ? 0.55 : 0.15)
      ) {
        const e = q >= 0 ? 1 : -1;
        this.release(p);
        Object.assign(p, { st: 'flee', y: 0, t: 0.9 + this.rng() * 0.5, fx: uz * e, fz: -ux * e });
      }
    };
    const { v } = env;
    if (v && env.drive && v.y < 2) go(v, v.vx, v.vz, Math.sin(v.h), Math.cos(v.h), v.spec, true);
    if (p.st === 'lie') return;
    // avariyadan sirg'alib kelayotgan mashina yo'lakka ham chiqadi
    for (const c of env.cars || []) {
      if (!c.loose || Math.abs(c.x - p.x) > 16 || Math.abs(c.z - p.z) > 16) continue;
      if (Math.hypot(c.vx, c.vz) > 1) go(c, c.vx, c.vz, Math.sin(c.h), Math.cos(c.h), c.spec, true);
      if (p.st === 'lie') return;
    }
    if (p.st === 'flee' || !p.road) return;
    for (const c of env.cars || []) {
      if (c.loose) continue;
      if (Math.abs(c.x - p.x) > 16 || Math.abs(c.z - p.z) > 16 || c.v < 3.5) continue;
      const s = Math.sin(c.h),
        k = Math.cos(c.h);
      go(c, s * c.v, k * c.v, s, k, c.spec, false);
    }
  }
  knock(p, vx, vz, sp, c) {
    this.release(p);
    const k = Math.min(1, 7 / sp) * 0.75;
    Object.assign(p, { st: 'lie', y: 0, t: 0, sx: vx * k, sz: vz * k, h: Math.atan2(-vx, -vz), v: 0 });
    this.onHit(p, sp, c);
  }
  // ---------- holatlar ----------
  move(p, tx, tz, sp, dt) {
    const dx = tx - p.x,
      dz = tz - p.z,
      l = Math.hypot(dx, dz);
    p.v += (sp - p.v) * Math.min(1, dt * 6);
    if (l > 1e-3) {
      const s = Math.min(l, p.v * dt);
      p.x += (dx / l) * s;
      p.z += (dz / l) * s;
      if (l > 0.05) p.h += wrap(Math.atan2(dx, dz) - p.h) * Math.min(1, dt * 8);
    }
    p.ph += (p.v * dt * (p.v > 3.5 ? 2.15 : 3.1)) / Math.min(1, p.size + 0.07);
    return l;
  }
  walk(p, dt, env) {
    p.road = false;
    const [ux, uz] = this.dir(p);
    if (this.train(p, ux, uz, dt, env)) return;
    // qarama-qarshi kelayotgan yoki turgan odamni aylanib o'tadi
    let want = p.side,
      slow = 1;
    const by = (x, z) => {
      const dx = x - p.x,
        dz = z - p.z,
        f = dx * ux + dz * uz,
        r = -dx * uz + dz * ux; // o'ngga musbat
      if (f > 0 && f < 2.2 && Math.abs(r) < 0.7) {
        want = p.o + (r > 0 ? -0.8 : 0.8);
        if (f < 0.75) slow = 0.15;
      }
    };
    if (env.man) by(env.man.x, env.man.z);
    if ((p.id + (this.f = (this.f || 0) + 1)) % 3 === 0 || p.near) {
      p.near = false;
      for (const q of this.all)
        if (q !== p && Math.abs(q.x - p.x) < 2.2 && Math.abs(q.z - p.z) < 2.2) {
          p.near = true;
          by(q.x, q.z);
        }
    }
    want = Math.max(-0.9, Math.min(0.9, want));
    p.o += Math.max(-dt, Math.min(dt, want - p.o));
    const { L } = p,
      nk = p.k + p.d * p.sp * slow * dt;
    if (nk < 0 || nk > L.n - 1) return this.turn(p, L);
    const a = Math.min(L.n - 2, Math.floor(nk)),
      f = nk - a,
      cx = L.X[a] + (L.X[a + 1] - L.X[a]) * f,
      cz = L.Z[a] + (L.Z[a + 1] - L.Z[a]) * f;
    let x = cx - uz * p.o,
      z = cz + ux * p.o;
    if (Math.abs(p.o) > 0.1 && !this.W.ok(x, z, L.c)) {
      p.o *= 0.6;
      x = cx - uz * p.o;
      z = cz + ux * p.o;
      if (!this.W.ok(x, z, L.c)) {
        x = cx;
        z = cz;
      }
    }
    p.k = nk;
    this.move(p, x, z, p.sp * slow * 1.25, dt);
    // zebra
    if (Math.floor(nk) !== p.at) {
      p.at = Math.floor(nk);
      for (const q of this.W.Z) {
        if (p.seen.has(q.id) || Math.hypot(q.x - p.x, q.z - p.z) > q.w / 2 + 5) continue;
        p.seen.add(q.id);
        if (this.rng() > 0.8) continue;
        const c = this.W.crossing(q, p.x, p.z);
        if (!c) continue;
        Object.assign(p, { st: 'cross', path: c.P, to: c.to, i: 0, t: 0 });
        return;
      }
      if (p.seen.size && this.rng() < 0.01) p.seen.clear();
      if (this.rng() < 0.004) Object.assign(p, { st: 'stand', t: 3 + this.rng() * 7 });
    }
  }
  // poyezd kelyapti: rels oldida kutadi
  train(p, ux, uz, dt, env) {
    if (!env.rail?.holds(p.x, p.z, ux, uz)) return false;
    p.v += (0 - p.v) * Math.min(1, dt * 8);
    return true;
  }
  // chiziq tugadi: burchakdan boshqa trotuarga o'tadi yoki ortga qaytadi
  turn(p, L) {
    const C = [];
    this.W.near(p.x, p.z, 6, (q, k, d) => {
      if (q === L || (C.length && C.some((c) => c[0] === q && c[2] <= d))) return;
      C.push([q, k, d]);
    });
    while (C.length) {
      const [q, k] = C.splice(Math.floor(this.rng() * C.length), 1)[0];
      if (!this.W.line(p.x, p.z, q.X[k], q.Z[k], false)) continue;
      Object.assign(p, { st: 'join', to: [q, k], t: 0 });
      return;
    }
    p.d = -p.d;
    p.o = -p.o;
    p.k = Math.max(0, Math.min(L.n - 1, p.k));
  }
  join(p, dt, env) {
    const [L, k] = p.to,
      dx = L.X[k] - p.x,
      dz = L.Z[k] - p.z,
      l = Math.hypot(dx, dz) || 1;
    if (this.train(p, dx / l, dz / l, dt, env)) return;
    p.t += dt;
    if (this.move(p, L.X[k], L.Z[k], p.sp, dt) > 0.35 && p.t < 14) return;
    this.on(p, L, k);
  }
  on(p, L, k) {
    // oldinga qarab turgan tomoniga ketadi
    const a = Math.min(L.n - 2, k),
      f = (L.X[a + 1] - L.X[a]) * Math.sin(p.h) + (L.Z[a + 1] - L.Z[a]) * Math.cos(p.h);
    let d = f + (this.rng() - 0.5) * 0.8 >= 0 ? 1 : -1;
    if (k < 4) d = 1;
    if (k > L.n - 5) d = -1;
    Object.assign(p, { st: 'walk', L, k, d, o: 0, road: false, at: k });
    this.release(p);
  }
  stand(p, dt) {
    p.v += (0 - p.v) * Math.min(1, dt * 6);
    if ((p.t -= dt) < 0) p.st = 'walk';
  }
  cross(p, dt, env) {
    const q = p.path[p.i];
    if (!q) {
      p.st = 'join';
      p.t = 0;
      return;
    }
    if (q[2] && !p.road) {
      // zebra oldida: mashina kelayotgan bo'lsa kutadi
      p.t += dt;
      p.v += (0 - p.v) * Math.min(1, dt * 8);
      p.h += wrap(Math.atan2(q[0] - p.x, q[1] - p.z) - p.h) * Math.min(1, dt * 6);
      if (!p.zebra) {
        p.zebra = q[2];
        p.zebra.busy++;
      }
      if (p.t < 0.6 || !this.safe(p, q, env)) return;
      p.road = true;
    }
    if (q[2] && this.jam(p, q, env)) {
      p.v += (0 - p.v) * Math.min(1, dt * 8);
      return;
    }
    if (this.move(p, q[0], q[1], p.sp * (p.road ? 1.15 : 1), dt) < 0.25) {
      p.i++;
      p.t = 0;
      if (q[2]) {
        p.road = false;
        this.release(p);
      }
    }
  }
  safe(p, q, env) {
    const T = Math.hypot(q[0] - p.x, q[1] - p.z) / (p.sp * 1.15),
      Z = q[2];
    const bad = (x, z, vx, vz) => {
      const v = Math.hypot(vx, vz);
      if (v < 1) return false;
      const dx = Z.x - x,
        dz = Z.z - z,
        f = (dx * vx + dz * vz) / v,
        s = Math.abs(dx * vz - dz * vx) / v;
      // to'xtab ulguradigani xalaqit bermaydi
      return f > -3 && f < 60 && s < Z.w / 2 + 2 && f < v * T + 5 && (v * v) / 9 > f - 5;
    };
    if (env.v && bad(env.v.x, env.v.z, env.v.vx, env.v.vz)) return false;
    return !(env.cars || []).some((c) => c.y < 2 && bad(c.x, c.z, Math.sin(c.h) * c.v, Math.cos(c.h) * c.v));
  }
  // zebra ustida turgan mashina
  jam(p, q, env) {
    const l = Math.hypot(q[0] - p.x, q[1] - p.z) || 1,
      x = p.x + ((q[0] - p.x) / l) * 1.1,
      z = p.z + ((q[1] - p.z) / l) * 1.1;
    const on = (c, s) => {
      const dx = x - c.x,
        dz = z - c.z,
        a = dx * Math.sin(c.h) + dz * Math.cos(c.h),
        b = dx * Math.cos(c.h) - dz * Math.sin(c.h);
      return a < s.front + 0.5 && a > -s.rear - 0.5 && Math.abs(b) < s.W / 2 + 0.4;
    };
    return (env.v && on(env.v, env.v.spec)) || (env.cars || []).some((c) => c.y < 2 && on(c, c.spec));
  }
  flee(p, dt) {
    p.t -= dt;
    const x = p.x + p.fx * 4.6 * dt,
      z = p.z + p.fz * 4.6 * dt;
    p.v = 4.6;
    p.ph += p.v * dt * 2.15;
    if (clear(this.map, x, z, 0, R) && !this.map.inside(x, z)) {
      p.x = x;
      p.z = z;
      p.h += wrap(Math.atan2(p.fx, p.fz) - p.h) * Math.min(1, dt * 14);
    } else p.v = 0;
    if (p.t < 0) this.back(p);
  }
  lie(p, dt) {
    p.t += dt;
    if (p.aid) p.t = Math.min(p.t, 3.3); // tez yordamni kutib yotadi
    // surilib to'xtaydi
    const x = p.x + p.sx * dt,
      z = p.z + p.sz * dt,
      e = Math.exp(-dt * 3.2);
    if (clear(this.map, x, z, 0, R) && !this.map.inside(x, z)) {
      p.x = x;
      p.z = z;
    } else p.sx = p.sz = 0;
    p.sx *= e;
    p.sz *= e;
    p.fall = p.t < 0.35 ? p.t / 0.35 : p.t < 3.4 ? 1 : Math.max(0, 1 - (p.t - 3.4) / 1.1);
    if (p.t > 4.8) {
      p.fall = 0;
      this.back(p);
    }
  }
  // eng yaqin trotuarga qaytish
  back(p) {
    let best = null,
      bd = 1e9;
    this.W.near(p.x, p.z, 24, (L, k, d) => {
      if (d < bd && (d < 1.5 || this.W.line(p.x, p.z, L.X[k], L.Z[k], true))) {
        bd = d;
        best = [L, k];
      }
    });
    if (!best) return Object.assign(p, { st: 'stand', t: 2 });
    const q = this.map.nearestRoad(p.x, p.z, 9, 4, 0);
    Object.assign(p, { st: 'join', to: best, t: 0, road: !!q && q.d < 0.3 });
  }
}
