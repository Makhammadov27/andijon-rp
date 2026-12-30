// Ko'chadagi katta transport: shahar avtobusi va yuk mashinasi. Faqat oqimda yuradi, o'yinchi haydamaydi.
// O'lchami cars.json da bo'lsa (blender/mashinalar.py yozadi) o'sha olinadi, bo'lmasa quyidagisi.
import G from './cars.json' with { type: 'json' };
import { CARS, PARKED } from './cars.js';

const SIZE = {
  avtobus: { R: 0.46, zf: 2.15, zr: -2.15, x: 0.94, L: 8.4, W: 2.3, H: 2.95, front: 3.7, rear: 4.7 },
  isuzu: { R: 0.4, zf: 1.7, zr: -1.7, x: 0.8, L: 6.4, W: 2.05, H: 2.75, front: 2.7, rear: 3.7 },
};
export const BIG = Object.keys(SIZE);
const SPEC = Object.fromEntries(BIG.map((id) => [id, { id, big: true, ...SIZE[id], ...G[id] }]));
// oqimdagi hamma tur: avval yengil mashinalar, keyin kattalari
export const KINDS = [...PARKED, ...BIG];
export const specOf = (kind) => CARS[PARKED[kind]] || SPEC[KINDS[kind]];
export const BUS = KINDS.indexOf('avtobus');
