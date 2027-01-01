// Mashinalar oqimi, piyodalar va patrul tekshiruvi (brauzersiz)
import { readFileSync } from 'node:fs';
import { CityMap } from '../src/map.js';
import { Vehicle } from '../src/physics.js';
import { Nav } from '../src/game/nav.js';
import { GameState } from '../src/game/state.js';
import { LAW } from '../src/game/config.js';
import { Rail } from '../src/roadgraph.js';
import { Police } from '../src/police.js';
import { Law } from '../src/game/law.js';
import { Signals } from '../src/street.js';
import { CARS, PARKED } from '../src/cars.js';
import { KINDS, BIG, BUS } from '../src/katta.js';
import { Streets, Traffic, clear } from '../src/traffic.js';
import { Walks, People } from '../src/people.js';
let bad = 0;
const ok = (n, c, i = '') => {
  console.log(c ? 'OK  ' : 'XATO', n, i);
  if (!c) bad++;
};
const json = (f) => JSON.parse(readFileSync(new URL('../public/' + f, import.meta.url))),
  rp = json('rp.json'),
  d = json('andijon.json'),
  map = new CityMap(d, rp, json('models/b/manifest.json')),
  signals = { phase: Signals.prototype.phase },
  S = new Streets(map, rp, signals);
// SEED=3 node tools/test-traffic.mjs: boshqa tasodifiy oqim bilan tekshirish
const SEED = +(process.env.SEED || 1);
let seed = SEED;
const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  at = (id) => rp.teleports.find((t) => t.id === id).p,
  DT = 1 / 30;

// ---------- yo'llar ----------
seed = SEED * 7919 + 1;
ok('oqim uchun yo‘llar yetarli', S.runs.length > 900, S.runs.length + ' bo‘lak');
ok(
  'hech qaysi yo‘l boshi berk emas',
  S.runs.every((r) => r.next.length),
);
ok('har svetoforning chizig‘i bor', S.sigs.length === rp.signals.length / 4);

