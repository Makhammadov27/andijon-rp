// Yo'lovchi turlari: qaysi odam qancha uchraydi, bo'yi, qadami va kiyim ranglari.
// Modeli (public/models/odamlar.glb) yo'q turlar chiqmaydi, o'rniga oddiy erkak yuradi.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SELLER } from './rasta.js';
const W = [
    0xf2f2ee, 0x2f4f7a, 0x7a2f33, 0x3b5a44, 0x8a8f96, 0x1f2226, 0xc9a26a, 0x5a7fa8, 0xd8d2c4, 0x64406e,
  ],
  ATLAS = [0xc2324a, 0x2a6fb0, 0x1f8a6a, 0xd98a1f, 0x8a3fa0, 0xe0b83a, 0x2f8f9a, 0xb84a86, 0xf0e6d2],
  TOP = [0xf0c4cf, 0x9cc4dd, 0xf4f1ea, 0xd9c2a0, 0x8f6fae, 0xb9d3a8, 0x2f3a4f, 0xd96a5f],
  CHOPON = [0x24405f, 0x2f4a3a, 0x4a3a2c, 0x3a3f47, 0x5a2f34],
  SCHOOL = [0xf4f4f0, 0xf4f4f0, 0x2f4f7a, 0xcf4a3a, 0xe0b83a, 0x3f8a5a];
// n: uchrashi, size: bo'yi, sp: qadami, lean: bukchayishi, legs: shim rangi o'zgaradi
export const KINDS = {
  erkak: { n: 22, size: 1, sp: 1, cloth: [...W, 0xb5653a, 0x9fb7c9], legs: true },
  yigit: { n: 16, size: 1.01, sp: 1.1, cloth: W, legs: true },
  ayol: { n: 22, size: 0.94, sp: 0.95, cloth: ATLAS },
  qiz: { n: 14, size: 0.93, sp: 1.02, cloth: TOP, legs: true },
  otaxon: { n: 8, size: 0.96, sp: 0.72, lean: 0.1, cloth: CHOPON },
  onaxon: { n: 8, size: 0.89, sp: 0.7, lean: 0.08, cloth: ATLAS },
  bola: { n: 10, size: 0.72, sp: 1, cloth: SCHOOL },
};
// bir odam har doim bir xil turda chiqadi. have: modeli bor turlar
export function kindOf(look, have) {
  if (!have || have.length < 2) return 'erkak';
  if (look >= SELLER) have = have.filter((k) => k !== 'bola'); // sotuvchi bola bo'lmaydi
  let s = 0;
  for (const k of have) s += KINDS[k].n;
  const h = Math.sin(look * 78.233 + 4.1) * 43758.5453;
  let q = (h - Math.floor(h)) * s;
  for (const k of have) if ((q -= KINDS[k].n) < 0) return k;
  return have[0];
}
const PART = ['tana', 'bosh', 'yelka', 'bilak', 'son', 'boldir'];
// GLB dagi nomlar (ayol_tana, ayol_uzoq ...) -> { ayol: { tana, ..., uzoq } }. Bo'lagi yetishmagan tur tashlanadi
export function kits(geos) {
  const K = {};
  for (const [n, g] of Object.entries(geos || {})) {
    const i = n.indexOf('_');
    if (i > 0 && n.slice(0, i) !== 'erkak' && KINDS[n.slice(0, i)])
      (K[n.slice(0, i)] ||= {})[n.slice(i + 1)] = g;
  }
  for (const k in K) if (![...PART, 'uzoq'].every((q) => K[k][q])) delete K[k];
  return K;
}
// Geometriyaning oq va kulrang joylarini k rangga bo'yaydi (k: [r, g, b], chiziqli). Qolgan ranglar o'zgarmaydi
export function dye(g, k) {
  const c = g.attributes.color;
  for (let i = 0; i < c.count; i++) {
    const q = [c.getX(i), c.getY(i), c.getZ(i)],
      lo = Math.min(...q);
    if (lo > 0.12 && Math.max(...q) - lo < 0.06) c.setXYZ(i, q[0] * k[0], q[1] * k[1], q[2] * k[2]);
  }
  return g;
}
// O'tirgan odam (avtobus saloni uchun): nol nuqta o'rindiq oldidagi polda, o'tirg'ich 0.45 m.
// astride: otga mingandek, oyoqlari ikki yonda
export function sitting(kit, k, astride) {
  const L = [];
  for (const [n, x, y, z, rx] of [
    ['tana', 0, 0.55, -0.06, -0.06],
    ['bosh', 0, 1.14, -0.09, 0],
    ['doppi', 0, 1.14, -0.09, 0],
    ...[1, -1].flatMap((s) => [
      ['yelka', s * 0.205, 1, -0.07, -0.35],
      ['bilak', s * 0.2, 0.74, 0.03, -1.15],
      ...(astride
        ? [
            ['son', s * 0.22, 0.54, -0.04, -0.85],
            ['boldir', s * 0.23, 0.25, 0.26, 0.2],
          ]
        : [
            ['son', s * 0.1, 0.54, 0, -1.5],
            ['boldir', s * 0.1, 0.5, 0.42, -0.02],
          ]),
    ]),
  ]) {
    if (!kit[n]) continue;
    const g = kit[n].clone().rotateX(rx).translate(x, y, z);
    L.push(['tana', 'yelka'].includes(n) ? dye(g, k) : g);
  }
  const g = mergeGeometries(L);
  L.forEach((q) => q.dispose());
  return g;
}
// Bo'laklardan tik turgan bitta odam yig'adi (ichki xonalar uchun)
export function standing(kit, k) {
  const L = [];
  for (const [n, x, y, z, rx] of [
    ['tana', 0, 0.97, 0, 0],
    ['etak', 0, 0.97, 0, 0],
    ['bosh', 0, 1.56, 0.01, 0],
    ...[1, -1].flatMap((s) => [
      ['yelka', s * 0.205, 1.42, 0, 0.05],
      ['bilak', s * 0.21, 1.14, 0.01, -0.15],
      ['son', s * 0.095, 0.93, 0, 0],
      ['boldir', s * 0.095, 0.5, 0, 0],
    ]),
  ]) {
    if (!kit[n]) continue;
    const g = kit[n].clone().rotateX(rx).translate(x, y, z);
    L.push(['tana', 'etak', 'yelka'].includes(n) ? dye(g, k) : g);
  }
  const g = mergeGeometries(L);
  L.forEach((q) => q.dispose());
  return g;
}
