// O'zbekcha ovozli navigator mantiqi: yo'ldagi burilishlar va aytiladigan gaplar. Ovozi: src/diktor-ovoz.js
const wrap = (a) => ((((a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;

// ---------- sonlar so'z bilan ----------
const ONE = ['', 'bir', 'ikki', 'uch', 'to‘rt', 'besh', 'olti', 'yetti', 'sakkiz', 'to‘qqiz'],
  TEN = ['', 'o‘n', 'yigirma', 'o‘ttiz', 'qirq', 'ellik', 'oltmish', 'yetmish', 'sakson', 'to‘qson'];
export function num(n) {
  if (!n) return 'nol';
  const t = [];
  if (n >= 1000) t.push(num(Math.floor(n / 1000)), 'ming');
  n %= 1000;
  if (n >= 100) t.push(ONE[Math.floor(n / 100)], 'yuz');
  t.push(TEN[Math.floor((n % 100) / 10)], ONE[n % 10]);
  return t.filter(Boolean).join(' ');
}
// masofa: "ikki yuz metr", "bir yarim kilometr"
export function meters(m) {
  if (m >= 950) {
    const h = Math.round(m / 500) / 2,
      k = Math.floor(h);
    return (h === k ? num(k) : num(k) + ' yarim') + ' kilometr';
  }
  // "bir yuz metr" emas, "yuz metr"
  return (
    num(Math.max(10, m < 100 ? Math.round(m / 10) * 10 : Math.round(m / 50) * 50)).replace(
      /^bir yuz/,
      'yuz',
    ) + ' metr'
  );
}
// ko'cha nomi o'qiladigan ko'rinishda; o'qib bo'lmasa bo'sh
export function street(n) {
  if (!n || !/ko['‘’]chasi$/.test(n)) return '';
  return n
    .replace(/(^|\s)[A-Z]\.\s*/g, '$1') // ismning bosh harfi
    .replace(/(\d+)-/g, (_, k) => {
      const t = num(+k);
      return t + (/[aeiou]$/.test(t) ? 'nchi ' : 'inchi ');
    })
    .replace(/'/g, '‘')
    .trim();
}

// ---------- burilishlar ----------
export const SAY = {
  left: 'chapga buriling',
  right: 'o‘ngga buriling',
  sleft: 'chaproqqa oling',
  sright: 'o‘ngroqqa oling',
  uturn: 'orqaga qayriling',
};
const kindOf = (a) =>
  Math.abs(a) > 2.45 ? 'uturn' : (Math.abs(a) < 0.8 ? 's' : '') + (a > 0 ? 'left' : 'right');

// p: [x, z, ...] yo'l. deg(x, z): shu nuqtada nechta yo'l uchrashadi. name(x, z): ko'cha nomi
// Qaytaradi: { L: [{ s: yo'l boshidan masofa, k: turi, n: keyingi ko'cha }], len }
export function turns(p, deg, name) {
  const S = [0],
    n = p.length / 2;
  for (let i = 1; i < n; i++)
    S.push(S[i - 1] + Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]));
  const len = S[n - 1],
    at = (s) => {
      s = Math.max(0, Math.min(len, s));
      let i = 1;
      while (i < n - 1 && S[i] < s) i++;
      const l = S[i] - S[i - 1] || 1,
        t = (s - S[i - 1]) / l;
      return [p[i * 2 - 2] + (p[i * 2] - p[i * 2 - 2]) * t, p[i * 2 - 1] + (p[i * 2 + 1] - p[i * 2 - 1]) * t];
    },
    dir = (a, b) => {
      const [x, z] = at(a),
        [X, Z] = at(b);
      return Math.hypot(X - x, Z - z) > 0.5 ? Math.atan2(X - x, Z - z) : null;
    },
    L = [];
  for (let i = 1; i < n - 1; i++) {
    if (S[i] < 4 || len - S[i] < 4 || deg(p[i * 2], p[i * 2 + 1]) < 3) continue;
    const a = dir(S[i] - 14, S[i] - 1),
      b = dir(S[i] + 1, S[i] + 14);
    if (a === null || b === null) continue;
    const t = wrap(b - a);
    if (Math.abs(t) < 0.42) continue;
    const q = L.at(-1);
    // bitta chorrahaning bir necha tuguni: burilish bitta
    if (q && S[i] - q.e < 16 && Math.sign(q.a) === Math.sign(t)) {
      q.e = S[i];
      if (Math.abs(t) > Math.abs(q.a)) q.a = t;
      continue;
    }
    L.push({ s: S[i], e: S[i], a: t });
  }
  // butun burilish: chorrahaga kirishdan chiqishgacha
  for (const q of L) {
    const a = dir(q.s - 16, q.s - 1),
      b = dir(q.e + 1, q.e + 16);
    if (a !== null && b !== null && q.e > q.s && Math.abs(wrap(b - a)) > 0.42) q.a = wrap(b - a);
  }
  // ikki marta ketma-ket chapga (ajratgichni aylanib): orqaga qayrilish
  for (let i = 1; i < L.length; i++) {
    const a = L[i - 1],
      b = L[i];
    if (b.s - a.e < 32 && a.a * b.a > 0 && Math.abs(a.a + b.a) > 2.45) {
      a.a = Math.sign(a.a) * 3;
      a.e = b.e;
      L.splice(i--, 1);
    }
  }
  return {
    len,
    L: L.map((q) => {
      const [x, z] = at(q.e + 20);
      return { s: q.s, e: q.e, k: kindOf(q.a), n: name(x, z) };
    }),
  };
}

const up = (t) => t[0].toUpperCase() + t.slice(1);

export class Diktor {
  constructor(deg, name) {
    this.deg = deg;
    this.name = name;
    this.path = null;
    this.key = '';
    this.fast = 0;
    this.wait = { speed: 0, radar: 0, fuel: 0, again: 0, calm: 0 };
    this.next = null;
  }
  clear() {
    this.path = this.next = null;
    this.key = '';
  }
  text(t, far) {
    const n = street(t.n),
      to = n && t.k !== 'uturn' && !/^s/.test(t.k) && n !== this.on ? `${n}ga ` : '';
    return (far ? `${meters(far)}dan keyin ` : '') + to + SAY[t.k];
  }
  /* q: { p: yo'l, key: manzil kaliti, left: qolgan masofa, kmh, limit, radar, fuel (0..1), street: hozirgi ko'cha }
     Qaytaradi: null yoki { t: matn, now: shoshilinchmi } */
  step(dt, q) {
    for (const k in this.wait) this.wait[k] -= dt;
    this.on = street(q.street);
    return this.way(q) || this.warn(dt, q);
  }
  way(q) {
    if (!q.p) {
      if (this.path || this.key) this.clear();
      return null;
    }
    if (q.p !== this.path) {
      const again = this.key === q.key;
      this.path = q.p;
      this.key = q.key;
      Object.assign(this, turns(q.p, this.deg, this.name));
      this.said = this.L.map(() => 0);
      this.end = false;
      const t = this.pick(q);
      if (again) {
        // haydovchi boshqa yo'ldan ketaversa, har safar takrorlab bezor qilmaydi
        const quiet = this.wait.again > 0;
        this.wait.calm = 7;
        if (quiet && t?.k === 'uturn') this.said[t.i] = 3;
        if (quiet) return null;
        this.wait.again = 20;
      }
      // yangi yo'l boshida birinchi burilish ham aytiladi
      let s = again
        ? 'Yo‘l qayta tuzildi'
        : `Yo‘l tayyor. ${up(meters(this.len))}, taxminan ${num(Math.max(1, Math.round(this.len / 570)))} daqiqa`;
      if (t && t.d < 400) {
        s += '. ' + up(this.text(t, t.d > 45 ? t.d : 0));
        this.said[t.i] = t.d > 170 ? 1 : t.d > 45 ? 2 : 3;
      }
      return { t: s };
    }
    const t = this.pick(q);
    if (!this.end && q.left < 25) {
      this.end = true;
      return { t: 'Manzilga yetib keldingiz', now: true };
    }
    if (!t || this.end) return null;
    const now = Math.max(26, (q.kmh / 3.6) * 2.4),
      k = t.d < now ? 3 : t.d < now + 95 && t.d > now + 25 ? 2 : t.d < 330 && t.d > 210 ? 1 : 0;
    if (k <= this.said[t.i] || (k < 3 && this.wait.calm > 0)) return null;
    // birinchi gap aytilganiga yaqin bo'lsa takrorlamaydi
    this.said[t.i] = k;
    let s = up(this.text(t, k < 3 ? t.d : 0));
    const f = this.L[t.i + 1];
    if (k > 1 && f && f.s - t.e < 75) {
      s += `, keyin darhol ${SAY[f.k]}`;
      this.said[t.i + 1] = 2;
    }
    return { t: s, now: k === 3 };
  }
  // navbatdagi burilish va ungacha masofa
  pick(q) {
    const s = this.len - q.left,
      i = this.L.findIndex((t) => t.e > s - 2);
    this.next = i < 0 ? null : { ...this.L[i], i, d: Math.max(0, this.L[i].s - s) };
    return this.next;
  }
  warn(dt, q) {
    if (q.radar && this.wait.radar < 0) {
      this.wait.radar = 25;
      this.wait.speed = 12;
      return { t: `Oldinda radar. Tezlikni ${num(q.limit)}ga tushiring`, now: true };
    }
    this.fast = q.kmh > q.limit + 7 ? this.fast + dt : 0;
    if (this.fast > 2.5 && this.wait.speed < 0) {
      this.wait.speed = 40;
      return { t: `Tezlik oshdi. Bu yerda ruxsat ${num(q.limit)} kilometr` };
    }
    if (q.fuel < 0.12 && this.wait.fuel < 0) {
      this.wait.fuel = 240;
      return { t: q.electric ? 'Batareya quvvati kam qoldi' : 'Yoqilg‘i kam qoldi' };
    }
    return null;
  }
}

// ---------- o'zbekcha ovozi yo'q brauzer uchun: kirillcha yozuvni ruscha ovoz o'qiydi ----------
const PAIR = [
  ['o‘', 'у'],
  ['g‘', 'г'],
  ['sh', 'ш'],
  ['ch', 'ч'],
  ['yo', 'ё'],
  ['yu', 'ю'],
  ['ya', 'я'],
  ['ye', 'е'],
  ['ng', 'нг'],
];
const ABC = Object.fromEntries(
  [...'abdefghijklmnopqrstuvxyz'].map((c, i) => [c, [...'абдэфгхижклмнопкрстувхйз'][i]]),
);
export function cyr(t) {
  let s = t.toLowerCase().replace(/['’ʻ`]/g, '‘');
  for (const [a, b] of PAIR) s = s.replaceAll(a, b);
  // undoshdan keyingi "e" ruschada ham "е" bo'lib o'qiladi
  return s
    .replace(/([bdfghjklmnpqrstvxzшч])e/g, '$1е')
    .replace(/[a-z]/g, (c) => ABC[c] || c)
    .replace(/‘/g, '');
}
