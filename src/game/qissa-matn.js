// Qissa: "Katta to'y". Qahramonlar, boblar va suhbatlar. Mantiqi: qissa.js, ko'rinishi: src/qissa-view.js
//
// Joy yozuvi: { b: biznes id, t: 'yol' | 'yon', r: [eng yaqin, eng uzoq] }
//   yol: eshikka yaqin yo'l cheti, mashinada boriladi. yon: eshik atrofidagi bo'sh joy, piyoda boriladi
// Qadamlar:
//   gap    { kim, L: [[kim, gap], ...] }          qahramon bilan gaplashish ('siz': o'yinchi)
//   ol     { kim yoki mehmon, joy }               yo'lovchini mashinaga olish
//   bor    { joy, sek?, avayla? }                 mashinada yetib borish. sek: vaqt qanchalik mo'l (1 oddiy)
//   yuk    { nima, n, dan, ga }                   qo'lda tashish. joy, 'mashina' yoki { kim } bo'ladi
//   poyga  { J: [joylar], sek }                   nuqtalardan ketma-ket o'tish
//   top    { nima, joy, R }                       R metrli doira ichidan qidirib topish
//   tez    { on }                                 tez yordam mashinasiga o'tish va topshirish

const V = (b, t = 'yol', r) => ({ b, t, r });
export const TOYXONA = V('restoran-5', 'yol');

export const KIM = {
  rustam: {
    n: 'Rustam aka',
    ish: 'Taksi parki boshlig‘i',
    tur: 'erkak',
    rang: 0x2f4f7a,
    joy: V('vokzal', 'yon', [5, 14]),
  },
  xolida: {
    n: 'Xolida opa',
    ish: 'Bozordagi nonvoy',
    tur: 'onaxon',
    rang: 0xc2324a,
    joy: V('yangi-bozor', 'yon', [5, 14]),
  },
  dilnoza: {
    n: 'Dilnoza',
    ish: 'Tez yordam shifokori',
    tur: 'ayol',
    rang: 0xf4f8f8,
    joy: V('shifoxona-26', 'yon', [4, 12]),
  },
  temur: {
    n: 'Temur',
    ish: 'Jasurning ukasi',
    tur: 'bola',
    rang: 0xcf4a3a,
    joy: V('park-1', 'yon', [5, 14]),
  },
  jasur: {
    n: 'Jasur',
    ish: 'Kuyov bola',
    tur: 'yigit',
    rang: 0x1f2226,
    joy: V('navruz-mall-1', 'yon', [5, 14]),
  },
  karim: {
    n: 'Usta Karim',
    ish: 'Eski shahar ustasi',
    tur: 'otaxon',
    rang: 0x24405f,
    joy: V('dehqon-bozori', 'yon', [5, 14]),
  },
};

export const YUK = {
  yashik: 'yashik',
  osh: 'osh',
  qop: 'un qopi',
  quti: 'tort',
  gul: 'guldasta',
  non: 'savat non',
};

