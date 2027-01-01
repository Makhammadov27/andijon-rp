// Davlat idoralari: IIB va DAN, sud, fuqarolik idoralari. Xizmatlari, xonalari va jihozlari
// Modellari: idora.glb (navbat apparati, kutish o'rindiqlari, tablo va kuler shifoxona.glb dan), fayl bo'lmasa oddiy shakllar turadi
import { CARE, DOC, LAW, som } from './game/config.js';
import { JIHOZ, tosiq } from './tibbiyot.js';

export const idoraKind = (b) =>
  b?.type !== 'idora'
    ? null
    : /militsiya|\bIIB\b|\bDAN\b|PPX|gvardiya|inspektor/i.test(b.name)
      ? 'iib'
      : /sudi?$|^sud\b/i.test(b.name)
        ? 'sud'
        : 'idora';
// Fuqarolik idorasining sohasi: xizmati shunga qarab
const SOHA = [
  ['hokimlik', /hokimli/i],
  ['soliq', /soliq/i],
  ['adliya', /adliya|palata/i],
  ['aloqa', /\bATS\b|telekom|uzonline|ucell|mobiuz/i],
  ['yordam', /ijtimoiy|kasaba/i],
  ['sugurta', /kafolat/i],
  ['ijro', /majburiy ijro/i],
];
export const soha = (b) =>
  idoraKind(b) === 'idora' ? SOHA.find(([, r]) => r.test(b.name))?.[0] || 'oddiy' : null;

// ---------- xizmatlar ----------
export const IDORA = {
  jamoat: { n: 300_000, min: 240, energy: 30 }, // jamoat ishi: jarimadan shuncha kechiladi
  hibs: { from: 300_000, stars: 0.3, food: 40 },
  korik: { p: 80_000, cond: 70, days: 6, off: 0.2 }, // texnik ko'rik: jarima shuncha arzon yoziladi
  ariza: 50_000,
  kuzat: 40, // sud majlisini ko'rganga tajriba
  sud: {
    tan: { off: 0.25 },
    isbot: { off: 0.5, k: 0.55, add: 0.1 },
    advokat: { off: 0.5, k: 0.85, p: 150_000 },
    from: 100_000,
    min: 60,
  },
  subsidiya: { n: 2_000_000, days: 5 },
  keshbek: { k: 0.01, max: 1_000_000 },
  net: { p: 60_000, days: 6, pay: 1.03 },
  yordam: { n: 150_000, max: 100_000, days: 2 },
};
const foiz = (k) => Math.round(k * 100) + '%';

