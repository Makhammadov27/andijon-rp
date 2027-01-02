// Yoqilg'i va zaryadlash shoxobchalari: kolonkalar joyi, quyish, xizmatlar va do'kon xonasi.
// Kolonka, shlang va xodimning harakati: src/shoxobcha-view.js. Modellari: yoqilgi.glb
import { CAR, TOK, som } from './game/config.js';
import { jihozQosh, qoy } from './idora.js';

export const shoxKind = (b) => ({ yoqilgi: 'azs', zaryadlash: 'tok' })[b?.type] || null;

// ---------- joylar ----------
// blender/bino.py dagi yoqilgi() bilan bir xil: s eshikdan o'ngga, o tashqariga. Do'kon peshtaxtasi o = -4.2
const ESHIK = 4.1, // eshikdan shoxobcha markazigacha
  KOLONKA = [-4.7, -2.5, 2.5, 4.7],
  ORTDA = 3.05, // zaryad ustuni mashina joyining orqasida
  YONDA = 1.25; // va chizig'i ustida: haydovchining ko'rinishini to'smaydi
export const joy = (b, s, o) => {
  const [x, z] = b.entrance.p,
    n = [Math.sin(b.entrance.h), Math.cos(b.entrance.h)];
  return [x + n[1] * s + n[0] * (o + ESHIK), z - n[0] * s + n[1] * (o + ESHIK)];
};
// kolonka yoki zaryad ustunlari: { x, z, h: old tomoni, b }
export function ustunlar(b) {
  const k = shoxKind(b);
  if (k === 'azs')
    return KOLONKA.map((s) => {
      const [x, z] = joy(b, s, 1.5);
      return { x, z, h: b.entrance.h, b };
    });
  if (k === 'tok')
    return b.parking.slice(0, 2).map(({ p, h }) => ({
      x: p[0] - Math.sin(h) * ORTDA + Math.cos(h) * YONDA,
      z: p[1] - Math.cos(h) * ORTDA - Math.sin(h) * YONDA,
      h,
      b,
    }));
  return [];
}
// ko'chadagi boshqa jihozlar: [nomi, x, z, burilishi, balandligi, to'siqmi]
export function jihozlar(b) {
  if (shoxKind(b) !== 'azs') return [];
  const h = b.entrance.h,
    q = (n, s, o, y, tos) => [n, ...joy(b, s, o), h, y, tos];
  return [q('shina_pompasi', 6.6, -3.5, 0, 1), q('ot_ochirgich', -5.6, -3.9, 0, 1)];
}
// bak qopqog'i yoki zaryad uyasi: ustun tomondagi yonboshda. { x, z, nx, nz: tashqariga }
export function bak(v, u) {
  const dx = u.x - v.x,
    dz = u.z - v.z,
    s = Math.sin(v.h),
    c = Math.cos(v.h),
    { W, front, rear } = v.spec,
    L = dx * c - dz * s < 0 ? -1 : 1,
    f = shoxKind(u.b) === 'tok' && dx * s + dz * c > 0 ? front * 0.55 : -rear * 0.62;
  return { x: v.x + s * f + c * L * (W / 2), z: v.z + c * f - s * L * (W / 2), nx: c * L, nz: -s * L };
}
// ustun mashinaning old yoki orqasida bo'lsa, xodim va shlang shu burchakni aylanib o'tadi
export function burchak(v, u) {
  const dx = u.x - v.x,
    dz = u.z - v.z,
    s = Math.sin(v.h),
    c = Math.cos(v.h),
    { W, front, rear } = v.spec,
    e = dx * c - dz * s,
    f = dx * s + dz * c;
  if (Math.abs(e) > W / 2 + 0.42 || (f < front && f > -rear)) return null;
  const a = (e < 0 ? -1 : 1) * (W / 2 + 0.42),
    o = f > 0 ? front : -rear;
  return [v.x + s * o + c * a, v.z + c * o - s * a];
}
// xodim yo'li: kutish joyi, ustun oldi (shu yerda shlangni oladi), mashina yonboshi
export function yol(u, v) {
  const { b } = u,
    h = u.h,
    s = Math.sin(h),
    c = Math.cos(h),
    // ustunga nisbatan: a o'ngga, o oldinga
    at = (a, o) => [u.x + c * a + s * o, u.z - s * a + c * o],
    ber = (x, z) => [(x - u.x) * c - (z - u.z) * s, (x - u.x) * s + (z - u.z) * c],
    q = v && bak(v, u),
    aylanma = v && burchak(v, u),
    oxir = q && [...(aylanma ? [aylanma] : []), [q.x + q.nx * 0.42, q.z + q.nz * 0.42]];
  if (shoxKind(b) === 'tok') {
    const yon = v && ber(q.x, q.z)[0] > 0 ? -1 : 1;
    return [at(yon * 0.95, -0.1), at(yon * 0.75, 0.45), ...(oxir || [])];
  }
  const uy = joy(b, 0, 1.5);
  if (!v) return [uy];
  const a = ber(...uy)[0],
    y = ber(v.x, v.z)[1] < 0 ? -1.15 : 1.15; // orolcha bilan mashina orasidagi yo'lak
  return [uy, at(a, y), at(0, y), ...oxir];
}
// mashina qayerda to'xtaydi: har ustun oldi
export const toxtash = (b) =>
  shoxKind(b) === 'azs' ? [-3.6, 3.6].map((s) => joy(b, s, 3.9)) : b.parking.slice(0, 2).map((q) => q.p);
