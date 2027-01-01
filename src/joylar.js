// Xarita ro'yxati: joylar, ko'chalar, binolar va taomlar; qidiruv va yo'l vaqti
import { TYPE } from './rp.js';

export const FOOD = ['kafe', 'restoran', 'fastfud'];
// Binolar bo'limidagi tanlov: [kaliti, nomi, turlari yoki sharti]
export const MAPKIND = [
  ['', 'Hammasi'],
  ['dokon', 'Do‘konlar', ['dokon', 'supermarket', 'bozor', 'savdo-markazi']],
  ['yoqilgi', 'Yoqilg‘i', ['yoqilgi', 'zaryadlash']],
  ['avto', 'Avtoservis va moyka', ['avtoservis', 'avtomoyka', 'ehtiyot-qismlar']],
  ['salon', 'Avtosalon', ['avtosalon']],
  ['tibbiyot', 'Shifoxona va dorixona', ['shifoxona', 'dorixona']],
  ['bank', 'Bank', ['bank']],
  ['idora', 'Idora, IIB va sud', ['idora']],
  ['yotoq', 'Mehmonxona', ['mehmonxona', 'turar-joy']],
  ['sotuv', 'Sotuvda', (b) => b.ownership.forSale && !b.ownership.owner],
  ['meniki', 'Meniki', (b) => !!b.ownership.owner],
];
export const TABS = [
  ['joy', 'Joylar'],
  ['kocha', 'Ko‘chalar'],
  ['bino', 'Binolar'],
  ['taom', 'Taomlar'],
];

// k: bo'limi, n: nomi, t: izohi, p: boriladigan nuqta, b: biznes yozuvi
export function places(rp, d) {
  const biz = rp.businesses.map((b) => ({
      k: FOOD.includes(b.type) ? 'taom' : 'bino',
      n: b.name,
      t: TYPE[b.type] || b.type,
      p: b.interaction.p,
      b,
    })),
    byId = new Map(biz.map((q) => [q.b.id, q])),
    joy = new Map();
  for (const t of rp.teleports)
    joy.set(t.id, { k: 'joy', id: t.id, n: t.n, t: 'Mashhur joy', p: t.p, top: 1 });
  for (const l of rp.landmarks) {
    const q = joy.get(l.id);
    if (q) q.t = TYPE[l.t] || q.t;
    else {
      const b = byId.get(l.id);
      joy.set(l.id, { k: 'joy', id: l.id, n: l.name, t: TYPE[l.t] || 'Attraksion', p: b?.p || [l.x, l.z] });
    }
  }
  // ko'cha: hamma bo'lagining o'rtasiga eng yaqin nuqtasi
  const S = new Map(),
    [x0, z0, x1, z1] = d.bounds,
    inside = (x, z) => x > x0 + 15 && x < x1 - 15 && z > z0 + 15 && z < z1 - 15;
  for (const r of d.roads) {
    if (!r.n || r.c > 4) continue;
    const q = S.get(r.n) || { P: [], len: 0 };
    S.set(r.n, q);
    for (let i = 0; i < r.p.length; i += 2) {
      if (!inside(r.p[i], r.p[i + 1])) continue; // ko'chaning o'yindan tashqaridagi qismi
      q.P.push([r.p[i], r.p[i + 1]]);
      if (i) q.len += Math.hypot(r.p[i] - r.p[i - 2], r.p[i + 1] - r.p[i - 1]);
    }
  }
  const kocha = [...S]
    .filter((q) => q[1].P.length)
    .map(([i, { P, len }]) => {
      const x = P.reduce((a, p) => a + p[0], 0) / P.length,
        z = P.reduce((a, p) => a + p[1], 0) / P.length;
      return {
        k: 'kocha',
        n: d.names[i],
        t: 'Ko‘cha, ' + dist(len),
        p: P.reduce((a, p) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(a[0] - x, a[1] - z) ? p : a)),
        street: i,
      };
    });
  return [...joy.values(), ...kocha, ...biz];
}

const norm = (s) =>
  s
    .toLowerCase()
    .replace(/[‘’`ʻʼ']/g, '')
    .replace(/х/g, 'x')
    .trim();
// q bo'sh bo'lsa bo'limning o'zi, bo'lmasa hamma bo'limdan qidiradi. at: o'yinchi joyi
export function search(L, q, tab, kind, at) {
  const n = norm(q),
    K = MAPKIND.find((m) => m[0] === kind)?.[2],
    far = (o) => Math.hypot(o.p[0] - at.x, o.p[1] - at.z);
  if (!n)
    return L.filter(
      (o) =>
        o.k === tab && (tab !== 'bino' || !K || (typeof K === 'function' ? K(o.b) : K.includes(o.b.type))),
    ).sort((a, b) => (b.top || 0) - (a.top || 0) || far(a) - far(b));
  // nomi shu so'z bilan boshlanganlar birinchi
  const rank = (o) => {
    const m = norm(o.n);
    return m.startsWith(n) ? 0 : m.includes(' ' + n) ? 1 : m.includes(n) ? 2 : norm(o.t).includes(n) ? 3 : 9;
  };
  const T = L.map((o) => [rank(o), o]).filter((q) => q[0] < 9),
    joy = new Set(T.map((q) => q[1].id)); // mashhur joy bino ro'yxatida ham bor: bir marta chiqadi
  return T.filter((q) => !q[1].b || !joy.has(q[1].b.id))
    .sort((a, b) => a[0] - b[0] || far(a[1]) - far(b[1]))
    .map((q) => q[1]);
}
export const dist = (m) =>
  m >= 950 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.max(10, Math.round(m / 10) * 10) + ' m';
// yo'l vaqti, daqiqa: mashinada ko'cha bo'ylab o'rtacha 34 km/soat, piyoda 9
export const minutes = (len, walk) => Math.max(1, Math.round(len / (walk ? 150 : 570)));
