// O'yin balansi: narxlar, tezliklar va mahsulotlar. Muvozanatni shu yerdan sozlang.
export const ME = 'Siz';
export const DAY = 1440; // o'yin sutkasi, soniya: 1 soniya = 1 daqiqa

export const START = {
  cash: 500_000,
  card: 0,
  food: 80,
  water: 80,
  energy: 90,
  hp: 100,
};

// 100 dan 0 gacha necha soniyada tushadi
export const NEED = { food: 2600, water: 2000, energy: 3800 };
export const CAR = { lPerKm: 1.4, fuelPrice: 12_000, repair: 9_000, wash: 40_000, reach: 28 };

// Garaj: narx, bak (l), yoqilg'i sarfi, taksi va yuk haqiga ko'paytma (taxi: 0 bo'lsa Yandex qabul qilmaydi). Fizikasi src/cars.js da.
export const FIRST_CAR = 'nexia2';
export const GARAGE = {
  nexia2: { price: 16e6, tank: 40, use: 1, taxi: 1, cargo: 1 },
  asaka: { price: 20e6, tank: 42, use: 1, taxi: 1.05, cargo: 1.05 },
  matiz: { price: 22e6, tank: 35, use: 0.7, taxi: 1, cargo: 0.85 },
  damas: { price: 24e6, tank: 36, use: 0.9, taxi: 0, cargo: 1.5 },
  labo: { price: 28e6, tank: 36, use: 0.9, taxi: 1, cargo: 1.7 },
  spark: { price: 34e6, tank: 35, use: 0.75, taxi: 1.1, cargo: 0.9 },
  nexia3: { price: 48e6, tank: 45, use: 0.95, taxi: 1.15, cargo: 1.1 },
  lacetti: { price: 55e6, tank: 52, use: 1, taxi: 1.2, cargo: 1.1 },
  cobalt: { price: 62e6, tank: 47, use: 0.9, taxi: 1.25, cargo: 1.15 },
  gentra: { price: 68e6, tank: 52, use: 0.95, taxi: 1.25, cargo: 1.1 },
  onix: { price: 80e6, tank: 44, use: 0.85, taxi: 1.3, cargo: 1.05 },
  k3: { price: 110e6, tank: 45, use: 0.85, taxi: 1.35, cargo: 1.1 },
  tracker: { price: 125e6, tank: 44, use: 0.95, taxi: 1.4, cargo: 1.25 },
  chazor: { price: 160e6, tank: 48, use: 0.55, taxi: 1.55, cargo: 1.1 },
  malibu: { price: 170e6, tank: 60, use: 1.3, taxi: 1.55, cargo: 1.1 },
  songplus: { price: 175e6, tank: 60, use: 0.45, taxi: 1.6, cargo: 1.3 },
  captiva: { price: 185e6, tank: 52, use: 1.25, taxi: 1.5, cargo: 1.4 },
  seal6: { price: 195e6, tank: 55, use: 0.6, taxi: 1.6, cargo: 1.3 },
  k5: { price: 210e6, tank: 60, use: 1.2, taxi: 1.65, cargo: 1.15 },
};
export const CAR_SELL = 0.6;
// Yo'lda yordam: tez yordam bepul, sog'liqni shu darajagacha tiklaydi. Evakuator avtoservisgacha olib boradi
export const SOS = { heal: 80, tow: 120_000, fuel: 150_000 };

// Tokdan zaryadlanadigan mashinalar. gibrid: avval batareyada (kwh), tugasa benzinda yuradi.
// gibrid emasi faqat tokda yuradi, GARAGE dagi tank uning batareyasi (kVt·soat)
export const PLUG = {
  chazor: { gibrid: true, kwh: 18 },
  seal6: { gibrid: true, kwh: 19 },
  songplus: {},
};
export const TOK = { perKm: 2.2, price: 2_500 };

export const JOB = {
  taxi: { base: 120_000, perM: 260, xp: 30 },
  courier: { base: 90_000, perM: 240, xp: 18 },
  cargo: { base: 220_000, perM: 340, xp: 40 },
  post: { base: 110_000, perM: 210, xp: 24 },
  station: 1.35, // vokzaldan olingan yo'lovchi haqi
  tip: 0.35,
  levelBonus: 0.04,
  maxBonus: 0.4,
};