// kuzovdan ustungacha, m. v: { x, z, h, spec }
export function oraliq(v, u) {
  const dx = u.x - v.x,
    dz = u.z - v.z,
    s = Math.sin(v.h),
    c = Math.cos(v.h),
    f = dx * s + dz * c,
    e = Math.abs(dx * c - dz * s) - v.spec.W / 2;
  return Math.hypot(Math.max(0, e), Math.max(0, f - v.spec.front, -v.spec.rear - f));
}
export const YETADI = 2.9; // shlang uzunligi
export const eshik = (v, L) => {
  let best = null,
    d = YETADI;
  for (const u of L) {
    const q = Math.abs(u.x - v.x) + Math.abs(u.z - v.z) < 12 ? oraliq(v, u) : 99;
    if (q < d) {
      d = q;
      best = u;
    }
  }
  return best;
};

// ---------- quyish ----------
// Pul quyilgan sari yechiladi: istagan payt to'xtatsa, faqat quyilganiga to'laydi
const OLCHOV = {
  azs: { ula: 3.2, uz: 2.8, tez: 4.5, n: 'l' },
  tok: { ula: 2.4, uz: 2, tez: 2.6, n: 'kVt·soat' },
};
export class Quyish {
  // s: GameState, u: ustun, n: qancha (berilmasa to'lguncha)
  constructor(s, u, n = 1e9) {
    this.tur = shoxKind(u.b);
    Object.assign(this, { s, u, car: s.car, t: 0, q: 0, tolov: 0, faza: 'ula' });
    this.n = Math.min(n, this.joy());
    this.o = OLCHOV[this.tur];
    this.tezlik = Math.max(this.o.tez, this.n / 9); // eng katta bak ham 9 soniyada to'ladi
    this.narx = this.tur === 'tok' ? TOK.price : CAR.fuelPrice;
  }
  // bakda yoki batareyada qancha joy bor
  joy() {
    const { s } = this;
    return this.tur === 'tok' ? s.chargeLeft() : s.electric ? 0 : s.tank - s.fuel;
  }
  // mashina qimirlamay turadigan payt
  get band() {
    return this.faza === 'ula' || this.faza === 'oqim';
  }
  get yozuv() {
    return `${this.q.toFixed(1).replace('.', ',')} ${this.o.n}`;
  }
  // xodim yo'lning qayerida: 0 kutish joyi, 1 shlang mashinada
  get k() {
    const { faza: f, t, o } = this;
    return f === 'ula'
      ? Math.min(1, t / o.ula)
      : f === 'oqim'
        ? 1
        : f === 'uz'
          ? this.k0 * Math.max(0, 1 - t / o.uz)
          : 0;
  }
  get summa() {
    return Math.round((this.q * this.narx) / 100) * 100;
  }
  toxtat() {
    if (!this.band) return;
    this.k0 = this.k;
    this.xabar = true;
    // oxirgi litrning quyilmay qolgan qismi kartaga qaytadi
    this.s.card += this.tolov * this.narx - this.summa;
    this.faza = 'uz';
    this.t = 0;
    if (this.q > 0) this.s.count('fuel');
  }
  boldi() {
    this.toxtat();
    this.xabar = false;
    return 'boldi';
  }
  // joyida: mashina o'sha ustun yonida turibdi. Qaytaradi: 'ulandi', 'boldi', 'tugadi' yoki null
  step(dt, joyida = true) {
    const { s } = this;
    this.t += dt;
    if (this.xabar) {
      this.xabar = false; // o'yinchi o'zi to'xtatgan
      return 'boldi';
    }
    if (this.band && (!joyida || s.car !== this.car)) {
      return this.boldi();
    }
    if (this.faza === 'ula') {
      if (this.t < this.o.ula) return null;
      this.faza = 'oqim';
      this.t = 0;
      return 'ulandi';
    }
    if (this.faza === 'oqim') {
      const q = Math.min(this.n, this.q + this.tezlik * dt);
      // har boshlangan litr uchun to'lanadi
      while (this.tolov < Math.ceil(q - 1e-6)) {
        if (!s.pay(this.narx)) {
          return this.boldi();
        }
        this.tolov++;
      }
      const d = q - this.q;
      if (this.tur === 'tok' && !s.electric) s.cars[s.car].bat = s.bat + d;
      else s.fuel = Math.min(s.tank, s.fuel + d);
      this.q = q;
      if (q < this.n) return null;
      // kasr xatosi qolmasin: to'la bak rostdan to'la
      if (this.joy() < 1e-6) {
        if (this.tur === 'tok' && !s.electric) s.cars[s.car].bat = s.batMax;
        else s.fuel = s.tank;
      }
      return this.boldi();
    }
    if (this.faza === 'uz' && this.t >= this.o.uz) {
      this.faza = 'tamom';
      return 'tugadi';
    }
    return null;
  }
}

