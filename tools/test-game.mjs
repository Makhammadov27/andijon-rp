// O'yin mantig'i sinovi: iqtisod, GPS, ishlar, biznes va jarimalar haqiqiy xaritada
import { readFileSync } from 'node:fs';
import { RASTA } from '../src/rasta.js';
import { CityMap } from '../src/map.js';
import { GameState } from '../src/game/state.js';
import { Nav, along } from '../src/game/nav.js';
import { Jobs } from '../src/game/jobs.js';
import { Law } from '../src/game/law.js';
import { CARS } from '../src/cars.js';
import { GARAGE, FIRST_CAR, BIZ, DAY, LAW, SHOP, ITEMS, CARGO_FROM } from '../src/game/config.js';
const J = (f) => JSON.parse(readFileSync(new URL('../public/' + f, import.meta.url))),
  d = J('andijon.json'),
  rp = J('rp.json'),
  map = new CityMap(d, rp, J('models/b/manifest.json')),
  byId = new Map(rp.businesses.map((b) => [b.id, b]));
let bad = 0;
const ok = (n, c, i = '') => {
  console.log(c ? 'OK  ' : 'XATO', n, i);
  if (!c) bad++;
};
let seed = 7;
const rng = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const fresh = (o) => new GameState(o, byId);
const live = (s, sec, dt = 0.5) => {
  const L = [];
  for (let t = 0; t < sec; t += dt) {
    s.food = s.water = 100;
    L.push(...s.tick(dt));
  }
  return L;
};

// ---------- pul va holat ----------
{
  const s = fresh({ cash: 100, card: 50 });
  ok('pul yetmasa to‘lanmaydi', !s.pay(151) && s.money === 150);
  ok('avval naqd, keyin karta', s.pay(120) && s.cash === 0 && s.card === 30);
  const q = fresh({ cash: 1e6, bag: { non: 2, yoq: 5 }, biz: { yoq: {} } }),
    r = fresh(JSON.parse(JSON.stringify(q)));
  ok('saqlash va tiklash', r.cash === 1e6 && r.bag.non === 2 && !r.bag.yoq && !r.biz.yoq);
  ok(
    'buzilgan saqlov o‘yinni to‘xtatmaydi',
    fresh({ cash: 'x', food: null }).cash > 0 && fresh('??').hp === 100,
  );
  let t = 0;
  const h = fresh();
  while (!h.tick(1).some((e) => e.t === 'dead') && t < 1e5) t++;
  ok('ovqatsiz qolish xavfli, lekin darhol emas', t > 1500 && t < 4000, (t / 60).toFixed(0) + ' daqiqa');
  h.revive();
  ok('shifoxonadan keyin tirik', h.hp > 0 && h.food >= 45 && h.cash >= 0);
  const f = fresh({ cash: 1e6, fuel: 1 });
  f.drive(5000, 1);
  ok('yoqilg‘i tugasa dvigatel ishlamaydi', f.fuel === 0 && f.power === 0);
  ok('yoqilg‘i quyish', f.refuel(10) && f.fuel === 10 && f.cash === 1e6 - 120000, f.cash);
}
ok(
  'do‘konlar ro‘yxati to‘g‘ri',
  Object.entries(SHOP).every(
    ([k, q]) =>
      (rp.businesses.some((b) => b.type === k) || RASTA[k]?.seller) && (q.bag || []).every((i) => ITEMS[i]),
  ),
);

// ---------- garaj ----------
{
  ok('har mashinaning narxi bor', Object.keys(CARS).sort().join() === Object.keys(GARAGE).sort().join());
  const s = fresh({ cash: GARAGE.damas.price });
  ok(
    'boshida bitta mashina',
    Object.keys(s.cars).join() === FIRST_CAR && s.car === FIRST_CAR && s.fuel === 25,
  );
  ok('mashina olish', s.buyCar('damas') && s.cash === 0 && !s.buyCar('damas') && !s.buyCar('malibu'));
  s.drive(3000, 1);
  const f = s.fuel;
  s.car = 'damas';
  ok('har mashinaning baki alohida', s.fuel === GARAGE.damas.tank && s.cars[FIRST_CAR].fuel === f && f < 25);
  const r = fresh(JSON.parse(JSON.stringify(s)));
  ok('garaj saqlanadi', r.car === 'damas' && r.cars[FIRST_CAR].fuel === f && r.cars.damas.cond === 100);
  ok(
    'minib turgan mashina sotilmaydi',
    !s.sellCar('damas') && s.sellCar(FIRST_CAR) && s.money < GARAGE[FIRST_CAR].price,
  );
  s.addCar('spark', { free: 1 });
  ok(
    'menyudan bepul olingan mashina sotilmaydi',
    !fresh(JSON.parse(JSON.stringify(s))).sellCar('spark') && !s.buyCar('spark'),
  );
  const old = fresh({ cash: 5, fuel: 12, cond: 40, dirt: 9 });
  ok('eski saqlov ochiladi', old.fuel === 12 && old.cond === 40 && old.dirt === 9);
}

