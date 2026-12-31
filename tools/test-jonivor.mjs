// Attraksionlar va jonivorlar tekshiruvi (brauzersiz)
import { readFileSync } from 'node:fs';
import { CityMap } from '../src/map.js';
import { Track } from '../src/poyezd.js';
import { Wheel, Carousel } from '../src/attraksion.js';
import { Animals, PETS } from '../src/jonivor.js';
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
let seed = +(process.env.SEED || 1) * 7919 + 3;
const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
map.track ||= new Track(d);

// ---------- joyi ----------
{
  const { charx, karusel } = rp.rides,
    // model egallagan joyda bino, yo'l, daraxt va ustun bo'lmasin (to'siqlari qo'yilishidan oldin)
    empty = ([x, z, h], hw, hd) => {
      for (let a = -hw; a <= hw; a += 1)
        for (let b = -hd; b <= hd; b += 1) {
          const X = x + a * Math.cos(h) + b * Math.sin(h),
            Z = z - a * Math.sin(h) + b * Math.cos(h),
            q = map.nearestRoad(X, Z, 9, 5);
          if (map.inside(X, Z) || !map.open(X, Z, 0.5) || (q && q.d < 0))
            return `${X.toFixed(0)} ${Z.toFixed(0)}`;
        }
      return '';
    };
  ok('charxpalak ostida hech narsa yo‘q', !empty(charx, 9, 7), empty(charx, 9, 7));
  ok('karusel ostida hech narsa yo‘q', !empty(karusel, 5, 7.5), empty(karusel, 5, 7.5));
}
const W = new Wheel(rp.rides.charx, map),
  K = new Carousel(rp.rides.karusel, map);
for (const r of [W, K]) {
  const [x, z] = r.at(0, r.door + 0.3),
    [X, Z] = map.free(x, z);
  ok(`${r.name}: kirish oldi ochiq`, map.open(x, z, 0.4) && Math.hypot(X - x, Z - z) < 0.1);
  ok(`${r.name}: kirishdan chiqariladi`, r.near(x, z) && !r.near(r.x, r.z - 30));
}

// ---------- charxpalak ----------
{
  let low = 99,
    high = 0,
    jump = 0,
    e = '',
    t = 0,
    p = null;
  W.call();
  while (!(e = W.step(DT)) && t < 30) t += DT;
  ok('kabina kelib o‘tqazadi', e === 'on' && t < 9, t.toFixed(1) + ' s');
  ok('kabina maydonchada', Math.abs(W.low(W.cab)) < 0.02, W.low(W.cab).toFixed(3));
  t = 0;
  while (!(e = W.step(DT)) && t < 200) {
    t += DT;
    const q = W.seat;
    low = Math.min(low, q.y);
    high = Math.max(high, q.y);
    if (p) jump = Math.max(jump, Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) / DT);
    p = q;
  }
  ok('bir aylanib tushiradi', e === 'off' && Math.abs(t - 110) < 1, t.toFixed(0) + ' s');
  ok('eng baland joyi 30 m dan oshadi', high > 30 && low > 0.8, `${low.toFixed(1)}–${high.toFixed(1)} m`);
  ok('silliq harakat', jump < 1, jump.toFixed(2) + ' m/s');
}
// ---------- karusel ----------
for (const wait of [3, 55, 70]) {
  let e = '',
    t = 0,
    v = 0;
  for (let i = 0; i < wait / DT; i++) K.step(DT);
  K.call();
  while (!(e = K.step(DT)) && t < 60) t += DT;
  const [dx, dz] = K.at(0, K.door),
    q = K.seat;
  ok('karusel to‘xtab o‘tqazadi', e === 'on' && t < 8 && K.v < 0.02, t.toFixed(1) + ' s');
  ok('bo‘sh ot', Carousel.FREE.includes(K.horse), K.horse);
  ok(
    'kirishga yaqin ot',
    Math.hypot(q.x - dx, q.z - dz) < 7,
    Math.hypot(q.x - dx, q.z - dz).toFixed(1) + ' m',
  );
  t = 0;
  while (!(e = K.step(DT)) && t < 100) {
    t += DT;
    v = Math.max(v, K.seat.v);
  }
  ok('karusel aylanib tushiradi', e === 'off' && t > 40 && t < 60, `${t.toFixed(0)} s, ${v.toFixed(1)} m/s`);
}

// ---------- jonivorlar ----------
const Z = new Animals(map, {
  rng,
  ponds: rp.fountains,
  spots: rp.landmarks.filter((l) => l.t === 'park').map((l) => [l.x, l.z]),
});
// d.parked: [x, z, burchak, ...] dan mustaqil tekshiruv
const cars = [];
for (let i = 0; i < d.parked.length; i += 4)
  cars.push([d.parked[i], d.parked[i + 1], Math.sin(d.parked[i + 2]), Math.cos(d.parked[i + 2])]);
Z.inCar = (x, z) =>
  cars.some(
    ([a, b, s, c]) => Math.abs((x - a) * s + (z - b) * c) < 1.9 && Math.abs((x - a) * c - (z - b) * s) < 0.75,
  );
const place = (id) => rp.teleports.find((t) => t.id === id).p;
let nPet = 0,
  nBird = 0,
  wrong = '',
  fast = 0;