export const BOB = [
  {
    id: 'sinov',
    n: 'Yangi haydovchi',
    kim: 'rustam',
    pay: 300_000,
    L: [
      [
        'rustam',
        'Assalomu alaykum! Yangi haydovchi siz bo‘lasizmi? Men Rustam akangiz, shu yerdagi taksi parkining boshlig‘iman.',
      ],
      ['siz', 'Vaalaykum assalom. Ha, shaharga endi keldim, ish qidiryapman.'],
      [
        'rustam',
        'Unda bitta sinovim bor. Yangi bozorga vaqtida yetib boring. U yerda Xolida opa non sotadi, salomimni ayting.',
      ],
      ['rustam', 'Ko‘chani yaxshi bilsangiz, ish topiladi. Tayyormisiz?'],
    ],
    Q: [
      { t: 'bor', joy: V('yangi-bozor'), sek: 1.3 },
      {
        t: 'gap',
        kim: 'xolida',
        L: [
          ['xolida', 'Keling, bolam! Rustam yubordimi sizni? Ko‘zingizdan halol odamga o‘xshaysiz.'],
          ['siz', 'Rahmat, opa. Rustam aka salom aytdi.'],
          [
            'xolida',
            'Salomat bo‘lsin. Yaqinda qizimning to‘yi, qo‘lim qo‘limga tegmayapti. Yordamingiz kerak bo‘ladi.',
          ],
        ],
      },
    ],
  },
  {
    id: 'yashik',
    n: 'Bozor yuki',
    kim: 'xolida',
    pay: 400_000,
    L: [
      [
        'xolida',
        'Dehqonlar pomidor tashlab ketishdi, to‘rt yashik. Hammasi chekkada turibdi, belim og‘riydi.',
      ],
      ['xolida', 'Shularni do‘konim yoniga olib kelib bering. Sekin ko‘taring, yugurmang.'],
    ],
    Q: [
      { t: 'yuk', nima: 'yashik', n: 4, dan: V('yangi-bozor', 'yon', [18, 34]), ga: { kim: 'xolida' } },
      {
        t: 'gap',
        kim: 'xolida',
        L: [
          ['xolida', 'Barakalla, qo‘lingiz dard ko‘rmasin! Bu pomidorlar to‘y oshiga, achchiq-chuchukka.'],
          [
            'xolida',
            'Qizim Dilnoza Jasurga turmushga chiqyapti. Jasur Usta Karimning nevarasi, eski shahardan.',
          ],
        ],
      },
    ],
  },
  {
    id: 'osh',
    n: 'Issiq osh',
    kim: 'xolida',
    pay: 500_000,
    L: [
      ['xolida', 'Dilnozam tez yordamda ishlaydi. Kechadan beri navbatchilikda, hali tuz totmagan.'],
      ['xolida', 'Mana, osh damladim. Sovumasdan yetkazing. Keskin haydamang, lagandan to‘kilib ketadi.'],
    ],
    Q: [
      { t: 'yuk', nima: 'osh', n: 1, dan: { kim: 'xolida' }, ga: 'mashina' },
      { t: 'bor', joy: V('shifoxona-26'), sek: 1.15, avayla: 'Osh butunligi' },
      { t: 'yuk', nima: 'osh', n: 1, dan: 'mashina', ga: { kim: 'dilnoza' } },
      {
        t: 'gap',
        kim: 'dilnoza',
        L: [
          ['dilnoza', 'Voy, onamning oshi! Rahmat sizga, hali issiq ekan.'],
          [
            'dilnoza',
            'Siz yaxshi haydaysiz. Haydovchimiz kasal bo‘lib qoldi, bir smena yordam berolmaysizmi?',
          ],
        ],
      },
    ],
  },
  {
    id: 'navbat',
    n: '103',
    kim: 'dilnoza',
    pay: 900_000,
    L: [
      [
        'dilnoza',
        'Chaqiriq keldi, lekin mashinani haydaydigan odam yo‘q. Siz haydaysiz, men bemorga qarayman.',
      ],
      [
        'dilnoza',
        'Sirena yoniq bo‘ladi, mashinalar yo‘l beradi. Qizil chiroqda ham o‘tsa bo‘ladi. Faqat birovni urib yubormang!',
      ],
    ],
    Q: [
      { t: 'tez', on: true },
      { t: 'ol', mehmon: ['otaxon', 'Bemor'], joy: V('kafe-48'), sek: 1 },
      { t: 'bor', joy: 'shifoxona', sek: 1, avayla: 'Bemor holati' },
      { t: 'tez', on: false },
      {
        t: 'gap',
        kim: 'dilnoza',
        L: [
          ['dilnoza', 'Ulgurdik. Shifokorlar bemorning ahvoli yaxshi deyishdi. Sizga rahmat!'],
          ['dilnoza', 'Xohlasangiz, keyin ham navbatga chiqishingiz mumkin. Haydovchi bizga doim kerak.'],
        ],
      },
    ],
  },
  {
    id: 'uzuk',
    n: 'Yo‘qolgan uzuk',
    kim: 'temur',
    pay: 400_000,
    L: [
      ['temur', 'Aka, aka! Yordam bering, faqat Jasur akamga aytmang!'],
      ['siz', 'Nima bo‘ldi, ukam?'],
      [
        'temur',
        'To‘y uzugini menga ishonib berishgandi. Shu yerda o‘ynab yurib, qutichasini tushirib qo‘yibman!',
      ],
      ['temur', 'Bog‘ning shu atrofida bo‘lishi kerak. Yaltirab turadi, topib bering, iltimos!'],
    ],
    Q: [
      { t: 'top', nima: 'uzuk', joy: V('park-1', 'yon', [22, 45]), R: 26 },
      {
        t: 'gap',
        kim: 'temur',
        L: [
          ['temur', 'Topdingizmi? Ura! Endi uni qo‘limdan qo‘ymayman.'],
          [
            'temur',
            'Akam Navruz Mall oldida do‘stlari bilan turibdi. Siz zo‘r haydovchi ekansiz deb aytaman!',
          ],
        ],
      },
    ],
  },
  {
    id: 'poyga',
    n: 'To‘y karvoni',
    kim: 'jasur',
    pay: 1_000_000,
    L: [
      ['jasur', 'Temurning do‘sti siz ekansiz-da! To‘y karvonining boshida yuradigan haydovchi qidiryapman.'],
      [
        'jasur',
        'Karvon kechiksa, butun to‘y kechikadi. Shaharni aylanib chiqing, yo‘lni qanchalik bilishingizni ko‘ray.',
      ],
      ['jasur', 'Beshta nuqtadan vaqtida o‘tsangiz, karvon sizniki. Radar va patrulni unutmang!'],
    ],
    Q: [
      {
        t: 'poyga',
        J: [V('avtovokzal-2'), V('mehmonxona-9'), V('ibodatxona-1'), V('restoran-30'), V('navruz-mall-1')],
        sek: 1,
      },
      {
        t: 'gap',
        kim: 'jasur',
        L: [
          ['jasur', 'Qoyil! Endi karvon boshida siz yurasiz, gap tamom.'],
          ['jasur', 'Bobom Usta Karim eski shaharda sizni kutyapti. To‘y noniga un olib borish kerak ekan.'],
        ],
      },
    ],
  },
  {
    id: 'un',
    n: 'To‘y noni',
    kim: 'karim',
    pay: 900_000,
    L: [
      [
        'karim',
        'Xush kelibsiz, bolam. Men bu mahallada ellik yil ustachilik qilganman, lekin to‘y tashvishi boshqacha bo‘larkan.',
      ],
      [
        'karim',
        'Uch qop un oldim. Devonaboy masjidi yonidagi tandirga yetkazish kerak. Mahalla ayollari ertaga non yopadi.',
      ],
      ['karim', 'Siz ortib olguncha men o‘sha yerga borib turaman.'],
    ],
    Q: [
      { t: 'yuk', nima: 'qop', n: 3, dan: { kim: 'karim' }, ga: 'mashina' },
      { t: 'bor', joy: V('devonaboy'), joyda: { karim: V('devonaboy', 'yon', [8, 36]) } },
      { t: 'yuk', nima: 'qop', n: 3, dan: 'mashina', ga: { kim: 'karim' } },
      {
        t: 'gap',
        kim: 'karim',
        L: [
          [
            'karim',
            'Rahmat, umringizdan baraka toping. Bu masjidning yog‘och ustunlarini ustozlarim o‘ygan.',
          ],
          ['karim', 'Nevaram Jasur baxtli bo‘lsin deb bir sandiq yasayapman. Hali ishim ko‘p.'],
        ],
      },
    ],
  },
  {
    id: 'mehmon',
    n: 'Uzoqdan kelgan mehmonlar',
    kim: 'rustam',
    pay: 800_000,
    L: [
      ['rustam', 'Eshitdim, to‘yga rosa yordam beryapsiz. Jasurning tog‘asi Toshkentdan avtobusda kelibdi.'],
      [
        'rustam',
        'Avtovokzaldan olib, Toshkent mehmonxonasiga eltib qo‘ying. Odamlar charchagan, silkitmang.',
      ],
    ],
    Q: [
      { t: 'ol', mehmon: ['erkak', 'Tog‘a'], joy: V('avtovokzal-1') },
      { t: 'bor', joy: V('mehmonxona-13'), sek: 1.2, avayla: 'Mehmon kayfiyati' },
    ],
  },
  {
    id: 'tort',
    n: 'To‘y torti',
    kim: 'xolida',
    pay: 900_000,
    L: [
      ['xolida', 'Bolam, eng nozik ish sizga qoldi. To‘y tortini Islomobod choyxonasiga olib borish kerak.'],
      ['xolida', 'To‘rt qavatli, kremi ham bor. Bitta qattiq zarba bo‘lsa, tort tamom. Shoshilmang!'],
    ],
    Q: [
      { t: 'yuk', nima: 'quti', n: 1, dan: { kim: 'xolida' }, ga: 'mashina' },
      { t: 'bor', joy: TOYXONA, sek: 1.5, avayla: 'Tort butunligi', mort: 2.2 },
      { t: 'yuk', nima: 'quti', n: 1, dan: 'mashina', ga: V('restoran-5', 'yon', [4, 14]) },
    ],
  },
  {
    id: 'gul',
    n: 'Kechikkan guldasta',
    kim: 'jasur',
    pay: 1_000_000,
    L: [
      ['jasur', 'Aka, qutqaring! Dilnozaning smenasi tugayapti, men esa gul berishni unutibman.'],
      [
        'jasur',
        'Yangi bozor yonidagi gulchiga aytib qo‘ydim, guldasta tayyor. Smenasi tugamasdan yetkazing!',
      ],
    ],
    Q: [
      { t: 'bor', joy: V('gullar-2') },
      { t: 'yuk', nima: 'gul', n: 1, dan: V('gullar-2', 'yon', [3.8, 12]), ga: 'mashina' },
      { t: 'bor', joy: V('shifoxona-26'), sek: 0.95 },
      { t: 'yuk', nima: 'gul', n: 1, dan: 'mashina', ga: { kim: 'dilnoza' } },
      {
        t: 'gap',
        kim: 'dilnoza',
        L: [
          ['dilnoza', 'Jasurdanmi? O‘zi olib kelolmabdi-da! Mayli, kechirdim, gullar juda chiroyli.'],
          ['dilnoza', 'Uzr, telefon jiringlayapti... Bu Jasurning bobosi haqida!'],
        ],
      },
    ],
  },
  {
    id: 'tun',
    n: 'Tungi chaqiriq',
    kim: 'dilnoza',
    pay: 1_500_000,
    L: [
      ['dilnoza', 'Usta Karimning yuragi bezovta qilibdi! U Devonaboy masjidi yonida ekan.'],
      ['dilnoza', 'Mashina tayyor, yo‘l uzoq. Har daqiqa muhim, yuring!'],
    ],
    Q: [
      { t: 'tez', on: true, soat: 21 * 60 },
      { t: 'ol', kim: 'karim', joy: V('devonaboy'), sek: 1 },
      { t: 'bor', joy: 'shifoxona', sek: 1.1, avayla: 'Usta Karimning holati' },
      { t: 'tez', on: false },
      {
        t: 'gap',
        kim: 'dilnoza',
        L: [
          ['dilnoza', 'Xayriyat, vaqtida yetkazdik. Shifokor bir kun yotib, dam olsin dedi.'],
          [
            'dilnoza',
            'Usta Karim esa "to‘yga baribir boraman" deyapti. Siz bo‘lmaganingizda nima bo‘lardi, bilmadim.',
          ],
        ],
      },
    ],
  },
  {
    id: 'toy',
    n: 'Katta to‘y',
    kim: 'rustam',
    pay: 5_000_000,
    L: [
      ['rustam', 'Mana, katta kun ham keldi! Hamma to‘yxonada, faqat kelin yo‘lda.'],
      [
        'rustam',
        'Dilnozani Royal Gardendan olib, Islomobod choyxonasiga yetkazing. Mashinani yuvib oling, kelin tushadi-ya!',
      ],
    ],
    Q: [
      { t: 'ol', kim: 'dilnoza', joy: V('royal-garden') },
      {
        t: 'bor',
        joy: TOYXONA,
        sek: 1.5,
        avayla: 'Kelin kayfiyati',
        joyda: {
          karim: V('restoran-5', 'yon', [4, 30]),
          jasur: V('restoran-5', 'yon', [4, 30]),
          dilnoza: V('restoran-5', 'yon', [4, 30]),
          xolida: V('restoran-5', 'yon', [4, 30]),
          temur: V('restoran-5', 'yon', [4, 30]),
          rustam: V('restoran-5', 'yon', [4, 30]),
        },
      },
      {
        t: 'gap',
        kim: 'karim',
        L: [
          ['karim', 'Keling, bolam, to‘rga o‘ting! Bu to‘y sizsiz bo‘lmas edi.'],
          [
            'xolida',
            'Nonni ham, tortni ham, qizimni ham eson-omon yetkazdingiz. Endi siz bizning oila a’zomizsiz.',
          ],
          ['temur', 'Uzukni ham aka topib bergan! Voy... aytib qo‘ydim-ku!'],
          ['jasur', 'Bilardim, Temur. Aka, sizga katta rahmat. Bu sizga, bizdan sovg‘a.'],
          ['rustam', 'Andijonda endi begona emassiz. Qani, osh suzildi, raqs boshlandi!'],
        ],
      },
      { t: 'tamom', matn: 'To‘y tongga qadar davom etdi' },
    ],
  },
];