export const BIZ = {
  rate: 0.05, // kunlik tushum, narxga nisbatan
  soft: 200e6, // bundan qimmat bizneslarda foiz asta kamayadi
  tillDays: 1, // kassa necha kunlik tushumni sig'diradi
  stockDays: 1.5, // to'la ombor necha kunga yetadi
  stockCost: 0.25, // mahsulot tannarxi, tushumga nisbatan
  down: 0.1, // kreditda boshlang'ich to'lov
  markup: 1.1,
  daily: 0.02, // kreditning kunlik to'lovi, narxga nisbatan
  missed: 3, // shuncha marta to'lanmasa bank qaytarib oladi
  upgrade: 0.25, // keyingi daraja narxi
  perLevel: 0.35,
  maxLevel: 3,
  sell: 0.7,
};

export const LAW = {
  speed: 70,
  radar: 150_000,
  red: 250_000,
  person: 400_000,
  lane: 200_000, // qarama-qarshi yo'lak
  oneway: 250_000, // bir tomonlama ko'chada teskari
  path: 120_000, // piyodalar yo'lagi
  crash: [0, 100_000, 250_000, 500_000], // avariyada aybdor bo'lsa: yengil, o'rta, og'ir
  over: 20, // patrul shuncha km/soat oshganini kechirmaydi
  debt: 300_000,
  block: 1_000_000,
  discount: 0.1, // kassada to'lansa
};
export const DEATH = { share: 0.1, max: 2_000_000 };

// eat: darhol yeyiladi, bag: sumkaga tushadi
export const ITEMS = {
  non: { n: 'Andijon noni', p: 6_000, food: 22 },
  suv: { n: 'Suv 0,5 l', p: 4_000, water: 35 },
  meva: { n: 'Meva', p: 18_000, food: 14, water: 12 },
  tarvuz: { n: 'Tarvuz', p: 25_000, food: 20, water: 45 },
  patir: { n: 'Patir non', p: 12_000, food: 36 },
  aptechka: { n: 'Aptechka', p: 65_000, hp: 45 },
  vitamin: { n: 'Vitamin', p: 30_000, energy: 15, hp: 5 },
  ehtiyot: { n: 'Ta’mir to‘plami', p: 250_000, cond: 30 },
  gul: { n: 'Guldasta', p: 60_000, gift: 150_000 }, // taksi yo'lovchisiga beriladi: choychaqa
};
export const BAG_MAX = 10;
const MARKET = { bag: ['non', 'suv', 'meva'] };
// shoxobcha do'konidagi yegulik (src/shoxobcha.js)
const YOLDA = [
  { n: 'Issiq qahva', p: 12_000, water: 10, energy: 14 },
  { n: 'Hot-dog', p: 18_000, food: 32 },
  { n: 'Somsa', p: 9_000, food: 25 },
];
export const SHOP = {
  dokon: MARKET,
  supermarket: MARKET,
  bozor: MARKET,
  'savdo-markazi': MARKET,
  // ko'cha savdosi (src/rasta.js)
  tarvuz: {
    eat: [
      { n: 'Bir tilim tarvuz', p: 5_000, food: 5, water: 18 },
      { n: 'Bir tilim qovun', p: 6_000, food: 9, water: 14 },
    ],
    bag: ['tarvuz', 'meva'],
  },
  non: { eat: [{ n: 'Issiq non va choy', p: 8_000, food: 20, water: 15 }], bag: ['non', 'patir'] },
  dokoncha: {
    eat: [
      { n: 'Muzqaymoq', p: 7_000, food: 8, water: 6 },
      { n: 'Muzdek choy', p: 8_000, water: 28 },
    ],
    bag: ['suv'],
  },
  dorixona: { bag: ['aptechka', 'vitamin'] },
  'ehtiyot-qismlar': { bag: ['ehtiyot'] },
  yoqilgi: { eat: YOLDA, bag: ['suv', 'ehtiyot'] },
  zaryadlash: { eat: YOLDA, bag: ['suv'] },
  kafe: {
    eat: [
      { n: 'Ko‘k choy', p: 5_000, water: 30, energy: 3 },
      { n: 'Somsa', p: 9_000, food: 25 },
      { n: 'Lag‘mon', p: 32_000, food: 55, water: 10 },
    ],
  },
  restoran: {
    eat: [
      { n: 'Choynak choy', p: 8_000, water: 45, energy: 4 },
      { n: 'Andijon oshi', p: 40_000, food: 80, energy: 5 },
      { n: 'Shashlik', p: 36_000, food: 50 },
    ],
  },
  fastfud: {
    eat: [
      { n: 'Lavash', p: 30_000, food: 55 },
      { n: 'Kola', p: 9_000, water: 25, energy: 6 },
    ],
  },
  mehmonxona: { sleep: 120_000 },
  'turar-joy': { sleep: 80_000 },
  avtomoyka: { wash: true },
  avtosalon: { cars: true },
  avtoservis: { repair: true },
  bank: { bank: true },
  kiyim: { wear: true },
  talim: { study: 200_000 },
  park: { rest: true },
  ibodatxona: { rest: true },
};
export const CARGO_FROM = ['supermarket', 'bozor', 'savdo-markazi', 'mebel'];
export const CARGO_TO = ['dokon', 'supermarket', 'kafe', 'restoran', 'fastfud', 'mehmonxona', 'elektronika'];
export const SHIRTS = [0xeef0ee, 0x2b4a7a, 0x7a1f2b, 0x2f5a3c, 0x26262a, 0xc9a24a, 0x6f8fa8];

