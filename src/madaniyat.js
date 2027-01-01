// Kino, teatr, muzey, kutubxona va vokzal: tomoshalar, eksponatlar, xizmatlar va xonalar joylashuvi.
// Tomoshaning o'zi (ekran, parda, aktyorlar, qatnov jadvali): src/madaniyat-view.js. Modellari: madaniyat.glb
import { som } from './game/config.js';
import { jihozQosh, qoy } from './idora.js';

export const madaniyatKind = (b) => {
  const n = b?.name || '';
  return ['vokzal', 'avtovokzal'].includes(b?.type)
    ? 'vokzal'
    : b?.type === 'muzey'
      ? 'muzey'
      : b?.type !== 'madaniyat'
        ? null
        : /kino|dvd/i.test(n)
          ? 'kino'
          : /teatr/i.test(n)
            ? 'teatr'
            : /kutubxona/i.test(n)
              ? 'kutubxona'
              : 'muzey';
};
export const qogirchoqmi = (b) => /irchoq/i.test(b.name);

// ---------- tomoshalar ----------
// kadr: [manzara, yozuvi]. foyda: energy yoki xp
export const NARX = { kino: 40_000, teatr: 50_000, muzey: 30_000, azo: 10_000 };
export const FILM = [
  {
    n: 'Tungi haydovchi',
    j: 'jangari',
    xp: 90,
    kadr: [
      ['tun', 'Shahar uxlaydi. U esa haydaydi'],
      ['tun', 'Bitta buyurtma hammasini o‘zgartirdi'],
      ['mahalla', 'Uyida esa onasi kutardi'],
      ['tun', 'Qizil chiroqda u baribir to‘xtadi'],
    ],
  },
  {
    n: 'Olma guli',
    j: 'komediya',
    energy: 22,
    xp: 40,
    kadr: [
      ['bog', 'Asqar bog‘ni bir kunda sug‘oraman, dedi'],
      ['bog', 'Ketmonni esa uyida unutibdi'],
      ['mahalla', 'Qaytib borguncha osh damlandi'],
      ['bog', 'Bog‘ni yomg‘ir sug‘ordi. Maqtovni Asqar oldi'],
    ],
  },
  {
    n: 'Karvon yo‘li',
    j: 'tarixiy',
    xp: 110,
    kadr: [
      ['karvon', 'Ipak yo‘li. Qirq kunlik safar'],
      ['karvon', 'Suv tugadi, umid tugamadi'],
      ['qala', 'Uzoqda Andijon qal’asi ko‘rindi'],
      ['qala', 'Darvoza ochildi. Karvon uyiga yetdi'],
    ],
  },
  {
    n: 'Tulporlar',
    j: 'sarguzasht',
    xp: 95,
    kadr: [
      ['otlar', 'Farg‘ona otlarining dovrug‘i dunyoga ketgan edi'],
      ['jang', 'Ularni kuch bilan olmoqchi bo‘lishdi'],
      ['otlar', 'Otlar tog‘ga qochdi'],
      ['karvon', 'Erkin tulporni hech kim egarlay olmadi'],
    ],
  },
];
// kim: [odam turi, kiyimi, ismi]; gap: [kim, matni]
export const SAHNA = {
  katta: [
    {
      n: 'Ota vasiyati',
      j: 'drama',
      fon: 'saroy',
      xp: 110,
      kim: [
        ['otaxon', 0x3b4a5e, 'Ota'],
        ['erkak', 0x7a2f33, 'Katta o‘g‘il'],
        ['yigit', 0x2f5f4a, 'Kenja'],
      ],
      gap: [
        [0, 'Bolalarim, sizlarga uch narsa qoldiraman: yer, suv va so‘z'],
        [1, 'Yerni men olaman. Kattasi menman'],
        [2, 'Menga suv ham, yer ham kerak emas. So‘z yetadi'],
        [0, 'So‘zni olgan hammasini olibdi: el so‘zida turganga ergashadi'],
        [1, 'Kechir, uka. Yerni birga ekamiz'],
      ],
    },
    {
      n: 'To‘yga shoshiling',
      j: 'komediya',
      fon: 'mahalla',
      energy: 22,
      xp: 50,
      kim: [
        ['yigit', 0x1d3b66, 'Kuyov'],
        ['onaxon', 0x8a3f5a, 'Xola'],
        ['otaxon', 0x5b5a44, 'Qo‘shni'],
      ],
      gap: [
        [1, 'Voy, kuyov bola! To‘y boshlandi, siz nega bu yerdasiz?'],
        [0, 'Kostyumimning bitta tugmasi yo‘q, xola'],
        [2, 'Menda tugma bor. Lekin u mening kostyumimda'],
        [0, 'Unda kostyumingizni bering, amaki!'],
        [1, 'Mana endi ikkita kuyovimiz bor'],
      ],
    },
  ],
  bola: [
    {
      n: 'Sehrli anor',
      j: 'ertak',
      fon: 'ormon',
      energy: 18,
      xp: 60,
      kim: [
        ['qiz', 0xc04a6a, 'Oygul'],
        ['otaxon', 0x6b7a5a, 'O‘rmon bobo'],
        ['bola', 0x3a6ea5, 'Botir'],
      ],
      gap: [
        [0, 'Botir, qara! Anor menga salom berdi'],
        [2, 'Anor gapirmaydi, Oygul. U faqat pishadi'],
        [1, 'Gapiradi, bolam. Lekin faqat rostgo‘yga javob beradi'],
        [2, 'Unda rostini aytaman: qo‘rqib ketdim'],
        [0, 'Anor kuldi! Rost aytgan odam botir bo‘lar ekan'],
      ],
    },
  ],
  qogirchoq: [
    {
      n: 'Afandi va eshagi',
      j: 'qo‘g‘irchoq tomoshasi',
      fon: 'mahalla',
      energy: 20,
      xp: 55,
      kim: [
        ['', 0, 'Afandi'],
        ['', 0, 'Qo‘shni'],
        ['', 0, 'Bola'],
      ],
      gap: [
        [1, 'Afandi, eshagingizni bir kunga berib turing'],
        [0, 'Eshak uyda yo‘q, qo‘shni'],
        [2, 'Ie, ana, hangrayapti-ku!'],
        [0, 'Odam eshakka ishonib, menga ishonmasa, nima deyman?'],
        [1, 'Mayli, Afandi. Unda ertaga ikkovingizdan so‘rayman'],
      ],
    },
  ],
};
// shu kuni qo'yiladigan tomoshalar
export function bugun(b, kun) {
  if (madaniyatKind(b) === 'kino') return [0, 1].map((i) => FILM[(kun * 2 + i) % FILM.length]);
  const L = SAHNA[qogirchoqmi(b) ? 'qogirchoq' : /bolalar/i.test(b.name) ? 'bola' : 'katta'];
  return [L[kun % L.length]];
}

