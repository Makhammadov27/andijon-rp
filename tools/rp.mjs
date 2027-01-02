// Andijon RP qatlami: taniqli binolar, bizneslar, ko'cha jihozlari va gameplay nuqtalari.
// build-map.mjs ichidan chaqiriladi. Hammasi qat'iy urug' (seed) bilan: shahar har safar bir xil.
import { readFileSync } from 'node:fs';
import { uzName, bizType } from './nomlar.mjs';
import { joy, shoxKind, toxtash, ustunlar } from '../src/shoxobcha.js';
const Y = 'https://yandex.uz/maps/10329/andijan/',
  IMG = (q) => 'https://www.bing.com/images/search?q=' + encodeURIComponent(q);
// ref: real = fasad suratdan; qisman = umumiy ko'rinishi suratdan, tafsilotlar taxminiy; taxminiy = surat topilmadi
export const LANDMARKS = [
  {
    id: 'vokzal',
    H: 5.6,
    lv: 1,
    osm: 124552348,
    gen: 'vokzal',
    name: "Andijon-1 temiryo'l vokzali",
    t: 'vokzal',
    ref: 'real',
    src: IMG('Андижан вокзал здание'),
    clear: 34,
    note: 'Kontur OSM, fasad suratlardan',
  },
  {
    id: 'bobur-haykali',
    at: [40.7617211, 72.3521695],
    face: [40.7624, 72.3512],
    gen: 'bobur',
    name: 'Zahiriddin Muhammad Bobur haykali',
    t: 'yodgorlik',
    ref: 'real',
    src: Y + '?ll=72.352398,40.761631&l=stv,sta',
    clear: 11,
  },
  {
    id: 'yangi-bozor',
    H: 9.2,
    lv: 2,
    osm: 1516910816,
    gen: 'bozor',
    name: 'Yangi bozor savdo majmuasi',
    t: 'bozor',
    ref: 'real',
    face: [40.75745, 72.3542],
    src: Y + '?ll=72.354066,40.757984&l=stv,sta',
  },
  {
    id: 'moida',
    osm: 1516910821,
    gen: 'moida',
    H: 8.6,
    lv: 2,
    name: "Mo'da",
    t: 'kiyim',
    ref: 'real',
    face: [40.7584, 72.3533],
    src: Y + '?ll=72.354066,40.757984&l=stv,sta',
  },
  {
    id: 'mumtoz',
    H: 18.6,
    lv: 5,
    osm: 124552430,
    gen: 'mumtoz',
    name: 'Mumtoz savdo markazi',
    t: 'savdo-markazi',
    ref: 'real',
    face: [40.7586, 72.3535],
    src: Y + '?ll=72.353502,40.758714&l=stv,sta',
  },
  {
    id: 'akmal-farm',
    H: 14,
    lv: 4,
    osm: 124552207,
    gen: 'akmal',
    name: 'Akmal Farm Medical',
    t: 'dorixona',
    ref: 'real',
    face: [40.759, 72.35345],
    src: Y + '?ll=72.353593,40.759073&l=stv,sta',
  },
  {
    id: 'giotto',
    H: 7.6,
    lv: 2,
    osm: 1525895499,
    gen: 'giotto',
    name: 'Giotto',
    t: 'restoran',
    ref: 'real',
    face: [40.7639, 72.3541],
    src: Y + 'org/giotto/71411296832/',
  },
  {
    id: 'ipak-yoli-bank',
    H: 14.2,
    lv: 4,
    osm: 234262023,
    gen: 'ipak',
    name: "Ipak Yo'li banki",
    t: 'bank',
    ref: 'real',
    face: [40.76125, 72.35935],
    src: IMG("Ipak Yo'li bank Andijon filiali binosi"),
  },
  {
    id: 'vella-elegant',
    H: 15.6,
    lv: 4,
    osm: 124552260,
    gen: 'vella',
    name: 'Vella Elegant',
    t: 'mehmonxona',
    ref: 'real',
    face: [40.76085, 72.3519],
    src: Y + '?ll=72.352139,40.760859&l=stv,sta',
  },
  {
    id: 'gulnora-farm-20',
    osm: 124552220,
    gen: 'gulnora',
    name: 'Gulnora Farm №20',
    t: 'dorixona',
    ref: 'qisman',
    face: [40.7569, 72.3549],
    src: Y + 'search/gulnora%20farm/',
    note: 'Joylashuvi aniq, fasadi daraxtlar ortida: qisman taxminiy',
  },
  {
    id: 'navruz-mall-1',
    H: 11,
    lv: 2,
    way: 691644533,
    gen: 'navruz',
    name: 'Navruz Mall',
    t: 'savdo-markazi',
    ref: 'real',
    face: [40.7524, 72.3626],
    src: Y + '?ll=72.361930,40.752388&l=stv,sta',
    big: 1,
  },
  {
    id: 'navruz-mall-2',
    H: 11,
    lv: 2,
    way: 691644532,
    gen: 'navruz',
    name: 'Navruz Mall (sharqiy bino)',
    t: 'savdo-markazi',
    ref: 'real',
    face: [40.7528, 72.3639],
    src: Y + '?ll=72.361930,40.752388&l=stv,sta',
  },
  {
    id: 'navruz-mall-3',
    H: 11,
    lv: 2,
    way: 691644531,
    gen: 'navruz',
    name: 'Navruz Mall (markaziy bino)',
    t: 'savdo-markazi',
    ref: 'real',
    face: [40.7521, 72.3633],
    src: IMG('Navruz Mall Andijon'),
    big: 1,
  },
  {
    id: 'korzinka',
    osm: 483398847,
    gen: 'korzinka',
    name: 'Korzinka',
    t: 'supermarket',
    ref: 'real',
    face: [40.7588, 72.346],
    src: Y + '?ll=72.345703,40.758506&l=stv,sta',
  },
  {
    id: 'makro',
    H: 19.8,
    lv: 5,
    osm: 503507745,
    gen: 'makro',
    name: 'Makro',
    t: 'supermarket',
    ref: 'real',
    face: [40.7649, 72.3562],
    src: Y + '?ll=72.356323,40.764815&l=stv,sta',
  },
  {
    id: 'elite',
    osm: 124552388,
    gen: 'elite',
    name: 'Elite mehmonxonasi',
    t: 'mehmonxona',
    ref: 'real',
    face: [40.7573, 72.3547],
    src: Y + '?ll=72.354605,40.757306&l=stv,sta',
  },
  {
    id: 'qogirchoq-teatri',
    H: 12.5,
    lv: 2,
    osm: 548121265,
    gen: 'teatr',
    name: "Viloyat qo'g'irchoq teatri",
    t: 'madaniyat',
    ref: 'qisman',
    face: [40.7636, 72.3575],
    src: IMG("Andijon viloyati qo'g'irchoq teatri binosi"),
  },
  {
    id: 'xolis',
    osm: 124437644,
    gen: 'xolis',
    name: 'Xolis savdo markazi',
    t: 'savdo-markazi',
    ref: 'qisman',
    face: [40.7563, 72.3551],
    src: IMG('Андижан Янги бозор вход рынок'),
  },
  {
    id: 'avtovokzal',
    at: [40.75955, 72.34815],
    face: [40.75917, 72.34836],
    gen: 'avtodarvoza',
    name: '«Andijon» avtovokzali',
    t: 'avtovokzal',
    ref: 'real',
    src: Y + '?ll=72.348354,40.759168&l=stv,sta',
    clear: 14,
  },
  {
    id: 'hokimlik',
    H: 12.4,
    lv: 3,
    osm: 491885480,
    gen: 'hokimlik',
    kir: 0.783, // o'rtadagi «Hokimlik» peshtog'i
    name: 'Andijon shahar hokimligi',
    t: 'idora',
    ref: 'real',
    face: [40.7479, 72.3652],
    src: Y + '?ll=72.364801,40.748227&l=stv,sta',
  },
  {
    id: 'jiddai-masjidi',
    H: 7.4,
    lv: 1,
    osm: 406441596,
    gen: 'masjid',
    name: "Jiddai Muborak jome' masjidi",
    t: 'ibodatxona',
    ref: 'qisman',
    face: [40.7624, 72.3368],
    src: Y + '?ll=72.336087,40.763569&l=stv,sta',
    note: "Ko'cha tomonlari, darvoza va minoralar suratdan, hovlisi taxminiy",
  },
  {
    id: 'hyundai',
    osm: 1041345884,
    gen: 'hyundai',
    name: 'Hyundai markazi',
    t: 'avtosalon',
    ref: 'real',
    face: [40.7558, 72.3429],
    src: Y + '?ll=72.342369,40.756169&l=stv,sta',
    note: '2026-yilda bino BYD salonida, belgisi eski suratdan',
  },
  {
    id: 'kfc',
    osm: 124552184,
    gen: 'kfc',
    name: 'KFC',
    t: 'fastfud',
    ref: 'qisman',
    face: [40.762, 72.3531],
    src: Y + '?ll=72.35283,40.76208',
  },
  {
    id: 'kutubxona',
    osm: 519354255,
    gen: 'idora',
    name: 'Muhammad Yusuf nomidagi kutubxona',
    t: 'madaniyat',
    ref: 'taxminiy',
  },
  {
    id: 'bolalar-bogi',
    at: [40.76493, 72.35665],
    gen: 'park',
    name: "Bolalar bog'i",
    t: 'park',
    ref: 'qisman',
    road: 'Amir Umarxon',
    src: Y + '?ll=72.356323,40.764815&l=stv,sta',
    clear: 9,
    note: 'Panjara, attraksion va charxpalak suratdan, darvozasi taxminiy',
  },
  {
    id: 'andijon-qalasi',
    at: [40.75842, 72.36992],
    face: [40.7588, 72.3702],
    gen: 'qala',
    name: "Andijon qal'asi",
    t: 'yodgorlik',
    ref: 'qisman',
    src: IMG("Андижанская крепость вход Andijon qal'asi"),
    clear: 26,
  },
  {
    id: 'kuranti',
    at: [40.754872, 72.3760646],
    gen: 'kuranti',
    name: 'Kuranti',
    t: 'yodgorlik',
    ref: 'qisman',
    src: Y + '?ll=72.375567,40.754760&l=stv,sta',
    note: 'Tanasi suratdan, soati taxminiy',
    clear: 6,
  },
  {
    id: 'yer-usti-otish',
    at: [40.75862, 72.3533],
    gen: 'otish',
    name: "Yer usti piyodalar o'tish yo'li",
    t: 'infratuzilma',
    ref: 'real',
    src: Y + '?ll=72.353502,40.758714&l=stv,sta',
    cross: "Bobur shoh ko'chasi",
  },
  {
    id: 'royal-garden',
    H: 33.5,
    lv: 10,
    osm: 124318684,
    gen: 'royal',
    name: 'Royal Garden',
    t: 'turar-joy',
    ref: 'qisman',
    src: Y + '?ll=72.347589,40.749025&l=stv,sta',
  },
];
// Yandex Maps'dan aniqlangan avto-bizneslar (OSM'da yo'q)
const EXTRA = [
  ['avtosalon', 'Changan Andijon', 40.76466, 72.3553],
  ['avtosalon', 'Changan', 40.75699, 72.35122],
  ['avtosalon', 'Seven Motors', 40.75329, 72.35684],
  ['avtosalon', 'Avto Center', 40.74773, 72.36538],
  ['avtomoyka', 'Avtomoyka', 40.76262, 72.35495],
  ['avtomoyka', 'Avtomoyka', 40.75377, 72.34976],
  ['avtomoyka', 'Car Wash', 40.75468, 72.35925],
  ['avtomoyka', 'Avtomoyka', 40.75579, 72.36186],
  ['avtomoyka', 'Avtomoyka', 40.76102, 72.36023],
  ['avtomoyka', 'Avtomoyka', 40.76366, 72.36148],
  ['avtoservis', 'Avto Start', 40.76281, 72.35315],
  ['avtoservis', 'Mir MBS', 40.76031, 72.35603],
  ['avtoservis', 'Mini servis', 40.75371, 72.35495],
  ['avtoservis', 'Avtoservis', 40.75624, 72.36307],
  ['avtoservis', 'Avtoservis', 40.74851, 72.36693],
  ['dorixona', 'Gulnora Farm', 40.75938, 72.3532],
  ['restoran', 'Osiyo Grand', 40.76412, 72.35305],
  ['kafe', 'Violette', 40.76425, 72.3541],
  ['kafe', 'Feed Up', 40.76385, 72.3531],
  ['fastfud', 'Oqtepa Lavash', 40.751587, 72.358492, -1], // -1: ro'yxat oxirida, eski raqamlar surilmaydi
];
const LABEL = {
  avtosalon: '#10243f',
  avtomoyka: '#0f6fb0',
  avtoservis: '#1d4f91',
  dorixona: '#12864a',
  restoran: '#7a1f1f',
  kafe: '#6b3a1e',
};
const GEN = {
  avtomoyka: 'moyka',
  avtoservis: 'servis',
  avtosalon: 'salon',
  yoqilgi: 'yoqilgi',
  restoran: 'restoran',
  supermarket: 'market',
  mehmonxona: 'mehmonxona',
};

