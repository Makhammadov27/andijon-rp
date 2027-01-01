// Tibbiyot: shifoxona, stomatologiya va tug'ruqxona xonalari hamda davolanish tartibi.
// Avval qabulxonada navbatga yoziladi, keyin shifokor holatiga qarab muolaja tayinlaydi. Modellari: shifoxona.glb
import { som } from './game/config.js';

// Muassasa turi nomidan aniqlanadi. Ekspertiza va sanitariya idorasi odam davolamaydi
export const tibKind = (b) =>
  b?.type !== 'shifoxona' || /ekspertiza|\bSES\b/i.test(b.name)
    ? null
    : /stomat|dent/i.test(b.name)
      ? 'tish'
      : /tug.?ruq|perenotal|perinatal/i.test(b.name)
        ? 'tugruq'
        : 'klinika';

// ---------- davolanish ----------
export const NARX = { navbat: 20_000, retsept: 25_000, dori: 45_000, tomchi: 90_000, yotish: 160_000 };
export const TISH = { davo: 60_000, oq: 220_000 };
// Shifokor xulosasi: [tashxis, tayinlangan muolaja]
export function xulosa(hp) {
  if (hp > 99) return ['Sog‘lom', null];
  if (hp >= 70) return ['Yengil lat va charchoq', 'dori'];
  if (hp >= 40) return ['Holsizlik, suvsizlanish', 'tomchi'];
  return ['Og‘ir holat, kuzatuv kerak', 'yotish'];
}
const MUOLAJA = {
  dori: { n: 'Ukol va dori olish', min: 20 },
  tomchi: { n: 'Palatada tomchi dori olish', min: 120, yot: 'Tomchi dori quyilmoqda' },
  yotish: { n: 'Palatada yotib davolanish', min: 480, yot: 'Palatada yotib davolanyapsiz', rest: 1 },
};
// Shifoxona oynasidagi amallar. b.joy === 'shifokor': shifokor stoli oldida
export function davolash(b, g, add) {
  if (b.type !== 'shifoxona') return;
  const kind = tibKind(b),
    { state: s, say } = g,
    poor = (n) => (n > s.money ? 'Pul yetmaydi' : '');
  if (!kind) {
    // shifokor qabuli yo'q idoralar: bittadan kichik xizmat
    const [n, hp, narx, gap] = /SES/.test(b.name)
      ? ['Emlanish', 10, 30_000, 'Emlandingiz']
      : ['Jarohatga birinchi yordam', 15, 40_000, 'Jarohat bog‘landi'];
    add(`${n}\nsog‘liq +${hp}%`, som(narx), s.hp > 99 ? 'Sog‘ligingiz joyida' : poor(narx), () => {
      s.pay(narx);
      s.apply({ hp });
      say(gap, 1500);
    });
    return;
  }
  if (b.joy !== 'shifokor') {
    add(
      'Shifokor navbatiga yozilish',
      som(NARX.navbat),
      g.navbat === b.id
        ? 'Navbatingiz keldi, shifokorga kiring'
        : kind !== 'tish' && s.hp > 99
          ? 'Sog‘ligingiz joyida'
          : poor(NARX.navbat),
      () => {
        s.pay(NARX.navbat);
        g.navbat = b.id;
        say(`Navbatingiz keldi. ${kind === 'tish' ? 'Stomatolog' : 'Shifokor'} chap tomonda`, 2800);
      },
    );
    return;
  }
  const yoz = g.navbat === b.bosh ? '' : 'Avval qabulxonada navbatga yoziling',
    tugadi = () => (g.navbat = null);
  if (kind === 'tish') {
    add(
      'Tishni davolash',
      som(TISH.davo),
      yoz || (s.hp > 99 ? 'Tishlaringiz sog‘lom' : poor(TISH.davo)),
      () => {
        s.pay(TISH.davo);
        s.apply({ hp: 30 });
        s.vaqt(30);
        g.syncTime();
        tugadi();
        say('Og‘riq qoldi. Ikki soat hech narsa yemang', 2400);
      },
    );
    add(
      'Tishni oqartirish\nyo‘lovchilar choychaqani ko‘proq beradi',
      som(TISH.oq),
      yoz || poor(TISH.oq),
      () => {
        s.pay(TISH.oq);
        s.groom();
        s.vaqt(60);
        g.syncTime();
        tugadi();
        say('Tishlaringiz oppoq bo‘ldi', 2000);
      },
    );
    return;
  }
  const k = xulosa(s.hp)[1],
    m = MUOLAJA[k];
  if (m)
    add(m.n, som(NARX[k]), yoz || poor(NARX[k]), () => {
      s.pay(NARX[k]);
      const davo = () => {
        s.hp = 100;
        if (m.rest) s.apply({ energy: 70, food: 25, water: 35 });
        s.vaqt(m.min);
        g.syncTime();
      };
      tugadi();
      if (!m.yot) {
        davo();
        return say('Sog‘ayib ketdingiz', 1800);
      }
      g.yotqiz(m.yot, () => {
        davo();
        say('Sog‘ayib ketdingiz. Shifokor ruxsat berdi', 2600);
      });
    });
  add(
    'Faqat retsept yozdirish\nsog‘liq +25%',
    som(NARX.retsept),
    yoz || (s.hp > 99 ? 'Sog‘ligingiz joyida' : poor(NARX.retsept)),
    () => {
      s.pay(NARX.retsept);
      s.apply({ hp: 25 });
      tugadi();
      say('Dorilarni vaqtida iching', 1600);
    },
  );
}
// Shifokor oynasidagi qatorlar
export const holat = (b, s) =>
  b.joy === 'shifokor'
    ? [
        ['Sog‘lig‘ingiz', Math.round(s.hp) + '%'],
        ...(tibKind(b) === 'tish' ? [] : [['Xulosa', xulosa(s.hp)[0]]]),
      ]
    : [];