// ---------- biznes ----------
{
  const b = rp.businesses
      .filter((q) => q.ownership.forSale)
      .sort((a, c) => a.ownership.price - c.ownership.price)[0],
    P = b.ownership.price,
    s = fresh({ cash: P * 0.1 + 1 });
  ok('kreditga olish', s.buy(b, true) && s.biz[b.id].debt > 0 && s.cash >= 0, b.name);
  ok('ikki marta sotib olib bo‘lmaydi', !s.buy(b, true));
  live(s, DAY / 2);
  const half = s.biz[b.id].till;
  ok('yarim kunda yarim tushum', Math.abs(half / (P * BIZ.rate) - 0.5) < 0.02, Math.round(half));
  live(s, DAY * 3);
  ok('kassa cheksiz to‘lmaydi', s.biz[b.id]?.till <= s.gross(b) + 1);
  const debt = s.biz[b.id].debt;
  s.collect(b.id);
  s.restock(b);
  live(s, DAY);
  ok('kredit to‘lanib boradi', s.biz[b.id].debt < debt);
  const all = s.gross(b) * (1 - BIZ.stockCost);
  ok('biznes foydali', all > P * BIZ.daily, Math.round(all - P * BIZ.daily) + ' so‘m/kun');
  s.cash = s.card = 0;
  s.biz[b.id].till = s.biz[b.id].stock = 0;
  const L = live(s, DAY * BIZ.missed + 5);
  ok('to‘lanmasa bank oladi', L.some((e) => e.t === 'lost') && !s.biz[b.id] && b.ownership.owner === null);
  s.cash = P * 2;
  s.buy(b);
  const m = s.money;
  ok('sotishda pul ko‘paymaydi', s.sell(b) && s.money < m + P && s.money <= P * 2 && !b.ownership.owner);
  const c = fresh({ cash: P });
  c.buy(b, true);
  ok('yangi kreditni sotib pul qilib bo‘lmaydi', !c.sell(b) || c.money <= P);
  if (c.biz[b.id]) c.drop(b);
}

// ---------- GPS ----------
const nav = new Nav(map);
{
  let n = 0,
    miss = 0,
    worst = 0,
    short = 0;
  const A = rp.businesses.filter((b) => b.access.ok);
  for (let i = 0; i < 300; i++) {
    const a = A[Math.floor(rng() * A.length)].access,
      b = A[Math.floor(rng() * A.length)].access,
      t = performance.now(),
      r = nav.route(a.x, a.z, b.x, b.z);
    worst = Math.max(worst, performance.now() - t);
    n++;
    if (!r) miss++;
    else if (
      r.len < Math.hypot(r.p[0] - r.p.at(-2), r.p[1] - r.p.at(-1)) - 0.01 ||
      r.p.some((v) => !isFinite(v))
    )
      short++;
  }
  ok('GPS yo‘l topadi', miss / n < 0.06 && !short, `${n - miss}/${n}, eng sekin ${worst.toFixed(0)} ms`);
  const w = along([0, 0, 100, 0, 100, 50], 40, 3);
  ok('qolgan masofa', Math.abs(w.left - 110) < 0.01 && Math.abs(w.off - 3) < 0.01);
}

