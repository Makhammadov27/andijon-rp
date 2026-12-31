// Avariyaga yordam: tez yordam va evakuator. Ko'rinmaydigan joydan chiqadi, yo'l bo'ylab keladi, ishini qilib
// oqimga qo'shiladi. Kelolmasa, chaqiruv bekor bo'ladi: urilgan mashina o'zi ketadi. Ko'rinishi: src/yordam-view.js
import { CRASH } from './avariya.js';
import { Driver, clamp, wrap } from './erkin.js';
import { clear } from './map.js';
import { EVAK, TEZ } from './katta.js';

export const AID = {
  max: { tez: 21, evak: 15 }, // eng katta tezlik, m/s
  near: 95, // chiqadigan joyi: shu oraliqda, m
  far: 240,
  loop: 430, // yo'li bundan uzun bo'lsa boshqa joydan chiqadi
  see: 170, // o'yinchidan uzoqdagi avariyaga chaqirilmaydi
  call: 3, // shuncha soniyada xabar beriladi
  late: 100, // shuncha soniyada kelmasa bekor bo'ladi
  care: 11, // yordam ko'rsatish vaqti
  hurt: 9.5, // zarbasi shundan kuchli bo'lsa tez yordam ham keladi, m/s
  winch: 1.5, // evakuator tortish tezligi, m/s
  ramp: 1.25, // rampaning yerdagi uzunligi, m (o'zi 1.6 m)
  open: 1.4, // rampa shuncha soniyada tushadi
};
const local = (c, f, l = 0) => [
  c.x + Math.sin(c.h) * f + Math.cos(c.h) * l,
  c.z + Math.cos(c.h) * f - Math.sin(c.h) * l,
];

// servis oldida mashina qo'yiladigan joy: [x, z, yo'nalish, balandlik]
export function drop(map, p) {
  const n = map.nearestRoad(p.x, p.z, 40, 4, 0);
  if (!n) return [p.x, p.z, 0, 0];
  const h = Math.atan2(n.ux, n.uz),
    side = [n.q.r.o ? 0 : n.q.r.w / 4, 0, -n.q.r.w / 4].map((o) => [n.x - n.uz * o, n.z + n.ux * o]),
    fit = ([x, z]) => [-1.4, 0, 1.4].every((f) => clear(map, x + n.ux * f, z + n.uz * f, n.y, 0.95));
  return [...(side.find(fit) || side[0]), h, n.y];
}