// ---------- xizmatlar ----------
const MOY = { p: 65_000, cond: 8 };
// true: shu joyda boshqa amal ko'rsatilmaydi
export function quyishlar(b, g, add) {
  const kind = shoxKind(b);
  if (!kind) return false;
  const { state: s, say } = g,
    bosh = b.bosh || b.id,
    poor = (n) => (n > s.money ? 'Pul yetmaydi' : ''),
    // brauzersiz sinovda kolonka yo'q: darrov quyiladi
    u = g.kolonka ? g.kolonka(bosh) : null,
    yoq = g.kolonka
      ? g.quyish?.band
        ? 'Hozir quyilyapti'
        : g.quyish
          ? 'Xodim shlangni joyiga qo‘yyapti'
          : u
            ? ''
            : kind === 'tok'
              ? 'Mashinani zaryad ustuniga qo‘ying'
              : 'Mashinani kolonkaga qo‘ying'
      : g.carNear(b)
        ? ''
        : 'Mashinani yaqinroq qo‘ying';
  if (kind === 'azs')
    for (const l of [10, s.tank]) {
      const c = s.fuelCost(l);
      add(
        l === 10 ? 'Benzin 10 l' : 'Bakni to‘ldirish',
        som(c),
        s.electric ? 'Mashinangiz tokda yuradi' : c ? yoq || poor(c) : 'Bak to‘la',
        () => (g.kolonka ? g.quy(u, l) : s.refuel(l) && say('Yoqilg‘i quyildi', 1400)),
      );
    }
  else
    for (const k of [10, 1e9]) {
      const c = s.chargeCost(k);
      add(
        k === 10 ? 'Zaryad 10 kVt·soat' : 'To‘liq zaryadlash',
        som(c),
        !s.plug ? 'Bu mashina tokda yurmaydi' : c ? yoq || poor(c) : 'Batareya to‘la',
        () => (g.kolonka ? g.quy(u, k) : s.charge(k) && say('Mashina zaryadlandi', 1400)),
      );
    }
  if (b.joy === 'kolonka') {
    const k = 'dam-' + bosh;
    if (kind === 'azs')
      add(
        'Shinalarga dam berish',
        'bepul',
        s.seen[k] === s.today ? 'Bugun tekshirilgan' : s.cond > 97 ? 'Shinalar joyida' : '',
        () => {
          s.seen[k] = s.today;
          s.apply({ cond: 3 });
          say('Shinalar bosimi to‘g‘rilandi', 1600);
        },
      );
    if (g.rulda?.()) add('Mashinadan tushish', '', '', () => g.tush());
    return true;
  }
  if (kind === 'azs')
    add(
      'Motor moyini yangilash',
      som(MOY.p),
      s.electric
        ? 'Mashinangizda motor moyi yo‘q'
        : s.seen.moy === s.today
          ? 'Bugun yangilangan'
          : s.cond > 97
            ? 'Motor soz'
            : g.carNear(b)
              ? poor(MOY.p)
              : 'Mashinani yaqinroq qo‘ying',
      () => {
        s.pay(MOY.p);
        s.seen.moy = s.today;
        s.apply({ cond: MOY.cond });
        say('Moy yangilandi, motor yengil ishlayapti', 1800);
      },
    );
  return false;
}