// ---------- xonalar ----------
// jihoz: [eni, balandligi, chuqurligi, uchburchak chegarasi, _nur qismi bormi]
export const JIHOZ = {
  qabul_stoli: [2.4, 1.12, 0.8, 900, 1],
  kutish_qator: [1.8, 0.82, 0.6, 500],
  navbat_apparati: [0.45, 1.4, 0.4, 350, 1],
  tablo: [1.2, 0.5, 0.08, 120, 1],
  suv_kuler: [0.34, 1.3, 0.34, 350],
  shifokor_stoli: [1.4, 1.15, 0.7, 700, 1],
  shifokor_kursi: [0.62, 1.05, 0.62, 500],
  kushetka: [0.7, 0.95, 1.9, 400],
  dori_shkafi: [0.9, 1.9, 0.42, 800],
  tarozi: [0.55, 1.5, 0.6, 350],
  koz_jadvali: [0.6, 0.85, 0.1, 250, 1],
  qol_yuvgich: [0.6, 1.45, 0.5, 450],
  palata_karavoti: [1, 1.1, 2.15, 1200],
  tumba: [0.45, 0.95, 0.42, 350],
  tomchilatgich: [0.55, 2, 0.55, 350],
  monitor_tibbiy: [0.5, 1.45, 0.5, 500, 1],
  parda: [2, 2.1, 0.12, 500],
  aravacha: [0.68, 0.95, 1.1, 1100],
  muolaja_stoli: [0.75, 1, 0.5, 600],
  stomatolog_kursi: [1.4, 2.1, 2, 2200, 1],
  rentgen_ekran: [0.8, 0.55, 0.08, 250, 1],
  muolaja_chirogi: [0.75, 1.85, 0.6, 500, 1],
  chaqaloq_karavoti: [0.5, 1, 0.8, 500],
  chiqindi_idishi: [0.34, 0.62, 0.34, 200],
};
export const TIB_SIZE = {
  klinika: { w: 7.4, b: 3.5, f: 5.4, h: 3.3 },
  tugruq: { w: 7.4, b: 3.5, f: 5.4, h: 3.3 },
  tish: { w: 6, b: 3.5, f: 5, h: 3.2 },
};
const P = Math.PI / 2,
  OQ = 0xf4f8f8, // xalat
  MATO = { klinika: 0x3f9fb5, tugruq: 0xe3a3b4, tish: 0x4fb0a5 };

