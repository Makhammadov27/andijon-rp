// Mashinalar ro'yxati va xarakteri. O'lchamlar cars.json da (blender/mashinalar.py yozadi).
import G from './cars.json' with { type: 'json' };

// m: og'irlik (kg), nm: eng katta moment, final: bosh uzatma, drag: havo qarshiligi, eye: salondagi kamera [y, z],
// lamps: old chirog'iga yonadigan doira qo'shiladi
const SPEC = {
  asaka: { n: 'Asaka', m: 1090, nm: 153, final: 3.9, drag: 0.42, eye: [1.16, 0.72] },
  malibu: { n: 'Malibu', m: 1480, nm: 225, final: 3.7, drag: 0.4, eye: [1.2, 0.45], lamps: true },
  onix: { n: 'Onix', m: 1120, nm: 162, final: 3.9, drag: 0.41, eye: [1.22, 0.45], lamps: true },
  nexia3: { n: 'Nexia 3', m: 1150, nm: 130, final: 4.0, drag: 0.42, eye: [1.18, 0.45], W: 1.69 },
  nexia2: { n: 'Nexia 2', m: 1080, nm: 126, final: 3.9, drag: 0.44, eye: [1.16, 0.45], lamps: true },
  spark: { n: 'Spark', m: 970, nm: 100, final: 4.2, drag: 0.46, eye: [1.24, 0.4] },
  damas: { n: 'Damas', m: 860, nm: 57, final: 5.1, drag: 0.62, eye: [1.42, 0.95] },
  labo: { n: 'Labo', m: 820, nm: 58, final: 5.0, drag: 0.6, eye: [1.38, 0.85] },
  matiz: { n: 'Matiz', m: 800, nm: 72, final: 4.4, drag: 0.48, eye: [1.26, 0.35] },
  lacetti: { n: 'Lacetti', m: 1240, nm: 150, final: 3.9, drag: 0.42, eye: [1.18, 0.45] },
  cobalt: { n: 'Cobalt', m: 1170, nm: 141, final: 4.0, drag: 0.43, eye: [1.24, 0.45] },
  gentra: { n: 'Gentra', m: 1245, nm: 141, final: 3.9, drag: 0.42, eye: [1.18, 0.45], lamps: true },
  k3: { n: 'Kia K3', m: 1260, nm: 175, final: 3.8, drag: 0.4, eye: [1.18, 0.45] },
  tracker: { n: 'Tracker', m: 1280, nm: 190, final: 3.8, drag: 0.45, eye: [1.36, 0.45], lamps: true },
  chazor: { n: 'BYD Chazor', m: 1500, nm: 230, final: 3.7, drag: 0.38, eye: [1.18, 0.45] },
  songplus: { n: 'BYD Song Plus', m: 1750, nm: 280, final: 3.6, drag: 0.38, eye: [1.34, 0.45] },
  captiva: { n: 'Captiva', m: 1620, nm: 250, final: 3.7, drag: 0.48, eye: [1.44, 0.45] },
  seal6: { n: 'BYD Seal 6', m: 1650, nm: 260, final: 3.6, drag: 0.39, eye: [1.22, 0.45] },
  k5: { n: 'Kia K5', m: 1510, nm: 240, final: 3.6, drag: 0.38, eye: [1.18, 0.45] },
};
const ASAKA = { R: 0.3, zf: 1.3, zr: -1.25, x: 0.735, L: 4.4, W: 1.68, H: 1.4, front: 2.22, rear: 2.18 };

// Oqimda chiroqlar shu'lasi turadigan joy [x, y, z]: old fara va orqa fonarning o'rtasi
const LAMP = {
  asaka: [
    [0.54, 0.67, 2.24],
    [0.58, 0.78, 2.22],
  ],
  malibu: [
    [0.66, 0.68, 2.25],
    [0.62, 0.82, 2.42],
  ],
  onix: [
    [0.64, 0.74, 2],
    [0.66, 0.86, 1.93],
  ],
  nexia3: [
    [0.6, 0.68, 1.95],
    [0.68, 0.86, 2.12],
  ],
  nexia2: [
    [0.56, 0.67, 2.09],
    [0.58, 0.86, 2.22],
  ],
  spark: [
    [0.58, 0.76, 1.8],
    [0.6, 0.9, 1.54],
  ],
  damas: [
    [0.5, 0.885, 1.79],
    [0.65, 0.88, 1.6],
  ],
  labo: [
    [0.55, 0.85, 1.69],
    [0.49, 0.5, 1.66],
  ],
  matiz: [
    [0.5, 0.75, 1.76],
    [0.62, 0.82, 1.6],
  ],
  lacetti: [
    [0.58, 0.66, 2.06],
    [0.62, 0.85, 2.18],
  ],
  cobalt: [
    [0.64, 0.72, 2.02],
    [0.66, 0.86, 2.12],
  ],
  gentra: [
    [0.58, 0.7, 2.14],
    [0.63, 0.88, 2.17],
  ],
  k3: [
    [0.66, 0.68, 2.1],
    [0.6, 0.88, 2.03],
  ],
  tracker: [
    [0.68, 0.82, 1.98],
    [0.64, 0.99, 2.04],
  ],
  chazor: [
    [0.68, 0.78, 2.28],
    [0.7, 0.9, 2.38],
  ],
  songplus: [
    [0.7, 0.85, 2.2],
    [0.7, 1.07, 2.3],
  ],
  captiva: [
    [0.66, 0.72, 2.26],
    [0.66, 1.12, 2.24],
  ],
  seal6: [
    [0.64, 0.8, 2.24],
    [0.68, 0.93, 2.38],
  ],
  k5: [
    [0.64, 0.73, 2.2],
    [0.7, 0.79, 2.42],
  ],
};
export const CARS = Object.fromEntries(
  Object.entries(SPEC).map(([id, s]) => [
    id,
    { id, ...(id === 'asaka' ? ASAKA : G[id]), head: LAMP[id][0], tail: LAMP[id][1], ...s },
  ]),
);

// Ko'chada turgan mashinalar: Andijonda ko'p uchraydigani ko'proq (jami 100)
const MIX = [
  ['cobalt', 11],
  ['gentra', 11],
  ['nexia2', 11],
  ['nexia3', 10],
  ['spark', 10],
  ['damas', 8],
  ['matiz', 7],
  ['lacetti', 6],
  ['onix', 5],
  ['labo', 4],
  ['tracker', 4],
  ['malibu', 3],
  ['chazor', 2],
  ['songplus', 2],
  ['captiva', 2],
  ['k5', 1],
  ['k3', 1],
  ['seal6', 1],
  ['asaka', 1],
];
export const PARKED = MIX.map(([id]) => id);
// Joyiga qarab doim bir xil mashina chiqadi
export function parkedKind(x, z) {
  const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  let r = (s - Math.floor(s)) * 100;
  for (let i = 0; i < MIX.length; i++) if ((r -= MIX[i][1]) < 0) return i;
  return 0;
}