export class Rescue extends Driver {
  // on: { come(q), done(q), fail(q, sabab) }. q: chaqiruv { kind: 'tez'|'evak', me: o'yinchi chaqirdimi }
  constructor(traffic, nav, on = {}) {
    super(traffic);
    Object.assign(this, { nav, on, jobs: [], rest: { tez: 0, evak: 0 } });
  }
  mine(kind) {
    return this.jobs.find((q) => q.me && q.kind === kind);
  }
  add(kind, o) {
    const q = { kind, st: 'call', t: 0, work: 0, slow: 0, car: null, c: null, man: null, me: false, ...o };
    this.jobs.push(q);
    return q;
  }
  // o'yinchi telefondan chaqirdi. at: { x, z, y } (piyoda yoki mashina), jonli kuzatiladi
  call(kind, at) {
    if (this.mine(kind)) return null;
    // ko'chadagi avariyaga ketayotgani bo'lsa o'yinchi kutib qolmasin: alohida mashina chiqadi
    return this.add(kind, { me: true, at });
  }
  cancel(q, why) {
    // ikkinchi xizmat hali ishlayotgan bo'lsa, mashina uni kutadi
    if (q.c?.tow === q) q.c.tow = this.jobs.find((o) => o !== q && o.c === q.c) || null;
    if (q.man) q.man.aid = null;
    if (q.car) this.leave(q.car);
    this.jobs.splice(this.jobs.indexOf(q), 1);
    this.rest[q.kind] = 12;
    if (why) this.on.fail?.(q, why);
  }
  end(q) {
    this.cancel(q);
    this.on.done?.(q);
  }
  // ishi tugadi: oqimga qo'shiladi va ko'zdan yo'qolgach olinadi
  leave(c) {
    Object.assign(c, { siren: false, leave: 0, dead: true, exit: null, path: null });
  }
  // ---------- chaqiruv ----------
  // urilgan odam: (piyoda, tezlik)
  person(p, sp) {
    if (sp < 5 || this.jobs.some((q) => !q.me && q.kind === 'tez')) return;
    p.aid = this.add('tez', { man: p });
  }
  watch(env) {
    const busy = (kind) => this.rest[kind] > 0 || this.jobs.some((q) => !q.me && q.kind === kind);
    for (const c of this.T.cars) {
      if (!c.loose || c.parked || c.siren || c.asked || c.y > 1.5 || !(c.rest > 1)) continue;
      if (!(c.dmg >= CRASH.wreck) || Math.hypot(c.x - env.x, c.z - env.z) > AID.see) continue;
      const tow = !c.spec.big && !busy('evak'),
        aid = c.dmg >= AID.hurt && !busy('tez');
      // chaqirilgan bo'lsa, kelguncha joyida turadi
      if (tow) c.tow = this.add('evak', { c });
      if (aid) {
        const q = this.add('tez', { c });
        c.tow ||= q;
      }
      if (tow || aid) c.asked = true;
    }
  }
  // hali kerakmi
  valid(q) {
    if (q.me) return true;
    if (q.man) return q.man.st === 'lie' && (!this.env.folk || this.env.folk.includes(q.man));
    return this.T.cars.includes(q.c) && (q.c.loose || !!q.c.hook);
  }
  place(q) {
    return q.me ? q.at : q.man || q.c;
  }
  // ko'rinmaydigan joydan chiqadi
  send(q, env) {
    const { T } = this,
      p = this.place(q);
    for (let i = 0; i < 3; i++) {
      const a = T.rng() * 6.283,
        R = AID.near + T.rng() * (AID.far - AID.near);
      let best = null,
        bd = 25;
      T.S.G.near(p.x + Math.sin(a) * R, p.z + Math.cos(a) * R, 0, 25, (r, k, d) => {
        if (!r.on || k < 11 || k > r.n - 11 || r.Y[k] > 0.5 || d + r.c * 6 >= bd) return;
        bd = d + r.c * 6;
        best = [r, k];
      });
      if (!best) continue;
      const [r, k] = best,
        x = r.X[k],
        z = r.Z[k],
        d = Math.hypot(x - env.x, z - env.z);
      if (d < 60 || (d < T.R.view && env.sees(x, z, 7))) continue;
      const h = Math.atan2(r.X[k + 1] - r.X[k - 1], r.Z[k + 1] - r.Z[k - 1]),
        way = this.nav.route(x, z, p.x, p.z, { h, y: 0, by: p.y || 0 });
      if (!way || way.len > AID.loop) continue;
      const c = T.spawn(r, k, q.kind === 'tez' ? TEZ : EVAK);
      if (!c) continue;
      c.paint = q.kind === 'tez' ? 0xf6f6f2 : 0xf0a31c;
      c.aid = q;
      this.join(c);
      q.car = c;
      q.st = 'go';
      return;
    }
  }
  // ---------- yo'l ----------
  // (x, z) ga borib, undan stop metr narida to'xtaydi. Qaytaradi: masofa
  reach(c, dt, x, z, y, stop, max) {
    const d = Math.hypot(x - c.x, z - c.z);
    let tx = x,
      tz = z,
      top = max;
    if (d < 26 && Math.abs((y || 0) - c.y) < 2.5 && !this.nav.blocked(c.x, c.z, x, z)) c.path = null;
    else {
      // yo'l bir marta tuziladi: burilish o'rtasida qayta hisoblansa, qayrilishni o'tkazib yuboradi
      c.pt -= dt;
      if (c.path && (Math.hypot(c.to[0] - x, c.to[1] - z) > 5 || (this.along(c) > 9 && c.pt < 0)))
        c.path = null;
      if (!c.path && c.pt < 0) {
        c.pt = 1.5;
        c.path = this.nav.route(c.x, c.z, x, z, { h: c.h, y: c.y, by: y || 0 })?.p.slice() || null;
        c.to = [x, z];
      }
      if (c.path) {
        [tx, tz] = this.keep(c, 8 + c.v * 0.55);
        top = Math.min(top, this.bend(c, max));
      } else top = 0;
    }
    top = Math.min(top, Math.sqrt(2 * 3.5 * Math.max(0, d - stop)));
    if (this.shut(c)) top = 0;
    if (top < 0.4) {
      c.v = Math.max(0, c.v - 7 * dt);
      c.brake = true;
      this.move(c, dt, 0);
    } else this.steer(c, dt, tx, tz, top);
    return d;
  }
  // ---------- to'siqlarni aylanib o'tish ----------
  // atrofdagi mashinalar: kuzov markazi, yo'nalishi, yarim o'lchamlari, tezligi
  round(c) {
    const out = [];
    for (const o of this.env.v ? [...this.T.cars, this.env.v] : this.T.cars) {
      if (o === c || o.hook || Math.abs(o.x - c.x) > 40 || Math.abs(o.z - c.z) > 40) continue;
      if (Math.abs((o.y || 0) - c.y) > 2) continue;
      const s = Math.sin(o.h),
        k = Math.cos(o.h),
        m = (o.spec.front - o.spec.rear) / 2,
        v = o.v ?? o.fwd ?? 0;
      out.push({ x: o.x + s * m, z: o.z + k * m, s, k, a: o.spec.L / 2, b: o.spec.W / 2, v });
    }
    // piyodalar: yo'ldagilari va yiqilganlari
    const man = (p) => out.push({ x: p.x, z: p.z, s: 0, k: 1, a: 0.5, b: 0.5, v: 0 });
    if (this.env.man) man(this.env.man);
    for (const p of this.env.folk || [])
      if ((p.road || p.st === 'lie') && Math.abs(p.x - c.x) < 30 && Math.abs(p.z - c.z) < 30) man(p);
    return out;
  }
  // (x, z, h) da t soniyadan keyin kuzov biror narsaga tegadimi
  hits(c, x, z, h, t, near) {
    const s = Math.sin(h),
      k = Math.cos(h),
      { front, rear, W } = c.spec,
      R = W / 2;
    for (let f = R - rear; ; f = Math.min(front - R, f + W * 0.7)) {
      const X = x + s * f,
        Z = z + k * f;
      for (const o of near) {
        const dx = X - o.x - o.s * o.v * t,
          dz = Z - o.z - o.k * o.v * t,
          a = Math.max(0, Math.abs(dx * o.s + dz * o.k) - o.a),
          b = Math.max(0, Math.abs(dx * o.k - dz * o.s) - o.b);
        if (a * a + b * b < (R + 0.25) ** 2) return true;
      }
      if (f >= front - R) return false;
    }
  }
  // nuqtaga o yon siljish bilan yursa necha metr yo'l bo'sh
  roll(c, tx, tz, o, look, near) {
    const v = Math.max(3, Math.abs(c.v)),
      d = Math.hypot(tx - c.x, tz - c.z) || 1,
      // siljigan nuqta: to'siq yonidan to'g'ri o'tishi uchun uzoqroqqa olinadi
      e = o ? Math.max(1, (look + 4) / d) : 1,
      gx = c.x + (tx - c.x) * e - ((tz - c.z) / d) * o,
      gz = c.z + (tz - c.z) * e + ((tx - c.x) / d) * o,
      bow = Math.min(d, 7); // shu masofada yon siljib oladi
    let { x, z, h } = c,
      first = 0;
    for (let l = 0; l < look; l += 0.8) {
      const u = Math.min(1, (l + bow) / (Math.hypot(gx - c.x, gz - c.z) || 1)),
        px = o ? c.x + (tx - c.x) * e * u - ((tz - c.z) / d) * o : gx,
        pz = o ? c.z + (tz - c.z) * e * u + ((tx - c.x) / d) * o : gz,
        turn = clamp(wrap(Math.atan2(px - x, pz - z) - h) * 2.6, -1, 1);
      if (!l) first = turn;
      h += (clamp((v / 4.2) * turn, -1.5, 1.5) * 0.8) / v;
      x += Math.sin(h) * 0.8;
      z += Math.cos(h) * 0.8;
      const wall = [1.5, -1.5].some(
        (f) => !clear(this.map, x + Math.sin(h) * f, z + Math.cos(h) * f, c.y, 0.9),
      );
      if (wall || this.hits(c, x, z, h, l / v, near)) return [l, first];
      if (Math.hypot(gx - x, gz - z) < 1.5) break;
    }
    return [look, first];
  }
  steer(c, dt, tx, tz, top) {
    const near = this.round(c);
    if (c.back > 0) {
      c.back -= dt;
      c.v += (-2.5 - c.v) * Math.min(1, dt * 4);
      const s = Math.sin(c.h) * 0.8,
        k = Math.cos(c.h) * 0.8;
      if (this.hits(c, c.x - s, c.z - k, c.h, 0, near) && !this.hits(c, c.x + s, c.z + k, c.h, 0, near))
        c.back = c.v = 0;
      this.move(c, dt, c.back > 0 ? c.away : 0);
      return;
    }
    c.think = (c.think || 0) - dt;
    if (c.think <= 0) {
      c.think = 0.12;
      const look = clamp(9 + c.v * 1.3, 12, 30);
      let cost = 1e9;
      const was = c.off || 0;
      for (const o of [0, 1.4, -1.4, 2.8, -2.8, 4.2, -4.2]) {
        const [f, turn] = this.roll(c, tx, tz, o, look, near),
          q = (look - f) * 2 + Math.abs(o) * 0.6 + Math.abs(o - was) * 0.5;
        if (q >= cost) continue;
        cost = q;
        Object.assign(c, { off: o, room: f, turn });
      }
    } else c.room -= c.v * dt;
    const want = top;
    top = Math.min(
      top,
      3.5 + 24 * Math.max(0, 1 - Math.abs(c.turn) / 2.3),
      Math.sqrt(2 * 5 * Math.max(0, c.room - 0.4)),
    );
    c.v += clamp(top - c.v, -9 * dt, 4 * dt);
    c.brake = top < c.v - 0.5;
    this.move(c, dt, c.turn);
    c.still = want > 1 && c.real < 0.4 ? c.still + dt : 0;
    c.jam = Math.max(0, c.jam - dt * 0.05);
    if (c.still > 2.5) {
      c.jam++;
      c.back = 1 + Math.min(4, c.jam) * 0.4;
      c.away = (c.jam % 3 > 1.5 ? 1 : -1) * 0.7;
      c.still = c.off = 0;
      c.path = null;
    }
  }
  // bosib o'tilgan qismi yo'ldan olib tashlanadi. Qaytaradi: yo'ldan chetlashgani, m
  along(c) {
    const P = c.path;
    let bd = 1e9,
      at = 2,
      len = 0;
    for (let i = 2; i < P.length && len < 60; i += 2) {
      const dx = P[i] - P[i - 2],
        dz = P[i + 1] - P[i - 1],
        L = dx * dx + dz * dz || 1,
        t = clamp(((c.x - P[i - 2]) * dx + (c.z - P[i - 1]) * dz) / L, 0, 1),
        d = Math.hypot(c.x - P[i - 2] - dx * t, c.z - P[i - 1] - dz * t);
      if (d < bd - 0.3) {
        bd = d;
        at = i;
      }
      len += Math.sqrt(L);
    }
    if (at > 2) P.splice(0, at - 2);
    return bd;
  }
  // L metr oldindagi nuqta: ikki tomonlama ko'chada o'ng yo'lakda
  keep(c, L) {
    const [x, z] = this.ahead(c, L),
      [X, Z] = this.ahead(c, L + 3),
      l = Math.hypot(X - x, Z - z),
      q = l > 0.5 && this.map.nearestRoad(x, z, 5, 4, c.y),
      o = q && !q.q.r.o ? Math.min(2.4, q.q.r.w / 4) : 0;
    return o ? [x - ((Z - z) / l) * o, z + ((X - x) / l) * o] : [x, z];
  }
  // evakuator turadigan joy: urilgan mashinaning oldi, orqasi bilan unga qaragan
  berth(q, w) {
    const { car } = q,
      n = this.map.nearestRoad(w.x, w.z, 14, 4, w.y || 0),
      dx = w.x - car.x,
      dz = w.z - car.z;
    let ux = n?.ux ?? dx,
      uz = n?.uz ?? dz;
    const l = Math.hypot(ux, uz) || 1,
      e = (ux * dx + uz * dz >= 0 ? 1 : -1) / l;
    ux *= e;
    uz *= e;
    const D = car.spec.rear + AID.ramp + w.spec.L / 2 + 1.6;
    for (const o of [0, 1.6, -1.6, 2.8, -2.8]) {
      const X = w.x + ux * D - uz * o,
        Z = w.z + uz * D + ux * o,
        at = (f) => [X + ux * f, Z + uz * f];
      if (![-4, -2, 0, 2.6].every((f) => this.T.clear(car, ...at(f)))) continue;
      const busy = this.T.cars.some(
        (c) =>
          c !== car &&
          c !== w &&
          c.v < 1.5 &&
          Math.abs(c.y - car.y) < 2 &&
          [-4, 0, 3].some((f) => Math.hypot(c.x - at(f)[0], c.z - at(f)[1]) < c.spec.L / 2 + 0.4),
      );
      if (!busy) return { x: X, z: Z, ux, uz };
    }
    return null;
  }
  // ---------- qadam ----------
  step(dt, env) {
    this.env = env;
    for (const k in this.rest) this.rest[k] = Math.max(0, this.rest[k] - dt);
    this.watch(env);
    for (const q of [...this.jobs]) {
      q.t += dt;
      if (q.car && !this.T.cars.includes(q.car)) q.car = null;
      if (!this.valid(q) || (q.st !== 'call' && !q.car)) this.cancel(q, 'yo‘q');
      else if (q.t > AID.late && q.st !== 'work') {
        // o'yinchi mashinasini baribir olib ketishadi: yo'l yopiq bo'lsa ham kutib qolmasin
        if (q.me && q.kind === 'evak') this.end(q);
        else this.cancel(q, 'kech');
      } else if (q.st === 'call') {
        if (q.t > AID.call) this.send(q, env);
      } else if (!q.car.loose) this[q.kind](q, dt);
    }
    this.carry();
  }
  tez(q, dt) {
    const { car } = q,
      p = this.place(q),
      stop = q.c ? car.spec.front + q.c.spec.L / 2 + 2.4 : 6.5,
      d = Math.hypot(p.x - car.x, p.z - car.z);
    if (q.st === 'go') {
      this.reach(car, dt, p.x, p.z, p.y, stop, AID.max.tez);
      q.slow = car.v < 0.6 && d < 24 ? q.slow + dt : 0;
      // yo'l band bo'lsa qolganini hamshira piyoda boradi
      if ((d < stop + 2 && car.v < 0.6) || q.slow > 5) {
        q.st = 'work';
        this.on.come?.(q);
      }
      return;
    }
    this.stay(car, dt);
    // oqim hamshiralar va zambilni ham aylanib o'tadi
    if (q.man) this.env.block?.push([p.x, p.z, 1.7]);
    if (q.me && d > 32) return this.cancel(q, 'uzoq');
    // o'yinchi yurib tursa davolab bo'lmaydi
    if (!q.me || (p.speed || 0) < 1) q.work += dt;
    if (q.work > AID.care) {
      this.end(q);
    }
  }
  evak(q, dt) {
    const { car } = q,
      w = this.place(q),
      d = Math.hypot(w.x - car.x, w.z - car.z);
    if (q.st === 'go') {
      if (
        d < 42 &&
        !this.nav.blocked(car.x, car.z, w.x, w.z) && // yo'lning narigi tomonidan hali tanlanmaydi
        (!q.spot || Math.hypot(w.x - q.wx, w.z - q.wz) > 1) &&
        (q.look = (q.look || 0) - dt) <= 0
      ) {
        q.look = 1;
        q.spot = this.berth(q, w);
        q.wx = w.x;
        q.wz = w.z;
      }
      const s = q.spot,
        left = s ? (s.x - car.x) * s.ux + (s.z - car.z) * s.uz : 99,
        off = s ? Math.abs((s.x - car.x) * s.uz - (s.z - car.z) * s.ux) : 99;
      if (left < 0.6 && off < 4) this.stay(car, dt);
      else if (s) this.reach(car, dt, s.x + s.ux * 3, s.z + s.uz * 3, w.y, 2.4, AID.max.evak);
      else this.reach(car, dt, w.x, w.z, w.y, car.spec.front + w.spec.L / 2 + 5, AID.max.evak);
      q.slow = car.v < 0.4 && d < 26 ? q.slow + dt : 0;
      const [bx, bz] = local(car, -car.spec.rear),
        back = Math.abs(wrap(Math.atan2(w.x - bx, w.z - bz) - car.h - Math.PI));
      if (car.v < 0.3 && d < 16 && (back < 1 ? left < 0.8 || q.slow > 2.5 : back < 1.75 && q.slow > 4))
        return this.hitch(q, w);
      if (!q.me && q.slow > 14) return this.cancel(q, 'joy yo‘q');
      // o'yinchining mashinasiga oldidan ham ilaveradi: qolgani qora ekran ortida
      if (q.me && q.slow > 5 && d < 20) return this.hitch(q, w);
      return;
    }
    this.stay(car, dt);
    if (q.me) {
      // hamshiralar ishini tugatguncha mashina olib ketilmaydi
      const aid = this.mine('tez');
      if (aid && aid.t < AID.late) return;
      q.work += dt;
      if (d > 32) return this.cancel(q, 'uzoq');
      if (q.work > 1.5 && (w.speed || 0) < 1) this.end(q);
      return;
    }
    // tez yordam ishini tugatguncha kutadi
    if (!q.pull.s && this.jobs.some((o) => o.kind === 'tez' && o.c === q.c && o.t < 70)) return;
    if ((q.work += dt) > AID.open) this.winch(q, dt);
  }
  stay(c, dt) {
    c.v = Math.max(0, c.v - 7 * dt);
    c.brake = true;
    this.move(c, dt, 0);
  }
  hitch(q, w) {
    q.st = 'work';
    q.car.path = null;
    this.on.come?.(q);
    if (q.me) return;
    // orqasi yoki oldi bilan chiqadi: qaysi tomoni yaqin bo'lsa
    const turn = Math.abs(wrap(w.h - q.car.h)) > Math.PI / 2 ? Math.PI : 0,
      mid = ((w.spec.front - w.spec.rear) / 2) * (turn ? -1 : 1),
      [, b0, b1] = q.car.spec.bed;
    q.pull = {
      turn,
      from: { x: w.x, z: w.z, h: w.h },
      foot: b0 - AID.ramp - w.spec.L / 2 - 0.2 - mid, // rampa oldi
      top: (b0 + b1) / 2 - mid,
      s: 0,
    };
  }
  // urilgan mashina platformaga tortiladi
  winch(q, dt) {
    const { car, pull: p, c: w } = q,
      [fx, fz] = local(car, p.foot),
      a = Math.max(0.5, Math.hypot(fx - p.from.x, fz - p.from.z)),
      b = p.top - p.foot;
    if (!w.hook) Object.assign(w, { hook: car, loose: false, free: true, haz: false, v: 0, tow: q, y0: w.y });
    p.s = Math.min(a + b, p.s + AID.winch * dt);
    w.spin += ((AID.winch * dt) / w.spec.R) * (p.turn ? -1 : 1);
    w.brake = false;
    if (p.s < a) {
      const t = p.s / a,
        e = t * t * (3 - 2 * t);
      w.x = p.from.x + (fx - p.from.x) * t;
      w.z = p.from.z + (fz - p.from.z) * t;
      w.h = p.from.h + wrap(car.h + p.turn - p.from.h) * e;
      w.pitch = car.pitch;
      w.f = null;
      return;
    }
    w.f = p.foot + p.s - a;
    w.turn0 = p.turn;
    if (p.s >= a + b) {
      w.tow = null;
      q.c = null;
      this.end(q);
    }
  }
  // platformadagi (yoki rampadagi) mashinalar evakuator bilan birga yuradi
  carry() {
    for (const w of [...this.T.cars]) {
      if (!w.hook) continue;
      const c = w.hook;
      if (!this.T.cars.includes(c)) {
        this.T.remove(this.T.cars.indexOf(w));
        continue;
      }
      w.v = 0;
      if (w.f === null || w.f === undefined) continue;
      const [H, b0] = c.spec.bed,
        up = (f) => H * clamp((f - b0 + AID.ramp) / AID.ramp, 0, 1),
        g = w.turn0 ? -1 : 1,
        F = up(w.f + w.spec.zf * g),
        R = up(w.f + w.spec.zr * g),
        L = w.spec.zf - w.spec.zr;
      [w.x, w.z] = local(c, w.f);
      w.h = c.h + w.turn0;
      w.y = c.y + F + ((R - F) * w.spec.zf) / L - Math.sin(c.pitch) * w.f;
      w.pitch = c.pitch * g - Math.atan2(F - R, L);
    }
  }
}