// ---------- ishlar ----------
{
  let done = 0,
    sum = 0,
    len = 0,
    wrong = 0;
  for (let i = 0; i < 40; i++) {
    const s = fresh({ cash: 0 }),
      jobs = new Jobs({ businesses: rp.businesses, nav, state: s, rng }),
      from = jobs.ends(jobs.spots[Math.floor(rng() * jobs.spots.length)]);
    if (!from) continue;
    const c = jobs.taxi(from);
    if (!c) continue;
    const at = (o) => jobs.step(0.1, { act: 'drive', x: c.target.x, z: c.target.z, speed: 0, ...o });
    jobs.last = null;
    if (at({ speed: 9 }).length || at({ act: 'walk' }).length) wrong++;
    if (at()[0]?.t !== 'board') wrong++;
    jobs.last = null;
    const e = at()[0];
    if (e?.t !== 'done' || s.cash !== e.pay || jobs.cur) wrong++;
    else {
      done++;
      sum += e.pay;
      len += c.to.len;
    }
  }
  ok(
    'taksi: olish, yetkazish, to‘lov',
    done > 34 && !wrong,
    `${done} safar, o‘rtacha ${Math.round(sum / done)} so‘m, ${Math.round(len / done)} m`,
  );
}
{
  const s = fresh({ cash: 0 }),
    jobs = new Jobs({ businesses: rp.businesses, nav, state: s, rng }),
    src = jobs.sources('courier');
  let n = 0;
  for (const b of src) {
    const c = jobs.courier(b);
    if (!c) continue;
    let pay = 0;
    for (let k = 0; k < 5 && jobs.cur; k++) {
      jobs.last = null;
      for (const e of jobs.step(0.1, { act: 'walk', x: c.target.x, z: c.target.z, speed: 0 }))
        pay += e.pay ?? e.n;
    }
    if (!jobs.cur && pay >= c.pay) n++;
  }
  ok('kuryer: hamma manzil va to‘lov', n / src.length > 0.95 && s.cash > 0, `${n}/${src.length}`);
  const G = jobs.sources('cargo');
  ok('yuk ishi bor joylar', G.length > 5 && G.filter((b) => jobs.cargo(b)).length / G.length > 0.9, G.length);
  jobs.cur = null;
  jobs.cargo(G[0]);
  jobs.hit(12);
  jobs.last = null;
  const t = jobs.cur.target,
    e = jobs.step(0.1, { act: 'drive', x: t.x, z: t.z, speed: 0 })[0];
  ok('yuk shikastlansa haq kamayadi', e.cut > 0, e.cut);
  const c = jobs.taxi({ x: 0, z: 0 });
  jobs.step(0.1, { act: 'drive', x: 0, z: 0, speed: 5 });
  ok(
    'teleport bilan aldab bo‘lmaydi',
    jobs.step(0.1, { act: 'drive', x: c.target.x, z: c.target.z, speed: 0 })[0]?.t === 'jump' && !jobs.cur,
  );
  s.fines = LAW.block;
  jobs.shift(true);
  ok(
    'jarimasi ko‘p haydovchiga ish yo‘q',
    jobs.step(3, { act: 'drive', x: 0, z: 0, speed: 0 })[0]?.t === 'blocked',
  );
  s.fines = 0;
  s.addCar('damas');
  s.car = 'damas';
  jobs.shift(true);
  ok(
    'Damasda Yandex taksi yo‘q',
    jobs.step(3, { act: 'drive', x: 0, z: 0, speed: 0 })[0]?.t === 'blocked' && !jobs.cur,
  );
  ok('Damasda yuk tashiladi', !!jobs.cargo(G[0]));
  for (const k in GARAGE) s.addCar(k);
  ok(
    'qolgan hamma mashinada taksi bor',
    Object.keys(GARAGE).every((k) => ((s.car = k), !jobs.taxiBlocked() === (k !== 'damas'))),
  );
  ok(
    'ish manbalari',
    CARGO_FROM.every((k) => rp.businesses.some((b) => b.type === k)),
  );
}

// ---------- jarimalar ----------
{
  let color = 0;
  const law = new Law(map, rp, { phase: () => color });
  const pass = (s, side, kmh, back = false) => {
    law.reset();
    law.wait.red = law.wait.radar = 0;
    const k = back ? -1 : 1,
      v = { h: Math.atan2(-s.fx * k, -s.fz * k), fwd: kmh / 3.6, y: 0 },
      L = [];
    for (let a = 12; a > -12; a -= 0.3) {
      v.x = s.x + s.fx * a * k - s.fz * side;
      v.z = s.z + s.fz * a * k + s.fx * side;
      const f = law.step(0.02, 0, v);
      if (f) L.push(f.t);
    }
    return L.join();
  };
  const S = law.S,
    alone = (s, ...a) => {
      law.S = [s];
      const r = pass(s, ...a);
      law.S = S;
      return r;
    };
  ok(
    'qizilda o‘tish jarima',
    S.every((s) => pass(s, 2.5, 40) === 'red'),
    S.length + ' svetofor',
  );
  ok(
    'qarshi tomondan kelgan jarimasiz',
    S.every((s) => alone(s, s.w + 1.5, 40, true) === ''),
  );
  color = 2;
  ok(
    'yashilda jarima yo‘q',
    S.every((s) => pass(s, 2.5, 40) === ''),
  );
  ok('radar tezlikni ushlaydi', S.filter((s) => pass(s, 2.5, 95) === 'radar').length / S.length > 0.8);
}
process.exit(bad ? 1 : 0);
