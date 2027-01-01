// Tez yordam va evakuator: yetib kelishi, mashinani olib ketishi, yo'l ochilishi, o'yinchi chaqiruvi
// SEED=3 node tools/test-yordam.mjs: boshqa tasodifiy oqim bilan
import { readFileSync } from 'node:fs';
import { CityMap, clear } from '../src/map.js';
import { Signals } from '../src/street.js';
import { Streets, Traffic } from '../src/traffic.js';
import { Nav } from '../src/game/nav.js';
import { CARS } from '../src/cars.js';
import { Vehicle } from '../src/physics.js';
import { EVAK, PATRUL, TEZ, specOf } from '../src/katta.js';
import { hull, overlap } from '../src/avariya.js';
import { AID, Rescue, drop } from '../src/yordam.js';
import { AWAY } from '../src/aqlli.js';
import { PROP, Props } from '../src/avariya-joyi.js';
let bad = 0;
const ok = (n, c, i = '') => {
  console.log(c ? 'OK  ' : 'XATO', n, i);
  if (!c) bad++;
};
const json = (f) => JSON.parse(readFileSync(new URL('../public/' + f, import.meta.url))),
  rp = json('rp.json'),
  map = new CityMap(json('andijon.json'), rp, json('models/b/manifest.json')),
  S = new Streets(map, rp, { phase: Signals.prototype.phase }),
  nav = new Nav(map);
let seed = 5 + +(process.env.SEED || 0);
const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  at = (id) => rp.teleports.find((t) => t.id === id).p,
  into = (a, b) => overlap(hull(a.spec, a), hull(b.spec, b))?.d || 0,
  DT = 1 / 30;
const scene = (id, p) => {
  const [x, z, y = 0] = p || at(id),
    T = new Traffic(S, { rng, max: 34 }),
    env = { x, z, y, sees: () => false, block: [], folk: [] },
    done = [],
    fail = [],
    R = new Rescue(T, nav, { done: (q) => done.push(q), fail: (q, w) => fail.push([q, w]) });
  let t = 0;
  const run = (sec, f) => {
    for (const end = t + sec; t < end; t += DT) {
      T.step(DT, t, env);
      R.step(DT, env);
      if (f?.()) return true;
    }
    return false;
  };
  run(8);
  return { x, z, T, env, R, done, fail, run };
};