// ---------- muzey ----------
// [nomi, izohi, modeli yoki rasmi]
const E = {
  boburnoma: [
    'Boburnoma',
    'Zahiriddin Muhammad Bobur o‘z hayotini eski o‘zbek tilida yozib qoldirgan. Kitobda Andijonning mevasi, ovi va odamlari ham ta’riflangan.',
    'eksponat_kitob',
  ],
  qilich: [
    'Sipoh qilichi',
    'Egri qilich otliq askar uchun qulay edi: chopganda tig‘i sirpanib o‘tadi. Bu uslubi bo‘yicha yasalgan nusxa.',
    'eksponat_qilich',
  ],
  koza: [
    'Rishton ko‘zasi',
    'Farg‘ona vodiysidagi Rishton kulollari ko‘k-yashil ishqor siri bilan mashhur. Hunar otadan bolaga o‘tadi.',
    'eksponat_koza',
  ],
  parovoz: [
    'Parovoz maketi',
    'Qozonda suv qaynaydi, bug‘ porshenni suradi, porshen esa g‘ildirakni aylantiradi. Butun sir shu.',
    'eksponat_parovoz',
  ],
  chamadon: [
    'Yo‘lovchi chamadoni',
    'Poyezdda uzoq yo‘l yurgan odamning butun uyi shu chamadonda bo‘lgan: kiyim, non va xatlar.',
    'chamadon',
  ],
  daftar: [
    'Qatnov daftari',
    'Navbatchi har poyezdning kelgan va ketgan vaqtini qo‘lda yozib borgan. Bir daqiqa ham muhim edi.',
    'eksponat_kitob',
  ],
  jang: [
    'Panipat jangi, 1526',
    'Bobur Panipatda yengib, Hindistonda boburiylar davlatiga asos soldi. U 1483-yili Andijonda tug‘ilgan edi.',
    'jang',
  ],
  qala: ['Andijon qal’asi', 'Bobur o‘n ikki yoshida Farg‘ona taxtiga o‘tirdi. Poytaxti Andijon edi.', 'qala'],
  poyezd: [
    'Birinchi poyezd',
    'Temir yo‘l Andijonga 1899-yili yetib kelgan. Shundan keyin paxta va odamlar yo‘li ancha qisqardi.',
    'poyezd',
  ],
  ipak: [
    'Ipak yo‘li',
    'Karvonlar Farg‘ona vodiysi orqali o‘tgan. Temir yo‘l keyinchalik shu qadimiy yo‘nalishlarni qisqartirdi.',
    'karvon',
  ],
  madrasa: [
    'Jome madrasasi',
    '1902-yilgi kuchli zilzila shaharni deyarli vayron qilgan. Jome majmuasi esa omon qolgan binolardan.',
    'madrasa',
  ],
  otlar: [
    'Samoviy otlar',
    'Farg‘ona otlari shunchalik qadrlanganki, qadimgi Xitoyda ularni “samoviy otlar” deb atashgan.',
    'otlar',
  ],
};
// uchta buyum va ikkita rasm
export function eksponatlar(b) {
  const n = b.name;
  return (
    /temir/i.test(n)
      ? ['parovoz', 'chamadon', 'daftar', 'poyezd', 'ipak']
      : /bobur/i.test(n)
        ? ['boburnoma', 'qilich', 'koza', 'qala', 'jang']
        : ['koza', 'qilich', 'boburnoma', 'madrasa', 'otlar']
  ).map((k) => ({ k, n: E[k][0], izoh: E[k][1], m: E[k][2] }));
}
const ORGAN = 15; // har eksponat uchun tajriba

// ---------- kutubxona ----------
const KITOB = [
  { k: 'boburnoma', n: 'Boburnoma', min: 60, energy: 8, xp: 45, t: 'Bobur bilan Andijonni kezdingiz' },
  {
    k: 'qoida',
    n: 'Yo‘l harakati qoidalari',
    min: 45,
    energy: 10,
    xp: 35,
    t: 'Endi belgilarni yoddan bilasiz',
  },
  { k: 'savdo', n: 'Savdo sirlari', min: 60, energy: 12, xp: 50, t: 'Hisob-kitobni yaxshiroq tushundingiz' },
];

