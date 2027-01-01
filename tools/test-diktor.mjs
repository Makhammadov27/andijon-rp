// Navigator diktori tekshiruvi (brauzersiz): gaplar, burilish tomoni va aytish vaqti
import { readFileSync } from 'node:fs';
import { CityMap } from '../src/map.js';
import { Nav, along } from '../src/game/nav.js';
import { Diktor, turns, meters, num, street, cyr } from '../src/diktor.js';
let bad = 0;
const ok = (n, c, i = '') => {
  console.log(c ? 'OK  ' : 'XATO', n, i);
  if (!c) bad++;
};
const json = (f) => JSON.parse(readFileSync(new URL('../public/' + f, import.meta.url))),
  rp = json('rp.json'),
  d = json('andijon.json'),
  map = new CityMap(d, rp, json('models/b/manifest.json')),
  nav = new Nav(map),
  deg = (x, z) => {
    const i = nav.ids.get(x + ',' + z);
    return i === undefined ? 0 : new Set(nav.E[i].map((e) => e[0])).size;
  },
  name = (x, z) => d.names[map.nearestRoad(x, z, 8, 4)?.q.r.n] || '';

// ---------- so'zlar ----------
ok('sonlar', num(50) === 'ellik' && num(215) === 'ikki yuz o‘n besh' && num(1000) === 'bir ming');
ok(
  'masofalar',
  meters(200) === 'ikki yuz metr' &&
    meters(110) === 'yuz metr' &&
    meters(1500) === 'bir yarim kilometr' &&
    meters(2000) === 'ikki kilometr',
);
ok('ko‘cha nomi', street("M. Muhiddinov ko'chasi") === 'Muhiddinov ko‘chasi');
ok('raqamli ko‘cha', street("Mashhur 4-tor ko'chasi") === 'Mashhur to‘rtinchi tor ko‘chasi');
ok('o‘qib bo‘lmaydigan nom aytilmaydi', street('Казанская улица') === '' && street('3-kichik daha') === '');
const said = d.names.map((n) => cyr(street(n)));
ok(
  'ruscha ovoz matnida lotin harfi qolmaydi',
  said.every((t) => !/[a-z0-9‘']/i.test(t)),
);

// ---------- sun'iy yo'l ----------
{
  // shimoldan janubga (z oshadi), keyin sharqqa (x oshadi): z o'qi bo'ylab ketayotganda x tomoni chap
  const T = turns(
    [0, 0, 0, 300, 200, 300, 200, 600],
    () => 4,
    () => '',
  );
  ok('chap va o‘ng', T.L.map((t) => t.k).join() === 'left,right', T.L.map((t) => t.k).join());
  ok(
    'chorrahasiz egrilik aytilmaydi',
    !turns(
      [0, 0, 0, 300, 200, 300],
      () => 2,
      () => '',
    ).L.length,
  );
  const U = turns(
    [0, 0, 0, 300, 14, 300, 14, 0],
    () => 3,
    () => '',
  );
  ok('ajratgichni aylanish: qayrilish', U.L.map((t) => t.k).join() === 'uturn', U.L.map((t) => t.k).join());
}

// ---------- haqiqiy yo'llar ----------
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  B = rp.businesses;
let trips = 0,
  all = 0,
  wrong = 0,
  missed = 0,
  twice = 0,
  early = 0,
  noEnd = 0,
  words = 0,
  meter = 0;
const ex = [];
while (trips < 150) {
  const a = B[Math.floor(rnd() * B.length)].interaction.p,
    b = B[Math.floor(rnd() * B.length)].interaction.p,
    r = nav.route(...a, ...b);
  if (!r || r.len < 300) continue;
  trips++;
  const D = new Diktor(deg, name),
    p = r.p,
    v = 11 + rnd() * 8,
    dt = 0.12,
    log = [];
  let i = 2,
    t = 0,
    s = 0;
  const S = [0];
  for (let k = 2; k < p.length; k += 2) S.push(S.at(-1) + Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1]));
  const at = (q) => {
    q = Math.max(0, Math.min(r.len, q));
    let k = 1;
    while (k < S.length - 1 && S[k] < q) k++;
    const f = (q - S[k - 1]) / (S[k] - S[k - 1] || 1);
    return [p[k * 2 - 2] + (p[k * 2] - p[k * 2 - 2]) * f, p[k * 2 - 1] + (p[k * 2 + 1] - p[k * 2 - 1]) * f];
  };
  for (; s < r.len; s += v * dt) {
    const q = D.step(dt, {
      p,
      key: 'a',
      left: r.len - s,
      kmh: v * 3.6,
      limit: 70,
      radar: false,
      fuel: 1,
      street: name(...at(s)),
    });
    if (q) log.push([s, q.t, q.now]);
  }
  words += log.length;
  meter += r.len;
  noEnd += log.at(-1)?.[1] !== 'Manzilga yetib keldingiz';
  for (const T of D.L) {
    all++;
    // rostdan ham shu tomonga buriladimi
    const [x0, z0] = at(T.s - 16),
      [x1, z1] = at(T.s - 1),
      [x2, z2] = at(T.e + 1),
      [x3, z3] = at(T.e + 16),
      c = (x3 - x2) * (z1 - z0) - (z3 - z2) * (x1 - x0),
      side = /left/.test(T.k) ? 1 : /right/.test(T.k) ? -1 : 0;
    if (side && Math.sign(c) !== side) {
      wrong++;
      ex.push([T.k, x1, z1]);
    }
    const word = {
        left: 'chapga',
        right: 'o‘ngga',
        sleft: 'chaproqqa',
        sright: 'o‘ngroqqa',
        uturn: 'orqaga',
      }[T.k],
      near = log.filter(([q, x]) => q > T.s - 110 && q <= T.s + 1 && x.toLowerCase().includes(word)),
      // "keyin darhol ..." keyingi burilishga tegishli: takror hisoblanmaydi
      nowSaid = log.filter(
        ([q, x, n]) =>
          n && q > T.s - 60 && q <= T.s + 1 && x.split(', keyin')[0].toLowerCase().includes(word),
      );
    if (!near.length) {
      missed++;
      if (missed < 4)
        console.log(
          '  aytilmadi',
          T,
          log.filter(([q]) => Math.abs(q - T.s) < 200),
        );
    }
    twice += nowSaid.length > 2;
    early += near.length > 0 && near.every(([q]) => T.s - q > 105);
  }
}
ok(
  'burilish tomoni to‘g‘ri',
  wrong === 0,
  `${all} burilish, xato ${wrong} ${JSON.stringify(ex.slice(0, 3))}`,
);
ok('har bir burilish oldindan aytiladi', missed === 0, `aytilmagani ${missed}`);
ok('bitta burilish qayta-qayta aytilmaydi', twice === 0, twice);
ok('manzilda "yetib keldingiz"', noEnd === 0, noEnd);
ok('gap ko‘p emas', words / (meter / 1000) < 12, `${(words / (meter / 1000)).toFixed(1)} ta gap 1 km ga`);

