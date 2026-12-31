// Ko'cha savdosi: tarvuz rastasi, non aravachasi, do'koncha va chiqindi konteynerlari.
// Joyi xaritadan har safar bir xil tanlanadi: yo'l, eshik, zebra, bekat va parkovkani to'smaydi.
// w, d: eni va bo'yi; oldi +Z. seller: sotuvchi turadigan joy (yonga, oldinga)
export const RASTA = {
  tarvuz: { n: 'Qovun-tarvuz rastasi', w: 3, d: 2, y1: 1.9, seller: [0.5, -0.65] },
  non: { n: 'Issiq non', w: 1.8, d: 1.9, y1: 1.9, seller: [0, -0.6] },
  dokoncha: { n: 'Do‘koncha', w: 2.5, d: 2, y1: 2.5, seller: [0, -0.1] },
  konteyner: { n: 'Chiqindi konteyneri', w: 1.3, d: 1, y1: 1.2 },
};
export const ORDER = Object.keys(RASTA);
export const SELLER = 50000; // shu raqamdan boshlab odam sotuvchi: joyidan ketmaydi

// bir xil turdagi joylarni kataklarga yozib, yaqinlikni tez tekshiradi
class Keep {
  constructor() {
    this.m = new Map();
  }
  add(x, z, r) {
    const k = Math.floor(x / 20) * 10007 + Math.floor(z / 20),
      q = this.m.get(k);
    q ? q.push([x, z, r]) : this.m.set(k, [[x, z, r]]);
  }
  hit(x, z, R) {
    const a = Math.floor(x / 20),
      b = Math.floor(z / 20);
    for (let i = a - 1; i <= a + 1; i++)
      for (let j = b - 1; j <= b + 1; j++)
        for (const [X, Z, r] of this.m.get(i * 10007 + j) || [])
          if (Math.hypot(X - x, Z - z) < r + R) return true;
    return false;
  }
}

export function placeStalls(map, rp, d) {
  const K = new Keep(),
    each = (a, st, fn) => {
      for (let i = 0; i < (a || []).length; i += st) fn(a[i], a[i + 1], a[i + 3]);
    };
  for (const b of rp.businesses) {
    K.add(...b.interaction.p, 3.5);
    K.add(...b.entrance.p, 3.5);
    if (b.access.ok) K.add(b.access.x, b.access.z, 3);
    if (b.npc) K.add(...b.npc.p, 1.5);
    for (const p of b.parking) K.add(...p.p, 2.6);
  }
  for (const t of rp.teleports) K.add(...t.p, 5);
  for (const q of d.crossings || []) K.add(q[0], q[1], q[3] / 2 + 4);
  each(rp.bus, 3, (x, z) => K.add(x, z, 4));
  each(rp.signals, 4, (x, z) => K.add(x, z, 3));
  each(rp.billboards, 4, (x, z) => K.add(x, z, 1.5));
  for (const [a, st] of [
    [rp.bench, 3],
    [rp.bin, 3],
    [rp.signs, 4],
    [rp.plates, 4],
  ])
    each(a, st, (x, z) => K.add(x, z, 0.9));
  for (let i = 0; i < (rp.ariq || []).length; i += 4) {
    const [ax, az, bx, bz] = rp.ariq.slice(i, i + 4),
      n = Math.ceil(Math.hypot(bx - ax, bz - az) / 1.2);
    for (let k = 0; k <= n; k++) K.add(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n, 0.35);
  }

  const out = [],
    fits = (k, x, z, h, front) => {
      const { w, d: D } = RASTA[k],
        s = Math.sin(h),
        c = Math.cos(h),
        // sotib oluvchi turadigan joy ham bo'sh bo'lsin
        z1 = D / 2 + (front ? 2.2 : 0.4);
      for (let a = -w / 2 - 0.2; a <= w / 2 + 0.21; a += (w + 0.4) / Math.ceil((w + 0.4) / 0.7))
        for (
          let b = -D / 2 - 0.2;
          b <= z1 + 0.01;
          b += (z1 + D / 2 + 0.2) / Math.ceil((z1 + D / 2 + 0.2) / 0.7)
        ) {
          const X = x + c * a + s * b,
            Z = z - s * a + c * b;
          if (!map.open(X, Z, 0.4) || map.inside(X, Z) || map.ground(X, Z, 1) > 0.05) return false;
          const q = map.nearestRoad(X, Z, 9, 4, 0);
          if (q && q.d < 0.5) return false;
        }
      return true;
    },
    // langar atrofidagi eng qulay joy: yo'lga qarab, trotuar yurish chizig'idan ichkarida
    put = (k, ax, az, R, gap) => {
      const front = !!RASTA[k].seller,
        size = Math.max(RASTA[k].w, RASTA[k].d) / 2,
        C = [];
      for (let i = -R; i <= R; i += 1.5)
        for (let j = -R; j <= R; j += 1.5) {
          const l = Math.hypot(i, j);
          if (l > R) continue;
          const q = map.nearestRoad(ax + i, az + j, 14, 4, 0);
          if (!q || q.d < 2.4 + RASTA[k].d / 2 || q.d > 10) continue;
          C.push([l + Math.abs(q.d - 4.4) * 2.5, ax + i, az + j, Math.atan2(q.x - ax - i, q.z - az - j)]);
        }
      C.sort((a, b) => a[0] - b[0]);
      for (const [, x, z, h] of C) {
        if (K.hit(x, z, size) || out.some((o) => Math.hypot(o.x - x, o.z - z) < gap)) continue;
        if (!fits(k, x, z, h, front)) continue;
        const n = out.filter((o) => o.k === k).length + 1;
        out.push({ id: `${k}-${n}`, k, x, z, h });
        return true;
      }
      return false;
    };
  const of = (...t) => rp.businesses.filter((b) => t.includes(b.type));
  for (const b of of('bozor'))
    for (const k of ['tarvuz', 'non', 'tarvuz', 'dokoncha', 'non', 'tarvuz']) put(k, ...b.npc.p, 60, 6);
  for (const b of of('vokzal', 'avtovokzal')) {
    put('non', ...b.interaction.p, 55, 7);
    put('dokoncha', ...b.interaction.p, 55, 7);
  }
  of('supermarket', 'savdo-markazi').forEach((b, i) =>
    put(i % 2 ? 'non' : 'tarvuz', ...b.interaction.p, 40, 25),
  );
  of('shifoxona', 'talim', 'park')
    .filter((_, i) => i % 5 === 0)
    .forEach((b) => put('dokoncha', ...b.interaction.p, 40, 60));
  for (let i = 0; i < rp.bus.length; i += 21) put('dokoncha', rp.bus[i], rp.bus[i + 1], 24, 80);
  // ko'p qavatli uylar yonida
  let n = 0;
  for (const b of d.buildings)
    if (b[0] !== 3 && b[1] > 12 && n++ % 12 === 0) put('konteyner', b[3], b[4], 34, 40);
  return out;
}

// Rastani o'yindagi biznesga o'xshatadi: E bosilsa shu oyna ochiladi. Sotilmaydi, ro'yxatda va saqlovda yo'q
export const asShop = (o) => {
  const { d, n } = RASTA[o.k],
    p = [o.x + Math.sin(o.h) * (d / 2 + 0.8), o.z + Math.cos(o.h) * (d / 2 + 0.8)];
  return {
    id: o.id,
    type: o.k,
    name: n,
    rasta: true,
    interaction: { p, r: 1.8 },
    entrance: { p, h: o.h },
    access: { ok: false },
    parking: [],
    ownership: { forSale: false, owner: null },
  };
};
