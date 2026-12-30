// Topshiriqlar: ketma-ket asosiylar va har kungi uchta kichik topshiriq. Faqat mantiq.
import { GARAGE } from './config.js';

const N = (k, need) => (s) => [s.n[k] || 0, need],
  go =
    (...T) =>
    (g) =>
      g.waypoint(g.closest((b) => T.includes(b.type)));
const CARS_M = 500,
  CARS_N = 7;

// at(s) -> [hozir, kerak]; go(g) — yo'l ko'rsatadi
export const QUESTS = [
  {
    id: 'taxi1',
    n: 'Birinchi yo‘lovchi',
    d: 'Telefonda Yandex taksini yoqing, yo‘lovchini manziliga eltib qo‘ying',
    at: N('taxi', 1),
    pay: 500_000,
  },
  {
    id: 'eat',
    n: 'Och qolmang',
    d: 'Kafe yoki restoranda ovqatlaning',
    at: N('eat', 1),
    pay: 200_000,
    go: go('kafe', 'restoran', 'fastfud'),
  },
  {
    id: 'fuel',
    n: 'Yo‘lga tayyor',
    d: 'Mashinaga yoqilg‘i quying yoki zaryadlang',
    at: N('fuel', 1),
    pay: 200_000,
    go: go('yoqilgi'),
  },
  {
    id: 'courier',
    n: 'Issiq yetkazing',
    d: '2 ta kuryer buyurtmasini bajaring',
    at: N('courier', 2),
    pay: 500_000,
    go: (g) => g.guide('courier'),
  },
  {
    id: 'post',
    n: 'Posilka keldi',
    d: 'Pochtadan posilka olib yetkazing',
    at: N('post', 1),
    pay: 400_000,
    go: go('pochta'),
  },
  {
    id: 'earn5',
    n: 'Birinchi 5 million',
    d: 'Ishlab jami 5 mln so‘m toping',
    at: (s) => [s.earned, 5e6],
    money: true,
    pay: 1_500_000,
  },
  {
    id: 'cargo',
    n: 'Og‘ir yuk',
    d: 'Yukni butun holda yetkazing',
    at: N('cargo', 1),
    pay: 600_000,
    go: (g) => g.guide('cargo'),
  },
  {
    id: 'station',
    n: 'Poyezd keldi',
    d: 'Vokzaldan yo‘lovchi olib keting',
    at: N('station', 1),
    pay: 600_000,
    go: go('vokzal', 'avtovokzal'),
  },
  {
    id: 'five',
    n: 'Besh yulduz',
    d: '5 ta safarni besh yulduz bilan tugating',
    at: N('five', 5),
    pay: 1_000_000,
  },
  {
    id: 'biz1',
    n: 'Birinchi biznes',
    d: 'Istalgan biznesni oling, kreditga ham bo‘ladi',
    at: N('biz', 1),
    pay: 2_000_000,
  },
  { id: 'till', n: 'Xo‘jayin', d: 'Biznesingiz kassasini 2 marta oling', at: N('till', 2), pay: 1_000_000 },
  {
    id: 'see',
    n: 'Andijonni ko‘ring',
    d: 'Muzey, teatr yoki yodgorlikka 3 marta kiring',
    at: N('visit', 3),
    pay: 800_000,
    go: go('muzey', 'madaniyat', 'yodgorlik'),
  },
  {
    id: 'home',
    n: 'O‘z uyim',
    d: 'Kvartirani ijaraga yoki sotib oling',
    at: (s) => [s.home.id ? 1 : 0, 1],
    pay: 2_000_000,
    go: go('turar-joy'),
  },
  {
    id: 'cars',
    n: 'Har xil mashina',
    d: '7 xil mashinada 500 m dan yuring, ularni menyudan tanlasa ham bo‘ladi',
    at: (s) => [
      Math.min(CARS_N, Object.keys(GARAGE).filter((k) => (s.n.by?.[k] || 0) >= CARS_M).length),
      CARS_N,
    ],
    pay: 3_000_000,
  },
  {
    id: 'biz3',
    n: 'Tadbirkor',
    d: 'Bir vaqtda 3 ta biznesingiz bo‘lsin',
    at: (s) => [Object.keys(s.biz).length, 3],
    pay: 10_000_000,
  },
];

const DAILY = [
  { k: 'taxi', n: 'Taksida 3 ta safar', need: 3, pay: 300_000 },
  { k: 'courier', n: '2 ta kuryer buyurtmasi', need: 2, pay: 250_000 },
  { k: 'cargo', n: 'Bitta yuk tashing', need: 1, pay: 250_000 },
  { k: 'post', n: 'Bitta posilka yetkazing', need: 1, pay: 200_000 },
  { k: 'km', n: '6 km yo‘l yuring', need: 6, pay: 200_000 },
  { k: 'earned', n: '1,5 mln so‘m ishlang', need: 1.5e6, pay: 300_000, money: true },
  { k: 'five', n: '2 ta besh yulduzli safar', need: 2, pay: 300_000 },
  { k: 'eat', n: '2 marta ovqatlaning', need: 2, pay: 120_000 },
  { k: 'visit', n: 'Muzey yoki yodgorlikka kiring', need: 1, pay: 150_000 },
  { k: 'station', n: 'Vokzaldan yo‘lovchi oling', need: 1, pay: 250_000 },
];
export const DAILY_ALL = 300_000; // uchalasi uchun qo'shimcha

const now = (s, k) => (k === 'earned' ? s.earned : s.n[k] || 0);
// kunga qarab uchta har xil topshiriq
export function pickDaily(day) {
  let q = (day * 7919 + 13) % 233280;
  const L = DAILY.map((_, i) => i),
    out = [];
  while (out.length < 3) {
    q = (q * 9301 + 49297) % 233280;
    out.push(L.splice(Math.floor((q / 233280) * L.length), 1)[0]);
  }
  return out;
}
export const daily = (s) =>
  s.daily.L.map((i, j) => {
    const q = DAILY[i];
    return {
      ...q,
      i: j,
      done: !!s.daily.done[j],
      cur: Math.max(0, Math.min(q.need, now(s, q.k) - (s.daily.base[q.k] || 0))),
    };
  });
export const quest = (s) => QUESTS[s.quest] || null;

// Bir chaqiriqda ko'pi bilan bitta hodisa: xabarlar ustma-ust tushmasin
export function check(s) {
  if (s.daily.d !== s.today || !s.daily.L?.length || s.daily.L.some((i) => !DAILY[i])) {
    const L = pickDaily(s.today);
    s.daily = {
      d: s.today,
      L,
      done: [],
      base: Object.fromEntries(L.map((i) => [DAILY[i].k, now(s, DAILY[i].k)])),
    };
  }
  const q = quest(s);
  if (q) {
    const [a, need] = q.at(s);
    if (a >= need) {
      s.quest++;
      s.gift(q.pay, 40);
      return { t: 'quest', q, n: q.pay, next: quest(s) };
    }
  }
  for (const d of daily(s))
    if (!d.done && d.cur >= d.need) {
      s.daily.done[d.i] = 1;
      const all = s.daily.done.filter(Boolean).length === 3;
      s.gift(d.pay + (all ? DAILY_ALL : 0), 15);
      return { t: 'daily', q: d, n: d.pay + (all ? DAILY_ALL : 0), all };
    }
  return null;
}
