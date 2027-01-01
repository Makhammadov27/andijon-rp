// O'yin interfeysi: pul va ehtiyojlar, buyurtma kartasi, telefon, amallar ro'yxati
import { tibKind } from '../tibbiyot.js';
import { ITEMS, GARAGE, BAG_MAX, LAW, SOS, WEAR, TUNE, GEMS, DAY, som, short } from './config.js';
import { BOB } from './qissa-matn.js';
import { QUESTS, quest, daily, DAILY_ALL } from './quests.js';
import { storePage } from './home.js';
import { KIND } from './jobs.js';
import { CARS } from '../cars.js';

export const el = (t, c, x) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (x !== undefined) e.textContent = x;
  return e;
};
const put = (e, x) => {
  if (e.textContent !== x) e.textContent = x;
};
const NEEDS = [
  ['hp', 'Sog‘liq'],
  ['food', 'Qorin'],
  ['water', 'Suv'],
  ['energy', 'Kuch'],
];

// Raqamli tugmalar bilan tanlanadigan ro'yxat; sichqon bilan bosish ham mumkin
export function list(items, pick) {
  const L = el('ol', 'acts');
  items.forEach((a, i) => {
    const li = el('li'),
      b = el('button');
    b.type = 'button';
    b.disabled = !!a.no;
    b.append(el('kbd', '', i + 1), el('span', '', a.n), el('em', '', a.no || a.p || ''));
    b.onclick = () => pick(i);
    li.append(b);
    L.append(li);
  });
  return L;
}

