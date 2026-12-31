// Ko'chadagi katta transport: shahar avtobusi va yuk mashinasi. Faqat oqimda yuradi, o'yinchi haydamaydi.
// O'lchami cars.json da bo'lsa (blender/mashinalar.py yozadi) o'sha olinadi, bo'lmasa quyidagisi.
// Eni (W) doim shu yerdan: cars.json dagisi g'ildirak bo'yicha, bularning kuzovi esa kengroq.
import G from './cars.json' with { type: 'json' };
import { CARS, PARKED } from './cars.js';

const SIZE = {
  avtobus: { R: 0.46, zf: 2.15, zr: -2.15, x: 0.94, L: 8.4, W: 2.5, H: 2.95, front: 3.7, rear: 4.7 },
  isuzu: { R: 0.4, zf: 1.7, zr: -1.7, x: 0.8, L: 6.4, W: 1.95, H: 2.75, front: 2.7, rear: 3.7 },
};
export const BIG = Object.keys(SIZE);
// Avariyaga chaqiriladigan mashinalar (src/yordam.js). O'zi oqimda yurmaydi. O'lchami xizmat.glb bilan bir xil.
// bed: evakuator platformasi: balandligi, orqa va old cheti (z)
const HELP = {
  tez: { R: 0.35, zf: 1.75, zr: -1.75, x: 0.86, L: 5.6, W: 2, H: 2.65, front: 2.75, rear: 2.85 },
  evakuator: {
    R: 0.4,
    zf: 2.2,
    zr: -2.2,
    x: 0.9,
    L: 8,
    W: 2.2,
    H: 2.7,
    front: 3.3,
    rear: 4.7,
    bed: [1, -4.65, 1.5],
  },
};
// oldi va orqa chiroqlarning joyi: x, y (back: orqasiniki, z)
const LAMP = {
  avtobus: { head: [0.98, 0.64], tail: [1.12, 1] },
  isuzu: { head: [0.86, 0.86], tail: [0.78, 0.46], back: 3.85 },
};
const SPEC = Object.fromEntries(
  BIG.map((id) => [id, { id, big: true, ...SIZE[id], ...G[id], W: SIZE[id].W, ...(G[id] && LAMP[id]) }]),
);
for (const id in HELP)
  SPEC[id] = { id, big: true, ...HELP[id], head: [HELP[id].W * 0.38, 0.86], tail: [HELP[id].W * 0.42, 0.95] };
// oqimdagi hamma tur: avval yengil mashinalar, keyin kattalari
export const KINDS = [...PARKED, ...BIG, ...Object.keys(HELP)];
export const specOf = (kind) => CARS[PARKED[kind]] || SPEC[KINDS[kind]];
export const BUS = KINDS.indexOf('avtobus');
export const TEZ = KINDS.indexOf('tez'),
  EVAK = KINDS.indexOf('evakuator');