// ---------- 10 daqiqa ----------
seed = SEED * 7919 + 2;
function run(id, mins) {
  const [x, z] = at(id),
    T = new Traffic(S, { rng, max: 34 }),
    env = { x, z, sees: () => false, block: [] },
    laws = new Map(),
    R = { red: 0, house: 0, wall: 0, over: 0, wrong: 0, stuck: 0, few: 99, many: 0, km: 0, kinds: new Set() };
  for (let f = 0; f < mins * 1800; f++) {
    const t = f * DT;
    T.step(DT, t, env);
    for (const c of T.cars) {
      R.km += (c.v * DT) / 1000;
      R.stuck = Math.max(R.stuck, c.stuck);
      const s = Math.sin(c.h),
        k = Math.cos(c.h);
      if (f % 2 === 0) {
        let L = laws.get(c.id);
        if (!L) laws.set(c.id, (L = new Law(map, { junctions: [], signals: rp.signals }, signals)));
        const at = { x: c.x + s * c.spec.front, z: c.z + k * c.spec.front, h: c.h, fwd: c.v, y: c.y };
        if (L.step(DT * 2, t, at)) R.red++;
      }
      if (f % 15) continue;
      R.kinds.add(c.kind);
      if (c.y < 2 && map.inside(c.x, c.z)) R.house++;
      for (const q of [1.2, -1.2]) if (!clear(map, c.x + s * q, c.z + k * q, c.y, 0.7)) R.wall++;
      for (const o of T.cars)
        if (o.id < c.id && Math.abs(o.y - c.y) < 2 && Math.hypot(o.x - c.x, o.z - c.z) < 1.6) R.over++;
      const r = c.plan.filter((p) => p.s <= c.s).at(-1)?.r;
      if (r?.o && r.n > 30) {
        // bir tomonlama yo'lda teskari ketmaydi
        const i = Math.round(c.s - c.plan.filter((p) => p.s <= c.s).at(-1).s);
        // (chorrahadagi burilish hisobga kirmaydi)
        if (i > 14 && i < r.n - 14 && s * (r.X[i + 1] - r.X[i - 1]) + k * (r.Z[i + 1] - r.Z[i - 1]) < 0)
          R.wrong++;
      }
    }
    if (f > 30 && f % 30 === 0) {
      R.few = Math.min(R.few, T.cars.length);
      R.many = Math.max(R.many, T.cars.length);
    }
  }
  R.total = T.n;
  return R;
}
for (const [id, mins] of [
  ['giotto', 10],
  ['vokzal', 4],
  ['yangi-bozor', 4],
]) {
  const R = run(id, mins),
    n = `${id}, ${mins} daqiqa:`;
  ok(
    n + ' mashinalar soni 25–40',
    R.few >= 25 && R.many <= 40,
    `${R.few}–${R.many}, jami ${R.total}, ${R.km.toFixed(0)} km`,
  );
  ok(n + ' hech biri tiqilib qolmaydi', R.stuck < 40, R.stuck.toFixed(0) + ' s');
  ok(n + ' bino va devorga kirmaydi', !R.house && !R.wall, R.house + '/' + R.wall);
  ok(n + ' qizilda o‘tmaydi', !R.red, R.red);
  ok(n + ' bir-birining ustiga chiqmaydi', R.over < 3, R.over);
  ok(n + ' teskari yurmaydi', !R.wrong, R.wrong);
  if (mins === 10)
    ok(
      n + ' deyarli hamma tur uchraydi',
      R.kinds.size >= KINDS.length - 4, // tez yordam va evakuator oqimda yurmaydi
      `${R.kinds.size} / ${KINDS.length - 2}`,
    );
}
// shu oqimlarda avtobus va yonidagi mashina burilishda bir-birini kutib, bozorni yopib qo'yardi
for (const s of [3, 9]) {
  seed = s * 7919 + 11;
  for (const q of S.Z) q.busy = 0;
  const R = run('yangi-bozor', 4);
  ok(`yangi-bozor, ${s}-oqim: burilishda tiqilib qolmaydi`, R.stuck < 40, R.stuck.toFixed(0) + ' s');
}