// OSM'dan chiqqan bizneslardan surati topilganlari; front: old tomon normali (sharq, janub)
const SURAT = {
  'restoran-1': { gen: 'ozbekiston', ref: 'real', ll: '72.355728,40.748752' },
  'restoran-4': {
    gen: 'gumbaz',
    ref: 'qisman',
    ll: '72.341880,40.751275',
    front: [0, 1],
    note: 'Old tomoni suratdan, daraxt ortidagi joyi taxminiy',
  },
  'restoran-5': {
    gen: 'choyxona',
    ref: 'qisman',
    ll: '72.374030,40.755923',
    note: "Bino suratdan (77-uy), 2026-yilda choyxona ko'chaning narigi tomonida",
  },
  'restoran-6': {
    gen: 'latin',
    ref: 'qisman',
    ll: '72.359001,40.757708',
    front: [-0.33, -0.94],
    note: "Uy suratdan (11A), birinchi qavatida 2026-yilda boshqa do'konlar bor",
  },
  'mehmonxona-13': { gen: 'toshkent', ref: 'real', ll: '72.375787,40.754963' },
};
// Kuryer buyurtma oladigan joylar. Boshqalarning raqami va urug'i surilmasligi uchun modeli ro'yxat oxirida qo'yiladi.
// kir: eshikning old qirradagi o'rni; H: balandlik; old: [chuqurlik, boshidan, oxiridan] - uy oldiga qurilgan qism
const BREND = {
  'fastfud-1': {
    nom: /evos/i,
    gen: 'evos',
    ref: 'real',
    ll: '72.346545,40.749034',
    front: [0, 1],
    kir: 0.7,
    H: 8.8,
  },
  'fastfud-2': { nom: /penta/i, front: [0, 1], kir: 0.3 },
  'kafe-12': {
    nom: /bananza/i,
    gen: 'bananza',
    ref: 'real',
    ll: '72.364049,40.748117',
    front: [-0.19, -0.98],
    kir: 0.5,
    old: [7, 5, 0.6],
    maydon: [0, 10.5], // oldidagi g'isht yotqizilgan joy
  },
  'fastfud-13': {
    nom: /oqtepa/i,
    gen: 'oqtepa',
    ref: 'qisman',
    ll: '72.358725,40.751789',
    front: [0.87, -0.49],
    kir: 0.31,
    H: 5.4,
    note: 'Peshtoqi suratdan, yon va orqa tomoni taxminiy',
  },
};
// OSM'dagi takror yozuv o'rniga shu binodagi haqiqiy qo'shni
const NOM = {
  n4418803891: 'Penta Zone Mini',
  w124552226: "Viloyat ko'z kasalliklari shifoxonasi",
  w124552233: "Qishloq va suv xo'jaligi",
  w124697536: "O'lkashunoslik muzeyi",
  w124697561: 'Xalq banki viloyat filiali',
  w124697577: 'Jome masjidi muzeyi',
  w180742630: 'Andijon mehmonxonasi',
  w180742632: 'Bobur nomidagi drama va komediya teatri',
  w180742633: 'Bobur nomidagi viloyat kutubxonasi',
  w459159456: '2-oilaviy poliklinika',
  w459321200: 'Andijon moliya va iqtisodiyot kolleji',
  w462005065: 'Bosh pochtamt',
  w625095477: "Andijon viloyati adabiyot va san'at muzeyi",
  r20813209: 'Bobur uy-muzeyi',
  n4151695843: 'Tibbiyot kolleji',
  n4151738792: 'Shahar prokuraturasi',
  n4151741890: 'Shahar bolalar shifoxonasi',
  n4151744690: 'Shahar soliq idorasi',
  n4151744691: 'Viloyat iqtisodiy sudi',
  n4221374102: "Viloyat o'lkashunoslik muzeyi",
  n4418763991: "2-tug'ruqxona",
  n4418763996: 'Andijon nashriyoti',
  n4419156590: 'Andijanskaya pravda tahririyati',
  n4494035943: "O'zstandart viloyat boshqarmasi",
  n4557603519: "Xayrullo do'koni",
  n4658633991: 'Anhor shirinliklari',
  n4702773789: 'Smart maishiy texnika',
  n4765975526: "Bo'ston savdo do'koni",
  n4790988501: 'Suvoqova',
  n4790988502: 'Kasaba uyushmalari federatsiyasi',
  n4791980424: "O'zbektelekom Andijon filiali",
  n4826449721: 'GARSON erkaklar saloni',
  n4826449722: 'LA ROSE saloni',
  n4961371721: "32-bog'cha",
  n4986910621: "Lag'monxona",
  n4995967321: "Bog'i bo'ston",
  n5103026222: "Do'kon",
  n5133630523: "Do'kon",
  n5188519027: "Telefon ta'mirlash",
  n5199337699: "Pochta bo'limi",
  n5459678323: 'Atir-upa',
  n5464786021: 'Registon choyxonasi',
  n5485684727: 'Milliy taomlar',
  n5485684729: 'Kiyim bozori',
  n5573900121: 'Majburiy ijro byurosi',
  n5698819622: 'Oshxona',
  n6420445737: 'Artel maishiy texnika',
  n6462401986: 'Bambook qahvaxonasi',
  n6472529787: "35-bog'cha",
  n9587057223: 'Hamshiralar malakasini oshirish markazi',
};
// eshigi uylar orasidagi yopiq hovliga tushib qolganlar: old tomonining yo'nalishi
const ESHIK = { n4419062890: [-0.8, 0.6], n4557606804: [-0.86, 0.5], n5485684729: [0, 1] };
// to'rt tomoni uylar bilan o'ralgan: ko'chadan kirib bo'lmaydi
const YOPIQ = new Set(['n5978030085']);

// Eski shahar bo'lagi (40.77 dan shimol). kontur: OSM konturi o'rniga tayyor modelning o'z poydevori.
const DEVONABOY = { lat: 40.787745, lon: 72.3406514, eni: 62, boyi: 60, qirqim: 4 };
export const ESKI = [
  {
    id: 'devonaboy',
    H: 17.5,
    lv: 1,
    osm: 452168942,
    gen: 'tayyor', // binosi alohida yasaladi: blender/devonaboy.py
    kontur: (ll) => {
      const { lat, lon, eni, boyi, qirqim: q } = DEVONABOY,
        [x, z] = ll(lat, lon),
        w = eni / 2;
      return [
        [x - w + q, z],
        [x - w, z - q],
        [x - w, z - boyi + q],
        [x - w + q, z - boyi],
        [x + w - q, z - boyi],
        [x + w, z - boyi + q],
        [x + w, z - q],
        [x + w - q, z],
      ];
    },
    face: [40.787, 72.3406514],
    maydon: [-35, 36, -64, 46], // tosh yotqizilgan hovlisi: chap, o'ng, orqa, old
    turar: 33, // mashinalar eshikdan shuncha narida, ko'cha bo'yida turadi
    name: "Devonaboy jome' masjidi",
    t: 'ibodatxona',
    ref: 'real',
    src: 'https://github.com/bilol-makhmudov/monuments/tree/main/uzbekistan/andijan/devonaboy-mosque',
    note: "3D model: Biloliddin Makhmudov, suratlar Wikimedia Commons (CC BY-SA 4.0), o'yin uchun yengillashtirilgan",
  },
  // yuz: old tomoni qaragan taraf [sharq, janub]
  {
    id: 'viloyat-hokimligi',
    H: 16.4,
    lv: 4,
    osm: 124697504,
    gen: 'viloyat',
    name: 'Andijon viloyati hokimligi',
    t: 'idora',
    ref: 'qisman',
    yuz: [0, -1],
    src: Y + '?ll=72.349946,40.783302&l=stv,sta',
    note: 'Maydon tomoni panoramadan, orqa tomonlari taxminiy',
  },
  {
    id: 'drama-teatri',
    H: 11.2,
    lv: 3,
    osm: 180742632,
    gen: 'drama',
    name: 'Viloyat musiqali drama teatri',
    t: 'madaniyat',
    ref: 'real',
    yuz: [1, 0],
    src: 'https://commons.wikimedia.org/wiki/File:Andijon_musiqali_drama_teatri.jpg',
    note: 'Old tomoni suratdan, orqa tomonlari taxminiy',
  },
  {
    id: 'bobur-kutubxonasi',
    H: 13.6,
    lv: 3,
    osm: 180742633,
    gen: 'kutubxona',
    name: 'Bobur nomidagi viloyat kutubxonasi',
    t: 'madaniyat',
    ref: 'qisman',
    yuz: [0, 1],
    src: Y + '?ll=72.347426,40.783422&l=stv,sta',
    note: "Ko'cha tomoni panoramadan",
  },
  {
    id: 'olka-muzeyi',
    H: 12.6,
    lv: 2,
    osm: 124697536,
    gen: 'muzey',
    name: "O'lkashunoslik muzeyi",
    t: 'madaniyat',
    ref: 'qisman',
    yuz: [0, 1],
    src: Y + '?ll=72.347057,40.788883&l=stv,sta',
    note: "G'ishti va naqshi panoramadan, kirish joyi taxminiy",
  },
  {
    id: 'jome-masjidi',
    H: 7.2,
    lv: 1,
    osm: 124697577,
    gen: 'jome',
    name: 'Jome masjidi',
    t: 'yodgorlik',
    ref: 'qisman',
    yuz: [1, 0],
    src: 'https://commons.wikimedia.org/wiki/File:Registon_maydoni_(Andijon_viloyati,_Andijon_shahar).jpg',
    note: "Ayvoni va peshtog'i suratdan, tomi sun'iy yo'ldoshdan",
  },
  {
    id: 'jome-madrasasi',
    H: 8.6,
    lv: 2,
    osm: 625095477,
    gen: 'madrasa',
    name: "Jome madrasasi, adabiyot va san'at muzeyi",
    t: 'madaniyat',
    ref: 'qisman',
    yuz: [1, 0],
    src: 'https://commons.wikimedia.org/wiki/File:Maxmmud_Aliboy_majmuasi_Andijon_hozirgi_Registon_maydoni.jpg',
    note: "Peshtog'i suratdan, qolgani taxminiy",
  },
  {
    id: 'jome-qanoti',
    H: 8.6,
    lv: 2,
    osm: 570185100,
    gen: 'madrasa',
    name: 'Jome majmuasi, shimoliy qanot',
    t: 'yodgorlik',
    ref: 'taxminiy',
    yuz: [0, 1],
    src: 'https://commons.wikimedia.org/wiki/File:Madrasa_of_Andijan_Jame_Mosque_Complex_(Uzbekistan).jpg',
    note: 'Darvozasi suratdan',
    col: 'qanot',
  },
  {
    id: 'jome-qubbasi-1',
    H: 4.6,
    lv: 1,
    osm: 1525831334,
    gen: 'qubba',
    name: 'Jome majmuasi qubbasi',
    t: 'yodgorlik',
    ref: 'real',
    yuz: [0, 1],
    src: 'https://commons.wikimedia.org/wiki/File:South-eastern_Dome_of_Andijan_Jame_Mosque_Complex,_Uzbekistan_(2025).jpg',
    note: '',
  },
  {
    id: 'jome-qubbasi-2',
    H: 4.6,
    lv: 1,
    osm: 1525831330,
    gen: 'qubba',
    name: 'Jome majmuasi janubiy qubbasi',
    t: 'yodgorlik',
    ref: 'real',
    yuz: [0, 1],
    src: 'https://commons.wikimedia.org/wiki/File:South-eastern_Dome_of_Andijan_Jame_Mosque_Complex,_Uzbekistan_(2025).jpg',
    note: '',
  },
  {
    id: 'jome-minorasi',
    at: [40.7882278, 72.3451597],
    gen: 'minora',
    name: 'Jome minorasi',
    t: 'yodgorlik',
    ref: 'real',
    src: 'https://commons.wikimedia.org/wiki/File:Minaret_in_Registan_park,_Andijan_Jame_Mosque_Complex_(Uzbekistan).jpg',
    note: 'Balandligi 32 metr',
    clear: 5,
  },
  {
    id: 'chinor-masjidi',
    H: 11.6,
    lv: 2,
    osm: 488981325,
    gen: 'jamoat',
    name: "Chinor jome' masjidi",
    t: 'ibodatxona',
    ref: 'qisman',
    yuz: [0, 1],
    src: Y + '?ll=72.3477,40.789562&l=stv,sta',
    note: "Ko'cha tomoni panoramadan, minorasi taxminiy",
    sign: "Chinor jome' masjidi",
    col: {
      tur: 'marmar',
      devor: 0xdcdedd,
      tag: 0x8d9296,
      gumbaz: 0x1fa39a,
      koshin: 0xc79a5a,
      r: 6.2,
      mr: 1.6,
      minora: [[-1.8, 25]],
    },
  },
  {
    id: 'bilol-masjidi',
    H: 10.4,
    lv: 2,
    osm: 713899830,
    gen: 'jamoat',
    name: "Hazrati Bilol jome' masjidi",
    t: 'ibodatxona',
    ref: 'qisman',
    yuz: [0.88, -0.47],
    src: Y + '?ll=72.370319,40.775854&l=stv,sta',
    note: "Ko'cha tomoni panoramadan",
    sign: "Hazrati Bilol jome' masjidi",
    col: {
      tur: 'ravoq',
      devor: 0xe0cca4,
      tag: 0xa08f74,
      gumbaz: 0x1f8f92,
      koshin: 0xc9a86a,
      r: 6.4,
      mr: 1.7,
      minora: [
        [1.6, 24],
        [-1.6, 24],
      ],
    },
  },
  {
    id: 'taxtakoprik-masjidi',
    H: 9,
    lv: 2,
    osm: 486273320,
    gen: 'jamoat',
    name: "Taxtako'prik jome' masjidi",
    t: 'ibodatxona',
    ref: 'qisman',
    yuz: [-1, 0],
    src: Y + '?ll=72.364241,40.790626&l=stv,sta',
    note: "Minorasi, peshtog'i va dumaloq burchagi panoramadan",
    sign: "Taxtako'prik jome' masjidi",
    col: {
      tur: 'gisht',
      devor: 0xcfae6c,
      tag: 0x8b8073,
      gumbaz: 0x2c8f9c,
      koshin: 0x1f6f9a,
      r: 5.6,
      mr: 2.1,
      pesh: 4.6,
      minora: [[7, 23]],
      burchak: -3,
    },
  },
  {
    id: 'oqgor-masjidi',
    H: 6.4,
    lv: 1,
    osm: 532178759,
    gen: 'jamoat',
    name: "Oq go'r jome' masjidi",
    t: 'ibodatxona',
    ref: 'taxminiy',
    yuz: [0.77, 0.64],
    src: Y + '?ll=72.363452,40.77556&l=stv,sta',
    note: "2026-yilda ta'mirda, tayyor ko'rinishi taxminiy",
    sign: "Oq go'r jome' masjidi",
    col: {
      tur: 'oq',
      devor: 0xe9ebe8,
      tag: 0x7d8489,
      gumbaz: 0x3a8f6c,
      koshin: 0x2f7f63,
      r: 5,
      mr: 1.3,
      minora: [[1.6, 17]],
    },
  },
  {
    id: 'uygur-masjidi',
    H: 7.4,
    lv: 1,
    osm: 482424152,
    gen: 'jamoat',
    name: "Uyg'ur jome' masjidi",
    t: 'ibodatxona',
    ref: 'taxminiy',
    yuz: [-1, 0],
    src: '',
    note: "Ko'chadan ko'rinmaydi, shakli taxminiy",
    sign: "Uyg'ur jome' masjidi",
    col: {
      tur: 'gisht',
      devor: 0xd6bd8c,
      tag: 0x8f8577,
      gumbaz: 0x2f8f7c,
      koshin: 0x1f5f9a,
      r: 5,
      mr: 1.5,
      minora: [[1.8, 19]],
    },
  },
  {
    id: 'adu',
    H: 18.4,
    lv: 5,
    osm: 1322036351,
    gen: 'universitet',
    name: 'Andijon davlat universiteti',
    t: 'talim',
    ref: 'qisman',
    yuz: [0, 1],
    src: 'https://yandex.uz/maps/org/72393111791/',
    note: "Old tomoni suratdan, o'lchamlari taxminiy",
  },
  {
    id: 'dehqon-bozori',
    H: 6.4,
    lv: 1,
    osm: 472469681,
    gen: 'tim',
    name: 'Eski shahar dehqon bozori',
    t: 'bozor',
    ref: 'qisman',
    yuz: [1, 0],
    src: 'https://yandex.uz/maps/10329/andijan/sputnik/?ll=72.3452,40.7861',
    note: "Tomi sun'iy yo'ldoshdan, devorlari taxminiy",
  },
];

