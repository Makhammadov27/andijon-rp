// Avtoservis va avtomoyka: ta'mir va yuvish tartibi, xonalar joylashuvi. Harakati va ko'rinishi: src/servis-view.js
// Modellari: servis.glb, fayl bo'lmasa oddiy shakllar turadi
import { CAR, TUNE, som } from './game/config.js';

export const servisKind = (b) => ({ avtoservis: 'servis', avtomoyka: 'moyka' })[b?.type] || null;

// ---------- ish tartibi ----------
// t: ko'rinadigan ish davomiyligi, soniya; min: o'yin vaqti, daqiqa
export const ISH = {
  tola: { t: 13, min: 120, n: 'Mashina ta’mirlandi' },
  kuzov: { t: 9, min: 60, n: 'Kuzov tekislandi' },
  motor: { t: 9, min: 60, n: 'Motor va yurish qismi joyida' },
  tuning: { t: 9, min: 90 },
  yuvish: { t: 11, min: 15, n: 'Mashina yaraqlab turibdi' },
};
const foiz = (x) => Math.round(100 - x) + '%';
// Biznes oynasidagi amallar. true: usta hozir ishlayapti, boshqa amal ko'rsatilmaydi
export function ustaxona(b, g, add) {
  const kind = servisKind(b);
  if (!kind) return false;
  if (g.ustaBand?.()) {
    add('Usta ishlayapti', '', 'Ish tugashini kuting', () => {});
    return true;
  }
  const { state: s, say } = g,
    no = (n) => (!g.carNear(b) ? 'Mashinani yaqinroq qo‘ying' : n > s.money ? 'Pul yetmaydi' : ''),
    // xonada bo'lsa ish ko'z oldida bajariladi, bo'lmasa darhol tugaydi
    ish = (k, n = ISH[k].n) => (g.usta ? g.usta(k, n) : say(n, 1500));
  if (kind === 'moyka') {
    add(
      'Mashinani yuvish',
      som(CAR.wash),
      s.dirt < 1 ? 'Mashina toza' : no(CAR.wash),
      () => s.wash() && ish('yuvish'),
    );
    return false;
  }
  const q = s.nosoz,
    jami = s.repairCost;
  add(
    'Mashinani ta’mirlash',
    som(jami),
    jami ? no(jami) : 'Mashina soz',
    () => s.repair() && ish(q.kuzov < 1 ? 'motor' : q.motor < 1 ? 'kuzov' : 'tola', ISH.tola.n),
  );
  if (q.kuzov >= 1 && q.motor >= 1)
    for (const [k, n] of [
      ['kuzov', 'Faqat kuzovni tekislash'],
      ['motor', 'Faqat motor va yurish qismi'],
    ]) {
      const c = s.fixCost(k);
      add(n, som(c), no(c), () => s.repair(k) && ish(k));
    }
  const t = TUNE[s.cars[s.car].tune || 0],
    c = s.tuneCost();
  if (t && !s.cars[s.car].free)
    add(`${t.n}\n${t.d}`, som(c), no(c), () => s.tune() && ish('tuning', `${t.n} o‘rnatildi`));
  return false;
}
// Biznes oynasidagi qatorlar: mashinaga qo'yilgan tashxis
export function tashxis(b, s) {
  const kind = servisKind(b);
  if (!kind) return [];
  if (kind === 'moyka') return [['Mashina tozaligi', foiz(s.dirt)]];
  const q = s.nosoz;
  return [
    ['Kuzov', foiz(q.kuzov)],
    ['Motor va yurish qismi', foiz(q.motor)],
  ];
}

// ---------- xonalar ----------
// jihoz: [eni, balandligi, chuqurligi, uchburchak chegarasi]
export const SERVIS_JIHOZ = {
  kotargich: [3.5, 2.9, 0.6, 500],
  kotargich_qol: [2.9, 0.5, 2.2, 500],
  asbob_javoni: [1.2, 1.7, 0.5, 700],
  shina_uyumi: [1.5, 1.4, 0.7, 900],
  yuvish_apparati: [0.6, 1, 0.75, 600],
  moyka_chotka: [0.9, 2.4, 0.9, 500],
};
export const SERVIS_SIZE = {
  servis: { w: 7.5, b: 4.2, f: 6.5, h: 4.9 },
  moyka: { w: 6.8, b: 4.2, f: 6.2, h: 4.3 },
};
// mashina turadigan joy: markazi
export const JOY = { servis: [3.7, 0.7], moyka: [3.1, 0.5] };
const P = Math.PI / 2,
  SARIQ = 0xe0ac1c,
  KOK = 0x1d5fa6,
  QORA = 0x23262a,
  TEMIR = 0x8f989f;