// ---------- vokzal ----------
export const temirmi = (b) => b.type === 'vokzal';
export const SAFAR = {
  temir: [
    { n: 'Toshkent', p: 180_000, xp: 150, t: 'Metroda yurdingiz, Chorsuni aylandingiz' },
    { n: 'Samarqand', p: 220_000, xp: 180, t: 'Registonni o‘z ko‘zingiz bilan ko‘rdingiz' },
  ],
  avto: [
    { n: 'Farg‘ona', p: 45_000, xp: 70, min: 360, t: 'Chinorlar tagida aylanib qaytdingiz' },
    { n: 'Namangan', p: 40_000, xp: 65, min: 330, t: 'Gullar shahrini ko‘rib qaytdingiz' },
  ],
};
export const MARSHRUT = 6_000;
// qatnov jadvali: [daqiqa, manzil, yo'l yoki to'xtash joyi]
export const JADVAL = {
  temir: [
    [370, 'Toshkent', 1],
    [515, 'Samarqand', 2],
    [690, 'Xonobod', 3],
    [845, 'Toshkent', 1],
    [1010, 'Buxoro', 2],
    [1150, 'Toshkent', 1],
    [1325, 'Qo‘qon', 3],
  ],
  avto: [
    [360, 'Farg‘ona', 2],
    [480, 'Namangan', 4],
    [585, 'Asaka', 1],
    [700, 'Xonobod', 3],
    [815, 'Farg‘ona', 2],
    [930, 'Qo‘qon', 5],
    [1050, 'Namangan', 4],
    [1185, 'Asaka', 1],
  ],
};
// shu vaqtdan keyingi n ta qatnov
export function qatnov(b, soat, n = 5) {
  const L = JADVAL[temirmi(b) ? 'temir' : 'avto'],
    i = L.findIndex((q) => q[0] > soat);
  return [...L.slice(i < 0 ? L.length : i), ...L].slice(0, n);
}

