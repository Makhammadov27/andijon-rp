// Yo'lovchi turlari va ko'cha savdosi tekshiruvi (brauzersiz)
import { readFileSync } from 'node:fs';
import { CityMap } from '../src/map.js';
import { Signals } from '../src/street.js';
import { Streets, Traffic } from '../src/traffic.js';
import { Walks, People } from '../src/people.js';
import { KINDS, kindOf, kits } from '../src/odamlar.js';
import { RASTA, SELLER, placeStalls, asShop } from '../src/rasta.js';
import { GameState } from '../src/game/state.js';
import { actions } from '../src/game/actions.js';
import { SHOP, ITEMS } from '../src/game/config.js';
import { CARS } from '../src/cars.js';
let bad = 0;
const ok = (n, c, i = '') => {
  console.log(c ? 'OK  ' : 'XATO', n, i);
  if (!c) bad++;
};
const json = (f) => JSON.parse(readFileSync(new URL('../public/' + f, import.meta.url))),
  rp = json('rp.json'),
  d = json('andijon.json'),
  map = new CityMap(d, rp, json('models/b/manifest.json')),
  DT = 1 / 30;
let seed = 12345;
const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- odam turlari ----------
{
  const all = Object.keys(KINDS),
    n = {};
  for (let i = 0; i < 4000; i++) n[kindOf(i, all)] = (n[kindOf(i, all)] || 0) + 1;
  const sum = all.reduce((a, k) => a + KINDS[k].n, 0);
  ok(
    'hamma tur o‘z ulushida uchraydi',
    all.every((k) => Math.abs(n[k] / 4000 - KINDS[k].n / sum) < 0.03),
    all.map((k) => `${k} ${n[k]}`).join(', '),
  );
  ok('modeli yo‘q bo‘lsa hamma erkak', kindOf(7, ['erkak']) === 'erkak' && kindOf(7) === 'erkak');
  ok(
    'sotuvchi bola bo‘lmaydi',
    Array.from({ length: 300 }, (_, i) => kindOf(SELLER + i, all)).every((k) => k !== 'bola'),
  );
  const P = ['tana', 'bosh', 'yelka', 'bilak', 'son', 'boldir', 'uzoq'],
    g = Object.fromEntries(P.map((q) => ['ayol_' + q, 1]));
  ok('to‘liq model olinadi', !!kits({ ...g, ayol_etak: 1 }).ayol?.etak);
  delete g.ayol_son;
  ok('bo‘lagi yetishmagan model tashlanadi', !kits(g).ayol && !Object.keys(kits({})).length);
}

// ---------- rastalar joyi ----------
const L = placeStalls(map, rp, d);
{
  const n = {};
  for (const o of L) n[o.k] = (n[o.k] || 0) + 1;
  ok(
    'hamma turdagi rasta bor',
    Object.keys(RASTA).every((k) => n[k] > 5),
    JSON.stringify(n),
  );
  ok('raqamlari takrorlanmaydi', new Set(L.map((o) => o.id)).size === L.length);
  const m2 = new CityMap(d, rp, json('models/b/manifest.json'));
  ok('joyi har safar bir xil', JSON.stringify(placeStalls(m2, rp, d)) === JSON.stringify(L));
  let road = 0,
    door = 0,
    house = 0;
  for (const o of L) {
    const { w, d: D } = RASTA[o.k];
    for (const a of [-w / 2, 0, w / 2])
      for (const b of [-D / 2, D / 2]) {
        const x = o.x + Math.cos(o.h) * a + Math.sin(o.h) * b,
          z = o.z - Math.sin(o.h) * a + Math.cos(o.h) * b,
          q = map.nearestRoad(x, z, 9, 4, 0);
        if (q && q.d < 0.4) road++;
        if (map.inside(x, z)) house++;
      }
    if (rp.businesses.some((b) => Math.hypot(b.interaction.p[0] - o.x, b.interaction.p[1] - o.z) < 4)) door++;
  }
  ok('yo‘lga, eshikka va binoga tushmaydi', !road && !door && !house, `${road}/${door}/${house}`);
  ok(
    'bozor oldida savdo bor',
    L.filter((o) => RASTA[o.k].seller && Math.hypot(o.x + 216, o.z - 35.5) < 60).length >= 5,
  );
}
for (const o of L) map.addBox(o.x, o.z, o.h, RASTA[o.k].w, RASTA[o.k].d, RASTA[o.k].y1);
{
  const shops = L.filter((o) => RASTA[o.k].seller).map(asShop);
  ok(
    'sotib oluvchi rasta oldida tura oladi',
    shops.every((b) => map.open(...b.interaction.p, 0.35)),
  );
  ok(
    'rasta ichidan o‘tib bo‘lmaydi',
    L.every(
      (o) =>
        !map.open(o.x + Math.sin(o.h) * RASTA[o.k].d * 0.5, o.z + Math.cos(o.h) * RASTA[o.k].d * 0.5, 0.3),
    ),
  );
}