// ---------- avtobus va yuk mashinasi ----------
seed = SEED * 7919 + 3;
{
  ok('katta mashinalar yo‘li yetarli', S.big.length > 40, S.big.length + ' bo‘lak');
  ok('yo‘lida bekat bor', S.halts > 20, S.halts + ' ta');
  for (const id of ['vokzal', 'giotto']) {
    const [x, z] = at(id),
      T = new Traffic(S, { rng, max: 34 }),
      env = { x, z, sees: () => false, block: [] },
      R = { wall: 0, near: 0, bus: 0, few: 99, most: 0, km: 0 },
      stays = new Set();
    for (let f = 0; f < 8 * 1800; f++) {
      T.step(DT, f * DT, env);
      const L = T.cars.filter((c) => c.spec.big);
      for (const c of L) {
        R.km += (c.v * DT) / 1000;
        const p = c.stops.find((p) => p.stay !== undefined);
        if (c.kind === BUS && p && p.stay <= 0)
          stays.add(c.id + ':' + Math.round(c.x / 30) + ':' + Math.round(c.z / 30));
        if (f % 10) continue;
        const s = Math.sin(c.h),
          k = Math.cos(c.h);
        for (let q = -c.spec.rear + 1; q < c.spec.front; q += 1.5)
          if (!clear(map, c.x + s * q, c.z + k * q, c.y, c.spec.W / 2 - 0.15)) R.wall++;
        // boshqa mashinaning o'rtasi kuzov ichida bo'lmasin
        for (const o of T.cars) {
          if (o === c || Math.abs(o.y - c.y) > 2) continue;
          const dx = o.x - c.x,
            dz = o.z - c.z,
            a = dx * s + dz * k,
            b = Math.abs(dx * k - dz * s);
          if (a > -c.spec.rear && a < c.spec.front && b < c.spec.W / 2 + 0.3) R.near++;
        }
      }
      if (f > 900) R.few = Math.min(R.few, L.length);
      R.most = Math.max(R.most, L.length);
    }
    ok(
      id + ': katta mashinalar yuradi',
      R.most >= 3 && R.km > 5,
      `${R.few}–${R.most} ta, ${R.km.toFixed(1)} km`,
    );
    ok(id + ': avtobus bekatda to‘xtaydi', stays.size >= 3, stays.size + ' marta');
    ok(id + ': devor va ustunga tegmaydi', R.wall < 3, R.wall);
    ok(id + ': boshqa mashinaga kirmaydi', !R.near, R.near);
  }
}
// ---------- o'yinchi mashinasi ----------
seed = SEED * 7919 + 4;
{
  const [x, z] = at('vokzal'),
    v = new Vehicle(map, CARS.nexia2),
    T = new Traffic(S, { rng, max: 34 }),
    env = { x, z, sees: () => false, v, drive: true, block: [] };
  v.reset(x, z + 900, 0);
  let t = 0;
  for (; t < 5; t += DT) T.step(DT, t, env);
  // oldidan chiqib to'xtaymiz: urmasdan to'xtaydi yoki chetlab o'tadi
  let hits = 0,
    wait = 0;
  v.onHit = () => hits++;
  const free = (c) =>
      c.v > 9 &&
      c.y < 0.5 &&
      !c.zones.some((q) => q.a < c.s + 60) &&
      !c.stops.some((p) => p.s < c.s + 60) &&
      c.gap > 25,
    c = T.cars.find(free),
    A = {};
  c.rail.at(c.s + 40, A);
  v.reset(A.x, A.z, c.h);
  const was = c.s;
  for (let i = 0; i < 1800 && c.s < was + 60; i++, t += DT) {
    T.step(DT, t, env);
    wait += DT;
  }
  ok('yo‘lda turgan o‘yinchini urmaydi', !hits, hits);
  ok('uni chetlab o‘tib ketadi', c.s >= was + 60 || T.cars.indexOf(c) < 0, wait.toFixed(0) + ' s');
  // o'zimiz borib uramiz
  const q = T.cars.find((q) => q !== c && free(q)),
    s = Math.sin(q.h),
    k = Math.cos(q.h);
  v.reset(q.x - s * 4.6, q.z - k * 4.6, q.h);
  v.vx = s * (q.v + 8);
  v.vz = k * (q.v + 8);
  let best = 0;
  v.onHit = (p) => (best = Math.max(best, p));
  for (let i = 0; i < 40 && !best; i++, t += DT) {
    v.step(DT);
    T.step(DT, t, env);
  }
  ok('orqadan urilsa zarba o‘tadi', best > 3 && best < 12, best.toFixed(1));
}
// ---------- piyodalar ----------
seed = SEED * 7919 + 5;
// eski shahar chorrahalari tiqilib qolmaydi: 80 metr ichida 5 soniyadan ko'p turib qolganlar
for (const [n, x, z] of [
  ['masjid yoni', -1235, -3273],
  ['N.Xakimov – Milliy Tiklanish', 1204, -1633],
  ['–241, –2398', -241, -2398],
]) {
  for (const q of S.Z) q.busy = 0;
  const T = new Traffic(S, { rng, max: 34 }),
    env = { x, z, sees: () => false, block: [] };
  let sum = 0;
  for (let f = 0; f < 150 * 30; f++) {
    T.step(DT, f * DT, env);
    if (f % 30 === 0) sum += T.cars.filter((c) => c.stuck > 5 && Math.hypot(c.x - x, c.z - z) < 80).length;
  }
  ok(`eski shahar, ${n}: chorraha tiqilmaydi`, sum / 150 < 3.5, 'o‘rtacha ' + (sum / 150).toFixed(1) + ' ta');
}
ok(
  'eski shaharda o‘tish joylari bor',
  S.Z.filter((q) => q.z < -1360).length > 60,
  S.Z.filter((q) => q.z < -1360).length,
);