ok('oqimda xizmat mashinasi yurmaydi', specOf(TEZ).id === 'tez' && specOf(EVAK).id === 'evakuator');
// ---------- ko'chadagi og'ir avariya ----------
{
  const N = { tow: 0, aid: 0, crash: 0, both: 0 };
  let deep = 0,
    hit = 0,
    lift = 0,
    off = 0,
    left = 0,
    normal = 0;
  for (const id of ['vokzal', 'bobur-haykali', 'yangi-bozor', 'giotto', 'bolalar-bogi', 'korzinka']) {
    const q = scene(id);
    normal += q.T.cars.filter((c) => c.kind === TEZ || c.kind === EVAK).length;
    q.T.crash.on = (e) => (hit += [e.a, e.c].some((c) => c.kind === TEZ || c.kind === EVAK) ? 1 : 0);
    for (let k = 0; k < 2; k++) {
      const L = q.T.cars.filter(
          (c) => !c.free && !c.spec.big && c.y < 0.5 && c.v > 3 && Math.hypot(c.x - q.x, c.z - q.z) < 90,
        ),
        c = L[Math.floor(rng() * L.length)];
      if (!c) continue;
      N.crash++;
      q.T.crash.loosen(c);
      c.r = 1.5;
      c.dmg = 10;
      q.run(150, () => {
        for (const w of q.T.cars) {
          if (!w.hook || w.f === undefined || w.f === null) continue;
          const [H, b0, b1] = w.hook.spec.bed;
          if (w.tow) continue;
          // ortib bo'lingan: platforma ustida, chetidan chiqmagan
          lift = Math.max(lift, Math.abs(w.y - w.hook.y - H));
          off = Math.max(off, b0 - (w.f - w.spec.L / 2), w.f + w.spec.L / 2 - b1);
        }
        for (const a of q.T.cars)
          if (a.kind === TEZ || a.kind === EVAK)
            for (const o of q.T.cars)
              if (
                o !== a &&
                !o.hook &&
                Math.abs(o.y - a.y) < 1.6 &&
                Math.abs(o.x - a.x) < 11 &&
                Math.abs(o.z - a.z) < 11 &&
                into(a, o) > 0.5
              )
                deep++;
      });
      if (q.T.cars.includes(c) && c.loose) left++;
    }
    N.tow += q.done.filter((j) => j.kind === 'evak').length;
    N.aid += q.done.filter((j) => j.kind === 'tez').length;
  }
  ok('oddiy oqimda tez yordam va evakuator yo‘q', normal === 0, normal);
  ok(
    'evakuator ko‘pincha yetib kelib olib ketadi',
    N.crash > 7 && N.tow >= N.crash * 0.7,
    `${N.tow} / ${N.crash}`,
  );
  ok('tez yordam ko‘pincha yetib keladi', N.aid >= N.crash * 0.7, `${N.aid} / ${N.crash}`);
  ok('yo‘lda qolib ketgan mashina yo‘q', left === 0, left);
  ok('ortilgan mashina platforma balandligida', lift < 0.25, lift.toFixed(2));
  ok('ortilgan mashina platformadan uzoqqa chiqmaydi', off < 0.5, off.toFixed(2));
  ok('xizmat mashinalari boshqasining ichiga kirmaydi', deep === 0, deep);
  ok('xizmat mashinalari kam uriladi', hit <= N.crash * 2, hit);
}
// ---------- tez kelishi, yo'l bo'shatishi, yo'qolishi ----------
const ESKI = {
  devonaboy: null,
  'viloyat hokimligi': [-598, -2600],
  'dehqon bozori': [-920, -3200],
  'jome majmuasi': [-940, -3450],
  'bilol masjidi': [1100, -2020],
};
for (const [old, L0] of [
  ['', ['vokzal', 'bobur-haykali', 'yangi-bozor', 'giotto', 'bolalar-bogi', 'korzinka']],
  ['eski shahar: ', Object.keys(ESKI)],
]) {
  const come = { tez: [], patrul: [] },
    gone = [],
    jam = [];
  let crash = 0,
    pop = 0,
    back = 0;
  for (const id of L0)
    for (let k = 0; k < 4; k++) {
      const q = scene(id, ESKI[id]),
        { env } = q,
        L = q.T.cars.filter(
          (c) =>
            !c.free &&
            !c.spec.big &&
            !c.police &&
            c.y < 0.5 &&
            c.v > 3 &&
            Math.hypot(c.x - q.x, c.z - q.z) < 80,
        ),
        c = L[Math.floor(rng() * L.length)];
      if (!c) continue;
      crash++;
      // o'yinchi avariyaga orqadan qarab turibdi
      Object.assign(env, { x: c.x - Math.sin(c.h) * 14, z: c.z - Math.cos(c.h) * 14 });
      const h = c.h,
        [x, z] = [c.x, c.z];
      env.sees = (X, Z, r) => {
        const d = Math.hypot(X - env.x, Z - env.z);
        return d < 9 || Math.cos(Math.atan2(X - env.x, Z - env.z) - h) > 0.6 - r / Math.max(r, d);
      };
      q.T.crash.loosen(c);
      c.r = 1.5;
      c.dmg = 10;
      let t = 0;
      const was = new Map(),
        quit = new Map();
      q.R.on.come = (j) => come[j.kind]?.push(t);
      q.run(70, () => {
        t += DT;
        for (const a of q.T.cars) {
          if (a.quit && !quit.has(a)) quit.set(a, t);
          if (!a.siren) continue;
          if (a.v < -1) back++;
          // yaqinda, ko'z oldida paydo bo'lmaydi va bir joydan ikkinchisiga sakramaydi
          const o = was.get(a);
          if (
            (!o || Math.hypot(o[0] - a.x, o[1] - a.z) > 4) &&
            !a.hook &&
            t > 0.1 &&
            (!o ? a.aid && a.dead : true)
          )
            if (!q.R.hidden(env, a.x, a.z, 4) && Math.hypot(a.x - env.x, a.z - env.z) < AID.show - 2) pop++;
          was.set(a, [a.x, a.z]);
        }
        for (const [a, s] of quit)
          if (s >= 0 && !q.T.cars.includes(a)) {
            gone.push(t - s);
            quit.set(a, -1);
          }
      });
      for (const s of quit.values()) if (s >= 0) gone.push(99);
      jam.push(
        q.T.cars.filter((o) => !o.parked && !o.free && o.stuck > 5 && Math.hypot(o.x - x, o.z - z) < 80)
          .length,
      );
    }
  const mid = (L) => [...L].sort((a, b) => a - b)[L.length >> 1],
    fast = (L) => L.filter((a) => a <= 10.5).length;
  for (const [k, n] of [
    ['tez', 'tez yordam'],
    ['patrul', 'patrul'],
  ])
    ok(
      old + n + ' 10 soniyada yetib keladi',
      come[k].length >= crash * 0.7 && mid(come[k]) < 10 && fast(come[k]) >= come[k].length * 0.7,
      `${fast(come[k])} / ${come[k].length}, o‘rtacha ${mid(come[k])?.toFixed(1)} s`,
    );
  ok(old + 'ko‘z oldida birdan paydo bo‘lmaydi', pop === 0, pop);
  ok(
    old + 'ishi tugagach yo‘qoladi',
    gone.length >= crash && Math.max(...gone) < AWAY.max + AWAY.fade + 0.3,
    `${gone.length} ta, eng ko‘pi ${Math.max(...gone).toFixed(1)} s`,
  );
  const stuck = jam.reduce((a, b) => a + b, 0) / jam.length;
  ok(old + 'voqeadan keyin tirbandlik qolmaydi', stuck < 2, `o‘rtacha ${stuck.toFixed(1)} ta`);
  console.log('     orqaga yurilgan vaqt', (back * DT).toFixed(1), 's');
}
// ---------- ko'prik ustidagi avariya ----------
{
  const r = S.runs.filter((q) => q.on && Math.max(...q.Y) > 5).sort((a, b) => b.n - a.n)[0],
    i = r.Y.findIndex((y) => y > 5) + 60,
    come = { tez: [], patrul: [], evak: [] };
  let n = 0,
    low = 0,
    pop = 0;
  for (let k = 0; k < 4; k++) {
    const q = scene('vokzal', [r.X[i + k * 40], r.Z[i + k * 40], r.Y[i]]),
      { env } = q,
      c = q.T.cars
        .filter((o) => !o.free && !o.spec.big && !o.police && o.y > 2.5 && o.v > 3)
        .sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0];
    if (!c) continue;
    n++;
    // o'yinchi galma-gal oldinga va orqaga qarab turadi
    const e = k % 2 ? 1 : -1,
      h = c.h + (e > 0 ? Math.PI : 0),
      seen = new Set();
    Object.assign(env, { x: c.x + Math.sin(c.h) * 14 * e, z: c.z + Math.cos(c.h) * 14 * e, y: c.y });
    env.sees = (X, Z, w) => {
      const d = Math.hypot(X - env.x, Z - env.z);
      return d < 9 || Math.cos(Math.atan2(X - env.x, Z - env.z) - h) > 0.6 - w / Math.max(w, d);
    };
    q.T.crash.loosen(c);
    c.r = 1.2;
    c.dmg = 10;
    let t = 0;
    q.R.on.come = (j) => {
      come[j.kind].push(t);
      if (Math.abs(j.car.y - c.y) > 2) low++;
    };
    q.run(60, () => {
      t += DT;
      for (const a of q.T.cars) {
        if (!a.aid || seen.has(a)) continue;
        seen.add(a);
        // ochiq joyda faqat uzoqdan, so'nib chiqib keladi
        if (
          !q.R.hidden(env, a.x, a.z, 4, a.y) &&
          a.dead &&
          Math.hypot(a.x - env.x, a.z - env.z) < AID.show - 2
        )
          pop++;
      }
    });
  }
  ok('ko‘prikda ham avariya bo‘ldi', n >= 3, n);
  ok(
    'ko‘prikka tez yordam, patrul va evakuator chiqadi',
    Object.values(come).every((L) => L.length >= n - 1),
    Object.entries(come).map(([k, L]) => k + ' ' + L.map((a) => a.toFixed(0)).join('/')),
  );
  ok('ko‘prik ostida emas, ustida turadi', low === 0, low);
  ok('ko‘prikda ham yaqinda birdan paydo bo‘lmaydi', pop === 0, pop);
}
// ---------- bir vaqtda ikki avariya va yonma-yon ikki mashina ----------
{
  const q = scene('korzinka'),
    L = q.T.cars.filter((c) => !c.free && !c.spec.big && !c.police && c.y < 0.5),
    hit = (c) => {
      q.T.crash.loosen(c);
      c.dmg = 10;
      c.vx = c.vz = 0;
    },
    far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
    a = L.sort((m, n) => far(m, q) - far(n, q))[0],
    b = L.find((c) => far(c, a) > 40 && far(c, q) < 150),
    d = L.find((c) => c !== a && c !== b && far(c, b) > 40);
  Object.assign(d, { x: a.x - Math.sin(a.h) * 7, z: a.z - Math.cos(a.h) * 7, h: a.h, y: a.y });
  [a, b, d].forEach(hit);
  q.R.step(DT, q.env);
  const n = (k, c) => q.R.jobs.filter((j) => j.kind === k && (!c || j.c === c)).length;
  ok(
    'ikkala avariyaga ham yordam chiqadi',
    n('tez') === 2 && n('patrul') === 2,
    `${n('tez')}, ${n('patrul')}`,
  );
  ok('yonma-yon urilganlarga bitta guruh keladi', n('tez', a) + n('tez', d) === 1);
  q.run(120, () => ![a, b, d].some((c) => q.T.cars.includes(c) && c.loose));
  ok('uchala mashina ham yo‘ldan olinadi', ![a, b, d].some((c) => q.T.cars.includes(c) && c.loose));
  // xizmatlar hozirgina ketgan bo'lsa ham keyingi avariyaga hammasi keladi
  q.run(6);
  const e = q.T.cars.find((c) => !c.free && !c.spec.big && !c.police && c.y < 0.5 && far(c, q) < 150);
  q.R.rest.evak = q.R.rest.patrul = 1.5;
  hit(e);
  const came = new Set();
  q.run(5, () => void q.R.jobs.forEach((j) => j.c === e && came.add(j.kind)));
  ok('ketma-ket avariyaga ham hamma xizmat chaqiriladi', came.size === 3, [...came].join(', '));
}
// ---------- oqim sirenaga yo'l beradi, tiqilgan mashina orqaga chiqadi ----------
{
  const q = scene('giotto'),
    T = q.T,
    // orqasi 16 metr ochiq joy
    c = T.cars.find(
      (o) =>
        !o.free &&
        !o.spec.big &&
        o.y < 0.5 &&
        o.v > 4 &&
        [0, -4, -8, -12, -16].every((f) =>
          clear(map, o.x + Math.sin(o.h) * f, o.z + Math.cos(o.h) * f, o.y, 1.2),
        ),
    ),
    put = (f, o) => {
      const a = T.blank(o.kind);
      Object.assign(
        a,
        { x: c.x + Math.sin(c.h) * f, z: c.z + Math.cos(c.h) * f, y: c.y, h: c.h, dead: true },
        o,
      );
      T.cars.push(a);
      q.R.join(a);
      return a;
    };
  const a = put(-14, { kind: TEZ });
  q.R.env = q.env;
  T.give(DT);
  ok('oldidagi mashina sirenaga yo‘l beradi', c.give > 0 && c.slow, (c.shiftTo || 0).toFixed(1) + ' m');
  T.cars.length = 0;
  // oldi va ikki yoni berk: faqat orqasi ochiq
  const s = put(0, { kind: PATRUL }),
    wall = [-2.5, 0, 2.5].map((l) => {
      const w = put(5.4, { kind: 0 });
      w.x += Math.cos(c.h) * l;
      w.z -= Math.sin(c.h) * l;
      return w;
    }),
    x0 = [s.x, s.z];
  let far = 0;
  for (let t = 0; t < 4; t += DT) {
    q.R.steer(s, DT, c.x + Math.sin(c.h) * 40, c.z + Math.cos(c.h) * 40, 12);
    far = Math.min(far, (s.x - x0[0]) * Math.sin(c.h) + (s.z - x0[1]) * Math.cos(c.h));
  }
  ok('oldi berk bo‘lsa orqaga chiqadi', far < -1, far.toFixed(1) + ' m');
  ok('orqaga chiqishda hech kimga tegmaydi', !wall.some((w) => into(w, s) > 0.1) && a);
}
// ---------- urilgan piyoda ----------
{
  const q = scene('vokzal'),
    n = map.nearestRoad(q.x, q.z, 60, 4, 0),
    p = { x: n.x, z: n.z, y: 0, st: 'lie', t: 0 };
  q.env.folk.push(p);
  q.R.person(p, 3);
  ok('yengil turtki uchun chaqirilmaydi', !p.aid);
  q.R.person(p, 8);
  const j = p.aid;
  q.run(130, () => j.st === 'work');
  ok(
    'yiqilgan odamga tez yordam keladi',
    j.st === 'work',
    Math.hypot(j.car?.x - p.x, j.car?.z - p.z).toFixed(1),
  );
  q.run(AID.care + 1);
  ok('yordamdan keyin odam bo‘shatiladi', !p.aid && q.done.includes(j));
}
// ---------- o'yinchi chaqiruvi ----------
{
  const q = scene('korzinka'),
    n = map.nearestRoad(q.x, q.z, 60, 4, 0),
    v = new Vehicle(map, CARS.nexia2);
  v.reset(n.x + n.uz * 2.5, n.z - n.ux * 2.5, Math.atan2(n.ux, n.uz));
  q.env.v = v;
  const a = q.R.call('tez', v);
  ok('ikkinchi chaqiruv ochilmaydi', a && q.R.call('tez', v) === null);
  ok(
    'tez yordam o‘yinchiga yetib keladi',
    q.run(130, () => q.done.includes(a)),
  );
  const b = q.R.call('evak', v);
  ok(
    'evakuator o‘yinchiga yetib keladi',
    q.run(130, () => q.done.includes(b)),
  );
  // ikkalasi birga chaqirilsa, evakuator hamshiralarni kutadi
  const [e, f] = [q.R.call('tez', v), q.R.call('evak', v)];
  q.run(220, () => q.done.includes(f));
  ok(
    'evakuator tez yordam tugashini kutadi',
    q.done.indexOf(e) >= 0 && q.done.indexOf(e) < q.done.indexOf(f),
  );
  // ta'mirlash uchun servisga yaqin tushiriladi
  const L = rp.businesses.filter((b) => b.type === 'avtoservis' && b.access.ok),
    far = L.map((b) => {
      const [x, z] = drop(map, b.access);
      return Math.hypot(x - b.access.x, z - b.access.z);
    });
  ok(
    'hamma avtoservis oldida tushirish joyi yaqin',
    L.length > 3 && Math.max(...far) < 15,
    Math.max(...far).toFixed(1),
  );
  const c = q.R.call('tez', v);
  q.run(130, () => c.st === 'work');
  v.x += 80;
  q.run(1);
  ok(
    'o‘yinchi ketib qolsa bekor bo‘ladi',
    q.fail.some(([j, w]) => j === c && w === 'uzoq'),
  );
  // shu payt ko'chada boshqa avariya bo'lgan bo'lishi mumkin: uning mashinalari ishini qilaveradi
  const own = (k) => q.R.jobs.some((j) => j.car === k);
  ok(
    'chaqiruvdan iz qolmaydi',
    !q.R.jobs.some((j) => j.me) && !q.T.cars.some((k) => k.siren && !own(k)),
    q.T.cars.filter((k) => k.siren).map((k) => `${k.spec.id} ${own(k)} ${k.quit?.t.toFixed(1)}`),
  );
}
// ---------- avariya joyidagi buyumlar ----------
{
  const N = { sign: 0, cone: 0, front: 0, in: 0, left: 0, crash: 0 };
  for (const id of ['yangi-bozor', 'giotto', 'korzinka', 'vokzal']) {
    const q = scene(id),
      Pr = new Props(map, rng),
      own = (c) => Pr.all.filter((p) => p.owner === c),
      L = q.T.cars.filter(
        (c) => !c.free && !c.spec.big && c.y < 0.5 && c.v > 3 && Math.hypot(c.x - q.x, c.z - q.z) < 90,
      ),
      c = L[Math.floor(rng() * L.length)];
    if (!c) continue;
    N.crash++;
    const go = c.h;
    q.T.crash.loosen(c);
    c.dmg = 10;
    let seen = false,
      cones = 0;
    q.run(150, () => {
      Pr.step(DT, q.T.cars, q.R.jobs, q.env);
      const P = own(c),
        p = P.find((o) => o.kind === 'uchburchak');
      if (p && !seen) {
        seen = true;
        N.sign++;
        // qatnov kelayotgan tomonda, ya'ni mashina kelgan yo'lda
        // (sirg'alib qarshi yo'lakka o'tib qolgan bo'lsa, qatnov boshqa tomondan keladi)
        const n = map.nearestRoad(c.x, c.z, 14, 4, 0),
          on = (c.x - n.x) * -n.uz + (c.z - n.z) * n.ux >= 0 || n.q.r.o ? 1 : -1,
          same = (n.ux * Math.sin(go) + n.uz * Math.cos(go)) * on > 0;
        if ((p.x - c.x) * Math.sin(go) + (p.z - c.z) * Math.cos(go) > 0 === same) N.front++;
      }
      for (const o of P)
        if (o.t < DT * 2 && q.T.cars.some((k) => !k.hook && Pr.touch(k, o.x, o.z, o.y, 0.1))) N.in++;
      cones = Math.max(cones, P.filter((o) => o.kind !== 'uchburchak').length);
    });
    if (cones) N.cone++;
    N.left += own(c).length;
  }
  ok(
    'urilgan mashina orqasiga uchburchak qo‘yiladi',
    N.crash > 2 && N.sign >= N.crash - 1,
    `${N.sign} / ${N.crash}`,
  );
  ok('uchburchak mashina kelgan tomonda', N.front === 0, N.front);
  ok('evakuator ishlayotganda konus yoki to‘siq turadi', N.cone > 0, N.cone);
  ok('buyum mashina ichiga qo‘yilmaydi', N.in === 0, N.in);
  ok('ish tugagach belgilar yig‘ib olinadi', N.left === 0, N.left);

  const [x, z] = at('giotto'),
    n = map.nearestRoad(x, z, 60, 2, 0),
    Pr = new Props(map, rng),
    env = { x: n.x, z: n.z },
    h = Math.atan2(n.ux, n.uz),
    car = { x: n.x - n.ux * 8, z: n.z - n.uz * 8, y: 0, h, v: 10, spec: specOf(0) },
    p = Pr.put({ kind: 'konus', x: n.x, z: n.z, y: 0, h: 0 }),
    far = Pr.put({ kind: 'konus', x: n.x - n.uz * 3, z: n.z + n.ux * 3, y: 0, h: 0 });
  let low = 0;
  for (let t = 0; t < 4; t += DT) {
    car.x += n.ux * car.v * DT;
    car.z += n.uz * car.v * DT;
    Pr.step(DT, [car], [], env);
    low = Math.min(low, p.y);
  }
  ok(
    'mashina tekkan konus uchib yiqiladi va to‘xtaydi',
    p.down && Math.hypot(p.x - n.x, p.z - n.z) > 1 && !p.vx && !p.vz && low > -0.01,
    Math.hypot(p.x - n.x, p.z - n.z).toFixed(1) + ' m',
  );
  ok('yonidagi konus joyida', !far.down && Math.hypot(far.x - n.x, far.z - n.z) < 3.01);
  Pr.drop(n.x, 0, n.z, 4, 0xffffff);
  ok('yengil zarbada qism uzilmaydi', !Pr.all.some((o) => o.bit));
  for (let i = 0; i < 12; i++) {
    Pr.drop(n.x, 0, n.z, 13, 0x123c70);
    for (let t = 0; t < 0.6; t += DT) Pr.step(DT, [], [], env);
  }
  const B = Pr.all.filter((o) => o.bit && !o.gone);
  ok('uzilgan qismlar soni cheklangan', B.length > 2 && B.length <= PROP.bits, B.length);
  for (let t = 0; t < PROP.stay * 3 + 5; t += DT) Pr.step(DT, [], [], env);
  ok('uzilgan qismlar vaqti kelib yo‘qoladi', !Pr.all.some((o) => o.bit));
}
console.log(bad ? bad + ' ta xato' : 'Hammasi joyida');
process.exit(bad ? 1 : 0);