// ---------- amallar ----------
// true: shu joyda boshqa amal ko'rsatilmaydi
export function tashrif(b, g, add) {
  const kind = madaniyatKind(b);
  if (!kind) return false;
  const { state: s, jobs, say } = g,
    poor = (n) => (n > s.money ? 'Pul yetmaydi' : ''),
    bosh = b.bosh || b.id,
    chipta = g.chipta?.id === bosh ? g.chipta : null,
    ko = s.seen[bosh] === s.today;

  if (kind === 'kino' || kind === 'teatr') {
    const narx = NARX[kind];
    if (b.joy === 'zal') {
      add(
        chipta ? `“${chipta.q.n}”\no‘tirib tomosha qilish` : 'O‘tirib tomosha qilish',
        'chipta bilan',
        chipta ? '' : ko ? 'Bugun ko‘rdingiz. Ertaga yangi tomosha' : 'Avval kassadan chipta oling',
        () => {
          const { q } = chipta;
          g.chipta = null;
          g.tomosha(q, () => {
            s.visit(bosh, { p: 0, xp: q.xp });
            if (q.energy) s.apply({ energy: q.energy });
            s.vaqt(kind === 'kino' ? 95 : 80);
            say(`Zo‘r tomosha bo‘ldi\nTajriba +${q.xp}` + (q.energy ? ', kayfiyat ko‘tarildi' : ''), 2600);
          });
        },
      );
      return true;
    }
    for (const q of bugun(b, s.today))
      add(
        `${kind === 'kino' ? 'Film' : 'Spektakl'} “${q.n}”\n${q.j}, tajriba +${q.xp}${q.energy ? ', kuch +' + q.energy : ''}`,
        som(narx),
        chipta ? 'Chiptangiz bor, zalga kiring' : ko ? 'Bugun ko‘rdingiz. Ertaga yangi tomosha' : poor(narx),
        () => {
          s.pay(narx);
          g.chipta = { id: b.id, q };
          say('Chipta olindi. Zal kassaning orqasida', 2400);
        },
      );
    if (kind === 'kino')
      for (const it of [
        { n: 'Popkorn', p: 15_000, food: 14 },
        { n: 'Kola', p: 9_000, water: 25, energy: 6 },
      ])
        add(it.n, som(it.p), poor(it.p), () => {
          s.pay(it.p);
          s.apply(it);
          say('Maza qiling', 1200);
        });
    return false;
  }

  if (kind === 'muzey') {
    if (b.joy) {
      const k = bosh + '/' + b.joy;
      add(
        `Diqqat bilan o‘rganish\ntajriba +${ORGAN}`,
        'chipta bilan',
        s.seen[k] === s.today ? 'Bugun o‘rganib bo‘ldingiz' : ko ? '' : 'Avval kassadan chipta oling',
        () => {
          s.seen[k] = s.today;
          s.xp += ORGAN;
          s.vaqt(10);
          g.syncTime();
          const qoldi = eksponatlar(b).filter((q) => s.seen[bosh + '/' + q.k] !== s.today).length;
          say(
            qoldi ? `Tajriba +${ORGAN}. Yana ${qoldi} ta eksponat bor` : 'Muzeyni to‘liq ko‘rib chiqdingiz',
            1900,
          );
        },
      );
      return true;
    }
    add(
      'Muzeyni ko‘rish\neksponatlar yoniga boring',
      som(NARX.muzey),
      ko ? 'Chiptangiz bor, aylanib ko‘ring' : poor(NARX.muzey),
      () =>
        s.visit(b.id, { p: NARX.muzey, xp: 20 }) &&
        say('Chipta olindi. Eksponatlar yoniga boring\nTajriba +20', 2400),
    );
    return false;
  }

  if (kind === 'kutubxona') {
    if (b.joy !== 'oqish') {
      add(
        'Kutubxonaga a’zo bo‘lish\nkitoblar bepul o‘qiladi',
        som(NARX.azo),
        s.seen.azo !== undefined ? 'A’zosiz. Kitobni o‘qish stolida oling' : poor(NARX.azo),
        () => {
          s.pay(NARX.azo);
          s.seen.azo = s.today;
          say('A’zolik kartasi tayyor. O‘qish stoliga o‘tiring', 2200);
        },
      );
      return false;
    }
    for (const q of KITOB)
      add(
        `“${q.n}”\ntajriba +${q.xp}`,
        `${q.min} daqiqa`,
        s.seen.azo === undefined
          ? 'Avval a’zo bo‘ling'
          : s.seen['kitob-' + q.k] === s.today
            ? 'Bugungi bobni o‘qib bo‘ldingiz'
            : s.energy < 20
              ? 'Juda charchagansiz'
              : '',
        () =>
          g.yotqiz(
            `“${q.n}” o‘qiyapsiz`,
            () => {
              s.seen['kitob-' + q.k] = s.today;
              s.apply({ energy: -q.energy });
              s.xp += q.xp;
              s.count('visit');
              s.vaqt(q.min);
              g.syncTime();
              say(`${q.t}\nTajriba +${q.xp}`, 2400);
            },
            false,
          ),
      );
    return true;
  }

  // vokzal
  if (b.joy === 'bufet') {
    for (const it of [
      { n: 'Issiq choy', p: 5_000, water: 30, energy: 4 },
      { n: 'Somsa', p: 10_000, food: 26 },
      { n: 'Yo‘lga lochira', p: 12_000, food: 32 },
    ])
      add(it.n, som(it.p), poor(it.p), () => {
        s.pay(it.p);
        s.apply(it);
        if (it.food) s.count('eat');
        say('Oq yo‘l', 1200);
      });
    return true;
  }
  const band = jobs.cur
    ? 'Avval buyurtmangizni tugating'
    : jobs.band?.()
      ? 'Avval topshirig‘ingizni tugating'
      : '';
  for (const q of SAFAR[temirmi(b) ? 'temir' : 'avto'])
    add(
      `${q.n}ga borib kelish\ntajriba +${q.xp}, ${q.min ? 'kechgacha' : 'ertaga qaytasiz'}`,
      som(q.p),
      band ||
        (s.seen.safar === s.today
          ? 'Bugun safardan qaytdingiz'
          : s.energy < 35
            ? 'Safarga kuchingiz yetmaydi'
            : poor(q.p)),
      () => {
        s.pay(q.p);
        g.yotqiz(`${temirmi(b) ? 'Poyezd' : 'Avtobus'} ${q.n}ga yo‘l oldi`, () => {
          s.seen.safar = s.today;
          s.xp += q.xp;
          s.count('visit');
          for (const k of ['food', 'water']) s[k] = Math.max(20, s[k] - 30);
          s.energy = Math.max(15, s.energy - 25);
          if (q.min) s.vaqt(q.min);
          else {
            if (s.clock < 9 * 60) s.day++; // tongda ketsa ham ertasiga qaytadi
            s.setClock(9 * 60);
          }
          g.syncTime();
          say(`${q.t}\nTajriba +${q.xp}`, 3000);
        });
      },
    );
  for (const q of g.vokzallar?.(b) || [])
    add(`Marshrutka: ${q.name}\nmashina shu yerda qoladi`, som(MARSHRUT), band || poor(MARSHRUT), () => {
      s.pay(MARSHRUT);
      g.bor(`Marshrutka ${q.name} tomon ketyapti`, q);
    });
  return false;
}

const soat = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
// Oynadagi qatorlar: eksponat izohi, yaqin qatnovlar
export const korgazma = (b, s) =>
  b.izoh
    ? [['Tavsif', b.izoh]]
    : madaniyatKind(b) === 'vokzal' && !b.joy
      ? qatnov(b, s.clock, 3).map(([m, n, y]) => [soat(m), `${n}, ${y}-${temirmi(b) ? 'yo‘l' : 'joy'}`])
      : [];