// Bobi tugagan qahramon keyin ham ish beradi: joyi har safar boshqa
export const ISH = {
  dilnoza: {
    keyin: 'navbat',
    n: 'Tez yordam navbati',
    pay: [350_000, 320],
    L: [['dilnoza', 'Yangi chaqiriq bor. Haydashga tayyormisiz?']],
    Q: [
      { t: 'tez', on: true },
      { t: 'ol', mehmon: ['?', 'Bemor'], joy: '?', sek: 1 },
      { t: 'bor', joy: 'shifoxona', sek: 1, avayla: 'Bemor holati' },
      { t: 'tez', on: false },
    ],
  },
  jasur: {
    keyin: 'poyga',
    n: 'Shahar bo‘ylab poyga',
    pay: [250_000, 130],
    L: [['jasur', 'Yana bir aylanamizmi? Bu safar yo‘l boshqacha.']],
    Q: [{ t: 'poyga', J: ['?', '?', '?', '?'], sek: 1.15 }],
  },
  xolida: {
    keyin: 'yashik',
    n: 'Oshxonaga non',
    pay: [260_000, 160],
    L: [['xolida', 'Oshxonadan non so‘rashdi, uch savat. Olib borib berasizmi?']],
    Q: [
      { t: 'yuk', nima: 'non', n: 3, dan: { kim: 'xolida' }, ga: 'mashina' },
      { t: 'bor', joy: '?', sek: 1.3 },
      { t: 'yuk', nima: 'non', n: 3, dan: 'mashina', ga: '?yon' },
    ],
  },
};