// Model bo'lmaganda o'rniga turadigan oddiy shakllar. Nol nuqta modelnikidek: taglik o'rtasi
const SHAKL = {
  kotargich(k, x, z) {
    for (const s of [-1, 1]) {
      k.box(0.3, 2.9, 0.42, x + s * 1.6, 0, z, KOK);
      k.box(0.3, 0.04, 0.6, x + s * 1.6, 0, z, TEMIR);
    }
    k.box(3.5, 0.16, 0.24, x, 2.74, z, KOK);
  },
  kotargich_qol(k, x, z) {
    for (const s of [-1, 1]) {
      k.box(0.2, 0.5, 0.5, x + s * 1.35, 0, z, QORA);
      for (const q of [-1, 1]) {
        k.box(0.95, 0.07, 0.13, x + s * 0.83, 0.05, z + q * 0.55, SARIQ, s * q * 0.75);
        k.cyl(0.08, 0.03, x + s * 0.5, 0.11, z + q * 0.88, QORA, 10);
      }
    }
  },
  asbob_javoni(k, x, z, ry) {
    const n = Math.sin(ry),
      c = Math.cos(ry),
      at = (a, b) => [x + c * a + n * b, z - n * a + c * b];
    let [u, v] = at(0, 0);
    k.box(1.2, 0.92, 0.5, u, 0, v, 0xb3261e, ry);
    for (let i = 0; i < 4; i++) {
      [u, v] = at(0, 0.255);
      k.box(1.04, 0.03, 0.02, u, 0.2 + i * 0.2, v, 0xd9dcde, ry);
    }
    [u, v] = at(0, -0.22);
    k.box(1.2, 0.78, 0.05, u, 0.92, v, 0x5d666d, ry);
    for (let i = 0; i < 7; i++) {
      [u, v] = at(-0.48 + i * 0.16, -0.18);
      k.box(0.035, 0.26 + (i % 3) * 0.1, 0.02, u, 1.12, v, i % 3 ? 0xd5d9dc : SARIQ, ry);
    }
  },
  shina_uyumi(k, x, z, ry) {
    const yon = Math.abs(Math.sin(ry)) > 0.7;
    for (let r = 0; r < 4; r++)
      for (const s of [-1, 1])
        k.cyl(0.33, 0.2, x + (yon ? 0 : s * 0.37), r * 0.22, z + (yon ? s * 0.37 : 0), 0x1b1c1e, 18);
  },
  yuvish_apparati(k, x, z) {
    k.box(0.5, 0.55, 0.6, x, 0.16, z, SARIQ);
    for (const s of [-1, 1]) k.cyl(0.03, 0.9, x + s * 0.24, 0.08, z - 0.3, QORA, 6);
    k.box(0.52, 0.05, 0.05, x, 0.95, z - 0.3, QORA);
    k.cyl(0.17, 0.2, x, 0.71, z, QORA, 14);
  },
  moyka_chotka(k, x, z) {
    k.cyl(0.05, 2.4, x, 0, z, TEMIR, 8);
    for (let i = 0; i < 8; i++)
      k.box(0.88, 2.1, 0.05, x, 0.15, z, i % 2 ? 0x2b74c9 : 0x1f57a0, (i * Math.PI) / 8);
  },
};
// kit: jihoz qo'yiladigan yig'uvchi, tos: yurishga to'siq bo'ladimi
export function jihoz(k, n, x, z, ry = 0, tos = true) {
  const [w, h, d] = SERVIS_JIHOZ[n],
    c = Math.abs(Math.cos(ry)),
    s = Math.abs(Math.sin(ry));
  if (!k.put(n, x, z, { ry })) SHAKL[n](k, x, z, ry);
  if (tos) k.block(w * c + d * s, w * s + d * c, x, z, h);
}
// garaj darvozasi: mashina shu yerdan kiradi
function darvoza(k, S, x, w = 3.1, h = 2.9) {
  k.darvoza = true;
  const z = S.f - 0.06;
  for (let i = 0; i < 9; i++)
    k.box(w, h / 9 - 0.025, 0.05, x, (i * h) / 9, z - (i % 2) * 0.008, i % 2 ? 0xc9ced2 : 0xbcc2c6);
  for (const s of [-1, 1]) k.box(0.12, h + 0.12, 0.1, x + (s * (w + 0.12)) / 2, 0, z, 0x3b4046);
  k.box(w + 0.24, 0.14, 0.1, x, h, z, 0x3b4046);
}
// poldagi chiziq: mashina turadigan yo'lak
function yolak(k, S, x, w, z0, z1) {
  for (const s of [-1, 1]) k.box(0.1, 0.012, z1 - z0, x + (s * w) / 2, 0, (z0 + z1) / 2, SARIQ);
}
function kutish(k, S) {
  for (let i = 0; i < 3; i++) k.chair(-S.w + 0.45, 2.3 + i * 0.64, P, 0x2c4a72, 'kutish');
  k.block(0.6, 2, -S.w + 0.45, 2.94);
  k.plant(-S.w + 0.45, S.f - 0.5, 1.3);
}
export const SERVIS = {
  servis(k, S, b, seed) {
    const [x, z] = JOY.servis;
    k.counter(2, -1.35, 0x1d4f91, -1.5);
    k.till(-1, -1.35);
    jihoz(k, 'kotargich', x, z, 0, false);
    for (const s of [-1, 1]) k.block(0.4, 0.6, x + s * 1.6, z, 2.9);
    jihoz((k.qismlar.qol = k.sub()), 'kotargich_qol', 0, 0, 0, false);
    jihoz(k, 'asbob_javoni', 0.3, -S.b + 0.27);
    jihoz(k, 'asbob_javoni', 6.1, -S.b + 0.27);
    jihoz(k, 'shina_uyumi', -S.w + 0.38, 0.4, P);
    jihoz(k, 'shina_uyumi', -S.w + 0.38, -1.3, P);
    k.shelf(-3.4, -S.b + 0.3, 2.7, 0, [0x2b2f33, 0x8d959b, 0xc23a2c, 0x20509a, SARIQ], seed, 2.3, [
      'ehtiyot',
    ]);
    // ish stoli va moy bochkalari
    k.box(1.8, 0.08, 0.6, 3.6, 0.86, -S.b + 0.35, 0x9a6b40);
    for (const s of [-1, 1]) k.box(0.08, 0.86, 0.5, 3.6 + s * 0.8, 0, -S.b + 0.35, 0x5d666d);
    k.block(1.8, 0.6, 3.6, -S.b + 0.35);
    for (const [u, v, c] of [
      [S.w - 0.4, 2.9, KOK],
      [S.w - 0.4, 3.6, 0xb3261e],
    ]) {
      k.cyl(0.29, 0.88, u, 0, v, c, 18);
      k.block(0.58, 0.58, u, v);
    }
    yolak(k, S, x, 2.7, -2.3, S.f - 0.2);
    kutish(k, S);
    darvoza(k, S, x);
    k.people = [[-1.7, -2, 0, 0x2f4f7a, { xodim: 1 }]];
  },
  moyka(k, S) {
    const [x, z] = JOY.moyka;
    k.counter(2, -1.35, 0x0f6fb0, -1.5);
    k.till(-1, -1.35);
    // yuradigan qism: ikki ustun, to'sin va ustki g'altak; yon cho'tkalar alohida aylanadi
    const q = (k.qismlar.portal = k.sub());
    for (const s of [-1, 1]) {
      q.box(0.3, 2.8, 0.7, s * 1.95, 0, 0, KOK);
      q.box(0.34, 0.16, 0.95, s * 1.95, 0, 0, QORA);
    }
    q.box(4.2, 0.32, 0.72, 0, 2.8, 0, KOK);
    q.box(3.5, 0.05, 0.05, 0, 2.72, 0.32, TEMIR);
    for (const n of ['chotka0', 'chotka1']) jihoz((k.qismlar[n] = k.sub()), 'moyka_chotka', 0, 0, 0, false);
    const g = (k.qismlar.galtak = k.sub());
    for (let i = 0; i < 6; i++)
      g.box(2.3, 0.62, 0.04, 0, -0.31, 0, i % 2 ? 0x2b74c9 : 0x1f57a0).rotateX((i * Math.PI) / 6);
    // portal relslari va suv ketadigan panjara
    for (const s of [-1, 1]) k.box(0.14, 0.05, 7.6, x + s * 1.95, 0, z, TEMIR);
    k.box(0.5, 0.014, 6, x, 0, z, 0x3d4449);
    k.block(4.3, 7.4, x, z, 2.6);
    jihoz(k, 'yuvish_apparati', -2.6, -S.b + 0.5);
    jihoz(k, 'yuvish_apparati', -3.5, -S.b + 0.5);
    k.shelf(-5.2, -S.b + 0.3, 1.8, 0, [0x2c78c4, 0xf4f1e8, 0x3a9d5d, 0xf0b429], 5, 1.4, ['gozallik']);
    for (const [y, c] of [
      [0.9, 0x2c78c4],
      [1.15, 0xffffff],
    ])
      k.box(0.02, 0.18, S.b + S.f - 0.2, S.w - 0.02, y, (S.f - S.b) / 2, c);
    kutish(k, S);
    darvoza(k, S, x);
    k.people = [[-1.7, -2, 0, 0x0f6fb0, { xodim: 1 }]];
  },
};
