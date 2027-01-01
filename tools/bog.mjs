// Ko'kalamzor: gulzor, kesilgan buta, bezak archa va bog' chiroqlari joyini tanlaydi.
// Tayyor xaritaning ustidan eng oxirida ishlaydi: boshqa narsalarning joyi o'zgarmaydi.
import { CityMap } from '../src/map.js';
import { placeStalls } from '../src/rasta.js';
import { KATAK, NIHOL, maysa } from '../src/kokalam.js';

const r2 = (v) => Math.round(v * 100) / 100,
  YON = [3.2, 2.7, 2.1, 1.3, 0.4, 0.3]; // yo'l chetidan ko'kalamzorgacha: trotuar eni
class Katak {
  constructor(s) {
    this.s = s;
    this.m = new Map();
  }
  add(q, x0, z0, x1 = x0, z1 = z0) {
    const s = this.s;
    for (let i = Math.floor(Math.min(x0, x1) / s); i <= Math.floor(Math.max(x0, x1) / s); i++)
      for (let j = Math.floor(Math.min(z0, z1) / s); j <= Math.floor(Math.max(z0, z1) / s); j++) {
        const k = i * 10007 + j,
          L = this.m.get(k);
        L ? L.push(q) : this.m.set(k, [q]);
      }
  }
  some(x, z, r, f) {
    const s = this.s;
    for (let i = Math.floor((x - r) / s); i <= Math.floor((x + r) / s); i++)
      for (let j = Math.floor((z - r) / s); j <= Math.floor((z + r) / s); j++)
        for (const q of this.m.get(i * 10007 + j) || []) if (f(q)) return true;
    return false;
  }
}
const seg = (x, z, a, b, c, d) => {
  const dx = c - a,
    dz = d - b,
    t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - a - dx * t, z - b - dz * t);
};
const inside = (x, z, p) => {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
    if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i])
      c = !c;
  return c;
};
const yuza = (p) => {
  let s = 0;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) s += p[j] * p[i + 1] - p[i] * p[j + 1];
  return Math.abs(s / 2);
};

