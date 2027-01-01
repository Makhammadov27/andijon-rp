// Avariyaga yordam: tez yordam, patrul va evakuator. Yaqindagi ko'rinmaydigan joydan chiqadi, 10 soniyada yetib
// keladi, ishini qilib ko'zdan yo'qoladi. Yo'l topishi: src/aqlli.js. Kelolmasa, chaqiruv bekor bo'ladi: urilgan mashina o'zi ketadi. Ko'rinishi: src/yordam-view.js
import { CRASH } from './avariya.js';
import { clamp, wrap } from './erkin.js';
import { Smart } from './aqlli.js';
import { clear } from './map.js';
import { EVAK, PATRUL, TEZ } from './katta.js';

export const AID = {
  max: { tez: 27, patrul: 28, evak: 20 }, // eng katta tezlik, m/s
  near: 35, // chiqadigan joyi: avariyadan shu oraliqda, m
  far: 150,
  show: 90, // yashirin joy bo'lmasa, o'yinchidan shuncha uzoqda ko'rinib chiqadi
  loop: 170, // yo'li bundan uzun bo'lsa boshqa joydan chiqadi
  start: 15, // chiqqandagi tezligi
  see: 170, // o'yinchidan uzoqdagi avariyaga chaqirilmaydi
  call: 0.3, // shuncha soniyada xabar beriladi
  good: 7, // shuncha soniyada yetib keladigan joy yaxshi hisoblanadi
  seek: 0.8, // shuncha soniya eng qulay joy qidiriladi
  hop: 4.5, // shundan keyin ham ko'rinmay kelayotgan bo'lsa yaqinroqdan chiqadi
  late: 60, // shuncha soniyada kelmasa bekor bo'ladi
  care: 8, // yordam ko'rsatish vaqti
  guard: [5, 30], // patrul kamida va ko'pi bilan shuncha turadi
  rule: 65, // patrul shu masofada oqimni o'tkazib turadi, m
  same: 20, // shu masofadagi urilganlar bitta avariya hisoblanadi, m
  hurt: 8.5, // zarbasi shundan kuchli bo'lsa tez yordam ham keladi, m/s
  winch: 2.2, // evakuator tortish tezligi, m/s
  ramp: 1.25, // rampaning yerdagi uzunligi, m (o'zi 1.6 m)
  open: 1.2, // rampa shuncha soniyada tushadi
};
const RANK = { tez: 0, patrul: 1, evak: 2 },
  KIND = { tez: TEZ, patrul: PATRUL, evak: EVAK },
  PAINT = { tez: 0xf6f6f2, patrul: 0xf4f4f0, evak: 0xf0a31c };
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