// Jihozni qo'yadi va yo'lni to'sadi. y > 0: devorga osilgan, yo'lni to'smaydi
function qoy(k, n, x, z, ry = 0, { y = 0, col = null } = {}) {
  const [w, h, d] = JIHOZ[n],
    c = Math.abs(Math.cos(ry)),
    s = Math.abs(Math.sin(ry));
  if (!k.put(n, x, z, { ry, y, col })) k.box(w, h, d, x, y, z, col ?? 0xdfe6e8, ry);
  if (!y) k.block(w * c + d * s, w * s + d * c, x, z, h);
}
// Past to'siq: xonalarni ajratadi, kamera ustidan ko'radi
export function tosiq(k, x, z0, z1) {
  const l = z1 - z0,
    z = (z0 + z1) / 2;
  k.box(0.1, 1.15, l, x, 0, z, 0xf1f4f4);
  k.box(0.14, 0.05, l + 0.04, x, 1.15, z, 0xb98a58);
  k.box(0.12, 0.1, l + 0.02, x, 0, z, 0x6d7c82);
  k.block(0.14, l, x, z, 1.2);
}
function qabul(k, S, kind, z = -1.35) {
  k.people = [[-0.3, z - 0.75, 0, OQ, { xodim: 1 }]];
  qoy(k, 'qabul_stoli', 0, z, 0, { col: MATO[kind] });
  qoy(k, 'tablo', -1.35, -S.b, 0, { y: 1.75 });
  qoy(k, 'suv_kuler', 1.55, -S.b + 0.24);
  qoy(k, 'navbat_apparati', 1.75, 0.5);
  k.plant(-1.75, -S.b + 0.4, 1.3);
  // kutish joyi: eshikning ikki yonida, oyna oldida
  for (const x of [-4.7, -2.7, 2.7, ...(S.w > 7 ? [4.7] : [])]) qoy(k, 'kutish_qator', x, S.f - 0.4, Math.PI);
  for (const [x, c] of [
    [-3.3, 0x7a2f33],
    [-5.3, 0x3b5a44],
    [2.7, 0x5a6f95],
  ])
    k.people.push([x, S.f - 0.4, Math.PI, c, { otir: 1 }]);
  k.plant(S.w - 0.4, S.f - 0.45, 1.3);
}
function shifokor(k, S, x0) {
  const x = (x0 - S.w) / 2 - 0.1;
  tosiq(k, x0, -S.b, 0.7);
  qoy(k, 'shifokor_stoli', x, -1.5);
  qoy(k, 'shifokor_kursi', x, -2.2, 0, { col: 0x3c4a5a });
  k.people.push([x, -2.2, 0, OQ, { xodim: 1, otir: 1 }]);
  qoy(k, 'dori_shkafi', -S.w + 0.95, -S.b + 0.23);
  qoy(k, 'koz_jadvali', x + 0.75, -S.b, 0, { y: 1.35 });
  qoy(k, 'tarozi', x0 - 0.45, -S.b + 0.4);
  qoy(k, 'qol_yuvgich', -S.w + 0.27, -2, P);
  qoy(k, 'chiqindi_idishi', -S.w + 0.24, -1.45);
  qoy(k, 'kushetka', -S.w + 0.45, 0.15, 0, { col: 0x2f8f9f });
  k.chair(x + 1.15, -0.75, -2.5, 0x2c4a72, 'kutish');
  k.block(0.5, 0.5, x + 1.15, -0.75);
  k.spots = [{ x, z: -0.6, r: 1.15, joy: 'shifokor', n: 'Shifokor qabuli' }];
  k.signs = [['1-xona. Shifokor', x, 0.7]];
}
// Karavot va yonidagi jihozlar. Boshi orqa devorda
function karavot(k, S, x, col, yon = 1) {
  qoy(k, 'palata_karavoti', x, -S.b + 1.11, 0, { col });
  qoy(k, 'tumba', x + yon * 0.78, -S.b + 0.24);
}

