// Avariya: mashinalar bir-biriga urilganda massasi va burchagiga qarab itariladi, izidan chiqib sirg'aladi,
// to'xtagach biroz turib yana oqimga qo'shiladi. Faqat mantiq. Ko'rinishi: src/avariya-view.js
import { parkedKind } from './cars.js';
import { Vehicle, setup } from './physics.js';

const wrap = (a) => ((((a + Math.PI) % 6.28319) + 6.28319) % 6.28319) - Math.PI,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  HEAVY = { avtobus: 7800, isuzu: 5200, tez: 3100, evakuator: 5600 },
  SKIN = 0.04; // kuzov cheti modeldan shuncha ichkarida
export const CRASH = {
  tap: 1.2, // shundan sekin tegish avariya emas, m/s
  wreck: 7, // tezligi shuncha o'zgarsa mashina og'ir shikastlanadi, m/s
  parked: 14, // joyidan qo'zg'algan turgan mashinalar chegarasi
};
// jarima darajasi: 0 yo'q, 1 yengil, 2 o'rta, 3 og'ir
export const grade = (dv) => (dv < 1.6 ? 0 : dv < 4 ? 1 : dv < CRASH.wreck ? 2 : 3);

export const body = (spec) =>
  (spec.body ||= setup(spec.m ? spec : { ...spec, m: HEAVY[spec.id] || 1200, nm: 1 }));
// kuzov burchaklari, p: { x, z, h }
export function hull(spec, p) {
  const s = Math.sin(p.h),
    k = Math.cos(p.h),
    w = spec.W / 2 - SKIN;
  return [
    [spec.front - SKIN, w],
    [spec.front - SKIN, -w],
    [SKIN - spec.rear, -w],
    [SKIN - spec.rear, w],
  ].map(([f, l]) => [p.x + s * f + k * l, p.z + k * f - s * l]);
}
// ikki kuzov ustma-ust tushganmi: { d: chuqurligi, nx, nz: B dan A ga }
export function overlap(P, Q) {
  let best = null;
  const cx = (P[0][0] + P[2][0] - Q[0][0] - Q[2][0]) / 2,
    cz = (P[0][1] + P[2][1] - Q[0][1] - Q[2][1]) / 2;
  for (const R of [P, Q])
    for (const i of [0, 1]) {
      let x = R[i + 1][0] - R[i][0],
        z = R[i + 1][1] - R[i][1];
      const l = Math.hypot(x, z);
      x /= l;
      z /= l;
      if (cx * x + cz * z < 0) {
        x = -x;
        z = -z;
      }
      let a = 1e9,
        b = -1e9;
      for (const p of P) a = Math.min(a, p[0] * x + p[1] * z);
      for (const p of Q) b = Math.max(b, p[0] * x + p[1] * z);
      const d = b - a;
      if (d <= 0) return null;
      if (!best || d < best.d) best = { d, nx: x, nz: z };
    }
  return best;
}
// tegish joyi: ikki kuzov kesishmasining o'rtasi
function middle(P, Q) {
  let L = P;
  for (let i = 0; i < 4 && L.length; i++) {
    const [ax, az] = Q[i],
      [bx, bz] = Q[(i + 1) % 4],
      side = (p) => (bx - ax) * (p[1] - az) - (bz - az) * (p[0] - ax),
      sg = Math.sign((bx - ax) * (Q[(i + 2) % 4][1] - az) - (bz - az) * (Q[(i + 2) % 4][0] - ax)),
      out = [];
    for (let j = 0; j < L.length; j++) {
      const p = L[j],
        q = L[(j + 1) % L.length],
        a = side(p) * sg,
        b = side(q) * sg;
      if (a >= 0) out.push(p);
      if (a >= 0 !== b >= 0)
        out.push([p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)]);
    }
    L = out;
  }
  if (!L.length) L = [...P, ...Q];
  return [L.reduce((s, p) => s + p[0], 0) / L.length, L.reduce((s, p) => s + p[1], 0) / L.length];
}
const mix = (a, b, t) => ({
  x: a.x + (b.x - a.x) * t,
  z: a.z + (b.z - a.z) * t,
  h: a.h + wrap(b.h - a.h) * t,
});