export function murojaat(b, g, add) {
  const kind = idoraKind(b);
  if (!kind) return;
  const { state: s, jobs, say } = g,
    poor = (n) => (n > s.money ? 'Pul yetmaydi' : ''),
    // k ishi oxirgi marta necha kun oldin qilingan
    yaqinda = (k, days = 1) => s.seen[k] + days > s.today,
    qildi = (k) => (s.seen[k] = s.today),
    ish = (n) => add(n, 'ish', jobs.cur ? 'Sizda buyurtma bor' : jobs.blocked(), () => g.begin(jobs.post(b))),
    yarim = () => {
      const n = Math.ceil(s.fines / 2000) * 1000;
      add(
        'Jarimaning yarmini to‘lash\nqolgani keyinga qoladi',
        som(n),
        s.fines < 1000 ? 'jarima yo‘q' : poor(n),
        () => s.payPart(n) && say(`Qabul qilindi. Qolgan jarima: ${som(s.fines)}`, 2200),
      );
    };

  if (kind === 'iib') {
    if (b.joy !== 'inspektor') {
      const n = s.fineCost(LAW.discount);
      add(
        'Jarimalarni to‘lash (10% arzon)',
        som(n),
        n ? poor(n) : 'jarima yo‘q',
        () => s.payFines(LAW.discount) && say('Jarimalar to‘landi', 1500),
      );
      yarim();
      ish('Chaqiruv qog‘ozini yetkazish');
      return;
    }
    const { jamoat: J, hibs: H, korik: K } = IDORA;
    add(
      `Jamoat ishiga chiqish, 4 soat\njarima ${som(J.n)}gacha kamayadi`,
      'bepul',
      !s.fines
        ? 'jarima yo‘q'
        : yaqinda('jamoat')
          ? 'Bugun ishlab bo‘ldingiz'
          : s.energy < J.energy
            ? 'Juda charchagansiz'
            : '',
      () =>
        g.yotqiz(
          'Ko‘cha tozalayapsiz',
          () => {
            qildi('jamoat');
            s.fines = Math.max(0, s.fines - J.n);
            s.apply({ energy: -J.energy, food: -12, water: -18 });
            s.vaqt(J.min);
            g.syncTime();
            say(s.fines ? `Rahmat. Qolgan jarima: ${som(s.fines)}` : 'Rahmat. Jarimangiz qolmadi', 2600);
          },
          false,
        ),
    );
    add(
      'Hibsxonada ertalabgacha o‘tirish\nhamma jarima o‘chadi, reyting tushadi',
      'bepul',
      s.fines < H.from
        ? `jarima ${som(H.from)}dan oshsa`
        : jobs.cur
          ? 'Avval ishingizni tugating'
          : yaqinda('hibs')
            ? 'Yaqinda o‘tirib chiqdingiz'
            : '',
      () =>
        g.yotqiz('Hibsxonada tunadingiz', () => {
          qildi('hibs');
          s.fines = 0;
          s.stars = Math.max(1, s.stars - H.stars);
          for (const k of ['food', 'water']) s[k] = Math.max(10, s[k] - H.food);
          s.energy = Math.max(s.energy, 55);
          s.setClock(8 * 60);
          g.syncTime();
          say('Ozodsiz. Endi ehtiyot bo‘lib haydang', 2600);
        }),
    );
    if (/\bDAN\b|\bIIB\b/.test(b.name))
      add(
        `Texnik ko‘rik, ${K.days} kun\njarimalar ${foiz(K.off)} kam yoziladi`,
        som(K.p),
        s.korik
          ? 'ko‘rikdan o‘tgan'
          : !g.carNear(b)
            ? 'Mashinani yaqinroq qo‘ying'
            : s.cond < K.cond
              ? 'Mashina nosoz. Avval ta’mirlang'
              : poor(K.p),
        () => s.tekshir(K) && say('Mashina soz. Ko‘rik talonini oldingiz', 2000),
      );
    return;
  }

  if (kind === 'sud') {
    const D = IDORA.sud;
    if (b.joy !== 'sudya') {
      add(
        'Jarima ustidan shikoyat berish',
        som(IDORA.ariza),
        g.sud === b.id
          ? 'Arizangiz qabul qilindi, minbarga chiqing'
          : s.fines < D.from
            ? s.fines
              ? 'Jarima kichik, sud ko‘rmaydi'
              : 'jarima yo‘q'
            : yaqinda('sud')
              ? 'Bugun sudingiz bo‘ldi'
              : poor(IDORA.ariza),
        () => {
          s.pay(IDORA.ariza);
          g.sud = b.id;
          say('Ariza qabul qilindi. Minbarga chiqing', 2400);
        },
      );
      add(
        'Ochiq sud majlisini kuzatish',
        'bepul',
        yaqinda(b.id) ? 'Bugun ko‘rgansiz' : '',
        () =>
          s.visit(b.id, { p: 0, xp: IDORA.kuzat }) &&
          say(`Qonunni bilgan yutqazmaydi\nTajriba +${IDORA.kuzat}`, 2200),
      );
      return;
    }
    const yoz = g.sud === b.bosh ? '' : 'Avval kotibga ariza bering',
      // yut: shu imkon bilan kamayadi, bo'lmasa add ulushi qo'shiladi
      majlis = ({ off, k = 1, add: ust = 0, p = 0 }) => {
        s.pay(p);
        g.yotqiz('Sud majlisi bormoqda', () => {
          const yutdi = (g.rng || Math.random)() < k,
            old = s.fines;
          s.fines = Math.round((old * (yutdi ? 1 - off : 1 + ust)) / 1000) * 1000;
          qildi('sud');
          g.sud = null;
          s.vaqt(D.min);
          g.syncTime();
          const d = som(Math.abs(s.fines - old));
          say(
            yutdi
              ? `Sud qarori: jarima ${d}ga kamaytirildi`
              : ust
                ? `Da’vo rad etildi. Jarimaga ${d} qo‘shildi`
                : 'Da’vo rad etildi. Jarima o‘z holida qoldi',
            3200,
          );
        });
      };
    add(`Aybni tan olib, kechirim so‘rash\njarima ${foiz(D.tan.off)} kamayadi`, 'bepul', yoz, () =>
      majlis(D.tan),
    );
    add(
      `Jarima noto‘g‘riligini isbotlash\nyutsangiz yarmi kechiladi, yutqazsangiz +${foiz(D.isbot.add)}`,
      `imkon ${foiz(D.isbot.k)}`,
      yoz,
      () => majlis(D.isbot),
    );
    add(
      `Advokat yollash\njarimaning yarmi kechiladi, imkon ${foiz(D.advokat.k)}`,
      som(D.advokat.p),
      yoz || poor(D.advokat.p),
      () => majlis(D.advokat),
    );
    return;
  }

  const q = soha(b);
  if (b.joy === 'hokim') {
    const { n, days } = IDORA.subsidiya;
    add(
      `Tadbirkorlar uchun subsidiya\nhar ${days} kunda bir marta`,
      '+' + som(n),
      !s.doc
        ? 'Avval tadbirkor guvohnomasini oling'
        : !Object.keys(s.biz).length
          ? 'Biznesingiz yo‘q'
          : yaqinda('subsidiya', days)
            ? 'Yaqinda oldingiz'
            : '',
      () => {
        qildi('subsidiya');
        s.gift(n);
        say('Hokim arizangizga imzo qo‘ydi. Pul kartaga tushdi', 2600);
      },
    );
    return;
  }
  const beradi = ['hokimlik', 'soliq', 'adliya'].includes(q);
  if (beradi || q === 'oddiy')
    add(
      `${DOC.n}\nbizneslar tushumi +${foiz(DOC.gain)}`,
      som(DOC.p),
      s.doc ? 'sizda bor' : beradi ? poor(DOC.p) : 'Hokimlik, soliq yoki adliyada beriladi',
      () => s.buyDoc() && say('Guvohnoma tayyor', 1600),
    );
  if (q === 'soliq') {
    const n = s.keshbek(IDORA.keshbek);
    add(
      `Soliq keshbekini olish\ntopgan pulingizning ${foiz(IDORA.keshbek.k)} qaytadi`,
      '+' + som(n),
      n < 1000 ? 'Avval pul ishlang' : '',
      () => {
        s.keshbek(IDORA.keshbek, true);
        say(som(n) + ' kartaga qaytdi', 1800);
      },
    );
  }
  if (q === 'aloqa') {
    const { p, days, pay } = IDORA.net;
    add(
      `Tezkor internet, ${days} kun\nbuyurtma tez keladi, taksi haqi +${foiz(pay - 1)}`,
      som(p),
      s.tarif ? 'ulangan' : poor(p),
      () => s.ulan(IDORA.net) && say('Internet ulandi', 1500),
    );
  }
  if (q === 'yordam') {
    const Y = IDORA.yordam;
    add(
      'Moddiy yordam olish',
      '+' + som(Y.n),
      s.money >= Y.max || Object.keys(s.biz).length
        ? 'Faqat puli qolmaganlarga'
        : yaqinda('yordam', Y.days)
          ? 'Yaqinda oldingiz'
          : '',
      () => {
        qildi('yordam');
        s.gift(Y.n);
        say('Yordam puli kartaga tushdi', 1800);
      },
    );
  }
  if (q === 'sugurta') {
    const c = s.careCost();
    add(
      `Sug‘urta, ${CARE.days} kun\nta’mir va zarar arzon tushadi`,
      c ? som(c) : '',
      !c ? 'faqat sotib olingan mashinaga' : s.care ? 'sug‘urta bor' : poor(c),
      () => s.insure() && say('Mashina sug‘urtalandi', 1600),
    );
  }
  if (q === 'ijro') yarim();
  ish('Hujjat yetkazish');
}
// Idora oynasidagi qatorlar
export const hisob = (b, s) =>
  ['iib', 'sud'].includes(idoraKind(b)) || soha(b) === 'ijro' ? [['Jarimangiz', som(s.fines)]] : [];