const sane = (i) => {
  for (const p of Z.pets) if (Z.inCar(p.x, p.z)) wrong ||= `${p.kind} mashinada`;
  for (const p of Z.pets)
    if (!Number.isFinite(p.x + p.z + p.h) || !Z.free(p.x, p.z, 0.1, -0.1))
      wrong ||= `${p.kind} ${p.x.toFixed(1)} ${p.z.toFixed(1)} ${i}`;
  for (const b of Z.birds) {
    if (!Number.isFinite(b.x + b.y + b.z + b.h) || b.y < 0) wrong ||= 'kaptar NaN';
    // to'xtab turgan mashina ichida emas
    if (b.st === 'peck' && Z.inCar(b.x, b.z))
      wrong ||= `kaptar mashinada ${b.x.toFixed(1)} ${b.z.toFixed(1)}`;
    if (b.y < 0.01 && b.st === 'peck' && (map.inside(b.x, b.z) || Z.wet(b.x, b.z)))
      wrong ||= `kaptar ${b.x.toFixed(1)} ${b.z.toFixed(1)}`;
  }
};
let steps = 0,
  worst = 0,
  total = 0;
for (const t of rp.teleports) {
  const [x, z] = t.p,
    env = { x, z, sees: () => false, man: { x, z, fwd: 0 }, v: null, cars: [], people: [], night: false };
  for (let i = 0; i < 450; i++, steps++) {
    const old = Z.pets.map((p) => [p, p.x, p.z]),
      t1 = performance.now();
    Z.step(DT, env);
    const t2 = performance.now() - t1;
    total += t2;
    if (i) worst = Math.max(worst, t2);
    for (const [p, a, b] of old) fast = Math.max(fast, Math.hypot(p.x - a, p.z - b) / DT);
    if (i % 15 === 0) sane(t.id);
  }
  nPet += Z.pets.length > 0;
  nBird += Z.flocks.length > 0;
}
const ms = total / steps;
ok('jonivorlar ko‘p joyda bor', nPet > rp.teleports.length * 0.8, `${nPet}/${rp.teleports.length}`);
ok('kaptarlar ko‘p joyda bor', nBird > rp.teleports.length * 0.5, `${nBird}/${rp.teleports.length}`);
ok('devor, yo‘l va suvga kirmaydi', !wrong, wrong);
ok('sakrab ko‘chmaydi', fast < 7, fast.toFixed(1) + ' m/s');
ok('hisob yengil', ms < 0.5, `o‘rtacha ${ms.toFixed(3)} ms, eng ko‘pi ${worst.toFixed(1)} ms`);

// yugurib kelgan odamdan gala uchadi, mushuk qochadi
{
  const [x, z] = place('bolalar-bogi'),
    man = { x, z, fwd: 0 },
    env = { x, z, sees: () => false, man, v: null, cars: [], people: [], night: false };
  let f = null;
  for (let i = 0; i < 900 && !f; i++) {
    Z.step(DT, env);
    f = Z.flocks[0];
  }
  ok('bog‘da gala bor', !!f && f.L.length >= 6, f?.L.length);
  const from = [f.x, f.z];
  Object.assign(man, { x: f.x + 3, z: f.z, fwd: 5 });
  let top = 0;
  for (let i = 0; i < 45; i++) {
    Z.step(DT, env);
    for (const b of f.L) top = Math.max(top, b.y);
  }
  ok('gala uchadi', f.L.every((b) => b.st === 'air') && top > 3, top.toFixed(1) + ' m');
  man.x = from[0] + 200;
  man.fwd = 0;
  for (let i = 0; i < 400; i++) Z.step(DT, env);
  ok(
    'boshqa joyga qo‘nadi',
    !f.L.length || (f.L.every((b) => b.y === 0) && Math.hypot(f.x - from[0], f.z - from[1]) > 15),
    Math.hypot(f.x - from[0], f.z - from[1]).toFixed(0) + ' m',
  );
  let S = null;
  while (!S || !Z.free(...S, 1.15)) S = [x + Z.r(-25, 25), z + Z.r(-25, 25)];
  const p = Z.pet('mushuk', ...S),
    q = Z.pet('kuchuk', ...S);
  Z.pets = [p];
  Object.assign(man, { x: S[0] + 2.5, z: S[1], fwd: 5 });
  for (let i = 0; i < 60; i++) Z.step(DT, env);
  ok(
    'mushuk qochadi',
    Math.hypot(p.x - man.x, p.z - man.z) > 4.5,
    Math.hypot(p.x - man.x, p.z - man.z).toFixed(1) + ' m',
  );
  // kuchuk sekin yurgan odamga ergashadi
  Z.pets = [q];
  q.bored = 0;
  man.x = S[0] + 1.6;
  man.fwd = 0;
  let near = 0;
  for (let i = 0; i < 90; i++) {
    Z.step(DT, env);
    near += q.st === 'tail';
  }
  ok('kuchuk qiziqib ergashadi', near > 60, near);
  // ustiga mashina kelsa ham urilmaydi
  Z.pets = [p, q];
  const v = { x: q.x - 14, z: q.z, vx: 9, vz: 0, h: Math.PI / 2, spec: { W: 1.7, front: 2, rear: 2 } };
  let hit = 0;
  for (let i = 0; i < 90; i++) {
    v.x += v.vx * DT;
    Z.step(DT, { ...env, man: null, drive: true, v });
    for (const a of Z.pets) hit += Math.abs(a.x - v.x) < 1.6 && Math.abs(a.z - v.z) < 0.7;
  }
  ok('mashinadan qochadi', hit < 3, hit + ' kadr');
  for (let i = 0; i < 700; i++) Z.step(DT, { ...env, night: true });
  ok('tunda kaptar yo‘q', !Z.birds.length, Z.birds.length);
}
ok('turlar', Object.keys(PETS).length === 2);
console.log(bad ? `\n${bad} ta xato` : '\nHammasi joyida');
process.exit(bad ? 1 : 0);