// Kim aybdor. e: Crash.on hodisasi, wrong: o'yinchi qarama-qarshi yo'lakda. Qaytaradi: 'men' yoki 'u'
export function fault(e, wrong) {
  const { c, va, n, me } = e,
    s = Math.sin(me.h),
    k = Math.cos(me.h),
    toward = -(va[0] * n[0] + va[1] * n[1]), // o'yinchining unga yaqinlashish tezligi
    fwd = va[0] * s + va[1] * k;
  if (e.was || wrong) return Math.hypot(...va) < 1 ? 'u' : 'men';
  if (Math.hypot(...va) < 1) return 'u';
  // orqadan kelib urdi
  const same = s * Math.sin(c.h) + k * Math.cos(c.h) > 0.5;
  if (same && fwd > -0.5 && toward < 0.5 && n[0] * s + n[1] * k > 0.6) return 'u';
  return 'men';
}

export class Crash {
  // on(e): urilish. e: { a, c, v: o'yinchimi, hit, dv, dc, x, z, n, va, vc, was, me }
  constructor(traffic) {
    Object.assign(this, { T: traffic, map: traffic.map, out: new Map() });
    this.on = () => {};
    this.hide = () => {}; // turgan mashina joyidan qo'zg'aldi (raqami, yashirinmi)
  }
  // ---------- izidan chiqish ----------
  loosen(c) {
    if (c.loose) {
      c.rest = 0;
      return;
    }
    for (const q of c.zones) this.T.free(c, q);
    const s = Math.sin(c.h),
      k = Math.cos(c.h);
    Object.assign(c, {
      loose: true,
      free: true,
      haz: !c.parked,
      p: body(c.spec),
      map: this.map,
      vx: s * c.v + c.kx,
      vz: k * c.v + c.kz,
      r: 0,
      rest: 0,
      hurt: 0,
      push: Vehicle.prototype.push,
      edge: Vehicle.prototype.edge,
      wake: (i) => this.unpark(i),
      onHit: (p) => (c.hurt = Math.max(c.hurt, p)),
      path: null,
      dx: 0,
      dz: 0,
      dh: 0,
      kx: 0,
      kz: 0,
      kh: 0,
      shift: 0,
      shiftTo: 0,
    });
  }
  // ko'chada turgan mashina ham urilganda surilib ketadi
  unpark(i) {
    if (this.out.has(i)) return true;
    if (this.out.size >= CRASH.parked) return false;
    const P = this.map.d.parked,
      c = this.T.blank(parkedKind(P[i], P[i + 1]));
    Object.assign(c, { x: P[i], z: P[i + 1], h: P[i + 2], color: P[i + 3], parked: true, at: i });
    c.old = { x: c.x, z: c.z, h: c.h };
    this.out.set(i, c);
    for (const w of this.map.cars[i]) w.off = w.y1;
    for (const w of this.map.cars[i]) w.y1 = -99;
    this.loosen(c);
    this.T.cars.push(c);
    this.hide(i, true);
    return true;
  }
  // oqimdan olindi: turgan mashina bo'lsa joyiga qaytadi
  gone(c) {
    if (!c.parked) return;
    this.out.delete(c.at);
    for (const w of this.map.cars[c.at]) w.y1 = w.off;
    this.hide(c.at, false);
  }
  // sirg'alish: g'ildiragi tormozda
  slide(c, dt, env) {
    const g = env.wet ? 0.72 : 1,
      n = Math.max(1, Math.ceil((Math.hypot(c.vx, c.vz) * dt) / 0.2));
    if (c.asleep && !c.vx && !c.vz && !c.r) return;
    c.asleep = false;
    let f = 0;
    for (let i = 0; i < n; i++) {
      const h = dt / n,
        s = Math.sin(c.h),
        k = Math.cos(c.h);
      f = c.vx * s + c.vz * k;
      let l = c.vx * k - c.vz * s;
      f -= clamp(f, -5.2 * g * h, 5.2 * g * h);
      l -= clamp(l, -7.4 * g * h, 7.4 * g * h);
      c.r -= clamp(c.r, -3.2 * g * h, 3.2 * g * h);
      c.r *= Math.exp(-0.7 * h);
      c.vx = f * s + l * k;
      c.vz = f * k - l * s;
      c.x += c.vx * h;
      c.z += c.vz * h;
      c.h += c.r * h;
      Vehicle.prototype.collide.call(c, Math.sin(c.h), Math.cos(c.h));
    }
    c.y = this.map.height(c.x, c.z, c.y);
    const s = Math.sin(c.h) * 1.3,
      k = Math.cos(c.h) * 1.3;
    c.pitch = -Math.atan2(
      this.map.height(c.x + s, c.z + k, c.y) - this.map.height(c.x - s, c.z - k, c.y),
      2.6,
    );
    c.v = f;
    c.spin += (f * dt * 0.3) / c.spec.R;
    c.brake = !c.parked;
    c.gap = undefined;
    c.steer = clamp((c.steer || 0) + c.r * dt * 0.3, -0.4, 0.4);
  }
  settle(c, dt) {
    // orqasidan sekin itarib turilsa ham bir ozdan keyin o'zi yurib ketadi
    const sp = Math.hypot(c.vx, c.vz);
    c.crept = sp < 1.5 ? (c.crept || 0) + dt : 0;
    if ((sp > 0.12 || Math.abs(c.r) > 0.08) && (c.crept < 12 || c.dmg > 3 || c.parked)) {
      c.rest = 0;
      return;
    }
    if (c.crept > 12) c.rest = Math.max(c.rest, 4);
    c.vx = c.vz = c.r = c.v = 0;
    c.asleep = true;
    c.rest += dt;
    if (c.parked || c.tow) return; // tow: evakuatorni kutyapti
    // patrul darrov quvishni davom ettiradi, og'ir shikastlangan uzoqroq turadi
    const wait = c.siren ? 0.5 : c.dmg >= CRASH.wreck ? 28 : c.dmg > 3 ? 9 : 3.5;
    if (c.rest < wait) return;
    // yo'lga birin-ketin chiqadi: hammasi birdan qimirlasa yana bir-biriga tegadi
    if (!c.siren && c.rest < wait + 25)
      for (const o of this.T.cars)
        if (o.free && !o.loose && !o.siren && Math.hypot(o.x - c.x, o.z - c.z) < 13) return;
    Object.assign(c, {
      loose: false,
      dmg: 0,
      leave: 3,
      pt: 0,
      back: 0,
      still: 0,
      jam: 0,
      v: 0,
      hold: 0,
      stuck: 0,
    });
  }
  // ---------- urilish ----------
  // dt: kadr. Kadr ichidagi yo'l bo'ylab birinchi tekkan payt topiladi: tez kelgani ichidan o'tib ketmaydi
  step(dt, env) {
    const { cars } = this.T;
    for (const c of cars) if (c.loose) this.slide(c, dt, env);
    const v = env.v,
      L = v ? [...cars, v] : cars;
    for (const c of L) {
      if (!c.old || Math.hypot(c.x - c.old.x, c.z - c.old.z) > Math.max(6, dt * 70))
        c.old = { x: c.x, z: c.z, h: c.h };
      c.rad = Math.hypot(Math.max(c.spec.front, c.spec.rear), c.spec.W / 2);
    }
    for (let it = 0; it < 2; it++) {
      let any = false;
      for (let i = 0; i < L.length; i++)
        for (let j = 0; j < i; j++) {
          const a = L[i],
            c = L[j],
            R =
              a.rad + c.rad + Math.hypot(a.x - a.old.x - c.x + c.old.x, a.z - a.old.z - c.z + c.old.z) + 0.1,
            dx = a.x - c.x,
            dz = a.z - c.z;
          if (a.hook || c.hook) continue; // evakuator ustida
          if (dx * dx + dz * dz > R * R || Math.abs((a.y || 0) - (c.y || 0)) > 1.6) continue;
          if (this.pair(a, c, dt, env)) any = true;
        }
      if (!any) break;
    }
    for (const c of cars) if (c.loose) this.settle(c, dt);
    for (const c of L) c.old = { x: c.x, z: c.z, h: c.h };
  }
  // tezligi va massasi. m: 0 bo'lsa qimirlamaydi
  kin(c, env) {
    if (c === env.v) {
      const p = c.p;
      return env.drive
        ? { vx: c.vx, vz: c.vz, r: c.r, m: 1 / p.M, i: 1 / p.I }
        : { vx: 0, vz: 0, r: 0, m: 0, i: 0 };
    }
    const p = body(c.spec);
    if (c.loose) return { vx: c.vx, vz: c.vz, r: c.r, m: 1 / p.M, i: 1 / p.I };
    return { vx: Math.sin(c.h) * c.v + c.kx, vz: Math.cos(c.h) * c.v + c.kz, r: 0, m: 0, i: 0 };
  }
  pair(a, c, dt, env) {
    const move =
        Math.hypot(a.x - a.old.x - c.x + c.old.x, a.z - a.old.z - c.z + c.old.z) +
        (Math.abs(wrap(a.h - a.old.h)) + Math.abs(wrap(c.h - c.old.h))) * 2.4,
      n = clamp(Math.ceil(move / 0.22), 1, 30),
      at = (t) => {
        const p = mix(a.old, a, t),
          q = mix(c.old, c, t),
          P = hull(a.spec, p),
          Q = hull(c.spec, q);
        return { p, q, P, Q, o: overlap(P, Q) };
      };
    let e = null,
      t = 0;
    for (let i = 0; i <= n && !e; i++) {
      t = i / n;
      const q = at(t);
      if (q.o) e = q;
    }
    if (!e) return false;
    const deep = t === 0; // kadr boshidayoq tegib turgan edi
    if (deep) {
      t = 1;
      e = at(1);
      if (!e.o) return false;
    } else {
      let lo = t - 1 / n;
      for (let i = 0; i < 5; i++) {
        const m = (lo + t) / 2,
          q = at(m);
        if (q.o) {
          e = q;
          t = m;
        } else lo = m;
      }
    }
    const { nx, nz } = e.o,
      [mx, mz] = middle(e.P, e.Q),
      player = a === env.v;
    let A = this.kin(a, env),
      C = this.kin(c, env);
    const ra = [mx - e.p.x, mz - e.p.z],
      rc = [mx - e.q.x, mz - e.q.z],
      rel = () => [A.vx + A.r * ra[1] - C.vx - C.r * rc[1], A.vz - A.r * ra[0] - C.vz + C.r * rc[0]],
      w = rel(),
      hit = -(w[0] * nx + w[1] * nz),
      va = [A.vx, A.vz],
      vc = [C.vx, C.vz],
      was = !!c.loose || c.hold > 0;
    // qattiq urilsa yoki o'yinchi gaz bosib itarsa, izidan chiqadi
    const press = player && env.drive && hit > -0.1 && (a.in?.gas > 0.3 || a.in?.brake > 0.3);
    c.press = press ? (c.press || 0) + dt : 0;
    // yo'lga qaytayotganlar sekin tegib ketsa, yangi avariya bo'lmaydi
    const calm = !player && !a.loose && !c.loose,
      crash = hit > (calm ? (a.siren || c.siren ? 5 : 3.6) : CRASH.tap);
    if (calm && !crash && hit > 0.2)
      for (const [q, e] of [
        [a, -1],
        [c, 1],
      ])
        if ((Math.sin(q.h) * nx + Math.cos(q.h) * nz) * e > 0.4) q.v *= 0.7; // borib tekkani tormoz beradi
    // ikki mashina orasida qisilib qolsa, ikkalasi ham joy beradi
    const jam = player && env.drive && deep && e.o.d > 0.25;
    if (crash || jam || c.press > (c.free && !c.loose ? 3 : 0.4)) {
      if (!player && !a.keep) this.loosen(a);
      if (!c.keep) this.loosen(c);
      A = this.kin(a, env);
      C = this.kin(c, env);
    }
    if (hit > 0) {
      const k = ra[1] * nx - ra[0] * nz,
        q = rc[1] * nx - rc[0] * nz,
        den = A.m + C.m + k * k * A.i + q * q * C.i;
      if (den > 0) {
        const j = ((1 + (hit > 3 ? 0.14 : 0)) * hit) / den,
          tx = -nz,
          tz = nx,
          kt = ra[1] * tx - ra[0] * tz,
          qt = rc[1] * tx - rc[0] * tz,
          u = w[0] * tx + w[1] * tz,
          J = clamp(-u / (A.m + C.m + kt * kt * A.i + qt * qt * C.i), -0.35 * j, 0.35 * j);
        if (A.m) this.kick(a, nx * j + tx * J, nz * j + tz * J, k * j + kt * J, A);
        if (C.m) this.kick(c, -nx * j - tx * J, -nz * j - tz * J, -q * j - qt * J, C);
        const dv = Math.hypot(nx * j + tx * J, nz * j + tz * J);
        if (crash) {
          const da = dv * A.m,
            dc = dv * C.m;
          if (!player) a.dmg = Math.max(a.dmg || 0, da);
          c.dmg = Math.max(c.dmg || 0, dc);
          this.dent(c, mx, mz, e.q, dc);
          if (!player) this.dent(a, mx, mz, e.p, da);
          if (player && env.drive) a.onHit(da * 1.15);
          this.on({
            a,
            c,
            v: player && !!env.drive,
            hit,
            dv: da,
            dc,
            x: mx,
            z: mz,
            y: c.y || 0,
            n: [nx, nz],
            va,
            vc,
            was,
            me: e.p,
          });
        }
        // kadrning qolgan qismi yangi tezlik bilan
        if (!deep) {
          const rem = (1 - t) * dt;
          if (A.m) Object.assign(a, { x: e.p.x + a.vx * rem, z: e.p.z + a.vz * rem, h: e.p.h + a.r * rem });
          if (C.m) Object.assign(c, { x: e.q.x + c.vx * rem, z: e.q.z + c.vz * rem, h: e.q.h + c.r * rem });
        }
      }
    }
    // qolgan kirishuvi: yengilrog'i ko'proq suriladi
    const o = overlap(hull(a.spec, a), hull(c.spec, c));
    if (!o) return true;
    // yo'lga qaytayotgani qisilib o'tib ketmaydi, to'xtaydi
    if (o.d > 0.15) for (const q of [a, c]) if (q.free && !q.loose && !q.siren) q.v *= 0.5;
    const s = A.m + C.m;
    if (s) {
      const d = o.d + 0.005;
      if (A.m) {
        a.x += (o.nx * d * A.m) / s;
        a.z += (o.nz * d * A.m) / s;
      }
      if (C.m) {
        c.x -= (o.nx * d * C.m) / s;
        c.z -= (o.nz * d * C.m) / s;
      }
    } else if (!player && o.d > 0.1) {
      // birlashishda sekin tegib qolganlar bir-biridan chetlanadi
      const d = Math.min(o.d / 2, 0.8 * dt);
      for (const [q, e] of [
        [a, 1],
        [c, -1],
      ])
        if (!q.keep && this.T.clear(q, q.x + o.nx * d * e * 3, q.z + o.nz * d * e * 3)) {
          // yo'lga qaytayotgani to'xtab yo'l beradi
          if (q.free) q.v *= 0.8;
          else {
            q.dx += o.nx * d * e;
            q.dz += o.nz * d * e;
          }
          q.x += o.nx * d * e;
          q.z += o.nz * d * e;
        }
    }
    return true;
  }
  kick(c, jx, jz, jr, K) {
    c.vx += jx * K.m;
    c.vz += jz * K.m;
    c.r = clamp(c.r + jr * K.i, -5, 5);
    c.asleep = false;
  }
  // ezilgan joyi (kuzovga nisbatan): [x, z, chuqurligi]. Eng kattasi qoladi
  dent(c, x, z, p, dv) {
    const s = Math.sin(p.h),
      k = Math.cos(p.h),
      dx = x - p.x,
      dz = z - p.z,
      d = Math.min(0.42, (dv - 1) * 0.045);
    if (d > (c.dint?.[2] || 0.03)) c.dint = [dx * k - dz * s, dx * s + dz * k, d];
  }
}