export class GameUi {
  constructor(hud) {
    const bar = (k, n) => {
      const d = el('div', 'need'),
        i = el('i');
      d.dataset.k = k;
      d.append(el('span', '', n), i);
      i.append((this.bars[k] = el('b')));
      return d;
    };
    this.bars = {};
    this.stat = el('div');
    this.stat.id = 'stat';
    this.money = el('strong');
    this.sub = el('div', 'sub');
    const needs = el('div', 'needs');
    needs.append(...NEEDS.map((q) => bar(...q)));
    this.stat.append(this.money, this.sub, needs);

    this.carBox = el('div');
    this.carBox.id = 'carstat';
    this.carBox.append(bar('bat', 'Batareya'), bar('fuel', 'Yoqilg‘i'), bar('cond', 'Holati'));
    [this.batBox, this.fuelBox] = this.carBox.children;

    this.job = el('div');
    this.job.id = 'job';
    this.jt = el('b');
    this.jn = el('span');
    this.ji = el('small');
    this.job.append(this.jt, this.jn, this.ji);

    this.phone = el('aside');
    this.phone.id = 'phone';
    this.phone.hidden = true;
    this.fade = el('div');
    this.fade.id = 'fade';
    this.panel = document.querySelector('#panel');
    hud.append(this.stat, this.carBox, this.job, this.phone);
    document.body.append(this.fade);
  }
  // qissa: bob va qadam, uzoq: kutayotgan qahramongacha masofa
  update(s, jobs, act, nav, key, qissa, uzoq, rent) {
    put(this.money, som(s.cash));
    const m = Math.floor(s.clock),
      hh = String(Math.floor(m / 60)).padStart(2, '0'),
      mm = String(m % 60).padStart(2, '0');
    put(
      this.sub,
      `Karta ${short(s.card)}   ${s.day}-kun ${hh}:${mm}   ${s.level}-daraja` +
        (s.fines ? `   Jarima ${short(s.fines)}` : ''),
    );
    const set = (k, v) => {
      const b = this.bars[k];
      b.style.transform = `scaleX(${(v / 100).toFixed(3)})`;
      b.parentElement.parentElement.classList.toggle('low', v < 20);
    };
    for (const [k] of NEEDS) set(k, s[k]);
    this.carBox.hidden = act !== 'drive' || rent;
    set('fuel', (s.fuel / s.tank) * 100);
    put(this.fuelBox.firstChild, s.electric ? 'Batareya' : 'Yoqilg‘i');
    this.batBox.hidden = !s.batMax;
    if (s.batMax) set('bat', (s.bat / s.batMax) * 100);
    set('cond', s.cond);

    const c = jobs.cur,
      masofa = (m) => (m >= 1000 ? (m / 1000).toFixed(1) + ' km' : Math.round(m / 10) * 10 + ' m');
    if (qissa?.cur) {
      const k = qissa.karta(nav ? masofa(nav.left) : '');
      this.job.hidden = !!qissa.gap;
      put(this.jt, k.b);
      put(this.jn, k.n);
      put(this.ji, k.s);
      this.job.classList.toggle('late', k.late);
      return;
    }
    // oyna yoki o'rgatish ochiq bo'lsa topshiriq kartasi xalaqit bermaydi
    const Q =
      !c &&
      !jobs.on &&
      !nav &&
      this.phone.hidden &&
      this.panel.hidden &&
      !qissa?.gap &&
      !document.querySelector('#tut:not([hidden])') &&
      (quest(s) || qissa?.bob);
    this.job.hidden = !c && !jobs.on && !nav && !Q;
    if (this.job.hidden) return;
    if (Q) {
      const b = qissa?.bob,
        q = quest(s);
      if (b) {
        put(this.jt, `${qissa.i + 1}-bob. ${b.n}`);
        put(this.jn, `${qissa.kim[b.kim].n} sizni kutyapti, ${masofa(uzoq)}`);
        put(
          this.ji,
          `${key('KeyP')}: telefondan yo‘l so‘rang` +
            (q ? `\nTopshiriq: ${q.n}${progress(q.at(s), q.money)}` : ''),
        );
      } else {
        put(this.jt, 'Topshiriq');
        put(this.jn, q.n);
        put(this.ji, q.d + progress(q.at(s), q.money));
      }
      this.job.classList.remove('late');
      return;
    }
    const d = nav ? masofa(nav.left) : '';
    if (!c) {
      put(this.jt, nav ? 'Navigator' : 'Yandex taksi');
      put(this.jn, nav ? nav.n : 'Buyurtma kutilmoqda');
      put(this.ji, nav ? d : `Mashinada bo‘ling. ${key('KeyJ')}: ishni tugatish`);
      this.job.classList.remove('late');
      return;
    }
    const L = Math.abs(Math.ceil(c.left)),
      t = `${Math.floor(L / 60)}:${String(L % 60).padStart(2, '0')}`,
      what = c.foot
        ? `Yetkazing (${c.i + 1}/${c.drops.length}), piyoda kiring`
        : c.stage === 'pickup'
          ? 'Yo‘lovchini oling'
          : c.kind === 'taxi'
            ? 'Yo‘lovchini olib boring'
            : 'Yukni olib boring';
    put(this.jt, `${KIND[c.kind]}   ${som(c.pay)}`);
    put(this.jn, `${what}: ${c.target.n}`);
    put(
      this.ji,
      `${d}   ${c.left < 0 ? 'kechikdingiz ' : ''}${t}` +
        (!c.foot && c.stage !== 'pickup' ? `   ehtiyotkorlik ${Math.round(c.comfort)}%` : ''),
    );
    this.job.classList.toggle('late', c.left < 0);
  }
  screen(title, rows, items, pick, foot) {
    this.phone.hidden = false;
    this.phone.replaceChildren(el('h2', '', title));
    if (rows.length) {
      const dl = el('dl');
      for (const [k, v] of rows) {
        const r = el('div');
        r.append(el('dt', '', k), el('dd', '', v));
        dl.append(r);
      }
      this.phone.append(dl);
    }
    this.phone.append(list(items, pick), el('small', '', foot));
  }
  async blackout(text, fn) {
    this.fade.textContent = text;
    this.fade.classList.add('on');
    await new Promise((r) => setTimeout(r, 700));
    await fn();
    await new Promise((r) => setTimeout(r, 900));
    this.fade.classList.remove('on');
  }
}

// ---------- telefon sahifalari ----------
const NEAR = [
  ['Ovqatlanish', ['kafe', 'restoran', 'fastfud']],
  ['Do‘kon', ['dokon', 'supermarket', 'bozor']],
  ['Yoqilg‘i', ['yoqilgi']],
  ['Avtoservis', ['avtoservis']],
  ['Avtomoyka', ['avtomoyka']],
  ['Bank', ['bank']],
  ['Shifoxona', ['shifoxona']],
  ['Uy va mehmonxona', ['turar-joy', 'mehmonxona']],
  ['Kiyim', ['kiyim']],
];
const perks = (id) =>
  `${GARAGE[id].taxi ? 'taksi ×' + String(GARAGE[id].taxi).replace('.', ',') : 'taksi yo‘q'}, yuk ×${String(GARAGE[id].cargo).replace('.', ',')}`;
const progress = ([a, need], money) =>
  need > 1 ? `   ${money ? short(a) : Math.floor(a)} / ${money ? short(need) : need}` : '';