// Ish bo'lmaganda aytadigan gaplari. Birinchisi qissa boshida, ikkinchisi o'rtasida, uchinchisi to'ydan keyin
export const GAP = {
  rustam: [
    'Yo‘lda ehtiyot bo‘ling. Shoshgan haydovchi jarimaga ishlaydi.',
    'To‘yga hamma tayyorlanyapti. Yordam so‘rashsa, yo‘q demang.',
    'To‘y zo‘r o‘tdi-da! Ish kerak bo‘lsa, Yandex taksini yoqing.',
  ],
  xolida: [
    'Non issiq, hozir tandirdan uzildi!',
    'Ish ko‘p, bolam, lekin to‘y tashvishi shirin tashvish.',
    'Kuyovim yaxshi bola chiqdi. Keling, non olib keting.',
  ],
  dilnoza: [
    'Kamaringizni taqing. Har kuni shuni eshitmaganlarni olib kelamiz.',
    'Smena og‘ir, lekin odamlarga kerakligingni bilish yaxshi.',
    'To‘ydan keyin ham navbatchilik davom etadi. Sog‘ bo‘ling!',
  ],
  temur: [
    'Aka, charxpalakka chiqdingizmi? Tepadan butun shahar ko‘rinadi!',
    'Men hech narsa yo‘qotganim yo‘q! Shunchaki aytyapman.',
    'Katta bo‘lsam, men ham haydovchi bo‘laman!',
  ],
  jasur: [
    'Salom. Kechirasiz, do‘stlarimni kutyapman.',
    'Uylanish osonmi deysiz? Ro‘yxatning oxiri ko‘rinmaydi.',
    'Rahmat, aka. Dilnoza sizga salom aytdi.',
  ],
  karim: [
    'Salom, bolam. Yog‘ochning ham tili bor, eshitishni bilish kerak.',
    'Sandiqqa naqsh tushiryapman. Shoshsang, naqsh buziladi.',
    'Yuragim joyida. Nevaralarimni ko‘rib, yana yosharib ketdim.',
  ],
};