// ---------- xonalar ----------
// jihoz: [eni, balandligi, chuqurligi, uchburchak chegarasi]
export const IDORA_JIHOZ = {
  oyna_stoli: [1.6, 2.1, 0.8, 500],
  idora_stoli: [1.6, 1.2, 0.8, 700],
  idora_kursi: [0.64, 1.15, 0.64, 600],
  hujjat_shkafi: [1, 2, 0.45, 600],
  tolov_terminali: [0.6, 1.6, 0.5, 400],
  metall_detektor: [1, 2.2, 0.6, 300],
  bayroq: [0.9, 2.4, 0.45, 500],
  seyf: [0.6, 1, 0.55, 400],
  panjara: [2, 2.4, 0.12, 600],
  naryad: [1.9, 0.5, 0.8, 300],
  sudya_stoli: [3, 1.4, 1.1, 600],
  minbar: [0.7, 1.2, 0.55, 300],
  sud_skameykasi: [2, 0.9, 0.6, 400],
  majlis_stoli: [2.8, 0.78, 1.2, 400],
};
export const IDORA_SIZE = {
  iib: { w: 7.4, b: 3.6, f: 5.8, h: 3.4 },
  sud: { w: 6.72, b: 4.6, f: 6.6, h: 3.9 },
  idora: { w: 7, b: 3.6, f: 5.6, h: 3.4 },
};
const P = Math.PI / 2,
  YOG = 0x7a4f2e,
  YOG2 = 0x5e3b21,
  TEMIR = 0x8b949b,
  QORA = 0x24282d,
  KOK = 0x1f3f6b,
  FORMA = 0x1f3a63;