// ---------- xona ----------
// jihoz: [eni, balandligi, chuqurligi, uchburchak chegarasi]
export const SHOX_JIHOZ = {
  moy_javoni: [1.2, 1.8, 0.45, 800],
  hotdog_grili: [0.7, 0.4, 0.45, 500],
  qahva_tumba: [1.6, 0.9, 0.6, 500],
  jurnal_stendi: [0.6, 1.5, 0.4, 450],
};
// ko'chadagilari: qo'yilishi src/shoxobcha-view.js da
export const SHOX_KOCHA = {
  kolonka: [1, 1.85, 0.8, 900],
  tok_ustuni: [0.6, 1.7, 0.4, 600],
  pistolet: [0.08, 0.24, 0.3, 300],
  tok_vilkasi: [0.1, 0.16, 0.26, 250],
  shina_pompasi: [0.5, 1.4, 0.4, 400],
  ot_ochirgich: [0.5, 1.1, 0.3, 400],
};
export const SHOX_SIZE = {
  azs: { w: 5, b: 3.6, f: 5.2, h: 3.3 },
  tok: { w: 5, b: 3.6, f: 5.2, h: 3.3 },
};
const P = Math.PI / 2,
  OQ = 0xf1efe9,
  QORA = 0x23272b,
  TEMIR = 0x8b949b,
  YOG = 0x8a5a34;