export function buildRP(C) {
  const {
    els,
    buildings,
    roads,
    bridges,
    areas,
    names,
    crossings,
    svetofor = [],
    trees,
    lamps,
    fences,
    poles,
    parked,
    kerbs,
    ll,
    px,
    dist,
    area,
    inside,
    segDist,
    bGrid,
    rGrid,
    Grid,
    bDist,
    inBuilding,
    rDist,
    railDist,
    onBridge,
    inMap,
    r2,
    along,
    flat,
    inArea,
    addBuilding,
    taniqli,
    old,
    maxZ,
  } = C;
  let seed = old ? 170200 : 170100;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const r3 = (v) => Math.round(v * 1000) / 1000,
    nm = (r) => names[r.n] || '',
    stat = {};
  const reGrid = () => {
    for (const r of roads.slice(-1))
      for (let i = 1; i < r.pts.length; i++)
        rGrid.add({ r, a: r.pts[i - 1], b: r.pts[i] }, ...r.pts[i - 1], ...r.pts[i]);
  };
  const nearRoad = (x, z, R, maxC = 4, f = () => true) => {
    let best = null,
      bd = 1e9;
    for (const s of rGrid.near(x, z, R)) {
      if (s.r.c > maxC || !f(s.r)) continue;
      const dx = s.b[0] - s.a[0],
        dz = s.b[1] - s.a[1],
        l = dx * dx + dz * dz;
      if (!l) continue;
      const t = Math.max(0, Math.min(1, ((x - s.a[0]) * dx + (z - s.a[1]) * dz) / l)),
        X = s.a[0] + dx * t,
        Z = s.a[1] + dz * t,
        d = Math.hypot(x - X, z - Z) - s.r.w / 2;
      if (d < bd) {
        bd = d;
        const q = Math.sqrt(l);
        best = { r: s.r, x: X, z: Z, d, ux: dx / q, uz: dz / q };
      }
    }
    return best;
  };
  // ---------- to'siqlarni tozalash ----------
  const cut = (arr, st, bad) => {
    for (let i = arr.length - st; i >= 0; i -= st) if (bad(i)) arr.splice(i, st);
  };
  const clear = (f) => {
    for (let i = trees.length - 1; i >= 0; i--) if (f(trees[i][0], trees[i][1])) trees.splice(i, 1);
    for (let i = parked.length - 1; i >= 0; i--) if (f(parked[i][0], parked[i][1])) parked.splice(i, 1);
    for (let i = fences.length - 1; i >= 0; i--)
      if (f((fences[i][0] + fences[i][2]) / 2, (fences[i][1] + fences[i][3]) / 2)) fences.splice(i, 1);
  };
  const clearC = (x, z, r) => clear((a, b) => Math.hypot(a - x, b - z) < r);
  // ---------- bino qirralari ----------
  const edges = (b) => {
    if (b.E) return b.E;
    const n = b.p.length;
    return (b.E = b.p.map((a, i) => {
      const c = b.p[(i + 1) % n],
        l = dist(a, c);
      if (l < 0.2) return { l: 0, d: 99, s: -1, i };
      const nx = (c[1] - a[1]) / l,
        nz = -(c[0] - a[0]) / l;
      let free = 0,
        d = 99;
      for (const t of [0.2, 0.5, 0.8]) {
        const X = a[0] + (c[0] - a[0]) * t,
          Z = a[1] + (c[1] - a[1]) * t;
        if (!inBuilding(X + nx * 1.2, Z + nz * 1.2)) free++;
        if (t === 0.5)
          for (const o of [2, 6, 11, 17, 24]) {
            if (o > 2 && inBuilding(X + nx * o, Z + nz * o)) break;
            const q = nearRoad(X + nx * o, Z + nz * o, 14);
            if (q && q.d < 1.5) {
              d = o;
              break;
            }
            if (q && q.d + o < d) d = q.d + o;
          }
      }
      return { a, c, l, nx, nz, d, free: free >= 2, i, s: free < 2 ? -1 : l / (5 + d) };
    }));
  };
  const byId = new Map(buildings.map((b) => [b.id, b]));
  const front = (b, face) => {
    const E = edges(b);
    let best = E[0],
      bs = -1e9;
    for (const e of E) {
      if (!e.l) continue;
      let s = e.s;
      if (face) {
        const mx = (e.a[0] + e.c[0]) / 2,
          mz = (e.a[1] + e.c[1]) / 2,
          dx = face[0] - mx,
          dz = face[1] - mz,
          l = Math.hypot(dx, dz) || 1;
        s = ((dx * e.nx + dz * e.nz) / l) * Math.sqrt(e.l) - l * 0.02;
      }
      if (s > bs) {
        bs = s;
        best = e;
      }
    }
    return best;
  };
  const cen = (p) => {
    let A = 0,
      x = 0,
      z = 0;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const k = p[j][0] * p[i][1] - p[i][0] * p[j][1];
      A += k;
      x += (p[j][0] + p[i][0]) * k;
      z += (p[j][1] + p[i][1]) * k;
    }
    return [x / (3 * A), z / (3 * A)];
  };

  // ---------- 1. taniqli obyektlar ----------
  let sanoq = 0; // keyin qo'shilgan binolar eski modellarning urug'ini surmasin
  const lm = [],
    blender = [],
    biz = [],
    bizB = new Set();
  const put = (L, b, org, dir, fe) => {
    const o = {
      id: L.id,
      name: L.name,
      t: L.t,
      ref: L.ref,
      src: L.src || '',
      note: L.note || '',
      x: r2(org[0]),
      z: r2(org[1]),
      r: 0,
      h: 6,
    };
    const B = {
      id: L.id,
      gen: L.gen,
      name: L.name,
      sign: L.sign || L.name,
      col: L.col,
      big: L.big,
      seed: L.yuz || L.id === 'jome-minorasi' ? 900 + lm.length : (old?.soni.lm || 0) + ++sanoq,
    };
    if (b) {
      b.lm = 1;
      b.biz = 1;
      o.r = r2(Math.max(...b.p.map((p) => Math.hypot(p[0] - org[0], p[1] - org[1]))));
      Object.assign(B, {
        poly: b.p.map((p) => [r3(p[0] - o.x), r3(p[1] - o.z)]),
        h: r2(b.h),
        lv: b.lv,
        front: fe.i,
        free: edges(b).map((e) => (e.free ? r2(e.d) : -1)),
      });
      o.f = fe.i;
    }
    if (dir) B.dir = dir.map(r3);
    if (L.ext) B.ext = L.ext;
    if (L.old) B.old = L.old;
    lm.push(o);
    blender.push(B);
    L.o = o;
    return o;
  };
  const dirTo = (o, f) => {
    const l = Math.hypot(f[0] - o[0], f[1] - o[1]);
    return [(f[0] - o[0]) / l, (f[1] - o[1]) / l];
  };
  const ent = {};
  for (const L of taniqli) {
    if (L.way) {
      const rel = els.find((e) => e.id === 10687571),
        m = rel.members.find((q) => q.ref === L.way);
      let b =
        byId.get(L.way) ||
        buildings.find(
          (q) =>
            dist(q.p[0], px(m.geometry[0])) < 1 ||
            dist(q.p[0], px(m.geometry[1])) < 1 ||
            q.p.some((v) => dist(v, px(m.geometry[0])) < 0.6),
        );
      L.b = b;
    }
    if (L.osm) L.b = byId.get(L.osm);
    if (L.osm || L.way) {
      if (!L.b) {
        console.log('TOPILMADI', L.id);
        continue;
      }
      const b = L.b;
      if (L.H) {
        b.h = L.H;
        b.lv = L.lv;
      }
      const c = cen(b.p),
        fe = front(b, L.yuz ? [c[0] + L.yuz[0] * 300, c[1] + L.yuz[1] * 300] : L.face && ll(...L.face));
      put(L, b, [r2(c[0]), r2(c[1])], [fe.nx, fe.nz], fe);
      ent[L.id] = { e: fe, t: L.kir || 0.5 };
      L.o.pts = b.p;
      continue;
    }
    let o = ll(...L.at).map(r2),
      dir;
    if (L.cross) {
      const q = nearRoad(o[0], o[1], 60, 1, (r) => nm(r) === L.cross);
      const nx = -q.uz,
        nz = q.ux;
      let lo = 0,
        hi = 0;
      for (let s = 0; s < 45; s += 0.5) {
        if (rDist(o[0] + nx * s, o[1] + nz * s, 12, 2) < 0.6) hi = s;
        if (rDist(o[0] - nx * s, o[1] - nz * s, 12, 2) < 0.6) lo = s;
      }
      const m = (hi - lo) / 2;
      o = [r2(o[0] + nx * m), r2(o[1] + nz * m)];
      dir = [nx, nz];
      L.ext = r2((hi + lo) / 2 + 2.4);
      L.cw = 1;
    } else if (L.road) {
      const q = nearRoad(o[0], o[1], 80, 2, (r) => nm(r).includes(L.road));
      let nx = o[0] - q.x,
        nz = o[1] - q.z;
      const l = Math.hypot(nx, nz);
      nx /= l;
      nz /= l;
      const pk = ll(40.76545, 72.35804);
      if ((pk[0] - q.x) * nx + (pk[1] - q.z) * nz < 0) {
        nx = -nx;
        nz = -nz;
      }
      o = [r2(q.x + nx * (q.r.w / 2 + 7)), r2(q.z + nz * (q.r.w / 2 + 7))];
      dir = [-nx, -nz];
    } else
      dir = L.face
        ? dirTo(o, ll(...L.face))
        : (() => {
            const q = nearRoad(o[0], o[1], 90);
            return dirTo(o, [q.x, q.z]);
          })();
    put(L, null, o, dir);
    if (L.clear) clearC(o[0], o[1], L.clear);
    // haykal/darvoza atrofida bino qolmasin
    if (L.clear)
      for (const b of buildings)
        if (!b.lm && b.p.some((p) => dist(p, o) < L.clear * 0.6) && !L.cross) b.del = 1;
  }

  // qizil attraksion: charxpalak yonidagi bo'sh joy
  if (!old) {
    const [fx, fz] = ll(40.76493, 72.35665);
    let best = null,
      bd = 1e9;
    const bog = areas.filter((a) => a.k <= 2 && a.pts.some((p) => Math.hypot(p[0] - fx, p[1] - fz) < 260));
    for (let x = fx - 240; x < fx + 240; x += 6)
      for (let z = fz - 240; z < fz + 240; z += 6) {
        if (!bog.some((a) => inside(x, z, a.pts))) continue;
        let ok = true;
        for (let a = 0; a < 6.28 && ok; a += 0.5)
          for (const r of [6, 12, 17]) {
            const X = x + Math.cos(a) * r,
              Z = z + Math.sin(a) * r;
            if (inBuilding(X, Z) || rDist(X, Z, 5) < 1) {
              ok = false;
              break;
            }
          }
        const d = Math.hypot(x - fx, z - fz);
        if (ok && d > 40 && d < bd) {
          bd = d;
          best = [r2(x), r2(z)];
        }
      }
    if (best) {
      put(
        {
          id: 'amerika-togi',
          gen: 'gorka',
          name: "Qizil amerika tog'i",
          t: 'attraksion',
          ref: 'qisman',
          src: Y + '?ll=72.356323,40.764815&l=stv,sta',
          note: 'Borligi suratdan, joyi va shakli taxminiy',
        },
        null,
        best,
        [0, 1],
      );
      clearC(best[0], best[1], 17.5);
      console.log('attraksion', best, Math.round(bd));
    }
  }

  // aylanadigan attraksionlar: [x, z, kirish tomoni]. Joyi src/attraksion.js da ishlatiladi
  const rides = {
    charx: [...ll(40.7656089, 72.3577161).map(r2), 0.6],
    karusel: [84, -838, -0.97],
  };
  if (!old) {
    clearC(rides.charx[0], rides.charx[1], 18);
    clearC(rides.karusel[0], rides.karusel[1], 9);
  }

  // ---------- 2. bizneslar ----------
  const nearB = (x, z) => {
    const b = inBuilding(x, z);
    if (b) return b;
    const [d, q] = bDist(x, z, 34);
    return d < 30 ? q : null;
  };
  const list = [];
  for (const e of els) {
    const g = e.tags || {},
      T = bizType(g);
    if (!T || g.building === 'train_station') continue;
    if (T[0] === 'ibodatxona' && !/masjid/i.test(g.name || '')) T[1] = 'Ibodatxona';
    let x,
      z,
      b = null;
    if (e.type === 'node') [x, z] = px(e);
    else if (e.bounds) {
      [x, z] = ll((e.bounds.minlat + e.bounds.maxlat) / 2, (e.bounds.minlon + e.bounds.maxlon) / 2);
      if (g.building) b = byId.get(e.id);
    } else continue;
    if (!inMap([x, z], -6) || YOPIQ.has(e.type[0] + e.id)) continue;
    if (/talim|shifoxona|park|avtovokzal|bozor|idora/.test(T[0]) && e.type !== 'node' && !b) {
      const q = buildings
        .filter((k) => inside(cen(k.p)[0], cen(k.p)[1], (e.geometry || []).map(px)))
        .sort((p, r) => r.A - p.A)[0];
      if (q) b = q;
    }
    list.push({
      osm: e.type[0] + e.id,
      t: T[0],
      label: T[1],
      c: T[2],
      n: NOM[e.type[0] + e.id] || uzName(g['name:uz'] || g.name || g.brand) || T[1],
      x,
      z,
      b,
      k: e.type === 'node' ? 0 : 1,
    });
  }
  (old ? [] : EXTRA).forEach(([t, n, a, o, k = 1], i) => {
    const [x, z] = ll(a, o);
    list.push({ osm: 'y' + i, t, label: n, c: LABEL[t], n, x, z, b: null, k });
  });
  const lmOf = new Map(taniqli.filter((L) => L.b).map((L) => [L.b, L])),
    slot = new Map();
  const seen = [];
  const SAME = {
    'ipak-yoli-bank': /ipak yo'?li/i,
    'vella-elegant': /vella/i,
    korzinka: /korzinka/i,
    makro: /makro/i,
    elite: /elit/i,
    kfc: /kfc/i,
    hyundai: /hyundai|hundai/i,
    mumtoz: /mumtoz/i,
    xolis: /xolis/i,
    'akmal-farm': /akmal farm$/i,
    'yangi-bozor': /yangi bozor/i,
    'qogirchoq-teatri': /qo'g'irchoq/i,
    hokimlik: /hokimlig/i,
    'jiddai-masjidi': /jiddai/i,
    kutubxona: /yusuf/i,
    devonaboy: /devona/i,
    'olka-muzeyi': /o'lkashunoslik/i,
    'dehqon-bozori': /dehqon bozor/i,
  };
  const TYPED = new Set(Object.keys(GEN)),
    later = [],
    cntT = { ...old?.soni.tur }; // raqamlar oldingi bo'lakdan davom etadi
  list.sort((a, b) => b.k - a.k);
  for (const q of list) {
    if (q.t === 'yoqilgi') {
      q.b = null;
    } else {
      q.b ||= nearB(q.x, q.z);
      if (!q.b || q.b.del) {
        stat.binosiz = (stat.binosiz || 0) + 1;
        continue;
      }
    }
    if (q.k >= 0 && seen.some((s) => s.n === q.n && Math.hypot(s.x - q.x, s.z - q.z) < 40)) continue;
    seen.push(q);
    const L = q.b && lmOf.get(q.b);
    if (L && (SAME[L.id]?.test(q.n) || (L.yuz && q.osm.slice(1) === String(L.osm)))) continue;
    const id = `${q.t}-${(cntT[q.t] = (cntT[q.t] || 0) + 1)}`;
    let e, t;
    if (q.b) {
      const BR = BREND[id]?.nom.test(q.n) ? BREND[id] : null;
      if (BR?.old) {
        // ko'p qavatli uyning oldiga qurilgan bir qavatli qism poydevorga qo'shiladi
        const [d, s0, s1] = BR.old,
          b = q.b,
          e = edges(b).reduce((p, k) =>
            k.nx * BR.front[0] + k.nz * BR.front[1] > p.nx * BR.front[0] + p.nz * BR.front[1] ? k : p,
          ),
          u = [(e.c[0] - e.a[0]) / e.l, (e.c[1] - e.a[1]) / e.l],
          at = (s, o) => [e.a[0] + u[0] * s + e.nx * o, e.a[1] + u[1] * s + e.nz * o],
          Q = [at(s0, 0), at(s0, d), at(e.l - s1, d), at(e.l - s1, 0)];
        b.p.splice(e.i + 1, 0, ...Q);
        for (let i = 0; i < 3; i++) bGrid.add({ b, p: Q[i], q: Q[i + 1] }, ...Q[i], ...Q[i + 1]);
        b.E = null;
        clear(
          (x, z) => inBuilding(x, z) === b || Q.some((p, i) => i && segDist(x, z, ...Q[i - 1], ...p) < 1.3),
        );
        cut(lamps, 3, (i) => inBuilding(lamps[i], lamps[i + 1]) === b);
      }
      // eng yaqin ko'chaga qaragan qirra
      const E = edges(q.b).filter((e) => e.l > 2.2 && e.free);
      if (!E.length) {
        stat.yopiq = (stat.yopiq || 0) + 1;
        cntT[q.t]--;
        continue;
      }
      let bs = -1e9;
      for (const k of E) {
        const s = k.s * 3 - segDist(q.x, q.z, ...k.a, ...k.c) * 0.12;
        if (s > bs) {
          bs = s;
          e = k;
        }
      }
      const F = SURAT[id]?.front || BR?.front || ESHIK[q.osm],
        sc = (k) => k.nx * F[0] + k.nz * F[1] + (BR ? k.l * 1e-3 : 0);
      if (F) e = E.reduce((p, k) => (sc(k) > sc(p) ? k : p));
      t = ((q.x - e.a[0]) * (e.c[0] - e.a[0]) + (q.z - e.a[1]) * (e.c[1] - e.a[1])) / e.l / e.l;
      const W = Math.min(e.l, 7),
        key = e,
        S = slot.get(key) || [];
      slot.set(key, S);
      const m = Math.min(0.5, (W / 2 + 0.2) / e.l);
      t = Math.max(m, Math.min(1 - m, BR?.kir ?? t));
      if (S.length) {
        let ok = null;
        for (let k = 0; k <= 40 && ok === null; k++)
          for (const s of [1, -1]) {
            const u = t + (s * k) / 40;
            if (u >= m && u <= 1 - m && S.every((v) => Math.abs(v - u) * e.l > W + 0.3)) {
              ok = u;
              break;
            }
          }
        if (ok === null) {
          stat.sigmadi = (stat.sigmadi || 0) + 1;
          cntT[q.t]--;
          continue;
        }
        t = ok;
      }
      S.push(t);
      q.w = W;
      if (BR) {
        if (BR.H) q.b.h = BR.H;
        q.b.brend = e;
        if (BR.gen)
          later.push(() => {
            const o = put(
              { id, name: q.n, t: q.t, ...BR, src: `${Y}?ll=${BR.ll}&l=stv,sta` },
              q.b,
              cen(q.b.p).map(r2),
              [e.nx, e.nz],
              e,
            );
            q.lm = o.id;
          });
      }
      // alohida turuvchi kichik bino: o'z GLB modeli
      if (
        TYPED.has(q.t) &&
        !q.b.lm &&
        !q.b.biz &&
        q.b.k !== 1 &&
        q.b.A > 45 &&
        q.b.A < (/moyka|servis/.test(q.t) ? 900 : 2600) &&
        q.b.lv < (/moyka|servis/.test(q.t) ? 3 : 6)
      ) {
        t = 0.5;
        S[S.length - 1] = t;
        const c = cen(q.b.p).map(r2);
        const o = put(
          {
            id,
            gen: GEN[q.t],
            name: q.n,
            t: q.t,
            ref: 'taxminiy',
            col: q.c,
            ...SURAT[id],
            src: SURAT[id] ? `${Y}?ll=${SURAT[id].ll}&l=stv,sta` : '',
          },
          q.b,
          c,
          [e.nx, e.nz],
          e,
        );
        q.lm = o.id;
      }
      q.b.biz = 1;
    } else {
      // yoqilg'i shoxobchasi: bo'sh joy qidiriladi
      let best = null;
      for (let R = 0; R <= 46 && !best; R += 3)
        for (let a = 0; a < 6.28; a += 0.4) {
          const X = q.x + Math.cos(a) * R,
            Z = q.z + Math.sin(a) * R,
            r = nearRoad(X, Z, 60, 3);
          if (!r || r.d < 9.5) continue;
          const l = Math.hypot(r.x - X, r.z - Z),
            d = [(r.x - X) / l, (r.z - Z) / l];
          let ok = true;
          for (let u = -11; u <= 11 && ok; u += 2.7)
            for (let v = -7; v <= 7; v += 2.7) {
              const p = X - d[1] * u + d[0] * v,
                w = Z + d[0] * u + d[1] * v;
              if (
                inBuilding(p, w) ||
                rDist(p, w, 4) < 0.5 ||
                !inMap([p, w], -3) ||
                onBridge(p, w, 3) ||
                railDist(p, w, 6) < 5
              ) {
                ok = false;
                break;
              }
            }
          if (ok) {
            best = { X, Z, d, l: r.d };
            break;
          }
        }
      if (!best) {
        stat.azs_joysiz = (stat.azs_joysiz || 0) + 1;
        cntT[q.t]--;
        continue;
      }
      const o = put(
        {
          id,
          gen: 'yoqilgi',
          name: q.n,
          t: q.t,
          ref: 'qisman',
          note: 'Joyi real, bino umumiy AZS suratlari asosida',
          src: Y + 'search/%D0%90%D0%97%D0%A1/',
        },
        null,
        [r2(best.X), r2(best.Z)],
        best.d,
      );
      q.lm = o.id;
      clearC(best.X, best.Z, 13);
      q.at = [best.X, best.Z];
      q.dir = best.d;
    }
    biz.push({ id, q, e, t });
  }
  for (const f of later) f();
  for (const L of taniqli)
    if (L.o)
      biz.push({
        id: L.id,
        q: {
          t: L.t,
          n: L.name,
          c: '',
          lm: L.id,
          ref: L.ref,
          at: L.b ? null : [L.o.x, L.o.z],
          dir: blender.find((b) => b.id === L.id).dir,
          w: 8,
          b: L.b,
          osm: L.osm ? 'w' + L.osm : '',
          turar: L.turar,
        },
        e: ent[L.id]?.e,
        t: ent[L.id]?.t ?? 0.5,
      });

  // ---------- gameplay nuqtalari ----------
  const TOZA = taniqli
    .filter((L) => L.clear && L.o && L.id !== 'vokzal')
    .map((L) => [L.o.x, L.o.z, L.clear + (L.id === 'bobur-haykali' ? 9 : 1)])
    .concat(old ? [] : [[...ll(40.76176, 72.35184), 11]]);
  const spots = new Grid(12),
    park = [],
    bad = { yol: [] };
  const box = (X, Z, d, w, l) => {
    const o = [];
    for (const u of [-w / 2, 0, w / 2])
      for (const v of [-l / 2, 0, l / 2]) o.push([X - d[1] * u + d[0] * v, Z + d[0] * u + d[1] * v]);
    return o;
  };
  // binolarning zinasi, supasi va ustunlari (oxirgi Blender yig'imidan): ustiga mashina qo'yilmaydi
  const TUSIQ = new Grid(12),
    DEVOR = [];
  let MAN = {};
  try {
    MAN = JSON.parse(readFileSync(new URL('../public/models/b/manifest.json', import.meta.url)));
  } catch {}
  for (const o of lm) {
    const add = (a, b, c, d, w) =>
      TUSIQ.add([o.x + a, o.z + b, o.x + c, o.z + d, w], o.x + a, o.z + b, o.x + c, o.z + d);
    for (const q of MAN[o.id]?.deck || [])
      if (Math.max(q[4], q[5]) >= 0.2 && Math.min(q[4], q[5]) < 1.4) add(q[0], q[1], q[2], q[3], q[6] / 2);
    for (const c of MAN[o.id]?.col || [])
      if (c[0] === 'c') add(c[1], c[2], c[1], c[2], c[3]);
      else {
        if (c[5] < 1.2) add(c[1], c[2], c[3], c[4], 0);
        if (c[6] > 1.2) DEVOR.push([o.x + c[1], o.z + c[2], o.x + c[3], o.z + c[4]]);
      }
  }
  // eshik oldi nuqtasi oldinga turtib chiqqan peshtoq yoki ayvonning ichida qolmasin: qancha surish kerak
  const oldi = (E, n) => {
    const W = DEVOR.filter((w) => segDist(...E, ...w) < 12),
      p = (o) => [E[0] + n[0] * o, E[1] + n[1] * o];
    for (let k = 0; k < 7; k += 0.25) {
      let ok = true;
      for (let o = 1.5 + k; ok && o < 9; o += 0.2) ok = W.every((w) => segDist(...p(o), ...w) > 0.42);
      if (ok) return k;
    }
    return 0;
  };
  const onStair = (x, z, g = 0.7) => {
    for (const q of TUSIQ.near(x, z, 26)) if (segDist(x, z, q[0], q[1], q[2], q[3]) < q[4] + g) return true;
    return false;
  };
  const freeBox = (X, Z, d, w, l) => {
    for (const [x, z] of box(X, Z, d, w, l))
      if (
        onStair(x, z) ||
        TOZA.some((c) => Math.hypot(c[0] - x, c[1] - z) < c[2]) ||
        !inMap([x, z], -2) ||
        inBuilding(x, z) ||
        bDist(x, z, 3)[0] < 0.25 ||
        rDist(x, z, 4) < 0.25 ||
        railDist(x, z, 6) < 4 ||
        onBridge(x, z, 2)
      )
        return false;
    for (const s of spots.near(X, Z, 7)) if (Math.hypot(s[0] - X, s[1] - Z) < 2.55) return false;
    return true;
  };
  const OUT = biz.map(({ id, q, e, t }) => {
    let E, n;
    if (e) {
      E = [e.a[0] + (e.c[0] - e.a[0]) * t, e.a[1] + (e.c[1] - e.a[1]) * t];
      n = [e.nx, e.nz];
    } else {
      n = q.dir || [0, 1];
      const f = q.t === 'yoqilgi' ? 1 : 3;
      E = [q.at[0] + n[0] * f, q.at[1] + n[1] * f];
    }
    const at = (o, s = 0) => [r2(E[0] + n[0] * o - n[1] * s), r2(E[1] + n[1] * o + n[0] * s)],
      h = r3(Math.atan2(n[0], n[1]));
    // parking: avval bino oldida tik, bo'lmasa yo'l chetida
    const P = [],
      K = oldi(E, n);
    const gap = q.b?.brend || MAN[q.lm]?.deck.some((d) => d[4] >= 0.2 || d[5] >= 0.2); // eshik oldi ochiq tursin
    const want = q.turar
        ? 12
        : /savdo|bozor|vokzal|supermarket|mehmonxona|avtosalon|restoran/.test(q.t)
          ? 6
          : 3,
      o0 = (q.turar || 3.6) + K;
    for (let o = o0; o <= o0 + 16.4 && P.length < want; o += 1.4) {
      const row = [];
      for (let k = 0; k < 24 && row.length < want; k++) {
        const s = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 2.7 + 3.2,
          p = at(o + 2.2, s);
        if (gap && Math.abs(s) < 2.6) continue;
        if (q.t === 'yoqilgi' && Math.abs(s) < 13 && o < 8) continue; // kolonka yo'lagi
        if (freeBox(p[0], p[1], n, 2.4, 5)) row.push([p[0], p[1], h, 0]);
      }
      if (row.length >= Math.min(2, want))
        for (const r of row) {
          P.push(r);
          spots.add(r, r[0], r[1], r[0], r[1]);
        }
    }
    const rd = nearRoad(...at(2), 90, 4);
    if (!P.length && rd)
      for (const s of [0, 6, -6, 12, -12]) {
        const nx = E[0] - rd.x,
          nz = E[1] - rd.z,
          side = Math.sign(-rd.uz * nx + rd.ux * nz) || 1,
          off = Math.max(0.9, rd.r.w / 2 - 1.05) * side,
          X = rd.x + rd.ux * s - rd.uz * off,
          Z = rd.z + rd.uz * s + rd.ux * off;
        if (![...spots.near(X, Z, 7)].some((q) => Math.hypot(q[0] - X, q[1] - Z) < 5.2) && P.length < 2) {
          const r = [r2(X), r2(Z), r3(Math.atan2(rd.ux, rd.uz) + (side > 0 || rd.r.o ? 0 : Math.PI)), 1];
          P.push(r);
          spots.add(r, X, Z, X, Z);
        }
      }
    for (const p of P) if (!p[3]) park.push(...p.slice(0, 3));
    // yetkazib berish nuqtasi: yon yoki orqa qirra
    let D = at(1.6 + K, Math.min(q.w || 6, 9) * 0.45);
    if (q.b) {
      const k = edges(q.b)
        .filter((k) => k !== e && k.free && k.l > 2.5)
        .sort((a, b) => a.d - b.d)[0];
      if (k && k.d < 26) D = [r2((k.a[0] + k.c[0]) / 2 + k.nx * 1.4), r2((k.a[1] + k.c[1]) / 2 + k.nz * 1.4)];
    }
    // mashina kirish yo'li
    let acc = rd
      ? { x: r2(rd.x), z: r2(rd.z), d: r2(Math.max(0, rd.d)), ok: rd.d < 11 }
      : { ok: false, d: 99, x: 0, z: 0 };
    if (rd && q.turar) acc.ok = true; // hovlisi ochiq: alohida yo'l kerak emas
    if (rd && !acc.ok) {
      const S = at(3),
        l = dist(S, [rd.x, rd.z]);
      let ok = true;
      for (let k = 0; k <= l; k += 1.5) {
        const X = S[0] + ((rd.x - S[0]) * k) / l,
          Z = S[1] + ((rd.z - S[1]) * k) / l;
        if (inBuilding(X, Z) || bDist(X, Z, 3)[0] < 1.5 || onBridge(X, Z, 3) || railDist(X, Z, 5) < 4) {
          ok = false;
          break;
        }
      }
      if (ok) {
        const pts = [
          [S[0], S[1]],
          [rd.x, rd.z],
        ];
        roads.push({ c: 4, w: 3.6, l: 1, o: 0, n: 0, a: 0, b: 0, p: flat(pts), pts, drv: 1 });
        reGrid();
        clear((a, b) => segDist(a, b, ...pts[0], ...pts[1]) < 3.2);
        acc.ok = true;
        acc.yangi = 1;
        stat.kirish = (stat.kirish || 0) + 1;
      } else
        for (const C of [1.9, 1.35]) {
          const c = 1.5,
            K = (i, j) => i * 4001 + j,
            i0 = Math.round(S[0] / c),
            j0 = Math.round(S[1] / c),
            from = new Map([[K(i0, j0), null]]),
            Q = [[i0, j0, 0]];
          let fin = null;
          const okC = (x, z) =>
            inMap([x, z], -2) &&
            !inBuilding(x, z) &&
            bDist(x, z, 3)[0] >= C &&
            !onBridge(x, z, 3) &&
            railDist(x, z, 5) >= 4;
          for (let h = 0; h < Q.length && h < 9000 && !fin; h++) {
            const [i, j, n] = Q[h];
            if (rDist(i * c, j * c, 12, 3) < 0.3) {
              fin = [i, j];
              break;
            }
            for (const [a, b] of [
              [1, 0],
              [0, 1],
              [-1, 0],
              [0, -1],
              [1, 1],
              [-1, 1],
              [1, -1],
              [-1, -1],
            ]) {
              const k = K(i + a, j + b);
              if (from.has(k)) continue;
              const x = (i + a) * c,
                z = (j + b) * c;
              if (!okC(x, z) && !(n < 3 && !inBuilding(x, z))) continue;
              from.set(k, [i, j]);
              Q.push([i + a, j + b, n + 1]);
            }
          }
          if (!fin) continue;
          const W = [];
          for (let q = fin; q; q = from.get(K(...q))) W.push([q[0] * c, q[1] * c]);
          const e = nearRoad(...W[0], 14, 3);
          if (e) W.unshift([e.x, e.z]);
          W.reverse();
          const pts = [W[0]];
          for (let i = 0; i < W.length - 1;) {
            let j = Math.min(W.length - 1, i + 14);
            for (; j > i + 1; j--) {
              const l = dist(W[i], W[j]);
              let g = true;
              for (let k = 1; k < l && g; k += 1) {
                const x = W[i][0] + ((W[j][0] - W[i][0]) * k) / l,
                  z = W[i][1] + ((W[j][1] - W[i][1]) * k) / l;
                g = okC(x, z);
              }
              if (g) break;
            }
            pts.push(W[j]);
            i = j;
          }
          if (pts.length < 2) continue;
          roads.push({
            c: 4,
            w: C > 1.5 ? 3.4 : 2.6,
            l: 1,
            o: 0,
            n: 0,
            a: 0,
            b: 0,
            p: flat(pts),
            pts,
            drv: 1,
          });
          reGrid();
          for (let i = 1; i < pts.length; i++) clear((a, b) => segDist(a, b, ...pts[i - 1], ...pts[i]) < 2.9);
          acc.ok = true;
          acc.yangi = 1;
          acc.x = r2(pts.at(-1)[0]);
          acc.z = r2(pts.at(-1)[1]);
          stat.aylanma = (stat.aylanma || 0) + 1;
          break;
        }
    }
    const L = q.lm && lm.find((k) => k.id === q.lm),
      ich = q.t === 'yoqilgi' ? -5.2 : 0; // shoxobchada eshik kolonkalar ortidagi do'konda
    return {
      id,
      type: q.t,
      name: q.n,
      color: q.c,
      ref: q.ref || (L ? L.ref : 'taxminiy'),
      osm: q.osm,
      model: q.lm || null,
      entrance: { p: at(0.1 + ich), h },
      interaction: { p: at(1.5 + K + ich), r: 2.2 },
      parking: P.map((p) => ({ p: [p[0], p[1]], h: p[2], street: !!p[3] })),
      delivery: { p: D },
      npc: { p: at((ich ? 1.3 : 2.6) + K + ich, ich ? 2.9 : 2.4), h },
      access: acc,
      ownership: {
        owner: null,
        price:
          Math.round(
            (/bozor|vokzal|savdo/.test(q.t) ? 9 : /bank|mehmonxona|supermarket|avtosalon/.test(q.t) ? 4 : 1) *
              (120 + (q.b ? Math.min(q.b.A * (q.b.lv || 1), 6000) : 300) * 0.8),
          ) * 1e6,
        forSale: !/vokzal|yodgorlik|idora|talim|shifoxona|ibodatxona|madaniyat|park|infra/.test(q.t),
        income: 0,
        staff: [],
      },
      sign:
        q.lm || !e || e === q.b?.brend
          ? null
          : [
              r2(e.a[0]),
              r2(e.a[1]),
              r2(e.c[0]),
              r2(e.c[1]),
              r3(t),
              r2(Math.min(q.w || 6, e.l * 0.96)),
              +(e.l < 5),
              q.b?.lm ? 0.42 : 0.1,
            ],
    };
  });
  stat.mashina_boradi = OUT.filter((b) => b.access.ok).length;
  stat.biznes = OUT.length;
  for (let i = parked.length - 1; i >= 0; i--)
    for (const s of spots.near(parked[i][0], parked[i][1], 6))
      if (Math.hypot(s[0] - parked[i][0], s[1] - parked[i][1]) < 4) {
        parked.splice(i, 1);
        break;
      }
  for (let i = parked.length - 1; i >= 0; i--)
    if (onStair(parked[i][0], parked[i][1], 2.4)) parked.splice(i, 1);
  {
    const pg = new Grid(12);
    for (let i = 0; i < park.length; i += 3)
      pg.add([park[i], park[i + 1]], park[i], park[i + 1], park[i], park[i + 1]);
    clear((x, z) => {
      for (const s of pg.near(x, z, 4)) if (Math.hypot(s[0] - x, s[1] - z) < 2.8) return true;
      return false;
    });
  }
  // parking joylarining bir qismida mashina turadi
  for (let i = 0; i < park.length; i += 3)
    if (rnd() < 0.42)
      parked.push([
        park[i],
        park[i + 1],
        r3(park[i + 2] + (rnd() < 0.5 ? Math.PI : 0)),
        Math.floor(rnd() * 100),
      ]);
  // kolonka va zaryad ustuni oldi bo'sh turadi
  for (const b of OUT.filter((b) => shoxKind(b))) {
    const L = [...ustunlar(b).map((u) => [u.x, u.z]), ...toxtash(b)],
      r = shoxKind(b) === 'azs' ? 5.5 : 2.4;
    for (let i = parked.length - 1; i >= 0; i--)
      if (L.some((p) => Math.hypot(p[0] - parked[i][0], p[1] - parked[i][1]) < r)) {
        parked.splice(i, 1);
        stat.kolonka_oldi = (stat.kolonka_oldi || 0) + 1;
      }
  }
  // eshik oldini to'sib turgan mashina olib tashlanadi
  for (let i = parked.length - 1; i >= 0; i--) {
    const [x, z, h] = parked[i],
      f = [Math.sin(h), Math.cos(h)];
    for (const b of OUT) {
      const p = b.interaction.p,
        d = [Math.sin(b.entrance.h), Math.cos(b.entrance.h)];
      if (Math.hypot(p[0] - x, p[1] - z) > 6) continue;
      if (
        [0, 0.7, 1.4].some((o) => {
          const X = p[0] + d[0] * o - x,
            Z = p[1] + d[1] * o - z;
          return Math.abs(X * f[0] + Z * f[1]) < 2.9 && Math.abs(X * f[1] - Z * f[0]) < 1.4;
        })
      ) {
        parked.splice(i, 1);
        stat.eshik_oldi = (stat.eshik_oldi || 0) + 1;
        break;
      }
    }
  }
  seed = 1321707722; // parking soni o'zgarsa ham keyingi tasodiflar (bino uslubi, o'rindiq, daraxt) o'zgarmasin

  // ---------- 3. bino uslublari (fasad teksturasi) ----------
  // 0 hovli, 1 g'isht hovli, 2 panel, 3 g'isht ko'p qavatli, 4 zamonaviy, 5 klassik tosh, 6 ofis, 7 oynavand, 8 maktab, 9 garaj/ombor, 10 qurilish
  const con = new Set(els.filter((e) => e.tags?.building === 'construction').map((e) => e.id)),
    ind = areas.filter((a) => a.k === 4);
  const campus = els
    .filter(
      (e) =>
        /school|college|kindergarten|hospital|clinic/.test(e.tags?.amenity || '') &&
        e.geometry &&
        !e.tags.building,
    )
    .map((e) => e.geometry.map(px));
  const davlat = new Set(
    els
      .filter(({ tags: g = {} }) =>
        /townhall|hospital|clinic|doctors|police|courthouse|university|college|school|kindergarten|library|theatre|post_office|fire_station|worship|government|museum|fort|mosque|stadium/.test(
          [g.amenity, g.office, g.tourism, g.historic, g.building].join(' '),
        ),
      )
      .map((e) => e.id),
  );
  for (const b of buildings) {
    const c = cen(b.p),
      q = nearRoad(c[0], c[1], 60, 2),
      N = q ? nm(q.r) : '',
      hv = rnd(),
      sh = /Bobur shoh|Amir Temur|Milliy Tiklanish/i.test(N) && q.d < 32;
    if (con.has(b.id) && b.A > 90) {
      b.st = 10;
      b.k = 1;
      if (b.lv < 3) {
        b.lv = b.A > 500 ? 7 : 4;
        b.h = b.lv * 3.1;
      }
    } else if (b.k === 1) b.st = b.lv >= 7 ? 4 : hv < 0.34 ? 3 : hv < 0.42 ? 4 : 2;
    else if (b.k === 2)
      b.st =
        campus.some((p) => inside(c[0], c[1], p)) ||
        /maktab|bog'cha|litsey|texnikum|MTM|poliklinika/i.test(b.n)
          ? 8
          : ind.some((a) => inside(c[0], c[1], a.pts)) || (b.A > 700 && (!q || q.d > 60) && b.lv === 1)
            ? 9
            : sh
              ? hv < 0.62
                ? 5
                : hv < 0.8
                  ? 7
                  : 6
              : hv < 0.18
                ? 5
                : hv < 0.27
                  ? 7
                  : hv < 0.36 && b.lv === 1
                    ? 9
                    : 6;
    else if (b.k === 0) b.st = hv < 0.2 ? 1 : 0;
    else b.st = 0;
    if (b.biz && b.k === 0 && b.A > 60) {
      b.k = 2;
      b.st = sh ? 5 : hv < 0.5 ? 6 : 5;
      b.h = Math.max(b.h, 4.3);
    }
    if (sh && b.k === 0 && q.d < 14 && b.A > 70) {
      b.k = 2;
      b.st = 5;
      b.lv = hv < 0.6 ? 2 : 1;
      b.h = b.lv * 3.5 + 0.8;
    } // shoh ko'cha bo'ylab uzluksiz do'konlar
    // 5-7-uslubning pastki qavati do'kon: shifoxona, idora, muzeyda va ko'chadan uzoq hovlilarda bo'lmaydi
    if (old && b.k === 2 && b.st >= 5 && b.st <= 7 && b.lv <= 6)
      if (davlat.has(b.id)) b.st = 8;
      else if (!b.biz && !(nearRoad(c[0], c[1], 60, 2)?.d < 42) && !(nearRoad(c[0], c[1], 40, 3)?.d < 24))
        b.st = b.lv === 1 ? 9 : 8;
  }
  // xaritada ikki marta chizilgan uy: kichigi olinadi, baland qismi chiqib turgani (minora) qoladi
  for (const b of buildings) {
    if (b.lm || b.biz || b.del) continue;
    const xs = b.p.map((p) => p[0]),
      zs = b.p.map((p) => p[1]),
      n = new Map();
    let all = 0;
    for (let i = 0.5; i < 8; i++)
      for (let j = 0.5; j < 8; j++) {
        const x = Math.min(...xs) + ((Math.max(...xs) - Math.min(...xs)) * i) / 8,
          z = Math.min(...zs) + ((Math.max(...zs) - Math.min(...zs)) * j) / 8;
        if (!inside(x, z, b.p)) continue;
        all++;
        for (const s of new Set([...bGrid.near(x, z, 1)].map((q) => q.b)))
          if (s !== b && !s.del && b.h < s.h + 3 && inside(x, z, s.p)) n.set(s, (n.get(s) || 0) + 1);
      }
    if ([...n.values()].some((k) => k / all > 0.5)) {
      b.del = 1;
      stat.takror = (stat.takror || 0) + 1;
    }
  }
  // ---------- 4. ajratgich (o'rtadagi panjara) ----------
  const med = [],
    mg = new Grid(10);
  const dual = roads.filter((r) => r.c <= 1 && r.o && r.n && r.w > 5);
  for (const r of dual) {
    let run = [],
      kind = /Mashrab/i.test(nm(r)) ? 1 : 0;
    const flush = () => {
      if (run.length > 2)
        med.push({
          k: kind,
          w: r2(run.reduce((s, q) => s + q[2], 0) / run.length),
          p: run.flatMap((q) => [r2(q[0]), r2(q[1])]),
        });
      run = [];
    };
    along(r.pts, 3, r.a + 5, r.b + 5, (x, z, nx, nz) => {
      if (old && z >= maxZ) return flush();
      let best = null,
        bd = 30;
      for (const s of rGrid.near(x, z, 32)) {
        if (s.r === r || !s.r.o || s.r.n !== r.n || s.r.c > 1) continue;
        const dx = s.b[0] - s.a[0],
          dz = s.b[1] - s.a[1],
          l = Math.hypot(dx, dz);
        if (!l || (dx * nz - dz * nx) / l > -0.85) continue;
        const t = ((x - s.a[0]) * dx + (z - s.a[1]) * dz) / l / l;
        if (t < 0 || t > 1) continue;
        const X = s.a[0] + dx * t,
          Z = s.a[1] + dz * t,
          d = Math.hypot(X - x, Z - z);
        if ((X - x) * nx + (Z - z) * nz > 0) continue;
        if (d < bd) {
          bd = d;
          best = [X, Z, s.r];
        }
      }
      if (!best) return flush();
      const g = bd - r.w / 2 - best[2].w / 2,
        k = (r.w / 2 + g / 2) / bd,
        M = [x + (best[0] - x) * k, z + (best[1] - z) * k, Math.max(0.3, g)];
      if (
        g > 13 ||
        onBridge(M[0], M[1], 1.5) ||
        railDist(M[0], M[1], 6) < 4 || // temiryo'l kesishmasida ochiq
        // zebra ro'parasida panjara ochiq: piyoda ikkala yarmini ham kesib o'tadi
        crossings.some(([X, Z, h, w]) => {
          const dx = M[0] - X,
            dz = M[1] - Z,
            a = Math.abs(dx * Math.sin(h) + dz * Math.cos(h));
          return Math.hypot(dx, dz) < 4.5 || (a < 2.9 && Math.hypot(dx, dz) < w / 2 + g + 2);
        }) ||
        inBuilding(M[0], M[1]) ||
        [...mg.near(M[0], M[1], 4)].some((q) => q[2] !== r && Math.hypot(q[0] - M[0], q[1] - M[1]) < 2.6)
      )
        return flush();
      const q = [M[0], M[1], r];
      mg.add(q, q[0], q[1], q[0], q[1]);
      run.push(M);
    });
    flush();
  }
  // ---------- 5. svetoforlar ----------
  const sig = [],
    J = [];
  for (const e of els)
    if (e.tags?.highway === 'traffic_signals') {
      const [x, z] = px(e);
      if (old && z >= maxZ) continue;
      let j = J.find((k) => Math.hypot(k.x - x, k.z - z) < 48);
      if (!j) J.push((j = { x: 0, z: 0, n: [] }));
      j.n.push([x, z]);
      j.x = j.n.reduce((s, q) => s + q[0], 0) / j.n.length;
      j.z = j.n.reduce((s, q) => s + q[1], 0) / j.n.length;
    }
  // Yandex panoramasida ko'rilgan svetoforli chorrahalar
  for (const [a, o] of old
    ? []
    : [
        [40.7589, 72.35345],
        [40.7568, 72.3547],
        [40.75115, 72.34595],
        [40.7522, 72.3592],
        [40.7566, 72.35185],
        [40.75975, 72.3581],
        [40.7538, 72.3639],
      ]) {
    const [x, z] = ll(a, o);
    if (!J.some((k) => Math.hypot(k.x - x, k.z - z) < 60)) J.push({ x, z, n: [[x, z]] });
  }
  // eski shaharda tiqilib qoladigan katta chorrahalar (build-map.mjs)
  for (const [x, z, navbat] of old ? svetofor : [])
    if (!J.some((k) => Math.hypot(k.x - x, k.z - z) < 48)) J.push({ x, z, n: [[x, z]], navbat });
  J.forEach((j, ji) => {
    const used = [];
    for (const r of roads) {
      if (r.c > 2) continue;
      for (const en of r.o ? [1] : [0, 1]) {
        const P = en ? r.pts : [...r.pts].reverse(),
          E = P.at(-1),
          F = P.at(-2),
          d = Math.hypot(E[0] - j.x, E[1] - j.z);
        if (d > 30) continue;
        const L = P.reduce((s, p, i) => s + (i ? dist(p, P[i - 1]) : 0), 0);
        if (L < 22) continue;
        const l = dist(E, F),
          ux = (E[0] - F[0]) / l,
          uz = (E[1] - F[1]) / l;
        if (ux * (j.x - F[0]) + uz * (j.z - F[1]) < 0) continue;
        // o'tish joyi bo'lsa chiziq undan oldin
        const zb = old
          ? crossings
              .map(([a, b, h]) => [
                (E[0] - a) * ux + (E[1] - b) * uz,
                Math.abs((E[0] - a) * uz - (E[1] - b) * ux),
                h,
              ])
              .filter((q) => q[0] > 0 && q[0] < 24 && q[1] < 3)
              .map((q) => q[0] + 3.6)
          : [];
        const back = Math.max((en ? r.b : r.a) + 1.4, ...zb),
          X = E[0] - ux * back - uz * (r.w / 2 + 0.8),
          Z = E[1] - uz * back + ux * (r.w / 2 + 0.8);
        if (
          used.some((q) => Math.hypot(q[0] - X, q[1] - Z) < 6) ||
          inBuilding(X, Z) ||
          rDist(X, Z, 3) < 0.1 ||
          onBridge(X, Z, 1)
        )
          continue;
        used.push([X, Z]);
        sig.push(
          r2(X),
          r2(Z),
          r3(Math.atan2(-ux, -uz)),
          ji * 2 + ((j.navbat ? ux + uz > 0 : Math.abs(ux * 0.7 + uz * 0.7) > 0.7) ? 1 : 0),
        );
      }
    }
  });
  // ---------- 6. yo'l belgilari va ko'cha nomi lavhalari ----------
  // 0 piyodalar o'tish joyi, 1 yo'l bering, 2 50 km/soat, 3 bekat, 4 to'xtash joyi, 5 kirish taqiq, 6 asosiy yo'l, 7 to'xtash taqiq
  const sgn = [],
    sg = new Grid(10),
    okP = (X, Z, g = 0.25) =>
      inMap([X, Z], -2) &&
      !inBuilding(X, Z) &&
      rDist(X, Z, 3) > g &&
      bDist(X, Z, 2)[0] > 0.3 &&
      !onBridge(X, Z, 1.5) &&
      railDist(X, Z, 5) > 3;
  const addS = (X, Z, h, k) => {
    if (!okP(X, Z)) return false;
    for (const s of sg.near(X, Z, 5)) if (Math.hypot(s[0] - X, s[1] - Z) < 3) return false;
    const s = [r2(X), r2(Z), r3(h), k];
    sg.add(s, X, Z, X, Z);
    sgn.push(...s);
    return true;
  };
  for (const [x, z, h, w] of crossings)
    for (const s of [1, -1]) {
      const ux = Math.sin(h) * s,
        uz = Math.cos(h) * s;
      addS(x - ux * 3 - uz * (w / 2 + 0.7), z - uz * 3 + ux * (w / 2 + 0.7), Math.atan2(-ux, -uz), 0);
    }
  for (const r of roads) {
    if (r.drv || r.c > 3) continue;
    const L = r.pts.reduce((s, p, i) => s + (i ? dist(p, r.pts[i - 1]) : 0), 0);
    for (const en of r.o ? [1] : [0, 1]) {
      const T = en ? r.b : r.a;
      if (!T || L < 25) continue;
      const P = en ? r.pts : [...r.pts].reverse(),
        E = P.at(-1),
        F = P.at(-2),
        l = dist(E, F),
        ux = (E[0] - F[0]) / l,
        uz = (E[1] - F[1]) / l,
        q = nearRoad(E[0], E[1], 6, r.c - 1);
      if (r.c === 3 && q && q.d < 1 && rnd() < 0.8)
        addS(
          E[0] - ux * (T + 2) - uz * (r.w / 2 + 0.7),
          E[1] - uz * (T + 2) + ux * (r.w / 2 + 0.7),
          Math.atan2(-ux, -uz),
          1,
        );
    }
    if (r.c <= 1 && L > 90)
      along(r.pts, 210, r.a + 30, r.b + 10, (x, z, nx, nz) =>
        addS(
          x + nx * (r.w / 2 + 0.7),
          z + nz * (r.w / 2 + 0.7),
          Math.atan2(-nz, nx),
          rnd() < 0.4 ? 2 : rnd() < 0.6 ? 7 : 6,
        ),
      );
  }
  const plate = [],
    pg = new Grid(20);
  for (const r of roads) {
    if (!r.n || r.c > 3 || r.drv) continue;
    for (const en of [0, 1]) {
      const T = en ? r.b : r.a;
      if (!T) continue;
      const P = en ? r.pts : [...r.pts].reverse(),
        E = P.at(-1),
        F = P.at(-2),
        l = dist(E, F),
        ux = (E[0] - F[0]) / l,
        uz = (E[1] - F[1]) / l;
      for (const s of [1, -1]) {
        const X = E[0] - ux * (T + 0.6) - uz * s * (r.w / 2 + 0.75),
          Z = E[1] - uz * (T + 0.6) + ux * s * (r.w / 2 + 0.75);
        if (
          !okP(X, Z, 0.2) ||
          [...pg.near(X, Z, 26)].some((q) => q[2] === r.n && Math.hypot(q[0] - X, q[1] - Z) < 26)
        )
          continue;
        const q = [X, Z, r.n];
        pg.add(q, X, Z, X, Z);
        plate.push(r2(X), r2(Z), r3(Math.atan2(ux, uz)), r.n);
        break;
      }
    }
  }
  // ---------- 7. bekatlar ----------
  const bus = [],
    addBus = (r, x, z, nx, nz, s) => {
      const X = x + nx * (r.w / 2 + 2.1),
        Z = z + nz * (r.w / 2 + 2.1);
      for (const u of [-2.6, 0, 2.6])
        for (const v of [-0.6, 0.9]) if (!okP(X - nz * u + nx * v, Z + nx * u + nz * v, 0.5)) return false;
      for (let i = 0; i < bus.length; i += 3)
        if (
          Math.hypot(bus[i] - X, bus[i + 1] - Z) < 170 &&
          Math.sign(Math.cos(bus[i + 2] - Math.atan2(-nx, -nz))) > 0
        )
          return false;
      bus.push(r2(X), r2(Z), r3(Math.atan2(-nx, -nz)));
      clearC(X, Z, 4.2);
      addS(X - nz * 4 - nx * 1.3, Z + nx * 4 - nz * 1.3, Math.atan2(-nz, nx), 3);
      return true;
    };
  for (const r of roads)
    if (r.c <= 1 && !r.drv)
      along(r.pts, 11, r.a + 22, r.b + 8, (x, z, nx, nz) => {
        addBus(r, x, z, nx, nz);
      });
  // ---------- 8. ko'cha chiroqlari turi: 0 oddiy, 1 tilla gul (Amir Temur, Milliy Tiklanish), 2 yashil gul (Bobur shoh), 3 ikki shoxli ----------
  const lampK = lamps.map(([x, z]) => {
    const q = nearRoad(x, z, 14, 1),
      n = q ? nm(q.r) : '';
    return /Amir Temur|Milliy Tiklanish/i.test(n) ? 1 : /Bobur shoh/i.test(n) ? 2 : 0;
  });
  for (const m of med)
    if (m.k === 1) {
      let s = 12,
        acc = 0;
      for (let i = 2; i < m.p.length; i += 2) {
        const d = Math.hypot(m.p[i] - m.p[i - 2], m.p[i + 1] - m.p[i - 1]);
        while (s <= acc + d) {
          const t = (s - acc) / d;
          lamps.push([
            r2(m.p[i - 2] + (m.p[i] - m.p[i - 2]) * t),
            r2(m.p[i - 1] + (m.p[i + 1] - m.p[i - 1]) * t),
            r3(Math.atan2(-(m.p[i + 1] - m.p[i - 1]), m.p[i] - m.p[i - 2])),
          ]);
          lampK.push(3);
          s += 34;
        }
        acc += d;
      }
    }
  // ---------- 9. skameyka, urna, reklama ----------
  const bench = [],
    bin = [],
    bill = [],
    okC = (X, Z, g) => {
      for (const s of sg.near(X, Z, g)) if (Math.hypot(s[0] - X, s[1] - Z) < g) return false;
      return true;
    };
  for (const r of roads) {
    if (r.drv) continue;
    const pk = r.c === 5;
    if (!pk && r.c > 1) continue;
    along(r.pts, pk ? 17 : 46, 8, 6, (x, z, nx, nz) => {
      if (pk && !inArea(x, z, [0, 1])) return;
      const s = rnd() < 0.5 ? 1 : -1,
        o = (r.w / 2 + (pk ? 0.7 : 3)) * s,
        X = x + nx * o,
        Z = z + nz * o;
      if (
        (old && Z >= maxZ) ||
        rDist(X, Z, 4, 4) < 0.8 ||
        inBuilding(X, Z) ||
        bDist(X, Z, 3)[0] < 0.9 ||
        onBridge(X, Z, 2) ||
        !okC(X, Z, 2)
      )
        return;
      bench.push(r2(X), r2(Z), r3(Math.atan2(-nx * s, -nz * s)));
      if (rnd() < 0.6) bin.push(r2(X - nz * 1.5), r2(Z + nx * 1.5), 0);
    });
  }
  const ADS = 6;
  for (const r of roads)
    if (r.c <= 1 && !r.drv)
      along(r.pts, 95, r.a + 34, r.b + 18, (x, z, nx, nz) => {
        const X = x + nx * (r.w / 2 + 2.6),
          Z = z + nz * (r.w / 2 + 2.6);
        if (!okP(X, Z, 1.6) || bDist(X, Z, 7)[0] < 5 || !okC(X, Z, 5)) return;
        for (let i = 0; i < bill.length; i += 4) if (Math.hypot(bill[i] - X, bill[i + 1] - Z) < 80) return;
        bill.push(r2(X), r2(Z), r3(Math.atan2(-nz - nx * 0.25, nx - nz * 0.25)), Math.floor(rnd() * ADS));
        clearC(X, Z, 4.5);
      });
  // ---------- 10. mahalla: gaz quvuri va ariq ----------
  const pipe = [],
    ariq = [];
  const rg = (x, z) => poles.length && false;
  roads.forEach((r, ri) => {
    if (r.c !== 3 || r.drv) return;
    const sd = ri % 2 ? 1 : -1;
    if (ri % 5 < 3) {
      let prev = null;
      along(r.pts, 6, r.a + 1.5, r.b + 1.5, (x, z, nx, nz) => {
        const o = (r.w / 2 + 1.35) * sd,
          X = x + nx * o,
          Z = z + nz * o;
        if (!okP(X, Z, 0.5) || onBridge(X, Z, 5) || railDist(X, Z, 9) < 7) {
          prev = null;
          return;
        }
        if (prev) pipe.push(r2(prev[0]), r2(prev[1]), r2(X), r2(Z));
        prev = [X, Z];
      });
    }
    if (r.w >= 4.5)
      for (const s of [1, -1]) {
        if ((ri * 7 + s) % 3 === 0) continue;
        let run = null;
        const o = (r.w / 2 + 0.55) * s;
        const end = () => {
          if (run && dist(run[0], run[1]) > 2) ariq.push(...run[0].map(r2), ...run[1].map(r2));
          run = null;
        };
        let k = 0,
          li = -1;
        along(r.pts, 2, r.a + 2, r.b + 2, (x, z, nx, nz) => {
          const X = x + nx * o,
            Z = z + nz * o;
          k++;
          const gap = k % 9 > 6;
          if (gap || !okP(X, Z, 0.15)) return end();
          if (
            run &&
            Math.abs((run[1][0] - run[0][0]) * (Z - run[0][1]) - (run[1][1] - run[0][1]) * (X - run[0][0])) >
              0.3
          )
            end();
          if (run) run[1] = [X, Z];
          else
            run = [
              [X, Z],
              [X, Z],
            ];
        });
        end();
      }
  });
  // ---------- 11. maydon qoplamalari ----------
  const pave = [];
  const V = taniqli.find((l) => l.id === 'vokzal');
  if (V?.b) {
    const f = ent.vokzal.e,
      u = [(f.c[0] - f.a[0]) / f.l, (f.c[1] - f.a[1]) / f.l],
      P = (s, o) => [
        r2((f.a[0] + f.c[0]) / 2 + u[0] * s + f.nx * o),
        r2((f.a[1] + f.c[1]) / 2 + u[1] * s + f.nz * o),
      ];
    pave.push({ k: 7, p: [P(-70, 0), P(70, 0), P(70, 60), P(-70, 60)] }); // vokzal maydoni gulzorlari
    for (const s of [-44, -22, 18, 40])
      pave.push({ k: 0, p: [P(s - 9, 30), P(s + 9, 30), P(s + 9, 50), P(s - 9, 50)] });
    const inV = (x, z) => {
      const a = x - (f.a[0] + f.c[0]) / 2,
        b = z - (f.a[1] + f.c[1]) / 2,
        o = a * f.nx + b * f.nz,
        s = a * u[0] + b * u[1];
      return Math.abs(s) < 70 && o > -2 && o < 28;
    };
    clear(inV);
    V.P = P;
    V.u = u;
    V.n = [f.nx, f.nz];
    for (const s of [-44, -22, 18, 40])
      for (const [a, b] of [
        [-6, 33],
        [5, 35],
        [-4, 45],
        [6, 47],
      ])
        trees.push([...P(s + a, b), rnd() < 0.6 ? 3 : 2, r3(0.55 + rnd() * 0.25)]);
  }
  for (const { id, q, e } of biz)
    if (q.b?.brend === e && BREND[id]?.maydon) {
      const [o0, o1] = BREND[id].maydon,
        P = (p, o) => [r2(p[0] + e.nx * o), r2(p[1] + e.nz * o)];
      pave.push({ k: 7, p: [P(e.a, o0), P(e.c, o0), P(e.c, o1), P(e.a, o1)] });
    }
  // shoxobcha tagi va unga kirish asfalt
  for (const b of OUT.filter((b) => shoxKind(b) === 'azs')) {
    const q = (s, o) => joy(b, s, o).map(r2),
      n = [Math.sin(b.entrance.h), Math.cos(b.entrance.h)],
      yol = (b.access.x - b.entrance.p[0]) * n[0] + (b.access.z - b.entrance.p[1]) * n[1] - 4.1,
      p = [q(-10.6, -7.8), q(11.8, -7.8), q(11.8, 8.6), q(-10.6, 8.6)];
    pave.push({ k: 8, p });
    if (b.access.ok && yol > 9 && yol < 26)
      pave.push({ k: 8, p: [q(-5, 8.5), q(5, 8.5), q(5, yol), q(-5, yol)] });
    clear(
      (x, z) =>
        inside(x, z, p) && !park.some((v, i) => i % 3 === 0 && Math.hypot(v - x, park[i + 1] - z) < 1),
    );
  }
  for (const L of taniqli)
    if (L.maydon && L.b) {
      const f = ent[L.id].e,
        [a, b, c, d] = L.maydon,
        m = [(f.a[0] + f.c[0]) / 2, (f.a[1] + f.c[1]) / 2],
        q = (s, o) => [r2(m[0] + f.nz * s + f.nx * o), r2(m[1] - f.nx * s + f.nz * o)],
        p = [q(a, c), q(b, c), q(b, d), q(a, d)];
      pave.push({ k: 7, p });
      clear(
        (x, z) =>
          inside(x, z, p) && !park.some((v, i) => i % 3 === 0 && Math.hypot(v - x, park[i + 1] - z) < 1),
      );
      cut(poles, 3, (i) => inside(poles[i], poles[i + 1], p));
      // ikki yonida archalar
      for (const s of [a + 3, b - 3])
        for (let o = 4; o < d - 6; o += 12) trees.push([...q(s, o), 3, r3(0.6 + rnd() * 0.2)]);
    }
  for (const L of taniqli)
    if (/navruz|bozor/.test(L.id) && L.b) {
      const f = ent[L.id].e,
        q = (p, o) => [r2(p[0] + f.nx * o), r2(p[1] + f.nz * o)];
      pave.push({ k: 7, p: [q(f.a, 0), q(f.c, 0), q(f.c, 13), q(f.a, 13)] });
    }
  if (!old) {
    const c = taniqli.find((l) => l.id === 'bobur-haykali').o,
      ring = (x, z, r) =>
        Array.from({ length: 28 }, (_, i) => [
          r2(x + Math.cos(i * 0.2244) * r),
          r2(z + Math.sin(i * 0.2244) * r),
        ]);
    pave.push({ k: 7, p: ring(c.x, c.z, 21) }, { k: 7, p: ring(...ll(40.76176, 72.35184), 17) });
  }
  // qarag'aylar: Bobur maydoni va Pushkin ko'chasi (panoramada shunday)
  const sq = ll(40.7617, 72.352);
  for (const t of trees) {
    const q = nearRoad(t[0], t[1], 12, 3);
    if (
      Math.hypot(t[0] - sq[0], t[1] - sq[1]) < 85
        ? rnd() < 0.75
        : q && /Pushkin|Muqimiy/i.test(nm(q.r))
          ? rnd() < 0.7
          : q && /Bobur shoh/i.test(nm(q.r))
            ? rnd() < 0.35
            : inArea(t[0], t[1], [1]) && rnd() < 0.3
    )
      t[2] = 3;
  }
  // haykal supasi, favvora
  const fount = old
    ? []
    : [
        [...px({ lat: 40.762532, lon: 72.3510003 }).map(r2), 4.6],
        [...ll(40.76176, 72.35184).map(r2), 7.5],
      ];
  for (const f of fount) clearC(f[0], f[1], f[2] + 2.5);
  // landmark atrofidagi daraxtlar fasadga kirib ketmasin
  for (const L of lm) {
    const b = blender.find((k) => k.id === L.id);
    if (b.poly) {
      const P = b.poly.map(([x, z]) => [x + L.x, z + L.z]),
        e = b.front;
      const a = P[e],
        c = P[(e + 1) % P.length];
      clear((x, z) => segDist(x, z, ...a, ...c) < 3.4);
    }
  }

  for (const L of lm) {
    const b = blender.find((k) => k.id === L.id);
    if (!b.poly) continue;
    const P = b.poly.map(([x, z]) => [x + L.x, z + L.z]),
      o = OUT.find((q) => q.model === L.id),
      fw = P.map((p, i) => [p, P[(i + 1) % P.length], i === b.front ? 15 : 4]);
    void o;
    for (let i = fences.length - 1; i >= 0; i--) {
      const x = (fences[i][0] + fences[i][2]) / 2,
        z = (fences[i][1] + fences[i][3]) / 2;
      if (fw.some(([a, c, r]) => segDist(x, z, ...a, ...c) < r)) fences.splice(i, 1);
    }
  } // jamoat binosi oldida mahalla devori turmasin
  for (const L of taniqli)
    if (L.o && L.ref !== 'taxminiy' && !L.cross) {
      const e = ent[L.id]?.e,
        o = OUT.find((q) => q.id === L.id);
      if (!o) continue;
      const a = o.entrance.p,
        h = o.entrance.h,
        s0 = Math.sin(h),
        c0 = Math.cos(h),
        w = e ? Math.min(e.l / 2, 13) : 8,
        m = e ? [(e.a[0] + e.c[0]) / 2, (e.a[1] + e.c[1]) / 2] : a;
      for (let i = trees.length - 1; i >= 0; i--) {
        const x = trees[i][0] - m[0],
          z = trees[i][1] - m[1],
          f = x * s0 + z * c0,
          s = x * c0 - z * s0;
        if (f > -1 && f < 46 && Math.abs(s) < (f < 9 ? Math.max(w, e ? e.l / 2 : 8) : w)) trees.splice(i, 1);
      }
    } // peshtoq ko'chadan ko'rinsin

  {
    const g = new Grid(12);
    for (const [a, n] of [
      [lamps, 1],
      [sgn, 4],
      [plate, 4],
      [sig, 4],
      [bill, 4],
      [bus, 3],
      [bench, 3],
    ])
      for (let i = 0; i < a.length; i += n) {
        const p = n === 1 ? a[i] : [a[i], a[i + 1]];
        g.add([p[0], p[1], a === bus ? 4 : 1.7], p[0], p[1], p[0], p[1]);
      }
    for (let i = trees.length - 1; i >= 0; i--)
      if (
        [...g.near(trees[i][0], trees[i][1], 5)].some(
          (q) => Math.hypot(q[0] - trees[i][0], q[1] - trees[i][1]) < q[2],
        )
      )
        trees.splice(i, 1);
  }

  for (const L of taniqli)
    if (L.cross && L.o) {
      const M = JSON.parse(readFileSync(new URL('../public/models/b/manifest.json', import.meta.url)))[L.id];
      for (const q of M?.deck || [])
        clear(
          (x, z) =>
            segDist(x, z, L.o.x + q[0], L.o.z + q[1], L.o.x + q[2], L.o.z + q[3]) <
            (q[4] === q[5] ? 2.6 : 3.4),
        );
    }

  // ---------- asosiy spawn: vokzal oldi ----------
  const spawn = V?.P ? { p: V.P(0, 27), h: r3(Math.atan2(-V.n[0], -V.n[1])) } : { p: [0, 0], h: 0 };
  const TP = [
    ['vokzal', 'Vokzal'],
    ['bobur-haykali', 'Bobur haykali'],
    ['yangi-bozor', 'Yangi bozor'],
    ['giotto', 'Giotto'],
    ['bolalar-bogi', "Bolalar bog'i"],
    ['ipak-yoli-bank', "Ipak Yo'li banki"],
    ['vella-elegant', 'Vella Elegant'],
    ['gulnora-farm-20', 'Gulnora Farm'],
    ['navruz-mall-1', 'Navruz Mall'],
    ['korzinka', 'Korzinka'],
    ['makro', 'Makro'],
    ['avtovokzal', 'Avtovokzal'],
    ['andijon-qalasi', "Andijon qal'asi"],
    ['kuranti', 'Kuranti'],
    ['jiddai-masjidi', 'Jiddai masjidi'],
    ['devonaboy', "Devonaboy jome' masjidi"],
  ];
  const tele = TP.map(([id, n]) => {
    const b = OUT.find((q) => q.id === id);
    if (!b) return null;
    let [x, z] = b.entrance.p,
      h = b.entrance.h;
    const sx = Math.sin(h),
      cz = Math.cos(h);
    if (id === 'vokzal') return { id, n, p: spawn.p, h: spawn.h };
    let o = 4;
    for (let k = 4; k <= 16; k += 1)
      if (!inBuilding(x + sx * k, z + cz * k)) o = k;
      else break;
    return { id, n, p: [r2(x + sx * o), r2(z + cz * o)], h: r3(h + Math.PI) };
  }).filter(Boolean);

  for (const L of lm) delete L.pts;
  for (const k of ['hokimlik']) void k;
  for (let i = buildings.length - 1; i >= 0; i--) if (buildings[i].del) buildings.splice(i, 1);
  const rp = {
    v: 1,
    seed: 170100,
    spawn,
    teleports: tele,
    landmarks: lm,
    businesses: OUT,
    medians: med,
    signals: sig,
    junctions: J.map((j) => [r2(j.x), r2(j.z)]),
    signs: sgn,
    plates: plate,
    bus,
    bench,
    bin,
    billboards: bill,
    pipe,
    ariq,
    park,
    fountains: fount,
    rides,
    lampK,
  };
  console.log('RP', {
    landmark: lm.length,
    ...stat,
    turlar: OUT.reduce((o, b) => ((o[b.type] = (o[b.type] || 0) + 1), o), {}),
    ajratgich: med.length,
    svetofor: sig.length / 4,
    belgi: sgn.length / 4,
    lavha: plate.length / 4,
    bekat: bus.length / 3,
    skameyka: bench.length / 3,
    reklama: bill.length / 4,
    quvur: pipe.length / 4,
    ariq: ariq.length / 4,
    parking: park.length / 3,
    MB: (JSON.stringify(rp).length / 1e6).toFixed(2),
  });
  return {
    pave,
    styles: () => buildings.map((b) => b.st || 0),
    rp,
    blender: blender.filter((b) => b.gen !== 'tayyor'),
    soni: { tur: cntT, lm: lm.length },
  };
}