// Model bo'lmaganda o'rniga turadigan shakllar. q: jihozning o'z o'qlaridagi quti, c: ustun
const SHAKL = {
  oyna_stoli(q) {
    q(1.6, 1.04, 0.56, 0, 0, 0, 0xe4e0d6);
    q(1.6, 0.1, 0.58, 0, 0, 0, QORA);
    q(1.6, 0.05, 0.8, 0, 1.04, 0, YOG);
    for (const s of [-1, 1]) q(0.06, 1.01, 0.08, s * 0.77, 1.09, 0, KOK);
    q(1.6, 0.1, 0.1, 0, 2, 0, KOK);
  },
  idora_stoli(q) {
    q(1.6, 0.05, 0.8, 0, 0.71, 0, YOG);
    for (const s of [-1, 1]) q(0.05, 0.71, 0.7, s * 0.74, 0, 0, YOG2);
    q(1.44, 0.45, 0.03, 0, 0.24, 0.3, YOG2);
    q(0.56, 0.34, 0.03, 0.2, 0.86, 0.06, QORA);
    q(0.06, 0.12, 0.05, 0.2, 0.75, 0.08, QORA);
    q(0.42, 0.02, 0.14, 0.2, 0.76, -0.2, 0xd6dade);
    q(0.24, 0.06, 0.32, -0.45, 0.76, 0, 0xf4f1e8);
  },
  idora_kursi(q, c) {
    c(0.3, 0.05, 0, 0.03, 0, QORA, 10);
    c(0.03, 0.38, 0, 0.06, 0, TEMIR, 8);
    q(0.5, 0.09, 0.5, 0, 0.43, 0, 0x2b3542);
    q(0.46, 0.6, 0.08, 0, 0.55, -0.24, 0x2b3542);
  },
  hujjat_shkafi(q) {
    q(1, 2, 0.04, 0, 0, -0.2, YOG2);
    for (const s of [-1, 1]) q(0.04, 2, 0.45, s * 0.48, 0, 0, YOG);
    q(0.92, 0.84, 0.43, 0, 0, 0, YOG);
    for (const y of [0.84, 1.22, 1.6, 1.96]) q(0.92, 0.04, 0.43, 0, y, 0, YOG);
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 9; i++)
        q(
          0.08,
          0.3,
          0.28,
          -0.4 + i * 0.1,
          0.88 + r * 0.38,
          0,
          [0x24507f, 0x8c2f39, 0x3d6b4a, 0xe3ddcf][(i * 3 + r) % 4],
        );
  },
  tolov_terminali(q) {
    q(0.6, 1.6, 0.34, 0, 0, -0.06, KOK);
    q(0.5, 0.42, 0.02, 0, 1.02, 0.12, 0x9fd4ff);
    q(0.5, 0.08, 0.16, 0, 0.86, 0.16, TEMIR);
    q(0.3, 0.06, 0.02, 0, 0.66, 0.12, QORA);
  },
  metall_detektor(q) {
    for (const s of [-1, 1]) q(0.1, 2.06, 0.6, s * 0.45, 0, 0, 0xc9ced2);
    q(1, 0.14, 0.6, 0, 2.06, 0, 0x3a4148);
  },
  bayroq(q, c) {
    c(0.2, 0.06, 0, 0, 0, YOG2, 16);
    c(0.02, 2.34, 0, 0.06, 0, YOG, 8);
    for (const [w, x, k] of [
      [0.14, 0.09, 0x1696c8],
      [0.03, 0.17, 0xc8202c],
      [0.12, 0.24, 0xf7f7f4],
      [0.03, 0.31, 0xc8202c],
      [0.12, 0.38, 0x2a9a4a],
    ])
      q(w, 1.35 - x * 0.6, 0.1, x, 0.92 + x * 0.6, 0, k);
  },
  seyf(q, c) {
    q(0.6, 1, 0.5, 0, 0, -0.02, 0x59636b);
    q(0.5, 0.86, 0.03, 0, 0.07, 0.235, 0x6d7881);
    q(0.16, 0.03, 0.03, 0.1, 0.55, 0.26, 0xd5d9dc);
    q(0.03, 0.16, 0.03, 0.1, 0.485, 0.26, 0xd5d9dc);
  },
  panjara(q, c) {
    for (const y of [0, 1.15, 2.34]) q(2, 0.06, 0.08, 0, y, 0, 0x4c545b);
    for (let i = 0; i < 17; i++) c(0.014, 2.34, -0.96 + i * 0.12, 0.03, 0, 0x666f76, 6);
    for (const s of [-1, 1]) q(0.06, 2.4, 0.08, s * 0.44, 0, 0, 0x4c545b);
    q(0.12, 0.2, 0.12, 0.36, 1.05, 0, QORA);
  },
  naryad(q) {
    q(1.9, 0.05, 0.8, 0, 0.34, 0, 0x59636b);
    for (const a of [-1, 1]) for (const e of [-1, 1]) q(0.05, 0.34, 0.05, a * 0.9, 0, e * 0.36, 0x59636b);
    q(1.84, 0.09, 0.74, 0, 0.39, 0, 0x77806f);
  },
  sudya_stoli(q, c) {
    q(3, 1.12, 0.9, 0, 0, 0, YOG);
    for (const x of [-1, 0, 1]) q(0.84, 0.8, 0.03, x * 0.96, 0.16, 0.46, YOG2);
    q(3, 0.07, 1.1, 0, 1.12, 0, YOG2);
    q(3, 0.14, 0.06, 0, 1.19, 0.5, YOG);
    c(0.07, 0.04, 0.7, 1.19, 0.1, YOG2, 12);
    q(0.2, 0.06, 0.08, 0.7, 1.25, 0.1, YOG);
  },
  minbar(q, c) {
    q(0.5, 1.02, 0.36, 0, 0, 0, YOG);
    q(0.7, 0.06, 0.55, 0, 1.02, 0, YOG2);
    c(0.01, 0.12, 0, 1.08, 0.1, QORA, 6);
  },
  sud_skameykasi(q) {
    q(2, 0.06, 0.44, 0, 0.4, 0.04, YOG);
    q(2, 0.46, 0.05, 0, 0.44, -0.24, YOG);
    for (const s of [-1, 1]) q(0.06, 0.62, 0.56, s * 0.96, 0, 0, YOG2);
  },
  majlis_stoli(q) {
    q(2.8, 0.06, 1.2, 0, 0.68, 0, YOG);
    for (const s of [-1, 1]) q(0.1, 0.68, 0.8, s * 1.1, 0, 0, YOG2);
    for (const x of [-0.8, 0.1, 0.9]) q(0.24, 0.03, 0.32, x, 0.74, x > 0 ? 0.25 : -0.25, 0x24507f);
  },
};
// Jihozni qo'yadi va yo'lni to'sadi. y > 0: devorga osilgan yoki supada, yo'lni to'smaydi
// Boshqa bo'limlar (src/madaniyat.js) o'z jihozini qo'shadi, qo'yish tartibi hammasiga bir xil
const BOSHQA = {};
export function jihozQosh(olcham, shakl) {
  Object.assign(BOSHQA, olcham);
  Object.assign(SHAKL, shakl);
}
export function qoy(k, n, x, z, ry = 0, { y = 0, col = null, tos = true } = {}) {
  const [w, h, d] = IDORA_JIHOZ[n] || JIHOZ[n] || BOSHQA[n],
    c = Math.cos(ry),
    s = Math.sin(ry),
    at = (a, b) => [x + c * a + s * b, z - s * a + c * b];
  if (!k.put(n, x, z, { ry, y, col })) {
    if (SHAKL[n])
      SHAKL[n](
        (qw, qh, qd, a, qy, b, kol) => k.box(qw, qh, qd, at(a, b)[0], y + qy, at(a, b)[1], kol, ry),
        (r, qh, a, qy, b, kol, m) => k.cyl(r, qh, at(a, b)[0], y + qy, at(a, b)[1], kol, m),
      );
    else k.box(w, h, d, x, y, z, col ?? 0xdfe6e8, ry);
  }
  if (!y && tos) k.block(w * Math.abs(c) + d * Math.abs(s), w * Math.abs(s) + d * Math.abs(c), x, z, h);
}
// Xizmat oynalari: kassa oldi (0, 0) shular oldida
function oynalar(k, S, col) {
  for (const x of [-0.8, 0.8]) {
    qoy(k, 'oyna_stoli', x, -1.35);
    k.oyna(1.48, 0.72, x, 1.27, -1.35);
  }
  k.people = [
    [-0.8, -2.1, 0, col, { xodim: 1 }],
    [0.8, -2.1, 0, col, { xodim: 1 }],
  ];
  qoy(k, 'bayroq', -2.35, -S.b + 0.35);
  qoy(k, 'tablo', -0.9, -S.b, 0, { y: 1.9 });
}
// Eshik oldi: kutish o'rindiqlari, navbat apparati, to'lov terminali va kuler
function kirish(k, S, kel = []) {
  const z = S.f - 0.4;
  for (const x of [-4.9, -2.8, 2.8, 4.9]) qoy(k, 'kutish_qator', x, z, Math.PI);
  for (const [x, c] of kel) k.people.push([x, z, Math.PI, c, { otir: 1 }]);
  qoy(k, 'navbat_apparati', 1.95, 0.9);
  qoy(k, 'tolov_terminali', S.w - 0.28, 2.1, -P);
  qoy(k, 'suv_kuler', S.w - 0.22, 3, -P);
  k.plant(-S.w + 0.4, S.f - 0.45, 1.3);
  k.plant(S.w - 0.4, S.f - 0.45, 1.3);
}
// Chap tomondagi xona: stol ortida xodim, oldida tashrifchi stuli
function xona(k, S, x0, col, joy, n) {
  const x = (x0 - S.w) / 2;
  tosiq(k, x0, -S.b, 0.5);
  qoy(k, 'idora_stoli', x, -1.5);
  qoy(k, 'idora_kursi', x, -2.25);
  k.people.push([x, -2.25, 0, col, { xodim: 1, otir: 1 }]);
  for (const u of [-S.w + 0.55, -S.w + 1.57]) qoy(k, 'hujjat_shkafi', u, -S.b + 0.24);
  k.chair(x + 1.2, -0.7, -2.5, 0x2c4a72, 'kutish');
  k.block(0.5, 0.5, x + 1.2, -0.7);
  if (joy) k.spots = [{ x, z: -0.5, r: 1.15, joy, n }];
  k.signs = [[n, x, 0.5]];
}
function detektor(k, z) {
  qoy(k, 'metall_detektor', 0, z, 0, { tos: false });
  for (const s of [-1, 1]) k.block(0.1, 0.6, s * 0.45, z, 2.2);
}