export class Rescue extends Smart {
  // on: { come(q), done(q), fail(q, sabab) }. q: chaqiruv { kind: 'tez'|'patrul'|'evak', me: o'yinchi chaqirdimi }
  constructor(traffic, nav, on = {}) {
    super(traffic);
    // hot: patrul o'yinchini quvyapti, avariyaga chaqirilmaydi
    Object.assign(this, { nav, on, hot: false, jobs: [], rest: { tez: 0, patrul: 0, evak: 0 } });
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
    if (q.car) this.depart(q.car);
    this.jobs.splice(this.jobs.indexOf(q), 1);
    this.rest[q.kind] = 2;
    if (why) this.on.fail?.(q, why);
  }
  end(q) {
    this.cancel(q);
    this.on.done?.(q);
  }
  // ---------- chaqiruv ----------
  // urilgan odam: (piyoda, tezlik)
  person(p, sp) {
    if (sp < 5 || this.jobs.some((q) => !q.me && q.kind === 'tez')) return;
    p.aid = this.add('tez', { man: p });
  }
  watch(env) {
    // bir vaqtda ikkita avariyaga yetadi. Yonma-yon urilganlarga bitta tez yordam va patrul keladi,
    // evakuator esa navbat bilan olib ketadi
    const busy = (kind, c) => {
      const L = this.jobs.filter((q) => !q.me && q.kind === kind);
      return (
        this.rest[kind] > 0 ||
        L.length > 1 ||
        L.some((q) => Math.hypot(this.place(q).x - c.x, this.place(q).z - c.z) < AID.same)
      );
    };
    for (const c of this.T.cars) {
      if (!c.loose) c.asked = null; // tuzalib ketdi: yana urilsa yana chaqiriladi
      if (!c.loose || c.parked || c.siren) continue;
      if (!(c.dmg >= CRASH.wreck) || Math.hypot(c.x - env.x, c.z - env.z) > AID.see) continue;
      // har xizmat bir marta chaqiriladi: biri hozir band bo'lsa, bo'shagach keladi
      const A = (c.asked ||= {}),
        ask = (kind) => {
          if (A[kind] || busy(kind, c)) return;
          A[kind] = true;
          const q = this.add(kind, { c });
          // chaqirilgan bo'lsa, kelguncha joyida turadi
          if (kind !== 'patrul' || A.tez) c.tow ||= q;
        };
      if (!c.spec.big) ask('evak');
      if (c.dmg >= AID.hurt) ask('tez');
      if (!this.hot) ask('patrul');
      // yonidagi avariyaga kelganlar buni ham ko'radi: ular ketgach qayta chaqirilmaydi
      for (const q of this.jobs)
        if (q.c && q.c !== c && q.kind !== 'evak' && Math.hypot(q.c.x - c.x, q.c.z - c.z) < AID.same)
          A[q.kind] = true;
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
  // Eng tez yetib keladigan joy: bir necha nuqta ko'rib chiqiladi, yo'li tirband bo'lgani tashlanadi
  // Bitta avariyaga chaqirilganlar topilgan joylarni bo'lishadi: eng yaqini tez yordamniki
  seek(q, env) {
    const p = this.place(q),
      L = (q.pool ||= this.jobs.find((o) => o.pool && this.place(o) === p)?.pool || []);
    // bir kadrda bitta qidiruv: kadr sekinlashmasin
    if (L.at === this.tick) return;
    L.at = this.tick;
    for (let i = 0; i < 3; i++) {
      const far = q.hop ? Math.max(AID.near + 15, AID.far - q.hop * 40) : AID.far,
        // yashirin joy topilmasa (ko'prikda hammasi ko'rinadi) yoki hammasi sekin bo'lsa, uzoqroqdan so'nib chiqib keladi
        open = q.t > AID.call + AID.seek * 0.6 && i === 2 && !(L[0]?.e < AID.good);
      let n = null;
      for (let k = 0; k < 12 && !n; k++)
        n = this.nook(
          p.x,
          p.z,
          open ? AID.show - 10 : q.hop ? 25 : AID.near,
          open ? AID.show + 70 : far,
          env,
          open ? AID.show : 40,
          open,
        );
      const way = n && this.nav.route(n[0], n[1], p.x, p.z, { h: n[2], y: n[3], by: p.y || 0 });
      if (!way || way.len > AID.loop + clamp(q.t - 2.5, 0, 6) * 20 || way.len < 18) continue;
      // shu yerdan chiqib kelolmagan bo'lsa, boshqa tomondan keladi
      if (q.bad?.some((b) => Math.hypot(b[0] - n[0], b[1] - n[1]) < 28)) continue;
      // boshida orqaga burilishi kerak bo'lgani tashlanadi
      const [tx, tz] = this.ahead({ x: n[0], z: n[1], path: way.p }, 12);
      if (Math.abs(wrap(Math.atan2(tx - n[0], tz - n[1]) - n[2])) > 1) continue;
      L.push({ e: this.eta(way.p, AID.max[q.kind], AID.start) + this.crowd(way.p, null) * 0.8, n });
      L.sort((a, b) => a.e - b.e);
      if (L.length > 12) L.pop();
    }
  }
  // topilganlardan hozir ham bo'sh va ko'rinmaydigan eng yaqini
  pick(q, env) {
    for (const o of [...(q.pool || [])]) {
      const [x, z] = o.n;
      q.pool.splice(q.pool.indexOf(o), 1);
      if (
        !this.T.cars.some((k) => Math.hypot(k.x - x, k.z - z) < 8 + k.spec.L / 2) &&
        (this.hidden(env, x, z, 8, o.n[3]) || Math.hypot(x - env.x, z - env.z) > AID.show)
      )
        return o;
    }
    return null;
  }
  send(q, env) {
    const { T } = this;
    this.seek(q, env);
    if (q.t < AID.call + AID.seek) return;
    if (q.kind === 'patrul') {
      // yaqinda yurgan patrul bo'lsa o'sha buriladi
      const p = this.place(q);
      for (const c of T.cars) {
        if (!c.police || c.free || Math.hypot(c.x - p.x, c.z - p.z) > 110) continue;
        const way = this.nav.route(c.x, c.z, p.x, p.z, { h: c.h, y: c.y, by: p.y || 0 });
        if (
          !way ||
          this.eta(way.p, AID.max.patrul, c.v) + this.crowd(way.p, c) * 0.8 + 0.5 > (q.pool[0]?.e ?? 9)
        )
          continue;
        this.join(c);
        Object.assign(c, { aid: q });
        q.car = c;
        q.st = 'go';
        return;
      }
    }
    const b = this.pick(q, env);
    if (!b) return;
    const [x, z, h, y] = b.n;
    q.from = b.n;
    const c = T.blank(KIND[q.kind]);
    Object.assign(c, { x, z, h, y, v: AID.start, paint: PAINT[q.kind], aid: q, dead: true });
    if (q.kind === 'patrul') c.police = true;
    if (!this.hidden(env, x, z, 8, y)) c.rise = 1;
    T.cars.push(c);
    this.join(c);
    q.car = c;
    q.st = 'go';
  }
  // Ko'rinmay kelayotgani yo'lda ushlanib qolsa, yaqinroq bo'sh joydan chiqadi
  hop(q, env) {
    const { car } = q,
      p = this.place(q),
      left = Math.hypot(p.x - car.x, p.z - car.z);
    if (q.t < (q.next || AID.hop) || left < 35 || !this.hidden(env, car.x, car.z, 8, car.y)) return;
    q.hop = (q.hop || 0) + 1;
    q.next = q.t + 1;
    q.pool = [];
    for (let i = 0; i < (q.t > 12 ? 5 : 2); i++) {
      q.pool.at = null;
      this.seek(q, env);
    }
    const b = this.pick(q, env);
    // qancha uzoq ushlansa, shuncha uzoqroq joy ham ma'qul
    const rest = Math.max(left / 14, car.path ? this.eta(car.path, AID.max[q.kind], car.v) - 1 : 0);
    if (!b || b.e > rest + Math.max(0, q.t - 9) * 0.5) return;
    q.bad = [...(q.bad || []).slice(-1), q.from || b.n]; // oxirgi ikkitasi: eskisi bo'shagan bo'lishi mumkin
    q.from = b.n;
    q.next = q.t + b.e + 2.5; // yangi joydan yetib olishiga vaqt beriladi
    const [x, z, h, y] = b.n;
    if (!this.hidden(env, x, z, 8, y)) car.rise = 1;
    Object.assign(car, {
      x,
      z,
      h,
      y,
      v: AID.start,
      path: null,
      pt: 0,
      rev: null,
      old: null,
      off: 0,
      spun: 0,
    });
  }
  // Tez yordam va patrul turadigan joy: urilgan mashinaning o'z polosasida yoki yo'l chetida, boshqa polosa band bo'lmasin
  stand(q, w) {
    const { car } = q,
      n = this.map.nearestRoad(w.x, w.z, 16, 4, w.y || 0);
    if (!n) return null;
    const dx = car.x - w.x,
      dz = car.z - w.z,
      e = n.ux * dx + n.uz * dz >= 0 ? 1 : -1, // qaysi tomondan kelyapti
      right = (w.x - n.x) * -n.uz + (w.z - n.z) * n.ux,
      kerb = (right >= 0 ? 1 : -1) * Math.max(0, n.q.r.w / 2 - car.spec.W / 2 - 0.15),
      half = w.spec ? w.spec.L / 2 : 0.6;
    let best = null,
      bd = 1e9;
    for (const s of [e, -e])
      for (const gap of q.kind === 'patrul' ? [3.4, 5.5, 8] : [2.6, 4.5, 7])
        for (const l of [right, kerb, kerb + Math.sign(kerb) * 0.8]) {
          const D = (half + gap + car.spec.L / 2) * s,
            x = n.x + n.ux * D - n.uz * l,
            z = n.z + n.uz * D + n.ux * l,
            at = (f) => [x + n.ux * f, z + n.uz * f],
            c = (s === e ? 0 : 7) + gap + Math.min(Math.abs(l - right), Math.abs(l - kerb) + 0.5) * 2;
          if (c >= bd || ![-2.2, 0, 2.2].every((f) => clear(this.map, ...at(f), car.y, 0.95))) continue;
          const no =
            this.jobs.some((o) => o !== q && o.spot && Math.hypot(o.spot.x - x, o.spot.z - z) < 7) ||
            this.T.cars.some(
              (o) =>
                o !== car &&
                o !== w &&
                o.v < 1.5 &&
                Math.abs(o.y - car.y) < 2 &&
                [-2, 2].some((f) => Math.hypot(o.x - at(f)[0], o.z - at(f)[1]) < o.spec.L / 2 + 0.5),
            );
          if (no) continue;
          bd = c;
          best = { x, z };
        }
    return best;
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
    this.tick = (this.tick || 0) + 1;
    for (const k in this.rest) this.rest[k] = Math.max(0, this.rest[k] - dt);
    this.watch(env);
    for (const q of [...this.jobs].sort((a, b) => RANK[a.kind] - RANK[b.kind])) {
      q.t += dt;
      if (q.car && !this.T.cars.includes(q.car)) q.car = null;
      if (!this.valid(q) || (q.st !== 'call' && !q.car)) this.cancel(q, 'yo‘q');
      else if (q.t > AID.late && q.st !== 'work') {
        // o'yinchi mashinasini baribir olib ketishadi: yo'l yopiq bo'lsa ham kutib qolmasin
        if (q.me && q.kind === 'evak') this.end(q);
        else this.cancel(q, 'kech');
      } else if (q.st === 'call') {
        this.send(q, env);
      } else {
        if (q.st === 'go') this.hop(q, env);
        if (!q.car.loose) this[q.kind](q, dt);
      }
    }
    for (const c of this.T.cars) if (c.rise) c.rise = Math.max(0, c.rise - dt / 0.7);
    this.leaving(dt, env);
    // patrul turgan joyda oqim to'siqni tezroq chetlab o'tadi
    this.T.rule = this.jobs
      .filter((q) => q.kind === 'patrul' && q.st === 'work')
      .map((q) => ({ x: q.car.x, z: q.car.z, R: AID.rule }));
    this.carry();
  }
  // Joyiga yetib boradi. Yetgan bo'lsa true
  come(q, dt, stop) {
    const { car } = q,
      p = this.place(q),
      d = Math.hypot(p.x - car.x, p.z - car.z);
    q.look = (q.look || 0) - dt;
    if (d < 60 && q.look <= 0 && Math.abs((p.y || 0) - car.y) < 2.5) {
      q.look = 0.7;
      q.spot = this.stand(q, p);
    }
    const s = d < 45 && !this.nav.blocked(car.x, car.z, p.x, p.z) && q.spot,
      left = s ? this.reach(car, dt, s.x, s.z, p.y, 0.8, AID.max[q.kind]) : 99;
    if (!s) this.reach(car, dt, p.x, p.z, p.y, stop, AID.max[q.kind]);
    q.slow = car.v < 0.8 && d < 28 ? q.slow + dt : Math.max(0, q.slow - dt);
    // yo'l band bo'lsa qolganini piyoda boradi
    if (!((left < 2.2 && car.v < 2.5) || (!s && d < stop + 2 && car.v < 0.8) || q.slow > 1)) return false;
    q.st = 'work';
    Object.assign(car, { path: null, rev: null });
    this.on.come?.(q);
    return true;
  }
  tez(q, dt) {
    const { car } = q,
      p = this.place(q);
    if (q.st === 'go') return void this.come(q, dt, q.c ? car.spec.front + q.c.spec.L / 2 + 2.4 : 6.5);
    this.stay(car, dt);
    // oqim hamshiralar va zambilni ham aylanib o'tadi
    if (q.man) this.env.block?.push([p.x, p.z, 1.7]);
    if (q.me && Math.hypot(p.x - car.x, p.z - car.z) > 36) return this.cancel(q, 'uzoq');
    // o'yinchi yurib tursa davolab bo'lmaydi
    if (!q.me || (p.speed || 0) < 1) q.work += dt;
    if (q.work > AID.care) this.end(q);
  }
  // patrul: joyni qo'riqlaydi va oqimni o'tkazib turadi, boshqalar ishini tugatguncha
  patrul(q, dt) {
    const { car } = q;
    if (q.st === 'go') return void this.come(q, dt, car.spec.front + q.c.spec.L / 2 + 3);
    this.stay(car, dt);
    q.work += dt;
    // evakuatorga joy qolmagan bo'lsa bo'shatib beradi
    const more = this.jobs.some(
      (o) =>
        o !== q &&
        o.c &&
        Math.hypot(o.c.x - q.c.x, o.c.z - q.c.z) < AID.same &&
        (o.kind === 'tez' || o.st === 'work'),
    );
    if (q.work > AID.guard[more ? 1 : 0]) this.end(q);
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
        q.look = 0.6;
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
      if (car.v < 0.3 && d < 16 && (back < 1 ? left < 0.8 || q.slow > 1.2 : back < 1.75 && q.slow > 2))
        return this.hitch(q, w);
      if (!q.me && q.slow > (this.jobs.some((o) => o !== q && o.c === w) ? 25 : 9))
        return this.cancel(q, 'joy yo‘q');
      // o'yinchining mashinasiga oldidan ham ilaveradi: qolgani qora ekran ortida
      if (q.me && q.slow > 2 && d < 24) return this.hitch(q, w);
      return;
    }
    this.stay(car, dt);
    if (q.me) {
      // hamshiralar ishini tugatguncha mashina olib ketilmaydi
      const aid = this.mine('tez');
      if (aid && aid.t < AID.late) return;
      q.work += dt;
      if (d > 36) return this.cancel(q, 'uzoq');
      if (q.work > 1.2 && (w.speed || 0) < 1) this.end(q);
      return;
    }
    // tez yordam ishini tugatguncha kutadi
    if (!q.pull.s && this.jobs.some((o) => o.kind === 'tez' && o.c === q.c && o.t < 40)) return;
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