// ---------- xonalar ----------
// jihoz: [eni, balandligi, chuqurligi, uchburchak chegarasi]
export const MAD_JIHOZ = {
  kreslo_qator: [1.8, 1, 0.7, 700],
  kino_ekran: [6, 3, 0.2, 100],
  sahna_pardasi: [1.5, 3.6, 0.35, 500],
  sahna_chirogi: [0.4, 0.5, 0.45, 250],
  popkorn_apparati: [0.7, 1.7, 0.55, 500],
  qogirchoq: [0.4, 0.8, 0.2, 500],
  vitrina_muzey: [1.2, 1.1, 0.6, 300],
  eksponat_koza: [0.34, 0.5, 0.34, 400],
  eksponat_qilich: [0.9, 0.25, 0.2, 300],
  eksponat_kitob: [0.45, 0.22, 0.35, 250],
  eksponat_parovoz: [1.6, 0.62, 0.4, 900],
  arqon_tosiq: [1.5, 0.95, 0.32, 350],
  kitob_javoni: [1.2, 2.2, 0.4, 800],
  oqish_stoli: [1.6, 1.15, 0.8, 450],
  jadval_tablo: [2.4, 1.1, 0.12, 120],
  bagaj_skaneri: [2.2, 1.5, 0.9, 500],
  chamadon: [0.45, 0.75, 0.28, 250],
};
export const MAD_SIZE = {
  kino: { w: 6.4, b: 10, f: 5.4, h: 4.9 },
  teatr: { w: 6.4, b: 10, f: 5.4, h: 4.9 },
  muzey: { w: 7, b: 5, f: 5.6, h: 3.8 },
  kutubxona: { w: 6.8, b: 4.8, f: 5.6, h: 3.6 },
  vokzal: { w: 8.4, b: 4.2, f: 7.2, h: 4.6 },
};
const P = Math.PI / 2,
  QIZIL = 0x8c1f2c,
  QIZIL2 = 0x6e1622,
  YOG = 0x7a4f2e,
  YOG2 = 0x5e3b21,
  TILLA = 0xd9a93c,
  QORA = 0x22262b,
  TEMIR = 0x8b949b,
  KOK = 0x1d3f73;