jihozQosh(SHOX_JIHOZ, {
  moy_javoni(q, c) {
    q(1.2, 1.8, 0.03, 0, 0, -0.21, 0x3b4046);
    for (const s of [-1, 1]) q(0.04, 1.8, 0.45, s * 0.58, 0, 0, QORA);
    for (let r = 0; r < 4; r++) {
      q(1.14, 0.03, 0.42, 0, 0.1 + r * 0.42, 0, TEMIR);
      for (let i = 0; i < 7; i++)
        r % 2
          ? c(0.055, 0.24, -0.46 + i * 0.153, 0.13 + r * 0.42, 0.04, [0xd9a93c, 0xb3202a, 0x1b4f9a][i % 3], 8)
          : q(0.12, 0.27, 0.2, -0.46 + i * 0.153, 0.13 + r * 0.42, 0.04, [0x1f8a4c, QORA, 0xe06a12][i % 3]);
    }
  },
  hotdog_grili(q, c) {
    q(0.7, 0.14, 0.45, 0, 0, 0, TEMIR);
    for (let i = 0; i < 5; i++) q(0.6, 0.04, 0.045, 0, 0.16, -0.14 + i * 0.07, i % 2 ? 0xa8482a : 0xc4602f);
    for (const s of [-1, 1]) q(0.02, 0.24, 0.4, s * 0.33, 0.14, 0, 0xcfe0e6);
    q(0.7, 0.03, 0.45, 0, 0.37, 0, 0xb3202a);
    void c;
  },
  qahva_tumba(q, c) {
    q(1.6, 0.84, 0.56, 0, 0, 0, YOG);
    q(1.6, 0.05, 0.6, 0, 0.84, 0, OQ);
    for (const x of [-0.4, 0.4]) q(0.74, 0.62, 0.02, x, 0.12, 0.285, 0x6b4327);
    for (let i = 0; i < 3; i++) c(0.045, 0.01, 0.45 + i * 0.13, 0.89, 0.12, 0xffffff, 10);
  },
  jurnal_stendi(q) {
    q(0.6, 1.5, 0.04, 0, 0, -0.16, QORA);
    for (let r = 0; r < 4; r++) {
      q(0.58, 0.04, 0.3 - r * 0.05, 0, 0.18 + r * 0.33, 0, TEMIR);
      for (let i = 0; i < 3; i++)
        q(
          0.16,
          0.25,
          0.02,
          -0.19 + i * 0.19,
          0.22 + r * 0.33,
          0,
          [0xd23b32, 0x1b6f8f, 0xf0b429, 0x3a9d5d][(i + r) % 4],
        );
    }
  },
});
function dokon(k, S, b, rang) {
  k.counter(3, -1.35, rang);
  k.till(0.9, -1.35);
  k.people = [[0.2, -2.1, 0, rang, { xodim: 1 }]];
  qoy(k, 'hotdog_grili', -1, -1.35, 0, { y: 1.04 });
  // orqa devor: sovutkich va javonlar
  for (const x of [-4.4, -3.6]) {
    if (!k.put('muzlatgich', x, -S.b + 0.36)) k.box(0.75, 2, 0.65, x, 0, -S.b + 0.36, 0x2b4a6a);
    k.block(0.75, 0.65, x, -S.b + 0.36, 2);
  }
  k.shelf(-0.9, -S.b + 0.26, 3.6, 0, [0xd23b32, 0xf0b429, 0x3a9d5d, 0xf4f1e8], 5, 2.3);
  // qahva burchagi
  qoy(k, 'qahva_tumba', S.w - 0.34, -1.3, -P);
  if (!k.put('qahva_mashina', S.w - 0.36, -1.5, { y: 0.9, ry: -P }))
    k.box(0.42, 0.46, 0.6, S.w - 0.36, 0.9, -1.5, TEMIR);
  for (const [x, z] of [
    [3.5, 1],
    [3.5, 3],
  ]) {
    if (!k.put('stol_kafe', x, z)) {
      k.cyl(0.44, 0.04, x, 0.72, z, 0xa87646, 20);
      k.cyl(0.04, 0.72, x, 0, z, QORA, 8);
    }
    k.block(0.7, 0.7, x, z);
    k.chair(x - 0.68, z, P, 0x3b4046);
    k.chair(x + 0.68, z, -P, 0x3b4046);
  }
  k.people.push([3.5 + 0.68, 3, -P, 0x3b5a44, { otir: 1 }]);
  qoy(k, 'jurnal_stendi', 1.9, S.f - 0.3, Math.PI);
  for (const s of [-1, 1]) k.plant(s * (S.w - 0.4), S.f - 0.45, 1.2);
}
export const SHOXOBCHA = {
  azs(k, S, b) {
    dokon(k, S, b, 0xb3202a);
    for (const z of [-1.2, 0.2]) qoy(k, 'moy_javoni', -S.w + 0.25, z, P);
    // yo'lga kerakli mollar
    k.shelf(-2.6, 2.6, 1.8, P, [0xd23b32, 0xf0b429, 0x3a9d5d], 9, 1.4);
    k.shelf(-3.1, 2.6, 1.8, -P, [0x1b4f9a, 0xf4f1e8, 0xe06a12], 13, 1.4, ['ehtiyot', 'ehtiyot', 'ichimlik']);
  },
  tok(k, S, b) {
    dokon(k, S, b, 0x1f8a4c);
    // kutish joyi
    const x = -S.w + 0.5;
    for (const z of [0.6, 3]) {
      if (!k.put('divan', x, z, { ry: P, col: 0x3a6a58 })) k.box(0.85, 0.45, 1.9, x, 0, z, 0x3a6a58);
      k.block(0.85, 1.9, x, z, 0.85);
    }
    k.people.push([x, 3.3, P, 0x24507f, { otir: 1, y: -0.02 }]);
    if (!k.put('xontaxta', x + 1.5, 1.8, { ry: P })) k.box(0.75, 0.4, 1.1, x + 1.5, 0, 1.8, YOG);
    k.block(0.75, 1.1, x + 1.5, 1.8, 0.52);
  },
};
