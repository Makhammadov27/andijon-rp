// Ko'kalamzor tekshiruvi (brauzersiz): joylashuvi, modellari va tezligi
import { readFileSync } from 'node:fs';
import { CityMap } from '../src/map.js';
import { placeStalls } from '../src/rasta.js';
import { EKIN, NIHOL, RANG, ekinlar, maysa, ajratgich } from '../src/kokalam.js';
import { groundFlat } from '../src/citygeo.js';
let bad = 0;
const ok = (n, c, i = '') => {
  console.log(c ? 'OK  ' : 'XATO', n, i);
  if (!c) bad++;
};
const fayl = (f) => readFileSync(new URL('../public/' + f, import.meta.url)),
  json = (f) => JSON.parse(fayl(f)),
  rp = json('rp.json'),
  d = json('andijon.json'),
  map = new CityMap(d, rp, json('models/b/manifest.json'));

// gulzor va butaning butun uzunligi bo'yicha nuqtalar: [x, z, tur]
const P = [];
for (let i = 0; i < rp.gulzor.length; i += 6) {
  const [x, z, h, L, W] = rp.gulzor.slice(i, i + 6);
  for (const k of [-0.5, 0, 0.5])
    P.push([x + Math.cos(h) * (L - W / 2) * k, z - Math.sin(h) * (L - W / 2) * k, 'gulzor']);
}
for (let i = 0; i < rp.buta.length; i += 4) {
  const [x, z, h, n] = rp.buta.slice(i, i + 4);
  for (const k of [-1, 0, 1])
    P.push([x + Math.cos(h) * (n - 0.1) * k, z - Math.sin(h) * (n - 0.1) * k, 'buta']);
}
for (let i = 0; i < rp.nihol.length; i += 4) P.push([rp.nihol[i], rp.nihol[i + 1], 'nihol']);
for (let i = 0; i < rp.orindiq.length; i += 3) P.push([rp.orindiq[i], rp.orindiq[i + 1], 'skameyka']);
ok(
  'ekinlar yetarli',
  rp.gulzor.length / 6 > 5000 && rp.buta.length / 4 > 8000 && rp.orindiq.length / 3 > 200,
);
{
  const yol = P.filter(([x, z]) => (map.nearestRoad(x, z, 8, 4, 0)?.d ?? 9) < 0.3),
    bino = P.filter(([x, z]) => map.inside(x, z)),
    devor = P.filter(([x, z]) => !map.open(x, z, 0.3));
  ok('yo‘l ustida ekin yo‘q', !yol.length, yol.slice(0, 3).join(' | '));
  ok('bino ichida ekin yo‘q', !bino.length, bino.slice(0, 3).join(' | '));
  ok(
    'devor, daraxt va ustunga kirib qolmagan',
    !devor.length,
    devor.length + ' ' + devor.slice(0, 3).join(' | '),
  );
}
{
  const K = new Map(),
    k = (x, z) => Math.floor(x / 10) * 10007 + Math.floor(z / 10);
  for (const p of P) (K.get(k(p[0], p[1])) || K.set(k(p[0], p[1]), []).get(k(p[0], p[1]))).push(p);
  const yaqin = (x, z, r) => {
      for (const i of [-10, 0, 10])
        for (const j of [-10, 0, 10])
          for (const p of K.get(k(x + i, z + j)) || []) if (Math.hypot(p[0] - x, p[1] - z) < r) return p;
    },
    yom = (L, r) => L.map(([x, z]) => yaqin(x, z, r)).filter(Boolean);
  const e = yom(
      rp.businesses.map((b) => b.entrance.p),
      2.2,
    ),
    o = yom(
      rp.businesses.map((b) => b.interaction.p),
      2.2,
    ),
    p = yom(
      rp.businesses.flatMap((b) => b.parking.map((q) => q.p)),
      2.4,
    ),
    z = yom(d.crossings, 4),
    t = yom(
      placeStalls(map, rp, d).map((q) => [q.x, q.z]),
      1.6,
    );
  ok('eshik oldi ochiq', !e.length && !o.length, [...e, ...o].slice(0, 3).join(' | '));
  ok('parking joyi ochiq', !p.length, p.slice(0, 3).join(' | '));
  ok('zebra ochiq', !z.length, z.slice(0, 3).join(' | '));
  ok('rasta ustida ekin yo‘q', !t.length, t.slice(0, 3).join(' | '));
}
ok('har chiroqning turi bor', d.lamps.length / 3 === rp.lampK.length && rp.lampK.includes(4));
{
  const t0 = performance.now(),
    D = ekinlar(d, rp),
    M = maysa(d),
    ms = performance.now() - t0;
  ok('yoyilgan ro‘yxat butun', D.length % 6 === 0 && D.every(Number.isFinite), D.length / 6 + ' ta');
  let tur = true,
    n = new Map();
  for (let i = 0; i < D.length; i += 6) {
    if (!EKIN[D[i + 3]]) tur = false;
    const k = Math.floor(D[i] / 60) * 10007 + Math.floor(D[i + 1] / 60);
    n.set(k, (n.get(k) || 0) + 1);
  }
  ok(
    'hamma turning modeli bor',
    tur && RANG.flat().every((k) => EKIN[k]) && Object.values(NIHOL).every((q) => EKIN.includes(q.m)),
  );
  ok(
    'bir joyda haddan ortiq emas',
    Math.max(...n.values()) < 420,
    'eng zich 60 m katakda ' + Math.max(...n.values()),
  );
  ok('tayyorlash tez', ms < 2500, Math.round(ms) + ' ms');
  const u = M.data.reduce((a, v) => a + (v > 110), 0) / M.data.length;
  ok('maysa hududi', u > 0.25 && u < 0.95, Math.round(u * 100) + '%');
  ok('keng ajratgichga ekilgan', rp.medians.some((m) => ajratgich(m)) && !ajratgich({ w: 1.2 }));
}
{
  const b = fayl('models/bog.glb'),
    g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))),
    N = new Set(g.nodes.map((q) => q.name));
  ok(
    'bog.glb to‘liq',
    EKIN.every((n) => N.has(n) && N.has(n + '_uzoq')),
  );
  const f = groundFlat(d, rp);
  ok(
    'yer qatlamlari to‘g‘ri',
    f.l.every((l) => l >= 0 && l <= 9) && f.p.every(Number.isFinite),
    f.n + ' nuqta',
  );
}
console.log(bad ? `${bad} ta xato` : 'Hammasi joyida');
process.exit(bad ? 1 : 0);