export const PAGES = {
  // ---------- topshiriqlar ----------
  quest(g) {
    const s = g.state,
      q = quest(s),
      { qissa } = g,
      b = qissa.cur?.m || qissa.bob,
      D = s.daily.L.length ? daily(s) : [],
      left = Math.ceil((DAY - (s.play % DAY)) / 60);
    return {
      title: 'Topshiriqlar',
      rows: [
        [
          b ? `Qissa: ${b.n}, ${qissa.kim[b.kim].n}` : 'Qissa tugadi',
          `${Math.min(s.qissa, BOB.length)} / ${BOB.length}`,
        ],
        ['Bajarilgan', `${Math.min(s.quest, QUESTS.length)} / ${QUESTS.length}`],
        ...(q
          ? [[`${q.n}. ${q.d}`, (progress(q.at(s), q.money).trim() || '') + ` ${short(q.pay)}`]]
          : [['Hamma asosiy topshiriq tugadi', '']]),
        [`Bugungi topshiriqlar, uchalasiga yana ${short(DAILY_ALL)}`, `${left} daq.`],
        ...D.map((d) => [
          d.n,
          d.done ? 'bajarildi' : `${progress([d.cur, d.need], d.money).trim() || '0 / 1'}, ${short(d.pay)}`,
        ]),
      ],
      items: [
        ...(qissa.cur
          ? [{ n: 'Qissani to‘xtatish', p: 'bob boshidan boshlanadi', run: () => g.qissaStop() }]
          : qissa.bob
            ? [{ n: `${qissa.kim[qissa.bob.kim].n} oldiga yo‘l`, p: qissa.bob.n, run: () => g.qissaga() }]
            : []),
        ...(q?.go && !qissa.cur ? [{ n: 'Yo‘l ko‘rsatish', p: q.n, run: () => q.go(g) }] : []),
      ],
    };
  },
  // ---------- kiyim ----------
  wear(g) {
    const s = g.state,
      W = g.ward;
    if (!W.t)
      return {
        title: W.home ? 'Kiyim javoni' : 'Kiyim do‘koni',
        rows: [],
        items: Object.keys(WEAR).map((t) => ({
          n: WEAR[t].n,
          p: WEAR[t].c[t === 'shirt' ? s.shirt : s.look[t]]?.[0] || '',
          run: () => (W.t = t),
        })),
      };
    const q = WEAR[W.t],
      cur = W.t === 'shirt' ? s.shirt : s.look[W.t],
      off = (i) => q.c[i][0].startsWith('yech');
    return {
      title: q.n,
      rows: [],
      items: [
        ...q.c.flatMap(([n], i) => {
          const own = s.wear[W.t].includes(i) || off(i);
          if (W.home && !own) return [];
          return [
            {
              n: n[0].toUpperCase() + n.slice(1),
              p: own ? 'bor' : som(q.p),
              no: i === cur ? 'kiyib turibsiz' : !own && q.p > s.money ? 'Pul yetmaydi' : '',
              run: () => {
                if (off(i) && !s.wear[W.t].includes(i)) s.wear[W.t].push(i);
                g.putOn(W.t, i);
              },
            },
          ];
        }),
        { n: 'Orqaga', p: '', run: () => (W.t = null) },
      ],
    };
  },
  store: storePage,
  garage(g) {
    const s = g.state;
    return {
      title: 'Garaj',
      rows: [
        ['Hozirgi mashina', CARS[s.car].n],
        ['Ish haqi', perks(s.car)],
        [
          s.electric ? 'Batareya' : 'Bak',
          `${Math.round(s.fuel)} / ${s.tank} ${s.electric ? 'kVt·soat' : 'l'}`,
        ],
        ...(s.batMax ? [['Batareya', `${Math.round(s.bat)} / ${s.batMax} kVt·soat`]] : []),
        ['Tozaligi', Math.round(100 - s.dirt) + '%'],
        ['Tuning', s.cars[s.car].free ? 'sotib olingan mashinaga' : `${s.tuned.length} / ${TUNE.length}`],
        ...(s.care ? [['Sug‘urta', `${Math.ceil((s.cars[s.car].care - s.play) / DAY)} kun`]] : []),
      ],
      items: Object.keys(s.cars).map((k) => ({
        n: CARS[k].n,
        p: `holati ${Math.round(s.cars[k].cond)}%`,
        no: k === s.car ? 'shu mashinadasiz' : g.carLock(),
        run: () => g.useCar(k),
      })),
    };
  },
  salon(g) {
    const s = g.state;
    return {
      title: 'Avtosalon',
      rows: [['Hozirgi mashina', `${CARS[s.car].n}, ${perks(s.car)}`]],
      items: Object.keys(GARAGE).map((k) => {
        const c = GARAGE[k],
          n = CARS[k].n;
        // menyudan olingan mashinani ham sotib olsa bo'ladi: tuning va sug'urta ochiladi
        if (k === s.car && !s.cars[k].free) return { n, no: 'shu mashinadasiz' };
        if (s.cars[k] && !s.cars[k].free)
          return {
            n: n + ' sotish',
            p: '+' + short(s.carPrice(k)) + ' so‘m',
            run: () =>
              g.confirm('carsell:' + k, 'Sotish uchun yana bir marta bosing', () => {
                const p = s.carPrice(k);
                if (s.sellCar(k)) g.say(`${n} sotildi: ${short(p)} so‘m kartaga tushdi`, 2200);
              }),
          };
        return {
          n: `${n}\n${s.cars[k] ? 'tuning ochiladi' : perks(k)}`,
          p: short(c.price) + ' so‘m',
          no: (k !== s.car && g.carLock()) || (c.price > s.money ? short(c.price) + ',\npul yetmaydi' : ''),
          run: () =>
            g.confirm('car:' + k, 'Sotib olish uchun yana bir marta bosing', () => {
              if (!s.buyCar(k)) return;
              if (k !== s.car) g.useCar(k);
              g.say(`${n} endi sizniki`, 2600);
            }),
        };
      }),
    };
  },
  main(g) {
    const { state: s, jobs } = g;
    return {
      title: 'Telefon',
      rows: [],
      items: [
        {
          n: jobs.on ? 'Yandex taksini tugatish' : 'Yandex taksi',
          p: g.key('KeyJ'),
          no:
            !jobs.on &&
            ((jobs.cur && 'Sizda buyurtma bor') ||
              (GARAGE[s.car].taxi ? jobs.blocked() : 'Damasda mumkin emas')),
          run: () => (g.taxi(), g.close()),
        },
        { n: 'Boshqa ishlar', p: 'kuryer, pochta, yuk', run: () => g.open('work') },
        {
          n: 'Topshiriqlar',
          p: (g.qissa.cur?.m || g.qissa.bob || quest(s))?.n || '',
          run: () => g.open('quest'),
        },
        { n: 'Navigator', p: '', run: () => g.open('nav') },
        { n: 'Sumka', p: `${s.bagN} / ${BAG_MAX}`, run: () => g.open('bag') },
        { n: 'Bizneslarim', p: String(Object.keys(s.biz).length), run: () => g.open('biz') },
        { n: 'Garaj', p: CARS[s.car].n, run: () => g.open('garage') },
        {
          n: 'Holatim',
          p: s.hp < 40 || s.cond < 15 ? 'yordam kerakmi?' : `${s.level}-daraja`,
          run: () => g.open('me'),
        },
        ...(jobs.cur && jobs.cur.kind !== 'taxi'
          ? [{ n: 'Buyurtmani bekor qilish', p: '', run: () => g.drop() }]
          : g.wp
            ? [{ n: 'Yo‘nalishni o‘chirish', p: '', run: () => g.waypoint(null) }]
            : []),
      ],
    };
  },
  work(g) {
    return {
      title: 'Boshqa ishlar',
      rows: [],
      items: [
        { n: 'Kuryerlik', p: 'EVOS, Oqtepa, Bananza', run: () => g.open('kuryer') },
        { n: 'Pochta', p: 'posilka yetkazish', run: () => g.guide('post') },
        { n: 'Yuk tashish', p: 'eng yaqin ombor', run: () => g.guide('cargo') },
        { n: 'Vokzaldan yo‘lovchi', p: 'taksi, haqi yuqori', run: () => g.guide('station') },
      ],
    };
  },
  // buyurtma beradigan oshxonalar, yaqinidan boshlab
  kuryer(g) {
    return {
      title: 'Kuryerlik',
      rows: [['Buyurtma shu joylarda olinadi', 'ichkarida, kassada']],
      items: g.kitchens().map(({ b, d }) => ({
        n: b.name,
        p: d >= 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d / 10) * 10 + ' m',
        run: () => g.waypoint(b),
      })),
    };
  },
  nav(g) {
    return {
      title: 'Navigator',
      rows: [],
      items: NEAR.map(([n, T]) => {
        // tokda yuradigan mashinaga zaryadlash joyi ham (yoki faqat o'sha) ko'rsatiladi
        if (T[0] === 'yoqilgi' && g.state.plug)
          [n, T] = g.state.electric
            ? ['Zaryadlash', ['zaryadlash']]
            : ['Yoqilg‘i yoki zaryad', ['yoqilgi', 'zaryadlash']];
        const b = g.closest(
          (q) => T.includes(q.type) && (q.type !== 'shifoxona' || tibKind(q) === 'klinika'),
        );
        return { n, p: b ? b.name : '', no: b ? '' : 'topilmadi', run: () => g.waypoint(b) };
      }),
    };
  },
  bag(g) {
    const s = g.state,
      K = Object.keys(s.bag);
    return {
      title: 'Sumka',
      rows: K.length ? [] : [['Sumka bo‘sh', 'do‘kondan xarid qiling']],
      items: K.map((k) => ({
        n: ITEMS[k].n,
        p: s.bag[k] + ' ta',
        no: ITEMS[k].gift
          ? 'yo‘lovchiga beriladi'
          : ITEMS[k].cond && !g.carNear()
            ? 'Mashina yonida ishlating'
            : '',
        run: () => s.use(k),
      })),
    };
  },
  biz(g) {
    const s = g.state,
      K = Object.keys(s.biz);
    return {
      title: 'Bizneslarim',
      rows: K.length
        ? [['Kunlik tushum', short(K.reduce((a, k) => a + s.gross(s.byId.get(k)), 0)) + ' so‘m']]
        : [['Biznesingiz yo‘q', `eshigi oldida ${g.key('KeyE')} ni bosing`]],
      items: K.map((k) => {
        const b = s.byId.get(k),
          q = s.biz[k];
        return {
          n: b.name,
          p: `${short(q.till)}, ombor ${Math.round(q.stock * 100)}%`,
          run: () => g.waypoint(b),
        };
      }),
    };
  },
  me(g) {
    const s = g.state;
    return {
      title: 'Holatim',
      rows: [
        ['Daraja', `${s.level} (${Math.round(s.xp)} / ${s.level ** 2 * 100})`],
        ['Reyting', s.stars.toFixed(1) + ' / 5'],
        ['Bajarilgan ishlar', String(s.jobs)],
        ['Uy', s.home.id ? (s.home.own ? 'o‘zingizniki' : 'ijarada') : 'yo‘q'],
        ...Object.keys(s.gems).map((k) => [GEMS[k].n, `${s.gems[k]} ta, hozir ${short(s.gemSell(k))}`]),
        ['Jami topilgan', short(s.earned) + ' so‘m'],
        ['Jarimalar', som(s.fines) + (s.fines >= LAW.block ? ', ish yopiq' : '')],
      ],
      items: [
        {
          n: 'Jarimalarni to‘lash',
          p: som(s.fines),
          no: !s.fines ? 'jarima yo‘q' : s.fines > s.money ? 'Pul yetmaydi' : '',
          run: () => s.payFines(),
        },
        { n: 'Yordam chaqirish', p: '103, evakuator, benzin', run: () => g.open('sos') },
        {
          n: 'Uyga yo‘l',
          p: '',
          no: s.home.id ? '' : 'uyingiz yo‘q',
          run: () => g.waypoint(s.byId.get(s.home.id)),
        },
        {
          n: 'O‘yinni boshidan boshlash',
          p: '',
          run: () => g.confirm('reset', 'Hamma yutuq o‘chadi. Yana bir marta bosing', () => g.reset()),
        },
      ],
    };
  }, // yo'lda yordam: 103, evakuator, benzin
  sos(g) {
    const s = g.state,
      tow = Math.min(s.money, SOS.tow),
      fuel = Math.min(s.money, SOS.fuel);
    return {
      title: 'Yordam',
      rows: [
        ['Sog‘liq', `${Math.round(s.hp)}%`],
        ['Mashina holati', `${Math.round(s.cond)}%`],
        ...(g.sos?.rows() || []),
      ],
      items: [
        {
          n: 'Tez yordam, 103',
          p: 'bepul',
          no: g.sos?.no('tez') || (s.hp >= SOS.heal ? 'sog‘lig‘ingiz yaxshi' : ''),
          run: () => (g.sos.call('tez'), g.close()),
        },
        {
          n: 'Evakuator: avtoservisga',
          p: som(tow),
          no: g.sos?.no('evak') || '',
          run: () => (g.sos.call('evak'), g.close()),
        },
        {
          n: s.electric ? '8 kVt·soat zaryad' : '8 l benzin',
          p: som(fuel),
          no: s.fuel > 4 ? (s.electric ? 'zaryad bor' : 'bakda yoqilg‘i bor') : '',
          run: () => {
            s.pay(fuel);
            s.fuel += 8;
          },
        },
      ],
    };
  },
};
