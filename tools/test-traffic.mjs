// Mashinalar oqimi, piyodalar va patrul tekshiruvi (brauzersiz)
import { readFileSync } from 'node:fs';
import { CityMap } from '../src/map.js';
import { Vehicle } from '../src/physics.js';
import { Law } from '../src/game/law.js';
import { Signals } from '../src/street.js';
import { CARS, PARKED } from '../src/cars.js';
import { Streets, Traffic, clear } from '../src/traffic.js';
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
let seed = 5;
const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  at = (id) => rp.teleports.find((t) => t.id === id).p,
  DT = 1 / 30;

// ---------- yo'llar ----------
ok('oqim uchun yo‘llar yetarli', S.runs.length > 900, S.runs.length + ' bo‘lak');
ok(
  'hech qaysi yo‘l boshi berk emas',
  S.runs.every((r) => r.next.length),
);
ok('har svetoforning chizig‘i bor', S.sigs.length === rp.signals.length / 4);

// ---------- 10 daqiqa ----------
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
  if (mins === 10) ok(n + ' hamma tur uchraydi', R.kinds.size === PARKED.length);
}

// ---------- o'yinchi mashinasi ----------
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
process.exit(bad ? 1 : 0);