// ---------- yo'ldan chiqish va ogohlantirish ----------
{
  const D = new Diktor(deg, name),
    r = nav.route(-88, -760, 700, 300),
    r2 = nav.route(100, -700, 700, 300),
    q = (o) => ({ p: r.p, key: 'x', left: 900, kmh: 40, limit: 70, radar: false, fuel: 1, street: '', ...o });
  ok('boshida yo‘l uzunligi aytiladi', /^Yo‘l tayyor/.test(D.step(0.1, q({ left: r.len }))?.t));
  ok('yo‘ldan chiqilsa aytiladi', /^Yo‘l qayta tuzildi/.test(D.step(0.1, q({ p: r2.p, left: r2.len }))?.t));
  D.step(0.1, q({ p: null }));
  ok('radar', /radar/.test(D.step(0.1, q({ p: null, radar: true, limit: 50, kmh: 80 }))?.t));
  let n = 0;
  for (let i = 0; i < 600; i++) n += !!D.step(0.1, q({ p: null, kmh: 95 }));
  ok('tezlik haqida bir daqiqada 1-2 marta', n >= 1 && n <= 2, n);
  ok('yoqilg‘i', /Yoqilg‘i/.test(D.step(0.1, q({ p: null, fuel: 0.05 }))?.t));
  // manzilga teskari ketaverish: o'yindagidek 25 metr chetlashsa yo'l qayta quriladi
  const W = new Diktor(deg, name),
    e = r.p.slice(0, 2),
    away = nav.route(700, 300, ...e),
    P = away.p,
    L = [];
  let R = null,
    wait = 0,
    calls = 0;
  for (let k = 2, f = 0, T = 0; k < P.length && T < 60; T += 0.12) {
    const dx = P[k] - P[k - 2],
      dz = P[k + 1] - P[k - 1],
      l = Math.hypot(dx, dz) || 1,
      x = P[k - 2] + (dx * f) / l,
      z = P[k - 1] + (dz * f) / l;
    wait -= 0.12;
    let a = R && along(R.p, x, z);
    if (!R || (wait <= 0 && a.off > 25)) {
      R = nav.route(x, z, 700, 300, { h: Math.atan2(dx, dz) });
      a = along(R.p, x, z);
      wait = 2;
      calls++;
    }
    const s = W.step(0.12, q({ p: R.p, key: 'w', left: a.left }));
    if (s) L.push(s.t);
    f += 1.6;
    if (f > l) {
      f = 0;
      k += 2;
    }
  }
  ok(
    'teskari ketganda bezor qilmaydi',
    calls > 3 && L.length <= 10,
    `${calls} marta qayta qurildi, ${L.length} gap`,
  );
  if (L.length > 10) console.log(L);
  ok('masofa hisobi', along(r.p, r.p[0], r.p[1]).left > r.len - 1);
}
console.log(bad ? `\n${bad} ta xato` : '\nHammasi joyida');
process.exit(bad ? 1 : 0);