{
  const W = new Walks(map, S.Z);
  for (const [id, mins] of [
    ['bolalar-bogi', 6],
    ['vokzal', 5],
    ['devonaboy', 5],
  ]) {
    for (const q of S.Z) q.busy = 0;
    const [x, z] = at(id),
      T = new Traffic(S, { rng, max: 34 }),
      P = new People(W, { rng, max: 40 }),
      env = { x, z, sees: () => false, block: [], cars: T.cars },
      R = { house: 0, road: 0, car: 0, cross: new Set(), few: 99, many: 0, still: 0 },
      was = new Map();
    for (let f = 0; f < mins * 1800; f++) {
      const t = f * DT;
      T.step(DT, t, env);
      P.step(DT, t, env);
      if (f % 10) continue;
      R.few = Math.min(R.few, P.all.length);
      R.many = Math.max(R.many, P.all.length);
      for (const p of P.all) {
        if (p.st === 'cross' && p.road) R.cross.add(p.id);
        if (map.inside(p.x, p.z)) R.house++;
        const q = map.nearestRoad(p.x, p.z, 9, 3, 0);
        if (q && q.d < -0.3 && !p.road && p.st !== 'flee') R.road++;
        const w = was.get(p.id);
        if (!w || Math.hypot(w[0] - p.x, w[1] - p.z) > 0.8 || p.st === 'stand') was.set(p.id, [p.x, p.z, t]);
        else if (p.st !== 'cross') R.still = Math.max(R.still, t - w[2]);
        for (const c of T.cars) {
          const dx = p.x - c.x,
            dz = p.z - c.z,
            a = dx * Math.sin(c.h) + dz * Math.cos(c.h),
            b = dx * Math.cos(c.h) - dz * Math.sin(c.h);
          if (c.y < 2 && a < c.spec.front && a > -c.spec.rear && Math.abs(b) < c.spec.W / 2) R.car++;
        }
      }
    }
    const n = `odamlar, ${id}:`;
    ok(n + ' soni 30–50', R.few >= 30 && R.many <= 50, R.few + '–' + R.many);
    ok(n + ' bino ichiga kirmaydi, yo‘lda yurmaydi', !R.house && !R.road, R.house + '/' + R.road);
    ok(n + ' zebradan o‘tadi', R.cross.size > 2, R.cross.size + ' kishi');
    ok(n + ' oqimdagi mashina urmaydi', !R.car, R.car);
    ok(n + ' turib qolmaydi', R.still < 12, R.still.toFixed(0) + ' s');
  }
  // o'yinchi mashinasi
  const [x, z] = at('vokzal'),
    v = new Vehicle(map, CARS.nexia2),
    drive = (speed, side, stop, react) => {
      const P = new People(W, { rng, max: 40 }),
        env = { x, z, sees: () => false, block: [], v, drive: true };
      v.reset(x, z + 900, 0);
      P.step(DT, 0, env);
      const p = P.all.find((p) => p.st === 'walk' && !p.kid),
        [ux, uz] = P.dir(p);
      p.react = react; // biri sezgir, biri bexabar
      let hit = 0;
      P.onHit = (o) => (hit += o === p); // yo'lidagi boshqa odamlar sanalmaydi
      v.reset(p.x - ux * 22 - uz * side, p.z - uz * 22 + ux * side, Math.atan2(ux, uz));
      let ran = false,
        fell = false;
      for (let i = 0; i < 300; i++) {
        const go = i * DT * speed < stop;
        v.vx = go ? ux * speed : 0;
        v.vz = go ? uz * speed : 0;
        v.x += v.vx * DT;
        v.z += v.vz * DT;
        P.step(DT, i * DT, env);
        ran ||= p.st === 'flee';
        fell ||= p.st === 'lie';
      }
      return { hit, ran, fell, p };
    };
  let ran = 0,
    fell = 0,
    up = 0;
  for (let i = 0; i < 6; i++) {
    const a = drive(9, 0.4, 40, 1),
      b = drive(26, 0, 60, 0.12);
    if (a.ran && !a.fell) ran++;
    if (b.fell && b.hit === 1) fell++;
    if (b.p.st !== 'lie' && !b.p.fall) up++;
  }
  ok('sekin mashinadan qochib qutuladi', ran >= 4, ran + '/6');
  ok('juda tez kelgani yiqitadi, bir marta jarima', fell >= 5, fell + '/6');
  ok('yiqilgan odam turib ketadi', up === 6, up + '/6');
}
// ---------- patrul ----------
seed = SEED * 7919 + 6;
{
  const nav = new Nav(map),
    begin = (id) => {
      for (const q of S.Z) q.busy = 0;
      const [x, z] = at(id),
        T = new Traffic(S, { rng, max: 34 }),
        v = new Vehicle(map, CARS.nexia2),
        env = { x, z, sees: () => false, block: [], v, drive: true },
        R = { start: 0, caught: 0, lost: 0, hit: 0, house: 0, t: 0 },
        P = new Police(T, nav, {
          start: () => R.start++,
          caught: () => R.caught++,
          lost: () => R.lost++,
        });
      v.onHit = (p) => (R.hit = Math.max(R.hit, p));
      return { T, v, env, R, P };
    },
    you = (v, o) => ({
      x: v.x,
      z: v.z,
      y: v.y,
      speed: Math.hypot(v.vx, v.vz),
      walk: false,
      hidden: false,
      ...o,
    });
  const tick = (q, fines, o) => {
    q.env.x = q.v.x;
    q.env.z = q.v.z;
    q.T.step(DT, q.R.t, q.env);
    q.P.step(DT, you(q.v, o), fines, q.env);
    q.R.t += DT;
    for (const c of q.P.cars) if (c.free && c.y < 2 && map.inside(c.x, c.z)) q.R.house++;
  };
  // yo'l chetida to'xtab turgan o'yinchi
  const park = (id) => {
      const q = begin(id),
        c = S.runs.find((r) => {
          const [x, z] = at(id);
          return r.c < 3 && r.n > 60 && Math.hypot(r.X[30] - x, r.Z[30] - z) < 160;
        });
      q.v.reset(
        c.X[30] - (c.Z[31] - c.Z[30]) * c.lanes.at(-1)[30],
        c.Z[30] + (c.X[31] - c.X[30]) * c.lanes.at(-1)[30],
        c.h0,
      );
      return q;
    },
    // necha soniyada to'xtatishdi (3 daqiqagacha kutadi)
    wait = (q) => {
      const t0 = q.R.t;
      q.v.in.hand = 1;
      for (let i = 0; i < 5400 && !q.R.caught; i++) {
        q.v.step(DT);
        tick(q, 1_200_000);
      }
      return (q.R.t - t0).toFixed(0) + ' s';
    };
  for (const id of ['vokzal', 'giotto', 'yangi-bozor']) {
    const q = park(id);
    let two = 0;
    for (let i = 0; i < 600; i++) {
      tick(q, 0);
      if (q.P.cars.length === 2) two++;
    }
    ok(
      `patrul, ${id}: jarimasiz tegmaydi, 2 ta mashina yuradi`,
      !q.R.start && two > 480,
      ((two / 600) * 100).toFixed(0) + '% vaqt',
    );
    const s = wait(q);
    ok(`patrul, ${id}: turganni topib to'xtatadi`, q.R.caught === 1, s);
    ok(`patrul, ${id}: turtib yubormaydi`, q.R.hit < 3, q.R.hit.toFixed(1));
    for (let i = 0; i < 1500; i++) tick(q, 0);
    ok(
      `patrul, ${id}: keyin oqimga qaytadi`,
      q.P.cars.every((c) => !c.free),
    );
    ok(`patrul, ${id}: bino ichidan o'tmaydi`, !q.R.house, q.R.house);
  }
  // shu oqimda patrul oldidagi mashina bilan bir-birini kutib, yetib kelolmasdi
  for (const id of ['vokzal', 'giotto']) {
    seed = 5 * 7919 + 6;
    const q = park(id);
    for (let i = 0; i < 600; i++) tick(q, 0);
    const s = wait(q);
    ok(`patrul, ${id}, 5-oqim: turgan mashinani aylanib o'tib keladi`, q.R.caught === 1, s);
  }
  // qochish: katta ko'chada 22 m/s, patrul ortidan boradi
  const q = begin('vokzal');
  let near = 0,
    n = 0;
  const lead = () => q.T.cars.find((c) => !c.police && c.v > 9 && c.plan[0].r.c === 0);
  q.v.reset(...at('vokzal'), 0);
  for (let i = 0; i < 300; i++) tick(q, 0);
  const L = new Rail(),
    first = lead(),
    U = {};
  let r = first.plan.at(-1).r,
    s = 5;
  L.add(r, r.lanes[0]);
  const drive = () => {
    while (L.end - s < 60) {
      r = r.next.reduce((a, b) =>
        b.c < a.c || (b.c === a.c && Math.abs(b.h0 - r.h1) < Math.abs(a.h0 - r.h1)) ? b : a,
      );
      L.add(r, r.lanes[0]);
    }
    L.trim(s - 20);
    const sp = 14;
    s += sp * DT;
    L.at(s, U);
    q.v.vx = (U.x - q.v.x) / DT;
    q.v.vz = (U.z - q.v.z) / DT;
    q.v.h = Math.atan2(q.v.vx, q.v.vz);
    q.v.x = U.x;
    q.v.z = U.z;
    q.v.y = U.y;
  };
  L.at(s, U);
  q.v.reset(U.x, U.z, 0);
  for (let i = 0; i < 4200; i++) {
    drive();
    tick(q, 1_200_000);
    if (!q.P.chase || q.P.chase.t < 45) continue;
    n++;
    const d = Math.min(...q.P.cars.filter((c) => c.siren).map((c) => Math.hypot(c.x - q.v.x, c.z - q.v.z)));
    if (d < 60) near++;
  }
  ok(
    'qochayotganni quvib boradi',
    q.R.start === 1 && near / n > 0.5,
    ((near / n) * 100).toFixed(0) + '% vaqt 60 m ichida',
  );
  const t1 = q.R.t;
  for (let i = 0; i < 2400 && !q.R.lost; i++) tick(q, 1_200_000, { hidden: true });
  ok(
    '60 soniya ko‘rinmasa quvish tugaydi',
    q.R.lost === 1 && q.R.t - t1 > 58,
    (q.R.t - t1).toFixed(0) + ' s',
  );
}
// juda tez qochish: navigator yo'li bo'ylab 30 m/s gacha, burilishlarda sekinlaydi
{
  const nav = new Nav(map),
    D = [];
  for (const [a, b] of [
    ['vokzal', 'giotto'],
    ['giotto', 'yangi-bozor'],
    ['korzinka', 'vokzal'],
  ]) {
    const P = nav.route(...at(a), ...at(b)).p,
      T = new Traffic(S, { rng, max: 30 }),
      env = { x: P[0], z: P[1], y: 0, sees: () => false, block: [], folk: [] },
      pol = new Police(T, nav, {}),
      me = { x: P[0], z: P[1], y: 0, speed: 0, walk: false, hidden: false },
      bend = (i) =>
        Math.abs(
          ((Math.atan2(P[i + 2] - P[i], P[i + 3] - P[i + 1]) -
            Math.atan2(P[i] - P[i - 2], P[i + 1] - P[i - 1]) +
            9.42478) %
            6.28319) -
            Math.PI,
        );
    let i = 2,
      t = 0;
    const step = (fines) => {
      Object.assign(env, { x: me.x, z: me.z });
      T.step(DT, t, env);
      pol.step(DT, me, fines, env);
      t += DT;
    };
    for (let k = 0; k < 300; k++) step(0);
    for (let k = 0; k < 1500 && i < P.length; k++) {
      let top = 30,
        l = Math.hypot(P[i] - me.x, P[i + 1] - me.z);
      for (let j = i; j + 3 < P.length && l < 70; j += 2) {
        if (bend(j) > 0.35) top = Math.min(top, Math.sqrt(40 + 14 * l));
        l += Math.hypot(P[j + 2] - P[j], P[j + 3] - P[j + 1]);
      }
      me.speed += Math.max(-8 * DT, Math.min(4.5 * DT, top - me.speed));
      for (let go = me.speed * DT; go > 0 && i < P.length;) {
        const d = Math.hypot(P[i] - me.x, P[i + 1] - me.z),
          f = Math.min(1, go / (d || 1));
        me.x += (P[i] - me.x) * f;
        me.z += (P[i + 1] - me.z) * f;
        go -= d;
        if (f === 1) i += 2;
      }
      step(1_200_000);
      if (pol.chase?.t > 15)
        D.push(Math.min(...pol.cars.filter((c) => c.free).map((c) => Math.hypot(c.x - me.x, c.z - me.z))));
    }
  }
  D.sort((a, b) => a - b);
  ok(
    'juda tez qochganda ham ortda qolib ketmaydi',
    D.length > 300 && D[D.length >> 1] < 60,
    `o‘rtacha ${D[D.length >> 1]?.toFixed(0)} m, ${D.length} kadr`,
  );
}
{
  const st = new GameState({ v: 1, cash: 500_000, card: 900_000, fines: 1_200_000 });
  ok('patrul jarimani naqd va kartadan oladi', st.seize() === 1_200_000 && !st.fines && st.money === 200_000);
  const s2 = new GameState({ v: 1, cash: 50_000, card: 0, fines: 1_500_000 });
  ok(
    'puli yetmasa ish yopilib qolmaydi',
    s2.seize() === 50_000 && s2.money === 0 && s2.fines < LAW.block,
    s2.fines,
  );
}
// ---------- oqim ichida manzilga yetib borish (taksi, kuryer, yuk) ----------
seed = SEED * 7919 + 7;
{
  const nav = new Nav(map);
  for (const [a, b] of [
    ['vokzal', 'giotto'],
    ['yangi-bozor', 'vokzal'],
    ['bobur-haykali', 'yangi-bozor'],
  ]) {
    for (const q of S.Z) q.busy = 0;
    const A = map.nearestRoad(...at(a), 60, 2, 0),
      B = map.nearestRoad(...at(b), 60, 2, 0),
      R = nav.route(A.x, A.z, B.x, B.z),
      v = new Vehicle(map, CARS.nexia2),
      T = new Traffic(S, { rng, max: 34 }),
      env = { x: A.x, z: A.z, sees: () => false, v, drive: true, block: [] },
      p = R.p;
    v.reset(p[0], p[1], Math.atan2(p[2] - p[0], p[3] - p[1]));
    let t = 0,
      at2 = 0,
      hits = 0,
      done = false,
      stop = 0;
    v.onHit = (q) => q > 2 && hits++;
    // yo'lni 1 metrli nuqtalarga bo'lib, oldindagi nuqtaga qarab haydaydi
    const P = [];
    for (let i = 2; i < p.length; i += 2) {
      const l = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
      for (let k = 0; k < l; k++)
        P.push([p[i - 2] + ((p[i] - p[i - 2]) * k) / l, p[i - 1] + ((p[i + 1] - p[i - 1]) * k) / l]);
    }
    for (; t < 600 && !done; t += DT) {
      for (let k = at2; k < Math.min(P.length, at2 + 12); k++)
        if (Math.hypot(P[k][0] - v.x, P[k][1] - v.z) < Math.hypot(P[at2][0] - v.x, P[at2][1] - v.z)) at2 = k;
      const [x, z] = P[Math.min(P.length - 1, at2 + 6 + Math.round(v.fwd * 0.5))],
        w = map.nearestRoad(v.x, v.z, 12, 4, v.y),
        two = w && !w.q.r.o ? Math.min(2.2, w.q.r.w / 4) : 0,
        h = Math.atan2(x - v.x, z - v.z),
        k = Math.sin(((h - v.h + 9.42478) % 6.28319) - 3.14159) * 9 - two * 0.35;
      let want = 11 - Math.min(7, Math.abs(k) * 0.9);
      for (const c of T.cars) {
        const dx = c.x - v.x,
          dz = c.z - v.z,
          f = dx * Math.sin(v.h) + dz * Math.cos(v.h),
          s = Math.abs(dx * Math.cos(v.h) - dz * Math.sin(v.h));
        if (f > 0 && f < 24 && s < 2 && Math.abs(c.y - v.y) < 2)
          want = Math.min(want, Math.max(0, (f - 6) * 0.7));
      }
      stop = v.fwd < 0.5 ? stop + DT : 0;
      if (stop > 10) want = 4; // uzoq tursa sekin suriladi
      v.in.steer = Math.max(-1, Math.min(1, k * 0.35));
      v.in.gas = v.fwd < want ? 0.7 : 0;
      v.in.brake = v.fwd > want + 1.5 ? 0.8 : 0;
      v.step(DT);
      env.x = v.x;
      env.z = v.z;
      T.step(DT, t, env);
      done = Math.hypot(v.x - B.x, v.z - B.z) < 12;
    }
    ok(`oqim ichida ${a} → ${b}`, done, `${R.len.toFixed(0)} m, ${t.toFixed(0)} s, ${hits} zarba`);
  }
}
// ---------- tor ko'cha ----------
// o'yinchi ikki tomonlama tor ko'chada o'rtaroqda tursa ham, qarshidan kelganlar yonidan sekin o'tib ketadi
seed = SEED * 7919 + 9;
{
  for (const q of S.Z) q.busy = 0;
  const v = new Vehicle(map, CARS.nexia2),
    T = new Traffic(S, { rng, max: 34 }),
    env = { x: -36, z: -387, sees: () => false, v, drive: true, block: [] },
    past = new Set(),
    seen = new Set();
  v.reset(-35.6, -387, Math.atan2(-3, 20));
  let worst = 0;
  for (let t = 0; t < 240; t += DT) {
    T.step(DT, t, env);
    for (const c of T.cars) {
      const dx = c.x - v.x,
        dz = c.z - v.z,
        f = dx * Math.sin(v.h) + dz * Math.cos(v.h);
      if (Math.hypot(dx, dz) > 25 || Math.cos(c.h - v.h) > -0.8) continue; // faqat qarshidan kelganlar
      if (c.who === 'v') worst = Math.max(worst, c.stuck);
      if (f > 5) seen.add(c.id);
      if (f < -5 && seen.has(c.id)) past.add(c.id);
    }
  }
  ok(
    'tor ko‘chada qarshidan kelganlar o‘tib ketadi',
    past.size > 5 && worst < 20,
    `${past.size} ta, eng ko‘p kutish ${worst.toFixed(0)} s`,
  );
}
// ---------- ko'cha modellari ----------
seed = SEED * 7919 + 8;
{
  // har mashinaning yaqin va uzoq nusxasi bo'lmasa, o'yin umuman ochilmaydi
  const b = readFileSync(new URL('../public/models/cars/kocha.glb', import.meta.url)),
    g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))),
    has = new Set(g.nodes.filter((n) => n.mesh != null).map((n) => n.name)),
    miss = PARKED.filter((k) => k !== 'asaka').flatMap((k) =>
      ['yaqin_paint', 'yaqin_rest', 'uzoq_paint', 'uzoq_rest']
        .map((p) => `${k}_${p}`)
        .filter((n) => !has.has(n)),
    );
  ok('ko‘cha modellari to‘liq', !miss.length, miss.length ? miss.slice(0, 3).join() : has.size + ' qism');
}
process.exit(bad ? 1 : 0);
