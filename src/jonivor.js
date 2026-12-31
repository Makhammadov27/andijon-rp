// Shahar jonivorlari: kaptar galalari, mushuk va kuchuklar. Chizilishi: src/jonivor-view.js
const TAU = Math.PI * 2,
  wrap = (a) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI,
  lerp = (a, b, t) => a + (b - a) * t,
  ease = (t) => t * t * (3 - 2 * t);

// sp: yurish, run: chopish tezligi, fear: shuncha yaqin kelgan yuguruvchidan qochadi
export const PETS = {
  mushuk: { r: 0.22, sp: 0.7, run: 4.6, fear: 4.5, n: 4 },
  kuchuk: { r: 0.32, sp: 1.15, run: 5, fear: 2.2, n: 3 },
};
const NEAR = 14, // bundan yaqinda paydo bo'lmaydi
  GONE = 88,
  FLOCKS = 3,
  GONE_F = 125;

export class Animals {
  constructor(map, { rng = Math.random, spots = [], ponds = [] } = {}) {
    Object.assign(this, { map, rng, spots, ponds, pets: [], flocks: [], wait: 0, last: null });
    this.water = map.d.areas.filter((a) => a.k === 3).map((a) => a.p);
  }
  get birds() {
    return this.flocks.flatMap((f) => f.L);
  }
  r(a, b) {
    return a + this.rng() * (b - a);
  }
  // suv havzasi yoki favvora
  wet(x, z) {
    if (this.ponds.some((f) => Math.hypot(f[0] - x, f[1] - z) < f[2] + 0.6)) return true;
    return this.water.some((p) => {
      let c = false;
      for (let i = 0, n = p.length, j = n - 2; i < n; j = i, i += 2)
        if (
          p[i + 1] > z !== p[j + 1] > z &&
          x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]
        )
          c = !c;
      return c;
    });
  }
  // jonivor turishi mumkin bo'lgan yer: to'siq, yo'l, temiryo'l, suv va zina emas
  free(x, z, r, road = 0.5) {
    const { map } = this;
    if (map.inside(x, z) || !map.open(x, z, r) || map.track?.near(x, z, 3)) return false;
    const q = map.nearestRoad(x, z, 9, 5);
    if (q && q.d < road) return false;
    return Math.abs(map.ground(x, z, 1.9)) < 0.06 && !this.wet(x, z);
  }
  clear(ax, az, bx, bz, r) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / Math.min(0.6, r * 1.6)); // yupqa devordan sakrab o'tmasin
    for (let i = 1; i <= n; i++)
      if (!this.free(lerp(ax, bx, i / n), lerp(az, bz, i / n), r, 0.3)) return false;
    return true;
  }
  // (x, z) atrofida lo..hi masofada, a yo'nalishga yaqin ochiq nuqta
  spot(x, z, lo, hi, r, a = null, wide = 1.2, tries = 8) {
    for (let i = 0; i < tries; i++) {
      const b = a === null ? this.r(0, TAU) : a + this.r(-wide, wide),
        d = this.r(lo, hi),
        X = x + Math.sin(b) * d,
        Z = z + Math.cos(b) * d;
      if (this.clear(x, z, X, Z, r)) return [X, Z];
    }
    return null;
  }

  // ---------- paydo bo'lish ----------
  populate(env, fill) {
    const { x, z } = env,
      far = (p, R) => Math.hypot(p.x - x, p.z - z) > R;
    this.pets = this.pets.filter((p) => !fill && !far(p, GONE));
    this.flocks = this.flocks.filter((f) => !fill && !far(f, GONE_F) && f.L.length);
    for (let i = fill ? 60 : 1; i > 0; i--) {
      const kind = this.rng() < 0.55 ? 'mushuk' : 'kuchuk',
        K = PETS[kind];
      if (this.pets.filter((p) => p.kind === kind).length < K.n) {
        const a = this.r(0, TAU),
          d = this.r(fill ? NEAR : 40, 76),
          X = x + Math.sin(a) * d,
          Z = z + Math.cos(a) * d;
        // 1.15: to'xtab turgan mashina ichida paydo bo'lmasin
        if ((fill || !env.sees(X, Z, 1)) && this.free(X, Z, 1.15)) this.pet(kind, X, Z);
      }
      if (this.flocks.length < FLOCKS && !env.night) {
        const S = this.spots.filter(([a, b]) => Math.hypot(a - x, b - z) < 110),
          s = S.length && this.rng() < 0.7 ? S[Math.floor(this.rng() * S.length)] : [x, z],
          a = this.r(0, TAU),
          d = s[0] === x ? this.r(22, 100) : this.r(0, 16),
          X = s[0] + Math.sin(a) * d,
          Z = s[1] + Math.cos(a) * d,
          D = Math.hypot(X - x, Z - z);
        if (D > 16 && (fill || D > 60 || !env.sees(X, Z, 4)) && this.square(X, Z)) this.flock(X, Z);
      }
    }
  }
  // gala qo'nadigan joy: atrofi ochiq va boshqa galadan uzoq
  square(x, z) {
    if (!this.free(x, z, 2.2, 3)) return false;
    return this.flocks.every((f) => Math.hypot(f.x - x, f.z - z) > 30);
  }
  pet(kind, x, z) {
    const p = {
      kind,
      x,
      z,
      h: this.r(0, TAU),
      v: 0,
      ph: this.r(0, 9),
      col: Math.floor(this.rng() * 6),
      size: this.r(0.92, 1.1),
      st: 'sit', // sit, lie, stand, go, flee, tail
      pose: 1, // 0 tik, 1 o'tirgan
      low: 0, // 1 yotgan
      look: 0,
      t: this.r(1, 9),
      bored: 0,
    };
    this.pets.push(p);
    return p;
  }
  flock(x, z) {
    const f = { x, z, L: [], calm: 0 },
      n = Math.round(this.r(8, 14));
    for (let i = 0; i < 40 && f.L.length < n; i++) {
      const a = this.r(0, TAU),
        d = 2.8 * Math.sqrt(this.rng()),
        X = x + Math.sin(a) * d,
        Z = z + Math.cos(a) * d;
      if (this.clear(x, z, X, Z, 0.2) && f.L.every((b) => Math.hypot(b.x - X, b.z - Z) > 0.3))
        f.L.push(this.bird(X, Z));
    }
    this.flocks.push(f);
    return f;
  }
  bird(x, z) {
    return {
      x,
      y: 0,
      z,
      h: this.r(0, TAU),
      st: 'peck',
      t: this.r(0, 2),
      k: this.r(0, 9),
      v: 0,
      nod: 0,
      fly: 0,
    };
  }

  // env: { x, z, sees, man, v, drive, cars, people, night }
  step(dt, env) {
    const jump = !this.last || Math.hypot(env.x - this.last[0], env.z - this.last[1]) > 120;
    this.last = [env.x, env.z];
    if (jump || (this.wait -= dt) < 0) {
      this.wait = 0.12;
      this.populate(env, jump);
    }
    const Q = this.threats(env);
    for (const p of this.pets) this.animal(p, dt, env, Q);
    for (const f of this.flocks) this.group(f, dt, env, Q);
  }
  // xavf: [x, z, qo'rqitadigan masofa]
  threats(env) {
    const Q = [],
      { man, v } = env;
    if (man) Q.push([man.x, man.z, man.fwd > 3 ? 6.5 : man.fwd > 0.4 ? 3 : 1.5, man.fwd > 3]);
    if (v && env.drive) {
      const s = Math.hypot(v.vx, v.vz);
      if (s > 1)
        Q.push(
          [v.x + v.vx * 0.5, v.z + v.vz * 0.5, 5 + s * 0.45, true, v.vx, v.vz],
          [v.x, v.z, 4, true, v.vx, v.vz],
        );
    }
    for (const c of env.cars || [])
      if (c.v > 3 && Math.abs(c.x - env.x) < 90 && Math.abs(c.z - env.z) < 90) Q.push([c.x, c.z, 3.6, true]);
    return Q;
  }

  // ---------- mushuk va kuchuk ----------
  animal(p, dt, env, Q) {
    const K = PETS[p.kind],
      { man } = env;
    let want = 0;
    p.t -= dt;
    if (p.st !== 'flee') {
      const q = Q.find(
        (q) => q[3] && Math.hypot(q[0] - p.x, q[1] - p.z) < Math.min(q[2], q[2] === 6.5 ? K.fear : 9),
      );
      if (q) this.flee(p, q);
    }
    const dm = man ? Math.hypot(man.x - p.x, man.z - p.z) : 99;
    if (p.st === 'flee' || p.st === 'go') {
      want = p.st === 'flee' ? K.run : K.sp;
      if (!p.to || Math.hypot(p.to[0] - p.x, p.to[1] - p.z) < 0.35 || p.t < 0) this.rest(p);
    } else if (p.st === 'tail') {
      // qiziqqan kuchuk odam ortidan yuradi
      p.to = man && [man.x, man.z];
      if (!man || dm > 11 || p.t < 0) {
        p.bored = 40;
        this.rest(p);
      } else want = dm > 2.1 ? Math.min(3.4, Math.max(K.sp, (dm - 1.6) * 1.6)) : 0;
    } else {
      p.bored -= dt;
      if (p.kind === 'kuchuk' && dm < 5 && man.fwd < 3 && p.bored < 0)
        Object.assign(p, { st: 'tail', t: this.r(14, 28) });
      else if (p.t < 0) this.wander(p);
    }
    const walk = want > 0 || p.st === 'tail';
    p.v += (want - p.v) * Math.min(1, dt * (p.st === 'flee' ? 8 : 4));
    if (p.v < 0.02) p.v = 0;
    if (p.to && (want || p.v)) {
      const a = Math.atan2(p.to[0] - p.x, p.to[1] - p.z),
        e = wrap(a - p.h);
      p.h += e * Math.min(1, dt * (p.st === 'flee' ? 12 : 6));
      const s = p.v * dt * Math.max(0, Math.cos(e)),
        // tekshirilgan to'g'ri yo'ldan chiqmaydi
        X = p.x + Math.sin(a) * s,
        Z = p.z + Math.cos(a) * s;
      if (this.free(X, Z, K.r * 0.8, 0.1)) {
        p.x = X;
        p.z = Z;
      } else {
        p.v = 0;
        if (p.st !== 'tail') this.rest(p);
      }
      p.ph += (s / p.size) * (p.kind === 'mushuk' ? 15 : 9);
    }
    // boshi yaqin odamga buriladi
    const see = dm < 7 && p.st !== 'flee' ? wrap(Math.atan2(man.x - p.x, man.z - p.z) - p.h) : 0;
    p.look += ((Math.abs(see) < 1.7 ? Math.max(-1, Math.min(1, see)) : 0) - p.look) * Math.min(1, dt * 4);
    p.pose += ((!walk && p.st === 'sit' ? 1 : 0) - p.pose) * Math.min(1, dt * 5);
    p.low += ((!walk && p.st === 'lie' ? 1 : 0) - p.low) * Math.min(1, dt * 4);
    // odamlar ustidan bosib o'tmasin; mashina ham urmaydi
    const off = (x, z, r) => {
      const dx = p.x - x,
        dz = p.z - z,
        d = Math.hypot(dx, dz);
      if (d >= r) return;
      const k = Math.min(r - d, dt * 5) / (d || 1),
        X = p.x + (d ? dx : 1) * k,
        Z = p.z + dz * k;
      if (this.free(X, Z, K.r * 0.6, 0)) {
        p.x = X;
        p.z = Z;
      }
    };
    const { v } = env;
    if (v && env.drive && Math.abs(v.x - p.x) < 5 && Math.abs(v.z - p.z) < 5) {
      // mashina yo'lida qolsa, yon tomonga sakraydi
      const sn = Math.sin(v.h),
        cs = Math.cos(v.h),
        f = (p.x - v.x) * sn + (p.z - v.z) * cs,
        b = (p.x - v.x) * cs - (p.z - v.z) * sn,
        w = v.spec.W / 2 + K.r;
      if (f < v.spec.front + 0.4 && f > -v.spec.rear - 0.2 && Math.abs(b) < w) {
        const o = (w - Math.abs(b)) * (b < 0 ? -1 : 1);
        p.x += cs * o;
        p.z -= sn * o;
      }
    }
    if (man) off(man.x, man.z, K.r + 0.4);
    for (const q of env.people || [])
      if (Math.abs(q.x - p.x) < 1 && Math.abs(q.z - p.z) < 1) off(q.x, q.z, K.r + 0.35);
  }
  flee(p, q) {
    let a = Math.atan2(p.x - q[0], p.z - q[1]);
    const r = PETS[p.kind].r;
    // mashinadan yon tomonga qochadi
    if (q[4] !== undefined) {
      const m = Math.atan2(q[4], q[5]);
      a = m + (wrap(a - m) >= 0 ? 1 : -1) * 1.45;
    }
    p.to =
      this.spot(p.x, p.z, 8, 16, r, a, 0.8, 6) ||
      this.spot(p.x, p.z, 4, 9, r, a, 1.8, 8) ||
      this.spot(p.x, p.z, 2, 4, r);
    p.st = 'flee';
    p.t = p.to ? 5 : 1;
  }
  wander(p) {
    p.to = this.spot(p.x, p.z, 3, 12, PETS[p.kind].r, null, 0, 4);
    if (!p.to) return this.rest(p);
    p.st = 'go';
    p.t = 20;
  }
  rest(p) {
    const q = this.rng();
    p.st = q < 0.45 ? 'sit' : q < 0.7 ? 'lie' : 'stand';
    p.t = p.st === 'stand' ? this.r(1.5, 4) : this.r(6, 20);
    p.to = null;
  }

  // ---------- kaptarlar ----------
  group(f, dt, env, Q) {
    f.calm -= dt;
    // yaqinlashgan odam yoki mashina butun galani ko'taradi
    if (f.calm < 0 && (env.night || Q.some((q) => Math.hypot(q[0] - f.x, q[1] - f.z) < q[2] + 1.6)))
      this.scare(f, env, Q);
    for (let i = f.L.length - 1; i >= 0; i--) {
      const b = f.L[i];
      this[b.st](b, dt, f, env);
      if (b.gone) f.L.splice(i, 1);
    }
  }
  // ochiq havodagi yo'l: ikki nuqta orasida bino yo'q
  sky(ax, az, bx, bz) {
    return this.map.sight(ax, az, bx, bz, 3) >= 1 && !this.map.inside(bx, bz);
  }
  scare(f, env, Q) {
    const q = Q.length
        ? Q.reduce((a, b) =>
            Math.hypot(a[0] - f.x, a[1] - f.z) < Math.hypot(b[0] - f.x, b[1] - f.z) ? a : b,
          )
        : [f.x + 1, f.z],
      away = Math.atan2(f.x - q[0], f.z - q[1]);
    let to = null;
    for (let i = 0; i < 24 && !to && !env.night; i++) {
      const a = away + this.r(-1, 1) * (0.4 + i * 0.12),
        d = this.r(22, 48),
        X = f.x + Math.sin(a) * d,
        Z = f.z + Math.cos(a) * d;
      if (this.free(X, Z, 1.8, 2) && this.sky(f.x, f.z, X, Z)) to = [X, Z];
    }
    const leave = !to; // qo'nadigan joy yo'q yoki tun: uchib ketadi
    to ||= [f.x + Math.sin(away) * 90, f.z + Math.cos(away) * 90];
    f.L.forEach((b) => {
      const d = 2.8 * Math.sqrt(this.rng()),
        a = this.r(0, TAU),
        X = to[0] + Math.sin(a) * d,
        Z = to[1] + Math.cos(a) * d,
        near = leave || this.clear(...to, X, Z, 0.2);
      this.launch(b, near ? X : to[0], near ? Z : to[1], leave ? 45 : this.r(5, 9), this.r(0, 0.5), leave);
    });
    f.x = to[0];
    f.z = to[1];
    f.calm = 4;
  }
  launch(b, x, z, H, late, leave = false) {
    const d = Math.hypot(x - b.x, z - b.z);
    Object.assign(b, {
      st: 'air',
      a: [b.x, b.y, b.z],
      b: [x, 0, z],
      H,
      late,
      leave,
      t: 0,
      T: 0.7 + d / (leave ? 11 : 8.5),
      side: this.r(-0.16, 0.16) * d,
    });
  }
  air(b, dt) {
    if ((b.late -= dt) > 0) return;
    b.t += dt;
    const t = Math.min(1, b.t / b.T),
      u = ease(t),
      dx = b.b[0] - b.a[0],
      dz = b.b[2] - b.a[2],
      l = Math.hypot(dx, dz) || 1,
      s = Math.sin(Math.PI * t) * b.side,
      X = lerp(b.a[0], b.b[0], u) + (dz / l) * s,
      Z = lerp(b.a[2], b.b[2], u) - (dx / l) * s,
      Y = b.leave
        ? b.a[1] + b.H * (1 - (1 - t) ** 2)
        : lerp(b.a[1], 0, t) + b.H * 4 * t * (1 - t) * (1.15 - 0.3 * t);
    if (Math.hypot(X - b.x, Z - b.z) > 1e-4)
      b.h += wrap(Math.atan2(X - b.x, Z - b.z) - b.h) * Math.min(1, dt * 10);
    b.up = dt > 0 ? (Y - b.y) / dt : 0;
    b.x = X;
    b.y = Math.max(0, Y);
    b.z = Z;
    b.k += dt;
    b.nod = 0;
    b.fly = Math.min(1, b.fly + dt * 8);
    if (t < 1) return;
    if (b.leave) return (b.gone = true);
    Object.assign(b, { st: 'peck', t: this.r(0.2, 1.2), y: 0, v: 0, to: null });
  }
  // cho'qiydi, bir-ikki qadam yuradi
  peck(b, dt, f, env) {
    b.fly = Math.max(0, b.fly - dt * 6);
    b.k += dt;
    b.t -= dt;
    for (const q of env.people || [])
      if (Math.abs(q.x - b.x) < 0.9 && Math.abs(q.z - b.z) < 0.9) {
        // o'tkinchidan sal nariga uchib qo'nadi
        const a = Math.atan2(b.x - q.x, b.z - q.z) + this.r(-0.6, 0.6),
          d = this.r(1.8, 3.4),
          X = b.x + Math.sin(a) * d,
          Z = b.z + Math.cos(a) * d;
        if (this.clear(b.x, b.z, X, Z, 0.2)) return this.launch(b, X, Z, 0.5, 0);
      }
    if (b.to) {
      const dx = b.to[0] - b.x,
        dz = b.to[1] - b.z,
        l = Math.hypot(dx, dz);
      b.h += wrap(Math.atan2(dx, dz) - b.h) * Math.min(1, dt * 9);
      if (l < 0.04 || b.t < 0) {
        b.to = null;
        b.v = 0;
        b.t = this.r(0.6, 2.6);
      } else {
        const s = Math.min(l, 0.34 * dt);
        b.v = 0.34;
        b.x += (dx / l) * s;
        b.z += (dz / l) * s;
      }
      b.nod += (0.12 - b.nod) * Math.min(1, dt * 9);
      return;
    }
    // boshi yerga egiladi
    const down = Math.sin(b.k * 7) > 0.1 && Math.sin(b.k * 1.3) > -0.2 ? 1 : 0;
    b.nod += (down - b.nod) * Math.min(1, dt * 16);
    if (b.t > 0) return;
    const a = this.r(0, TAU),
      d = this.r(0.25, 1),
      X = b.x + Math.sin(a) * d,
      Z = b.z + Math.cos(a) * d;
    b.t = this.r(0.6, 2.6);
    if (Math.hypot(X - f.x, Z - f.z) < 3.4 && this.clear(b.x, b.z, X, Z, 0.15)) {
      b.to = [X, Z];
      b.t = 5;
    }
  }
}
