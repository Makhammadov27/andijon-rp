// O'yin interfeysi: pul va ehtiyojlar, buyurtma kartasi, telefon, amallar ro'yxati
import { ITEMS, GARAGE, BAG_MAX, LAW, som, short } from './config.js';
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
    this.carBox.append(bar('fuel', 'Yoqilg‘i'), bar('cond', 'Holati'));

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
    hud.append(this.stat, this.carBox, this.job, this.phone);
    document.body.append(this.fade);
  }
  update(s, jobs, act, nav) {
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
    this.carBox.hidden = act !== 'drive';
    set('fuel', (s.fuel / s.tank) * 100);
    set('cond', s.cond);

    const c = jobs.cur;
    this.job.hidden = !c && !jobs.on && !nav;
    if (this.job.hidden) return;
    const d = nav
      ? nav.left >= 1000
        ? (nav.left / 1000).toFixed(1) + ' km'
        : Math.round(nav.left / 10) * 10 + ' m'
      : '';
    if (!c) {
      put(this.jt, nav ? 'Navigator' : 'Yandex taksi');
      put(this.jn, nav ? nav.n : 'Buyurtma kutilmoqda');
      put(this.ji, nav ? d : 'Mashinada bo‘ling. J: ishni tugatish');
      this.job.classList.remove('late');
      return;
    }
    const L = Math.abs(Math.ceil(c.left)),
      t = `${Math.floor(L / 60)}:${String(L % 60).padStart(2, '0')}`,
      what =
        c.kind === 'courier'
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
        (c.kind !== 'courier' && c.stage !== 'pickup' ? `   ehtiyotkorlik ${Math.round(c.comfort)}%` : ''),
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
  ['Mehmonxona', ['mehmonxona']],
];
const perks = (id) =>
  `${GARAGE[id].taxi ? 'taksi ×' + String(GARAGE[id].taxi).replace('.', ',') : 'taksi yo‘q'}, yuk ×${String(GARAGE[id].cargo).replace('.', ',')}`;
export const PAGES = {
  garage(g) {
    const s = g.state;
    return {
      title: 'Garaj',
      rows: [
        ['Hozirgi mashina', CARS[s.car].n],
        ['Ish haqi', perks(s.car)],
        ['Bak', `${Math.round(s.fuel)} / ${s.tank} l`],
        ['Tozaligi', Math.round(100 - s.dirt) + '%'],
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
        if (k === s.car) return { n, no: 'shu mashinadasiz' };
        if (s.cars[k]?.free) return { n, no: 'garajingizda' };
        if (s.cars[k])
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
          n: `${n}\n${perks(k)}`,
          p: short(c.price) + ' so‘m',
          no: g.carLock() || (c.price > s.money ? short(c.price) + ', pul yetmaydi' : ''),
          run: () =>
            g.confirm('car:' + k, 'Sotib olish uchun yana bir marta bosing', () => {
              if (!s.buyCar(k)) return;
              g.useCar(k);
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
          p: 'J',
          no:
            !jobs.on &&
            ((jobs.cur && 'Sizda buyurtma bor') ||
              (GARAGE[s.car].taxi ? jobs.blocked() : 'Damasda mumkin emas')),
          run: () => (g.taxi(), g.close()),
        },
        { n: 'Kuryerlik', p: 'EVOS, Oqtepa, Bananza', run: () => g.open('kuryer') },
        { n: 'Yuk tashish', p: 'eng yaqin ombor', run: () => g.guide('cargo') },
        { n: 'Navigator', p: '', run: () => g.open('nav') },
        { n: 'Sumka', p: `${s.bagN} / ${BAG_MAX}`, run: () => g.open('bag') },
        { n: 'Bizneslarim', p: String(Object.keys(s.biz).length), run: () => g.open('biz') },
        { n: 'Garaj', p: CARS[s.car].n, run: () => g.open('garage') },
        { n: 'Holatim', p: `${s.level}-daraja`, run: () => g.open('me') },
        ...(jobs.cur && jobs.cur.kind !== 'taxi'
          ? [{ n: 'Buyurtmani bekor qilish', p: '', run: () => g.drop() }]
          : g.wp
            ? [{ n: 'Yo‘nalishni o‘chirish', p: '', run: () => g.waypoint(null) }]
            : []),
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
        const b = g.closest((q) => T.includes(q.type));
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
        no: ITEMS[k].cond && !g.carNear() ? 'Mashina yonida ishlating' : '',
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
        : [['Biznesingiz yo‘q', 'eshigi oldida E ni bosing']],
      items: K.slice(0, 9).map((k) => {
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
    const s = g.state,
      tow = Math.min(s.money, 150_000);
    return {
      title: 'Holatim',
      rows: [
        ['Daraja', `${s.level} (${Math.round(s.xp)} / ${s.level ** 2 * 100})`],
        ['Reyting', s.stars.toFixed(1) + ' / 5'],
        ['Bajarilgan ishlar', String(s.jobs)],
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
        {
          n: 'Yo‘lda yordam: 8 l benzin',
          p: som(tow),
          no: s.fuel > 4 ? 'bakda yoqilg‘i bor' : '',
          run: () => {
            s.pay(tow);
            s.fuel += 8;
          },
        },
        {
          n: 'O‘yinni boshidan boshlash',
          p: '',
          run: () => g.confirm('reset', 'Hamma yutuq o‘chadi. Yana bir marta bosing', () => g.reset()),
        },
      ],
    };
  },
};