// Model bo'lmaganda o'rniga turadigan shakllar (q: quti, c: ustun)
const SHAKL = {
  kreslo_qator(q) {
    for (const x of [-0.58, 0, 0.58]) {
      q(0.5, 0.12, 0.5, x, 0.34, 0.06, QIZIL);
      q(0.5, 0.62, 0.1, x, 0.38, -0.26, QIZIL);
    }
    for (const x of [-0.87, -0.29, 0.29, 0.87]) q(0.06, 0.64, 0.6, x, 0, 0, YOG2);
  },
  kino_ekran(q) {
    q(6, 3, 0.12, 0, 0, -0.04, 0x0c0d10);
    q(5.7, 2.7, 0.02, 0, 0.15, 0.04, 0xf2f2ee);
  },
  sahna_pardasi(q) {
    for (let i = 0; i < 9; i++)
      q(0.17, 3.6, i % 2 ? 0.3 : 0.18, -0.667 + i * 0.1667, 0, i % 2 ? 0.02 : -0.05, i % 2 ? QIZIL : QIZIL2);
    q(1.5, 0.12, 0.34, 0, 0.1, 0, TILLA);
  },
  sahna_chirogi(q) {
    q(0.3, 0.28, 0.4, 0, 0.02, 0, QORA);
    q(0.24, 0.2, 0.03, 0, 0.05, 0.21, 0xffefb8);
    for (const s of [-1, 1]) q(0.03, 0.36, 0.05, s * 0.18, 0.14, 0, TEMIR);
  },
  popkorn_apparati(q, c) {
    q(0.66, 0.66, 0.5, 0, 0.14, 0, 0xc4232c);
    for (const s of [-1, 1]) c(0.1, 0.05, s * 0.25, 0.02, 0.1, QORA, 10);
    for (const a of [-1, 1]) for (const e of [-1, 1]) q(0.04, 0.72, 0.04, a * 0.31, 0.8, e * 0.23, 0xe9c34a);
    q(0.58, 0.26, 0.42, 0, 0.8, 0, 0xf7e6ae);
    q(0.7, 0.18, 0.55, 0, 1.52, 0, 0xc4232c);
  },
  qogirchoq(q, c) {
    q(0.16, 0.24, 0.1, 0, 0.2, 0, 0x2f6fa8);
    for (const s of [-1, 1]) {
      q(0.06, 0.2, 0.07, s * 0.045, 0, 0, QORA);
      q(0.05, 0.2, 0.06, s * 0.13, 0.24, 0, 0x2f6fa8);
      c(0.004, 0.36, s * 0.13, 0.42, 0, 0xd8d8d0, 4);
    }
    c(0.075, 0.13, 0, 0.45, 0, 0xe0b088, 12);
    c(0.08, 0.05, 0, 0.57, 0, QORA, 4);
    q(0.4, 0.02, 0.04, 0, 0.78, 0, YOG);
  },
  vitrina_muzey(q) {
    for (const a of [-1, 1]) for (const e of [-1, 1]) q(0.06, 0.74, 0.06, a * 0.55, 0, e * 0.25, YOG2);
    q(1.2, 0.08, 0.6, 0, 0.72, 0, YOG);
    for (const a of [-1, 1]) for (const e of [-1, 1]) q(0.02, 0.3, 0.02, a * 0.58, 0.8, e * 0.28, TEMIR);
    for (const e of [-1, 1]) q(1.2, 0.02, 0.02, 0, 1.08, e * 0.28, TEMIR);
  },
  eksponat_koza(q, c) {
    c(0.09, 0.05, 0, 0, 0, 0x2a78a8, 16);
    c(0.17, 0.2, 0, 0.05, 0, 0xf1efe6, 16);
    c(0.15, 0.06, 0, 0.14, 0, 0x2a78a8, 16);
    c(0.11, 0.1, 0, 0.25, 0, 0x2a78a8, 16);
    c(0.06, 0.15, 0, 0.35, 0, 0xf1efe6, 14);
  },
  eksponat_qilich(q) {
    q(0.7, 0.04, 0.2, 0, 0, 0, YOG2);
    for (const s of [-1, 1]) q(0.03, 0.18, 0.1, s * 0.24, 0.04, 0, YOG2);
    q(0.66, 0.03, 0.015, 0.1, 0.2, 0.03, 0xd5dade);
    q(0.16, 0.035, 0.03, -0.32, 0.2, 0.03, QORA);
    q(0.03, 0.1, 0.05, -0.23, 0.165, 0.03, TILLA);
    q(0.7, 0.04, 0.02, 0.05, 0.11, 0.05, 0x3b2418);
  },
  eksponat_kitob(q) {
    q(0.45, 0.05, 0.35, 0, 0, 0, YOG2);
    for (const s of [-1, 1]) {
      q(0.2, 0.05, 0.28, s * 0.105, 0.07, 0, 0xefe2bd);
      for (let i = 0; i < 5; i++) q(0.14, 0.004, 0.014, s * 0.105, 0.12, -0.09 + i * 0.045, 0x4a3826);
    }
  },
  eksponat_parovoz(q, c) {
    q(1.6, 0.05, 0.4, 0, 0, 0, YOG2);
    q(0.34, 0.42, 0.3, -0.5, 0.14, 0, QORA);
    q(0.84, 0.24, 0.24, 0.1, 0.18, 0, 0x2b2f32);
    c(0.05, 0.2, 0.38, 0.42, 0, QORA, 12);
    for (const x of [-0.5, -0.2, 0.1, 0.4])
      for (const s of [-1, 1]) q(0.17, 0.17, 0.03, x, 0.05, s * 0.15, 0x9c2a22);
    q(0.1, 0.1, 0.28, 0.6, 0.08, 0, 0x9c2a22);
  },
  arqon_tosiq(q, c) {
    for (const s of [-1, 1]) {
      c(0.15, 0.03, s * 0.59, 0, 0, TILLA, 16);
      c(0.022, 0.86, s * 0.59, 0.03, 0, TILLA, 8);
      c(0.04, 0.06, s * 0.59, 0.89, 0, TILLA, 10);
    }
    for (let i = 0; i < 8; i++) {
      const k = (i + 0.5) / 4 - 1;
      q(0.16, 0.035, 0.035, k * 0.58, 0.58 + k * k * 0.22, 0, 0xa3202c);
    }
  },
  kitob_javoni(q) {
    q(1.2, 2.2, 0.03, 0, 0, -0.18, YOG2);
    for (const s of [-1, 1]) q(0.04, 2.2, 0.4, s * 0.58, 0, 0, YOG);
    for (let r = 0; r < 6; r++) q(1.12, 0.04, 0.38, 0, 0.06 + r * 0.42, 0, YOG);
    for (let r = 0; r < 5; r++)
      for (let i = 0; i < 12; i++)
        q(
          0.075,
          0.24 + ((i * 7 + r) % 4) * 0.03,
          0.24,
          -0.5 + i * 0.091,
          0.1 + r * 0.42,
          0,
          [0x8c2f39, 0x24507f, 0x3d6b4a, 0xc79a3a, 0xe3ddcf, 0x4a3a5e][(i * 5 + r * 3) % 6],
        );
  },
  oqish_stoli(q, c) {
    q(1.6, 0.05, 0.8, 0, 0.71, 0, YOG);
    for (const s of [-1, 1]) q(0.06, 0.71, 0.66, s * 0.72, 0, 0, YOG2);
    c(0.07, 0.03, 0.5, 0.76, -0.2, TILLA, 12);
    c(0.012, 0.26, 0.5, 0.78, -0.2, TILLA, 6);
    q(0.34, 0.1, 0.16, 0.5, 1.03, -0.16, 0x1f7a4a);
    for (const s of [-1, 1]) q(0.17, 0.03, 0.24, -0.15 + s * 0.09, 0.76, 0.1, 0xf1ead6);
  },
  jadval_tablo(q) {
    q(2.4, 1.1, 0.08, 0, 0, -0.02, QORA);
    q(2.3, 1, 0.02, 0, 0.05, 0.03, 0x0c2146);
  },
  bagaj_skaneri(q) {
    q(2.2, 0.62, 0.8, 0, 0, 0, 0xb9c0c6);
    q(2.2, 0.03, 0.56, 0, 0.62, 0, QORA);
    for (const s of [-1, 1]) q(1.1, 0.6, 0.14, 0, 0.64, s * 0.37, 0xd6dbdf);
    q(1.1, 0.24, 0.9, 0, 1.24, 0, KOK);
  },
  chamadon(q, c) {
    q(0.42, 0.56, 0.24, 0, 0.05, 0, 0x8a5f38);
    for (const y of [0.16, 0.42]) q(0.44, 0.04, 0.26, 0, y, 0, 0x4a3018);
    for (const s of [-1, 1]) q(0.02, 0.14, 0.02, s * 0.1, 0.61, 0, TEMIR);
    q(0.24, 0.03, 0.03, 0, 0.72, 0, QORA);
  },
};
jihozQosh(MAD_JIHOZ, SHAKL);