export const IDORALAR = {
  iib(k, S) {
    oynalar(k, S, FORMA);
    qoy(k, 'hujjat_shkafi', 0.55, -S.b + 0.24);
    qoy(k, 'hujjat_shkafi', 1.57, -S.b + 0.24);
    qoy(k, 'seyf', 2.5, -S.b + 0.3);
    xona(k, S, -3, FORMA, 'inspektor', 'Inspektor');
    // hibsxona: yoni devor, oldi panjara
    const x0 = 3.4,
      z = -0.7,
      l = z + S.b;
    k.box(0.12, 2.5, l, x0 - 0.06, 0, z - l / 2, 0xc9ced0);
    k.block(0.12, l, x0 - 0.06, z - l / 2, 2.5);
    for (const x of [x0 + 1, x0 + 3]) qoy(k, 'panjara', x, z);
    k.box(S.w - x0, 0.1, 0.14, (S.w + x0) / 2, 2.4, z, 0x4c545b);
    qoy(k, 'naryad', S.w - 0.42, -2.3, P);
    qoy(k, 'naryad', x0 + 1, -S.b + 0.42);
    k.people.push([x0 + 2.3, -1.6, 0.2, 0x6b5a44]);
    k.signs.push(['Hibsxona', (x0 + S.w) / 2, z + 0.1]);
    k.yotoq = [4.6, 0.4];
    kirish(k, S, [
      [-3.1, 0x7a2f33],
      [4.6, 0x5a6f95],
    ]);
    detektor(k, 1.95); // kirgan odamning oldida: orqasida bo'lsa kamerani to'sadi
    k.people.push([-1.1, 1.95, 0.6, FORMA, { xodim: 1 }]);
  },
  sud(k, S) {
    // sudya supada o'tiradi: stol ortidan ko'rinib turadi
    const sz = -S.b + 0.5;
    k.box(3.4, 0.5, 0.96, 0, 0, sz - 0.01, YOG2);
    k.block(3.4, 0.96, 0, sz);
    qoy(k, 'sudya_stoli', 0, -3.05);
    qoy(k, 'idora_kursi', 0, sz, 0, { y: 0.5 });
    k.people = [[0, sz, 0, 0x17191d, { xodim: 1, otir: 1, y: 0.5 }]];
    for (const s of [-1, 1]) qoy(k, 'bayroq', s * 2.35, -S.b + 0.35);
    // yog'och panel
    for (const s of [-1, 1]) k.box(2.8, 1.1, 0.04, s * 3.2, 0, -S.b + 0.03, 0x8a6240);
    for (const [x, z, c] of [
      [-3.5, -1.8, FORMA], // prokuror
      [3.3, -1.5, 0x3a3f46], // advokat
      [3.3, 0.35, 0x64406e], // kotib
    ]) {
      const s = Math.sign(x);
      qoy(k, 'idora_stoli', x, z, -s * P);
      qoy(k, 'idora_kursi', x + s * 0.75, z, -s * P);
      k.people.push([x + s * 0.75, z, -s * P, c, { xodim: 1, otir: 1 }]);
    }
    // sudlanuvchi joyi
    qoy(k, 'panjara', 4.72, -3.52, P);
    qoy(k, 'panjara', 5.72, -2.42);
    qoy(k, 'minbar', 0, -1.25, Math.PI);
    k.spots = [{ x: 0, z: -0.6, r: 0.9, joy: 'sudya', n: 'Sud majlisi' }];
    k.signs = [
      ['Kotib', 3.3, 0.85],
      ['Prokuror', -3.5, -1.3],
    ];
    for (const z of [2.6, 3.7])
      for (const x of [-4.5, -2.3, 2.3, 4.5]) qoy(k, 'sud_skameykasi', x, z, Math.PI);
    for (const [x, z, c] of [
      [-2.7, 2.6, 0x7a2f33],
      [-4.2, 3.7, 0x3b5a44],
      [2, 3.7, 0x5a6f95],
      [4.8, 2.6, 0x8a6a3a],
    ])
      k.people.push([x, z, Math.PI, c, { otir: 1 }]);
    k.people.push([-1.6, S.f - 1.6, 0.9, FORMA, { xodim: 1 }]);
    for (const s of [-1, 1]) k.plant(s * (S.w - 0.4), S.f - 0.45, 1.3);
  },
  idora(k, S, b) {
    const q = soha(b),
      hokim = q === 'hokimlik';
    oynalar(k, S, q === 'aloqa' ? 0xd9481c : 0x3a4a5e);
    for (const x of [0.55, 1.57]) qoy(k, 'hujjat_shkafi', x, -S.b + 0.24);
    xona(k, S, -3, 0x23272d, hokim && 'hokim', hokim ? 'Hokim qabuli' : 'Boshliq xonasi');
    if (hokim) qoy(k, 'bayroq', -3.6, -S.b + 0.35);
    // majlis xonasi
    const x = 5;
    tosiq(k, 2.9, -S.b, 0.5);
    k.signs.push(['Majlis xonasi', x, 0.5]);
    qoy(k, 'majlis_stoli', x, -1.5, P);
    for (const s of [-1, 1])
      for (const z of [-2.5, -1.5, -0.5]) {
        k.chair(x + s * 0.95, z, -s * P, 0x2c4a72);
        k.block(0.45, 0.45, x + s * 0.95, z);
      }
    k.people.push([x + 0.95, -1.5, -P, 0x8c2f39, { otir: 1 }], [x - 0.95, -2.5, P, 0x3b5a44, { otir: 1 }]);
    kirish(k, S, [
      [-3.1, 0x7a2f33],
      [-5.2, 0x3b5a44],
      [3.1, 0x8a6a3a],
    ]);
  },
};