// ---------- savdo ----------
{
  const s = new GameState(null, new Map()),
    said = [],
    g = { state: s, jobs: { cur: null, blocked: () => '' }, say: (t) => said.push(t), carNear: () => true };
  s.cash = 100_000;
  s.food = s.water = 40;
  for (const k of ['tarvuz', 'non', 'dokoncha']) {
    const A = actions(asShop({ id: k + '-1', k, x: 0, z: 0, h: 0 }), g);
    ok(
      `${RASTA[k].n}: faqat o‘z mollari`,
      A.length === (SHOP[k].eat || []).length + (SHOP[k].bag || []).length && A.every((a) => !a.no),
      A.map((a) => a.n).join(', '),
    );
  }
  const A = actions(asShop({ id: 't', k: 'tarvuz', x: 0, z: 0, h: 0 }), g),
    m = s.money;
  A[0].run();
  ok('tilim yeyilsa chanqoq qonadi', s.water > 55 && s.money === m - SHOP.tarvuz.eat[0].p);
  A.find((a) => a.n === ITEMS.tarvuz.n).run();
  ok(
    'tarvuz sumkaga tushadi va saqlanadi',
    new GameState(JSON.parse(JSON.stringify(s)), new Map()).bag.tarvuz === 1,
  );
  s.cash = s.card = 0;
  ok(
    'pul yetmasa sotilmaydi',
    actions(asShop({ id: 't', k: 'non', x: 0, z: 0, h: 0 }), g).every((a) => a.no),
  );
}

// ---------- rastalar orasida yurish ----------
{
  const S = new Streets(map, rp, { phase: Signals.prototype.phase }),
    W = new Walks(map, S.Z),
    [x, z] = rp.teleports.find((t) => t.id === 'yangi-bozor').p,
    T = new Traffic(S, { rng, max: 34 }),
    P = new People(W, { rng, max: 40, kinds: Object.keys(KINDS) }),
    env = { x, z, sees: () => false, block: [], cars: T.cars },
    was = new Map(),
    seen = new Set();
  let inBox = 0,
    still = 0,
    few = 99;
  for (let f = 0; f < 3 * 1800; f++) {
    T.step(DT, f * DT, env);
    P.step(DT, f * DT, env);
    if (f % 10) continue;
    few = Math.min(few, P.all.length);
    for (const p of P.all) {
      seen.add(p.kind);
      for (const o of L) {
        const dx = p.x - o.x,
          dz = p.z - o.z,
          b = dx * Math.sin(o.h) + dz * Math.cos(o.h),
          a = dx * Math.cos(o.h) - dz * Math.sin(o.h);
        if (Math.abs(a) < RASTA[o.k].w / 2 && Math.abs(b) < RASTA[o.k].d / 2) inBox++;
      }
      const w = was.get(p.id);
      if (!w || Math.hypot(w[0] - p.x, w[1] - p.z) > 0.8 || p.st === 'stand' || p.st === 'cross')
        was.set(p.id, [p.x, p.z, f * DT]);
      else still = Math.max(still, f * DT - w[2]);
    }
  }
  ok('odamlar rasta ichidan yurmaydi', !inBox, inBox);
  ok('rasta oldida tiqilib qolmaydi', still < 12, still.toFixed(0) + ' s');
  ok('bozor atrofi bo‘sh emas', few >= 30, few);
  ok('hamma turdagi odam yuradi', seen.size === Object.keys(KINDS).length, [...seen].join(', '));

  // bola: mashina qancha tez kelsa ham urilmaydi
  let hit = 0,
    away = 0;
  for (let i = 0; i < 6; i++) {
    const Q = new People(W, { rng, max: 40, kinds: Object.keys(KINDS) }),
      v = { x, z: z + 900, y: 0, h: 0, vx: 0, vz: 0, spec: CARS.nexia2 },
      e = { x, z, sees: () => false, block: [], v, drive: true };
    Q.step(DT, 0, e);
    const p = Q.all.find((p) => p.st === 'walk');
    Object.assign(p, { kind: 'bola', kid: true });
    const [ux, uz] = Q.dir(p);
    Q.onHit = (o) => o === p && hit++;
    Object.assign(v, { x: p.x - ux * 40, z: p.z - uz * 40, h: Math.atan2(ux, uz), vx: ux * 25, vz: uz * 25 });
    for (let k = 0; k < 120; k++) {
      v.x += v.vx * DT;
      v.z += v.vz * DT;
      Q.step(DT, k * DT, e);
    }
    if (p.st !== 'lie') away++;
  }
  ok('bola har doim mashinadan qochib ulguradi', !hit && away === 6, away + '/6');
}
console.log(bad ? `\n${bad} ta xato` : '\nHammasi joyida');
process.exit(bad ? 1 : 0);