export const TIB = {
  klinika(k, S, kind = 'klinika') {
    qabul(k, S, kind);
    shifokor(k, S, -2.5);
    const x0 = 2.5,
      bosh = kind === 'klinika';
    tosiq(k, x0, -S.b, 0.7);
    k.signs.push([bosh ? '2-xona. Palata' : '2-xona. Chaqaloqlar', (x0 + S.w) / 2, 0.7]);
    karavot(k, S, 3.75, MATO[kind]);
    qoy(k, 'monitor_tibbiy', 2.87, -S.b + 0.35);
    qoy(k, 'parda', 5, -S.b + 1.15, P, { col: MATO[kind] });
    k.yotoq = [3.75, -0.85];
    if (bosh) {
      karavot(k, S, 6.15, MATO[kind]);
      qoy(k, 'tomchilatgich', 5.35, -S.b + 0.35);
      qoy(k, 'aravacha', 6.7, 0.1, -P - 0.5);
      qoy(k, 'muolaja_stoli', 5.1, 0.05);
      qoy(k, 'rentgen_ekran', 6.15, -S.b, 0, { y: 1.5 });
      k.people.push([4.95, -0.65, Math.PI, 0x8fd0d4, { xodim: 1 }]);
    } else {
      for (const [x, z] of [
        [5.6, -S.b + 0.45],
        [6.35, -S.b + 0.45],
        [7.1, -S.b + 0.45],
        [5.95, -1.7],
        [6.8, -1.7],
      ])
        qoy(k, 'chaqaloq_karavoti', x, z);
      qoy(k, 'muolaja_chirogi', 5.2, 0.2, P);
      qoy(k, 'tomchilatgich', 3, -1.6);
      qoy(k, 'muolaja_stoli', S.w - 0.3, 0.1, -P);
      k.people.push([6.35, -0.75, Math.PI, 0xf3c6d0, { xodim: 1 }]);
    }
  },
  tugruq: (k, S) => TIB.klinika(k, S, 'tugruq'),
  tish(k, S) {
    qabul(k, S, 'tish');
    k.signs = [];
    for (const s of [-1, 1]) {
      const x = s * 4.2;
      tosiq(k, s * 2.4, -S.b, 0.7);
      qoy(k, 'stomatolog_kursi', x, -1.1, 0, { col: MATO.tish });
      k.people.push([x + 0.25, -2.55, 0, s < 0 ? OQ : 0x8fd0d4, { xodim: 1 }]);
      qoy(k, 'rentgen_ekran', x + s * 0.5, -S.b, 0, { y: 1.5 });
      qoy(k, 'qol_yuvgich', s * (S.w - 0.27), -2.7, -s * P);
      qoy(k, 'muolaja_stoli', s * (S.w - 0.28), -0.6, -s * P);
      qoy(k, 'chiqindi_idishi', s * (S.w - 0.24), 0.2);
      qoy(k, 'dori_shkafi', s * 2.95, -S.b + 0.23);
      k.signs.push([s < 0 ? '1-xona. Stomatolog' : '2-xona. Stomatolog', x, 0.7]);
    }
    k.spots = [{ x: -4.2, z: 0.45, r: 1.2, joy: 'shifokor', n: 'Stomatolog qabuli' }];
  },
};