// ichki past devor, x bo'ylab
function devor(k, x0, x1, z, h = 1.15) {
  const x = (x0 + x1) / 2,
    w = x1 - x0;
  k.box(w, h, 0.1, x, 0, z, 0xf1ece2);
  k.box(w + 0.04, 0.05, 0.14, x, h, z, 0xb98a58);
  k.block(w, 0.14, x, z, h + 0.05);
}
function kassa(k, L, col) {
  for (const x of L) {
    qoy(k, 'oyna_stoli', x, -1.35);
    k.oyna(1.48, 0.72, x, 1.27, -1.35);
    k.people.push([x, -2.05, 0, col, { xodim: 1 }]);
  }
}
const orindiq = (k, x, z, ry = Math.PI, col) => {
  qoy(k, 'kutish_qator', x, z, ry);
  if (col) k.people.push([x + 0.25, z, ry, col, { otir: 1 }]);
};
// Kino va teatr: kirishda kassa, orqasida zal
function zal(k, S, b, kun) {
  k.people = [];
  kassa(k, [-0.8, 0.8], 0x7a1f2c);
  k.nom = [0, 3.5, -1.4, 3.2];
  devor(k, -4.8, 4.8, -2.8);
  const R = [-4.2, -5.3, -6.4];
  R.forEach((z, r) => {
    for (const x of [-3.4, -1.55, 1.55, 3.4]) qoy(k, 'kreslo_qator', x, z, Math.PI);
    for (const [x, c] of [
      [
        [-3.4, 0x7a2f33],
        [2.13, 0x3b5a44],
      ],
      [
        [-3.98, 0x5a6f95],
        [3.4, 0x8a6a3a],
      ],
      [
        [-0.97, 0x64406e],
        [1.55, 0x24507f],
        [3.98, 0x7a4a2a],
      ],
    ][r])
      k.people.push([x, z, Math.PI, c, { otir: 1 }]);
  });
  k.spots = [{ x: 0, z: -5, r: 1.5, joy: 'zal', n: 'Zal' }];
  k.joy = [0, -5.3]; // tomosha shu yerdan, sahnaga to'g'ri qarab ko'riladi
  for (const s of [-1, 1]) {
    orindiq(k, s * 3.2, S.f - 0.4, Math.PI, s > 0 ? 0x8a6a3a : 0x3b5a44);
    k.plant(s * (S.w - 0.45), S.f - 0.5, 1.3);
    qoy(k, 'arqon_tosiq', s * 2.9, -1.5);
  }
  // afishalar: kun tartibidagi tomoshalar
  bugun(b, kun).forEach((q, i) =>
    k.rasmlar.push({
      afisha: [q.n, q.j, q.fon || q.kadr[0][0]],
      w: 1.5,
      h: 2.1,
      x: (i ? 1 : -1) * (S.w - 0.03),
      y: 0.8,
      z: 1.2,
      ry: i ? -P : P,
    }),
  );
}
export const MADANIYAT = {
  kino(k, S, b, seed, kun) {
    zal(k, S, b, kun);
    qoy(k, 'popkorn_apparati', 2.1, -2.3);
    qoy(k, 'kino_ekran', 0, -S.b + 0.12, 0, { y: 1.05 });
    k.ekran = { w: 5.82, h: 2.82, x: 0, y: 1.14, z: -S.b + 0.245 };
    k.block(S.w * 2, 0.5, 0, -S.b + 0.25);
  },
  teatr(k, S, b, seed, kun) {
    zal(k, S, b, kun);
    const z = -S.b;
    k.box(S.w * 2, 0.7, 2.5, 0, 0, z + 1.25, YOG);
    k.box(S.w * 2, 0.06, 0.06, 0, 0.64, z + 2.51, TILLA);
    k.block(S.w * 2, 2.5, 0, z + 1.25, 0.7);
    k.ekran = { w: S.w * 2 - 0.3, h: 3.6, x: 0, y: 0.7, z: z + 0.03 };
    // parda: 8 bo'lak, ochilganda chetga yig'iladi
    for (let i = 0; i < 8; i++)
      qoy((k.qismlar['parda' + i] = k.sub()), 'sahna_pardasi', 0, 0, 0, { tos: false });
    k.box(S.w * 2, 0.62, 0.3, 0, 4.28, z + 2.1, QIZIL2);
    k.box(S.w * 2, 0.08, 0.32, 0, 4.24, z + 2.1, TILLA);
    for (const x of [-4.2, -1.4, 1.4, 4.2]) qoy(k, 'sahna_chirogi', x, z + 3.1, Math.PI, { y: 4.2 });
    k.box(S.w * 2, 0.05, 0.05, 0, 4.72, z + 3.1, TEMIR);
    if (qogirchoqmi(b))
      for (let i = 0; i < 3; i++)
        qoy((k.qismlar['qogirchoq' + i] = k.sub()), 'qogirchoq', 0, 0, 0, { tos: false });
  },
  muzey(k, S, b) {
    k.people = [];
    kassa(k, [0], 0x3a4a5e);
    const L = eksponatlar(b);
    k.spots = [];
    const spot = (i, x, z) => k.spots.push({ x, z, r: 1.05, joy: L[i].k, n: L[i].n, izoh: L[i].izoh });
    // uchta buyum: kichigi vitrinada, kattasi supada
    [
      [-4.6, -0.6],
      [4.6, -0.6],
      [-4.6, 2.4],
    ].forEach(([x, z], i) => {
      const m = L[i].m,
        [w, h, d] = MAD_JIHOZ[m];
      if (h < 0.28) {
        qoy(k, 'vitrina_muzey', x, z);
        qoy(k, m, x, z, 0, { y: 0.8 });
        for (const e of [-1, 1]) k.oyna(1.14, 0.27, x, 0.81, z + e * 0.28);
      } else {
        const y = m === 'chamadon' ? 0.4 : 0.85;
        k.box(w + 0.3, y, d + 0.3, x, 0, z, 0xe9e3d5);
        k.box(w + 0.34, 0.04, d + 0.34, x, y, z, YOG);
        k.block(w + 0.34, d + 0.34, x, z, y);
        qoy(k, m, x, z, 0, { y: y + 0.04 });
      }
      spot(i, x, z + 1);
    });
    // rasmlar orqa devorda, oldida arqon
    [-3.4, 3.4].forEach((x, j) => {
      k.rasmlar.push({ rasm: L[3 + j].m, w: 2.6, h: 1.52, x, y: 1.25, z: -S.b + 0.05, ry: 0, ramka: 1 });
      qoy(k, 'arqon_tosiq', x, -S.b + 0.75);
      spot(3 + j, x, -S.b + 1.75);
    });
    qoy(k, 'sud_skameykasi', 4.6, 2.4, Math.PI);
    k.people.push(
      [4.3, 2.4, Math.PI, 0x8a6a3a, { otir: 1 }],
      [-3, 0.4, -2.4, 0x7a2f33],
      [3.1, 0.7, 1.9, 0x3b5a44],
    );
    for (const s of [-1, 1]) {
      orindiq(k, s * 3.2, S.f - 0.4);
      k.plant(s * (S.w - 0.45), S.f - 0.5, 1.3);
      k.plant(s * (S.w - 0.45), -S.b + 0.45, 1.3);
    }
  },
  kutubxona(k, S) {
    k.counter(2.6, -1.35, 0x6b4327);
    k.till(0.8, -1.35);
    k.people = [[-0.3, -2.05, 0, 0x4a5a70, { xodim: 1 }]];
    for (let i = 0; i < 11; i++) qoy(k, 'kitob_javoni', -6.1 + i * 1.22, -S.b + 0.22);
    // o'ng tomonda ikki qator javon, orasidan yurish mumkin
    for (const x of [3.4, 5.4])
      for (const z of [-2, -0.78]) for (const s of [-1, 1]) qoy(k, 'kitob_javoni', x + s * 0.21, z, s * P);
    for (const [x, z, c] of [
      [-4.9, -1.7, 0x7a2f33],
      [-4.9, 0.5, 0],
      [-4.9, 2.7, 0x3b5a44],
      [4.4, 2.4, 0x64406e],
    ]) {
      qoy(k, 'oqish_stoli', x, z);
      k.chair(x - 0.15, z + 0.72, Math.PI, 0x6b4a2c);
      if (c) k.people.push([x - 0.15, z + 0.72, Math.PI, c, { otir: 1 }]);
    }
    k.spots = [{ x: -3.5, z: 0.7, r: 1.15, joy: 'oqish', n: 'O‘qish stoli' }];
    k.signs = [
      ['O‘qish zali', -4.9, 0.4],
      ['Kitob fondi', 4.4, 0],
    ];
    for (const s of [-1, 1]) k.plant(s * (S.w - 0.45), S.f - 0.5, 1.3);
    orindiq(k, 2.9, S.f - 0.4);
    orindiq(k, -2.9, S.f - 0.4);
  },
  vokzal(k, S, b) {
    k.people = [];
    kassa(k, [-1.62, 0, 1.62], temirmi(b) ? 0x1f3a63 : 0x3a5f4a);
    k.nom = [0, 4.15, -S.b + 0.12, 3.4];
    qoy(k, 'jadval_tablo', 0, -S.b + 0.07, 0, { y: 2.6 });
    k.ekran = { w: 2.26, h: 0.98, x: 0, y: 2.66, z: -S.b + 0.15 };
    // kutish zali
    for (const [x, z, c] of [
      [-3.5, 0.7, 0x7a2f33],
      [-5.6, 0.7, 0x24507f],
      [-3.5, 2.1, 0],
      [-5.6, 2.1, 0x8a6a3a],
      [3.6, 1.5, 0x3b5a44],
      [5.7, 1.5, 0x64406e],
    ])
      orindiq(k, x, z, Math.PI, c);
    for (const [x, z] of [
      [-2.15, 0.75],
      [-4.55, 2.75],
      [7.1, 1.5],
    ])
      qoy(k, 'chamadon', x, z, 0.4);
    // tekshiruv: kirish yo'lidan chetda, kassadagi o'yinchining orqasini to'smaydi
    qoy(k, 'metall_detektor', 2.3, 3.35, 0, { tos: false });
    for (const s of [-1, 1]) k.block(0.1, 0.6, 2.3 + s * 0.45, 3.35, 2.2);
    qoy(k, 'bagaj_skaneri', 4, 3.35);
    k.people.push([1.45, 3.5, -0.5, 0x1f3a63, { xodim: 1 }]);
    // bufet
    k.counter(2.4, -2.3, 0xb5541c, 6.1);
    k.till(6.9, -2.3);
    k.shelf(6.1, -S.b + 0.3, 2.7, 0, [0xd23b32, 0xf0b429, 0x3a9d5d, 0xf4f1e8], 11, 1.4);
    k.people.push([5.8, -3.05, 0, 0xb5541c, { xodim: 1 }]);
    k.spots = [{ x: 6.1, z: -1.4, r: 1.1, joy: 'bufet', n: 'Bufet' }];
    k.signs = [
      ['Bufet', 6.1, -1.9],
      ['Kutish zali', -4.5, 0],
    ];
    qoy(k, 'tolov_terminali', -S.w + 0.28, -1.2, P);
    qoy(k, 'suv_kuler', -S.w + 0.22, -0.3, P);
    for (const s of [-1, 1]) {
      orindiq(k, s * 3.4, S.f - 0.4);
      k.plant(s * (S.w - 0.45), S.f - 0.5, 1.4);
      k.plant(s * 3.1, -S.b + 0.45, 1.3);
    }
  },
};