export function ekish(d, rp, man) {
  let seed = 90210;
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647,
    // CityMap ko'priklarga qo'shimcha yozadi, shuning uchun nusxasi beriladi
    map = new CityMap({ ...d, bridges: d.bridges.map((b) => ({ ...b })) }, rp, man),
    yol = new Katak(20), // yo'l bo'laklari trotuari bilan
    band = new Katak(10), // band joylar: [x, z, r]
    rels = new Katak(20),
    egal = (x, z, r) => band.add([x, z, r], x - r, z - r, x + r, z + r);
  for (const r of d.roads)
    for (let i = 2; i < r.p.length; i += 2) {
      const q = [r.p[i - 2], r.p[i - 1], r.p[i], r.p[i + 1], r.w / 2 + YON[r.c]],
        k = q[4];
      yol.add(
        q,
        Math.min(q[0], q[2]) - k,
        Math.min(q[1], q[3]) - k,
        Math.max(q[0], q[2]) + k,
        Math.max(q[1], q[3]) + k,
      );
    }
  for (const b of d.bridges)
    for (let i = 2; i < b.p.length; i += 2) {
      const q = [b.p[i - 2], b.p[i - 1], b.p[i], b.p[i + 1], b.w / 2 + 1];
      yol.add(q, q[0] - 6, q[1] - 6, q[2] + 6, q[3] + 6);
      yol.add(q, q[0] + 6, q[1] - 6, q[2] - 6, q[3] + 6);
    }
  for (const p of d.rails)
    for (let i = 2; i < p.length; i += 2) rels.add(p.slice(i - 2, i + 2), p[i - 2], p[i - 1], p[i], p[i + 1]);
  // maydonlar: 0-1 yashil, qolgani band (stadion, suv, sanoat, qabriston, maydon qoplamasi)
  const yashil = d.areas.filter((a) => a.k <= 1),
    yopiq = d.areas.filter((a) => a.k > 1),
    quti = (L) =>
      L.map(({ p }) => {
        const X = p.filter((_, i) => i % 2 === 0),
          Z = p.filter((_, i) => i % 2);
        return [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z), p];
      }),
    B0 = quti(yashil),
    B1 = quti(yopiq),
    ichi = (L, x, z) => L.some((q) => x > q[0] && x < q[2] && z > q[1] && z < q[3] && inside(x, z, q[4]));
  // eshik, parking, bekat, rasta va boshqa jihozlar oldi bo'sh qoladi
  for (const b of rp.businesses) {
    const e = b.entrance;
    for (let k = 0; k < 14; k += 2) egal(e.p[0] + Math.sin(e.h) * k, e.p[1] + Math.cos(e.h) * k, 2.4);
    egal(...b.interaction.p, 3);
    if (b.access.ok) egal(b.access.x, b.access.z, 3);
    if (b.npc) egal(...b.npc.p, 2);
    if (b.delivery?.p) egal(...b.delivery.p, 3);
    for (const p of b.parking) egal(...p.p, 3.2);
  }
  for (const t of rp.teleports) egal(...t.p, 6);
  for (const q of d.crossings) egal(q[0], q[1], q[3] / 2 + 5);
  for (const o of placeStalls(map, rp, d)) egal(o.x + Math.sin(o.h), o.z + Math.cos(o.h), 3.4);
  for (const q of Object.values(rp.rides)) egal(q[0], q[1], 16);
  egal(...d.ferris, 12);
  for (const f of rp.fountains) egal(f[0], f[1], f[2] + 4);
  for (const [a, n, r] of [
    [rp.bench, 3, 1.5],
    [rp.bin, 3, 0.7],
    [rp.signs, 4, 0.5],
    [rp.plates, 4, 0.5],
    [rp.bus, 3, 4.5],
    [rp.billboards, 4, 2],
    [rp.signals, 4, 1.5],
    [rp.park, 3, 3.4],
    [d.lamps, 3, 0.5],
    [d.poles, 3, 0.5],
    [d.trees, 4, 0.75],
  ])
    for (let i = 0; i < a.length; i += n) egal(a[i], a[i + 1], r);
  for (let i = 0; i < rp.ariq.length; i += 4)
    egal((rp.ariq[i] + rp.ariq[i + 2]) / 2, (rp.ariq[i + 1] + rp.ariq[i + 3]) / 2, 0.8);

  const [x0, z0, x1, z1] = d.bounds,
    // r radiusli doiraga joy bormi; w: devorgacha masofa
    bosh = (x, z, r, w = r + 0.5) =>
      x > x0 + 6 &&
      x < x1 - 6 &&
      z > z0 + 6 &&
      z < z1 - 6 &&
      !band.some(x, z, r, (q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + r) &&
      !yol.some(x, z, r, (q) => seg(x, z, q[0], q[1], q[2], q[3]) < q[4] + r) &&
      !rels.some(x, z, r + 7, (q) => seg(x, z, ...q) < r + 7) &&
      map.open(x, z, w) &&
      !map.inside(x, z) &&
      map.height(x, z, 0) < 0.05 &&
      map.ground(x, z, 3) < 0.05 &&
      !ichi(B1, x, z);

  const gulzor = [], // x, z, burchak, uzunlik, eni, rang to'plami
    buta = [], // x, z, burchak, bo'laklar soni (2 m dan)
    nihol = [], // x, z, burchak, tur (NIHOL)
    orindiq = [], // zamonaviy skameyka: x, z, burchak
    chiroq = [], // bog' chirog'i
    tuvak = []; // trotuardagi daraxt tagi: x, z, burchak
  const tik = (x, z, k, r = NIHOL[k].r, w) => {
      if (!bosh(x, z, r, w)) return false;
      nihol.push(r2(x), r2(z), r2(rnd() * 6.28), k);
      egal(x, z, r);
      return true;
    },
    // (x, z) markaz, (ux, uz) bo'ylab L metr
    yotiq = (x, z, ux, uz, L, W, w) => {
      const n = Math.ceil(L / 1.2);
      for (let i = 0; i <= n; i++) {
        const o = (i / n - 0.5) * (L - W);
        if (!bosh(x + ux * o, z + uz * o, W / 2, w)) return false;
      }
      return true;
    },
    band2 = (x, z, ux, uz, L, W) => {
      const n = Math.ceil(L / W);
      for (let i = 0; i <= n; i++)
        egal(x + ux * (i / n - 0.5) * (L - W), z + uz * (i / n - 0.5) * (L - W), W / 2);
    },
    // burchak: uzun tomoni (ux, uz) bo'ylab
    bur = (ux, uz) => r2(Math.atan2(-uz, ux)),
    gul = (x, z, ux, uz, L, W, k, w) => {
      if (!yotiq(x, z, ux, uz, L, W + 0.4, w)) return false;
      gulzor.push(r2(x), r2(z), bur(ux, uz), L, W, k);
      band2(x, z, ux, uz, L, W + 0.4);
      return true;
    },
    devor = (x, z, ux, uz, n, w) => {
      if (!yotiq(x, z, ux, uz, n * 2, 0.9, w)) return false;
      buta.push(r2(x), r2(z), bur(ux, uz), n);
      band2(x, z, ux, uz, n * 2, 0.9);
      return true;
    };
  // chiziq bo'ylab: har qadamda fn(x, z, ux, uz, s), fn qancha joy egallaganini qaytaradi
  const yur = (p, from, to, fn) => {
    const S = [0];
    for (let i = 2; i < p.length; i += 2) S.push(S.at(-1) + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]));
    const at = (s) => {
      let i = 1;
      while (i < S.length - 1 && S[i] < s) i++;
      const l = S[i] - S[i - 1] || 1,
        ux = (p[i * 2] - p[i * 2 - 2]) / l,
        uz = (p[i * 2 + 1] - p[i * 2 - 1]) / l,
        t = s - S[i - 1];
      return [p[i * 2 - 2] + ux * t, p[i * 2 - 1] + uz * t, ux, uz];
    };
    for (let s = from; s < S.at(-1) - to;) s += fn(at, s);
  };
  // naqsh: [tur, uzunligi]. Oxirida odam o'tadigan oraliq
  const NAQSH = [
    ['b3', 'n1', 'g5', 'n1', '-2.5'],
    ['g4', 'n2', 'b2', 'n2', '-3'],
    ['b4', 'n3', 'n3', 'n3', '-2.5'],
    ['n2', 'g6', 'n2', 'b2', '-3'],
  ];
  // off: o'qdan siljish (ishorasi tomonni bildiradi)
  const qator = (p, from, to, off, naq, rang, W = 1.3, w = undefined) => {
    let i = 0;
    yur(p, from, to, (at, s) => {
      const q = naq[i % naq.length],
        n = +q.slice(1),
        L = q[0] === '-' ? -+q : q[0] === 'b' ? n * 2 : q[0] === 'g' ? n : NIHOL[n].r * 2 + 0.3;
      if (q[0] === '-') {
        i++;
        return L;
      }
      const [x, z, ux, uz] = at(s + L / 2),
        X = x - uz * off,
        Z = z + ux * off,
        ok =
          q[0] === 'b'
            ? devor(X, Z, ux, uz, n, w)
            : q[0] === 'g'
              ? gul(X, Z, ux, uz, n, W, rang, w)
              : tik(X, Z, n, undefined, w);
      if (!ok) return 1.5;
      i++;
      return L + 0.25;
    });
  };

  for (let i = 0; i < d.trees.length; i += 4) {
    const [x, z] = [d.trees[i], d.trees[i + 1]],
      q = map.nearestRoad(x, z, 8, 2, 0);
    if (q && q.d > 0.75 && q.d < YON[q.q.r.c] - 0.1) tuvak.push(x, z, r2(Math.atan2(q.ux, q.uz)));
  }
  // ---------- 1. bog' va xiyobonlar ----------
  const yolak = d.roads.filter((r) => r.c === 5);
  for (const r of yolak) {
    let k = 0;
    yur(r.p, 3, 2, (at, s) => {
      const [x, z, ux, uz] = at(s);
      if (!ichi(B0, x, z) && !map.open(x, z, 5)) return 4;
      const sd = k++ % 2 ? 1 : -1,
        o = (r.w / 2 + 0.75) * sd,
        X = x - uz * o,
        Z = z + ux * o;
      if (!chiroq.some((q) => Math.hypot(q[0] - X, q[1] - Z) < 15) && bosh(X, Z, 0.25, 0.8)) {
        chiroq.push([r2(X), r2(Z), bur(ux, uz)]);
        egal(X, Z, 0.5);
      }
      return 11;
    });
  }
  for (const r of yolak)
    for (const sd of [1, -1]) {
      let k = 0;
      yur(r.p, 4, 3, (at, s) => {
        const [x, z, ux, uz] = at(s);
        if (!ichi(B0, x, z) && !map.open(x, z, 5)) return 4;
        const o = (r.w / 2 + 1.35) * sd,
          q = (f, l) => [x + ux * f - uz * l, z + uz * f + ux * l];
        // zamonaviy skameyka: yo'lakka qaragan, ikki yonida bezak o't
        if (k++ % 3 === 2) {
          const [X, Z] = q(0, (r.w / 2 + 1.45) * sd);
          if (bosh(X, Z, 1.1)) {
            orindiq.push(r2(X), r2(Z), r2(Math.atan2(uz * sd, -ux * sd)));
            egal(X, Z, 1.1);
            tik(...q(1.9, o), 3);
            tik(...q(-1.9, o), 3);
            return 9;
          }
        }
        return gul(...q(2.5, o), ux, uz, 5, 1.1, Math.floor(s / 30) % 6) ? 8.5 : 2;
      });
    }
  for (const a of yashil) {
    const A = yuza(a.p);
    if (A < 120) continue;
    const q = quti([a])[0];
    // chetida kesilgan buta, oralarida yo'lak
    for (const s of [1, -1]) {
      const p = [...a.p, a.p[0], a.p[1]],
        [x, z, ux, uz] = [(p[0] + p[2]) / 2, (p[1] + p[3]) / 2, p[2] - p[0], p[3] - p[1]],
        l = Math.hypot(ux, uz) || 1;
      if (!inside(x - (uz / l) * s * 0.4, z + (ux / l) * s * 0.4, a.p)) continue;
      qator(p, 2, 1, 1.1 * s, ['b4', 'n1', 'b4', '-3'], 0);
      break;
    }
    // dumaloq gulzorlar
    const C = [],
      n = Math.min(2500, A / 12);
    for (let i = 0; i < n; i++) {
      const x = q[0] + rnd() * (q[2] - q[0]),
        z = q[1] + rnd() * (q[3] - q[1]),
        R = A > 2500 ? [2, 2.6, 3.2][i % 3] : 1.7;
      if (!inside(x, z, a.p) || C.some((c) => Math.hypot(c[0] - x, c[1] - z) < 19)) continue;
      if (!bosh(x, z, R + 1)) continue;
      gulzor.push(r2(x), r2(z), 0, R * 2, R * 2, Math.floor(rnd() * 6));
      egal(x, z, R + 0.5);
      C.push([x, z]);
    }
    guruh(q, n, (x, z) => inside(x, z, a.p), 13);
  }
  // ochiq maysadagi guruh: shar butalar, bezak o't, goho konus archa
  function guruh(q, n, joy, gap) {
    const C = [];
    for (let i = 0; i < n; i++) {
      const x = q[0] + rnd() * (q[2] - q[0]),
        z = q[1] + rnd() * (q[3] - q[1]);
      if (!joy(x, z) || C.some((c) => Math.hypot(c[0] - x, c[1] - z) < gap) || !bosh(x, z, 1.9, 2.6))
        continue;
      C.push([x, z]);
      const a = rnd() * 6.28,
        t = Math.floor(rnd() * 3);
      tik(x, z, t === 1 ? 2 : t ? 1 : 3);
      for (let k = 0; k < 3; k++) {
        const b = a + k * 2.1,
          R = 1.25 + rnd() * 0.2;
        tik(x + Math.cos(b) * R, z + Math.sin(b) * R, t === 0 ? 1 : k === 1 ? 3 : t === 1 ? 4 : 3);
      }
    }
  }
  // ---------- 2. katta ko'cha yonlari ----------
  for (const r of d.roads) {
    if (r.c > 2) continue;
    const t = (r.n >= 0 ? r.n : 0) % NAQSH.length,
      rang = (r.n >= 0 ? r.n : 3) % 6;
    for (const s of [1, -1]) {
      qator(r.p, r.a + 3, r.b + 3, (r.w / 2 + YON[r.c] + 0.95) * s, NAQSH[t], rang, 1.3, 1.1);
      // orqa qator: joy keng bo'lsa kesilgan buta
      qator(
        r.p,
        r.a + 5,
        r.b + 5,
        (r.w / 2 + YON[r.c] + 4.6) * s,
        ['b4', 'n2', 'b4', 'n1', '-3.5'],
        rang,
        1.3,
        1.6,
      );
    }
  }
  // ---------- 3. ko'p qavatli uy va jamoat binolari yoni ----------
  d.buildings.forEach((b, i) => {
    const k = b[0] % 10;
    if (k !== 1 && b[0] < 10) return;
    const p = b.slice(3),
      a = yuza(p);
    if (a < 150) return;
    let sgn = 0;
    for (let j = 0, m = p.length - 2; j < p.length; m = j, j += 2) sgn += p[m] * p[j + 1] - p[j] * p[m + 1];
    const s = sgn > 0 ? -1 : 1;
    for (let j = 0; j < p.length; j += 2) {
      const e = [p[j], p[j + 1], p[(j + 2) % p.length], p[(j + 3) % p.length]];
      if (Math.hypot(e[2] - e[0], e[3] - e[1]) < 9) continue;
      qator(e, 1.5, 1.5, (b[0] > 9 ? 7.6 : 2.6) * s, NAQSH[(i + 1) % 4], i % 6, 1.2, 1.2);
    }
  });
  // ---------- 4. kvartal ichidagi ochiq maysa ----------
  for (const b of d.buildings)
    if (b[0] % 10 === 1) guruh([b[3] - 32, b[4] - 32, b[3] + 32, b[4] + 32], 60, () => true, 13);

  // ---------- 5. ko'chadan uzoqdagi keng bo'sh maydonlar ----------
  const M = maysa(d);
  for (let i = x0; i < x1; i += 12)
    for (let j = z0; j < z1; j += 12) {
      const x = i + rnd() * 9,
        z = j + rnd() * 9;
      if (M.data[Math.floor((z - M.z0) / KATAK) * M.w + Math.floor((x - M.x0) / KATAK)] < 70) continue;
      if (!bosh(x, z, 5, 7)) continue;
      const R = 1.9 + rnd() * 0.9;
      if (rnd() < 0.45) gulzor.push(r2(x), r2(z), 0, r2(R * 2), r2(R * 2), Math.floor(rnd() * 6));
      else guruh([x, z, x, z], 1, () => true, 0);
      egal(x, z, 5);
    }

  for (const q of chiroq) {
    d.lamps.push(...q);
    rp.lampK.push(4);
  }
  Object.assign(rp, { gulzor, buta, nihol, orindiq, tuvak });
  return {
    gulzor: gulzor.length / 6,
    buta: buta.length / 4,
    nihol: nihol.length / 4,
    skameyka: orindiq.length / 3,
    'bog‘ chirog‘i': chiroq.length,
  };
}