export const WEAR = {
  shirt: {
    n: 'Ko‘ylak',
    p: 180_000,
    c: ['oq', 'ko‘k', 'to‘q qizil', 'yashil', 'qora', 'tilla rang', 'havorang'].map((n, i) => [n, SHIRTS[i]]),
  },
  pants: {
    n: 'Shim',
    p: 220_000,
    c: [
      ['qora', null],
      ['jinsi', 0x2f4668],
      ['jigarrang', 0x5a4030],
      ['kulrang', 0x6b7075],
      ['och jigarrang', 0xa89272],
    ],
  },
  cap: {
    n: 'Do‘ppi',
    p: 90_000,
    c: [
      ['oq gulli', 0xe8e8e0],
      ['yashil', 0x1f6a45],
      ['to‘q qizil', 0x7a1826],
      ['ko‘k', 0x1f3f86],
      ['yechib qo‘yish', undefined],
    ],
  },
  jacket: {
    n: 'Kurtka',
    p: 450_000,
    c: [
      ['yechib qo‘yish', undefined],
      ['qora', 0x1c1d20],
      ['ko‘k', 0x23406e],
      ['zaytun', 0x4c5236],
      ['qizil', 0x8c1f24],
    ],
  },
};
// elektronika do'konidagi narsalar
export const GEAR = {
  tel: { n: 'Yangi telefon', d: 'buyurtma tez keladi, taksi haqi +6%', p: 2_500_000, pay: 1.06 },
  nav: { n: 'Radar ogohlantiruvchi', d: 'chorrahadan oldin tezlikni aytadi', p: 1_200_000 },
};
export const GEMS = {
  uzuk: { n: 'Uzuk', p: 3e6 },
  zirak: { n: 'Zirak', p: 7e6 },
  marjon: { n: 'Marjon', p: 15e6 },
};
export const GEM = { swing: 0.16, fee: 0.05, pawn: 0.85 }; // narx tebranishi, zargar ulushi, lombard
export const VISIT = {
  yodgorlik: { n: 'Tarixi bilan tanishish', p: 0, xp: 35, t: 'Andijon tarixi boy' },
};
export const NEAT = {
  days: 2, // ozodalik necha kun turadi
  tip: 1.4,
  clean: 40_000,
  fix: 130_000,
  cuts: {
    hair: { n: 'Kalta soch', p: 60_000 },
    wave: { n: 'Uzunroq soch', p: 60_000 },
    beard: { n: 'Soqol qo‘yish', p: 45_000 },
    shave: { n: 'Soqol oldirish', p: 40_000 },
  },
};
export const DOC = { n: 'Tadbirkor guvohnomasi', p: 3_000_000, gain: 0.05 };
export const HOME = { rent: 150_000, price: 90e6, sell: 0.8, room: 40 };
// Faqat o'zingiz sotib olgan mashinaga
export const TUNE = [
  { n: 'Salon jihozi', d: 'ish haqi +8%', p: 0.05, pay: 1.08 },
  { n: 'Dvigatel', d: 'tortishi kuchliroq', p: 0.08, gas: 1.15 },
  { n: 'Tejamkor gaz uskunasi', d: 'yoqilg‘i sarfi −35%', p: 0.07, use: 0.65 },
];
export const CARE = { p: 0.012, days: 6, hit: 0.4, repair: 0.35 }; // sug'urta

export const som = (n) => Math.round(n).toLocaleString('ru-RU').replace(/\s/g, ' ') + ' so‘m';
export const short = (n) =>
  Math.abs(n) >= 1e9
    ? (n / 1e9).toFixed(1).replace('.0', '').replace('.', ',') + ' mlrd'
    : Math.abs(n) >= 1e6
      ? (n / 1e6).toFixed(1).replace('.0', '').replace('.', ',') + ' mln'
      : Math.abs(n) >= 1e3
        ? Math.round(n / 1e3) + ' ming'
        : String(Math.round(n));
