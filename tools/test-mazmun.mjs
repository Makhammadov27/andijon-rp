// O'yin mazmuni sinovi: har biznesda xizmat, topshiriqlar, uy, kiyim, tuning va iqtisod sur'ati
import { readFileSync } from 'node:fs';
import { CityMap } from '../src/map.js';
import { GameState } from '../src/game/state.js';
import { Nav } from '../src/game/nav.js';
import { Jobs } from '../src/game/jobs.js';
import { actions } from '../src/game/actions.js';
import { Qissa } from '../src/game/qissa.js';
import { QUESTS, check, daily, pickDaily, quest } from '../src/game/quests.js';
import { PAGES } from '../src/game/ui.js';
import * as C from '../src/game/config.js';
const J = (f) => JSON.parse(readFileSync(new URL('../public/' + f, import.meta.url))),
  rp = J('rp.json'),
  map = new CityMap(J('andijon.json'), rp, J('models/b/manifest.json')),
  nav = new Nav(map),
  B = rp.businesses,
  byId = new Map(B.map((b) => [b.id, b]));
let bad = 0,
  seed = 11;
const ok = (n, c, i = '') => {
  console.log(c ? 'OK  ' : 'XATO', n, i);
  if (!c) bad++;
};
const rng = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646,
  fresh = (o) => new GameState(o, byId),
  copy = (s) => fresh(JSON.parse(JSON.stringify(s))),
  one = (t) => B.find((b) => b.type === t);
// brauzersiz o'yin: amallar haqiqiy, oyna va mashina soxta
const game = (s) => {
  const g = {
    state: s,
    key: (k) => k.replace('Key', ''),
    jobs: new Jobs({ businesses: B, nav, state: s, rng }),
    said: [],
    say: (t) => g.said.push(t),
    carNear: () => true,
    confirm: (k, t, fn) => fn(),
    owner() {},
    dress() {},
    syncTime() {},
    yotqiz: (t, fn) => fn(),
    tomosha: (q, fn) => fn(),
    salon() {},
    open: (p) => (g.page = p),
    store: () => (g.page = 'store'),
    wardrobe: (b, home) => ((g.ward = { b, home, t: null }), (g.page = 'wear')),
    putOn: (t, i) => s.putOn(t, i),
    begin: (c) => (g.job = c),
    closest: (f) => B.find(f),
    waypoint: (b) => (g.wp = b),
    guide: (k) => (g.wp = g.jobs.sources(k)[0]),
    kitchens: () => [],
    carLock: () => '',
    qissa: new Qissa({ map, nav, state: s, byId }),
  };
  return g;
};
const act = (g, b, re) => actions(b, g).find((a) => re.test(a.n)),
  press = (g, b, re) => {
    const a = act(g, b, re);
    if (!a || a.no) return false;
    a.run();
    return true;
  };

// ---------- har biznesda xizmat ----------
{
  const buyish = /^(Kreditga olish|To‘liq sotib olish)$/,
    none = [];
  for (const b of B) {
    if (b.type === 'infratuzilma') continue;
    const g = game(
      fresh({
        card: 1e12,
        fines: 5000,
        hp: 50,
        energy: 60,
        cars: { nexia2: { fuel: 5, cond: 40, dirt: 50 } },
      }),
    );
    const L = actions(b, g).filter((a) => !buyish.test(a.n));
    if (!(b.type === 'zaryadlash' ? L.length : L.some((a) => !a.no))) none.push(b.type + ': ' + b.name);
  }
  ok('infratuzilmadan boshqa har biznesda xizmat bor', !none.length, none.slice(0, 4).join(', '));
  // har bir amalni bosib ko'ramiz: birortasi yiqilmasin, pul NaN bo'lmasin
  let runs = 0,
    err = '';
  for (const t of new Set(B.map((b) => b.type))) {
    const n = actions(one(t), game(fresh({ card: 1e12 }))).length;
    for (let i = 0; i < n; i++) {
      const s = fresh({ card: 1e12, fines: 2e5, cars: { nexia2: { fuel: 5, cond: 40, dirt: 50 } } }),
        g = game(s),
        a = actions(one(t), g)[i];
      if (!a || a.no) continue;
      try {
        a.run();
        runs++;
        if (!Number.isFinite(s.money) || s.money < 0) err ||= t + ': ' + a.n;
      } catch (e) {
        err ||= `${t}: ${a.n}: ${e.message}`;
      }
      if (s.biz[one(t).id]) s.drop(one(t));
    }
  }
  ok('hamma amal ishlaydi', !err, err || runs + ' ta amal');
}

// ---------- xizmatlar ----------
{
  const s = fresh({ card: 1e9 }),
    g = game(s);
  ok('pochta: posilka ishi', press(g, one('pochta'), /Posilka/) && g.job.kind === 'post' && g.job.foot);
  let e = null;
  for (let k = 0; k < 6 && g.jobs.cur; k++) {
    g.jobs.last = null;
    const t = g.jobs.cur.target;
    e = g.jobs.step(0.1, { act: 'walk', x: t.x, z: t.z, speed: 0 }).at(-1);
  }
  ok('pochta: eshikka yetkazilsa haq to‘lanadi', e?.t === 'done' && s.n.post === 1, e?.pay);
  const post = B.filter((b) => b.type === 'pochta');
  ok(
    'hamma pochtada ish topiladi',
    post.every((b) => ((g.jobs.cur = null), g.jobs.post(b))),
  );
  const st = B.filter((b) => /vokzal/.test(b.type) && b.access.ok);
  let up = 0;
  for (const b of st) {
    g.jobs.cur = null;
    const c = g.jobs.station(b);
    if (c && c.pay > g.jobs.price('taxi', c.to.len) * 1.3) up++;
  }
  ok('vokzallarda yo‘lovchi haqi balandroq', up === st.length, `${up}/${st.length}`);
  g.jobs.shift(false);
  s.addCar('damas');
  s.car = 'damas';
  ok('Damasda vokzaldan ham taksi olinmaydi', !!act(g, one('vokzal'), /Yo‘lovchi/).no);
  s.car = 'nexia2';

  const p0 = g.jobs.price('taxi', 1000);
  press(g, one('elektronika'), /telefon/i);
  ok(
    'telefon taksi haqini oshiradi',
    g.jobs.price('taxi', 1000) > p0 && !press(g, one('elektronika'), /telefon/i),
  );
  const gz = one('gozallik');
  press(g, gz, /Soqol qo‘yish/);
  press(g, gz, /Kalta soch/);
  ok('soch va soqol', s.look.beard === 1 && s.look.hair === 1 && s.tipK > 1);
  s.play += C.NEAT.days * C.DAY + 1;
  ok('ozodalik vaqti tugaydi', s.tipK === 1);
  press(g, one('gullar'), /Guldasta/);
  g.jobs.cur = null;
  const c = g.jobs.taxi({ x: 0, z: 0 });
  Object.assign(c, { stage: 'ride', left: c.total });
  const d = g.jobs.done(c);
  ok('guldasta choychaqa keltiradi', d.gul > 0 && d.tip >= d.gul && !s.bag.gul && !s.use('gul'), d.tip);

  const z = one('zargarlik'),
    m = s.money;
  press(g, z, /Marjon olish/);
  press(g, z, /Marjon sotish/);
  ok('taqinchoqni shu kuni sotish zarar', s.money < m && !s.gems.marjon, m - s.money);
  const P = Array.from({ length: 30 }, (_, i) => fresh({ play: i * C.DAY }).gemPrice('marjon'));
  ok(
    'taqinchoq narxi kunlab o‘zgaradi',
    Math.max(...P) / Math.min(...P) > 1.15 && Math.max(...P) / Math.min(...P) < 1.45,
  );
  const cl = s.today;
  s.sleep(0);
  s.setClock(60);
  ok('uxlab yoki soatni surib kunni aldab bo‘lmaydi', s.today === cl);

  const x = s.xp;
  ok(
    'muzey kuniga bir marta',
    press(g, one('muzey'), /Muzey/) && s.xp > x && !press(g, one('muzey'), /Muzey/),
  );
  s.fines = 1e6;
  const f = s.money;
  press(g, one('kassa'), /Jarima/);
  ok('kassada jarima arzonroq', !s.fines && f - s.money === 900_000);
  const b = B.filter((q) => q.ownership.forSale).sort((p, q) => p.ownership.price - q.ownership.price)[0];
  s.buy(b, true);
  const g0 = s.gross(b),
    debt = s.biz[b.id].debt;
  ok('kassada kredit to‘lovi', press(g, one('kassa'), /Kredit/) && s.biz[b.id].debt < debt);
  press(
    g,
    B.find((q) => /hokimligi/.test(q.name)),
    /guvohnoma/,
  );
  ok('guvohnoma tushumni oshiradi', s.gross(b) > g0 * 1.04);
  s.drop(b);
}

// ---------- uy ----------
{
  const s = fresh({ card: 1e9, bag: { non: 2 } }),
    g = game(s),
    h = one('turar-joy');
  ok('uysiz odamga javon yo‘q', !act(g, h, /Javon/));
  ok('ijara', press(g, h, /ijaraga/) && s.home.id === h.id && !s.home.own);
  s.energy = 5;
  s.dirt = 60;
  const m = s.money;
  press(g, h, /Uyda uxlash/);
  ok('uyda bepul uxlanadi, mashina tozalanadi', s.energy === 100 && s.money === m && s.dirt === 0);
  s.move('non', true);
  const r = copy(s);
  ok('javon saqlanadi', r.home.store.non === 1 && r.bag.non === 1 && r.home.id === h.id);
  ok('javon sahifasi', PAGES.store(g).items.length === 2);
  s.card = s.cash = 0;
  ok(
    'ijara to‘lanmasa uy ketadi, narsalar qoladi',
    s.bills().some((e) => e.t === 'evict') && !s.home.id && s.home.store.non === 1,
  );
  s.card = C.HOME.price;
  ok('uy sotib olish', press(g, h, /sotib olish$/) && s.home.own === 1);
  s.card = 0;
  ok('o‘z uyiga ijara yo‘q', !s.bills().length && s.home.own);
  ok('uyni sotish', press(g, h, /Kvartirani sotish/) && s.card === C.HOME.price * C.HOME.sell && !s.home.id);
}

// ---------- kiyim ----------
{
  const s = fresh({ card: 1e6, shirt: 2 }),
    m = s.money;
  ok('eski ko‘ylak bepul qoladi', s.wear.shirt.includes(2) && s.putOn('shirt', 2) && s.money === m);
  ok(
    'shim, do‘ppi, kurtka',
    s.putOn('pants', 1) && s.putOn('cap', 2) && s.putOn('jacket', 1) && s.money === m - 760_000,
  );
  s.putOn('jacket', 0);
  const p = s.money;
  ok('bor kiyim qayta sotilmaydi', s.putOn('jacket', 1) && s.money === p);
  const r = copy(s);
  ok('kiyim saqlanadi', r.look.cap === 2 && r.look.jacket === 1 && r.wear.pants.includes(1));
  const g = game(r);
  g.wardrobe(one('turar-joy'), true);
  const n = Object.keys(C.WEAR).map((t) => ((g.ward.t = t), PAGES.wear(g).items.length));
  ok('kiyim sahifasi 9 ta tugmadan oshmaydi', Math.max(...n) <= 9);
  g.ward.home = false;
  ok(
    'do‘kon sahifasi ham',
    Object.keys(C.WEAR).every((t) => ((g.ward.t = t), PAGES.wear(g).items.length <= 9)),
  );
}

// ---------- tuning va sug'urta ----------
{
  const s = fresh({ card: 1e9 });
  s.addCar('onix', { free: 1 });
  s.car = 'onix';
  ok('menyudan olingan mashinaga tuning yo‘q', !s.tune() && !s.insure());
  ok('uni avtosalondan rasmiy olsa bo‘ladi', s.buyCar('onix') && !s.cars.onix.free && !s.buyCar('onix'));
  const p = s.perk('taxi'),
    w = s.power;
  ok(
    'uch bosqich tuning',
    s.tune() && s.tune() && s.tune() && !s.tune() && s.perk('taxi') > p && s.power > w,
  );
  const a = copy(s);
  s.insure();
  s.cond = a.cond = 100;
  s.hit(12);
  a.hit(12);
  ok(
    'sug‘urta zararni kamaytiradi',
    s.cond > a.cond && s.repairCost < a.repairCost,
    `${s.repairCost} / ${a.repairCost}`,
  );
  const r = copy(s);
  ok('tuning va sug‘urta saqlanadi', r.cars.onix.tune === 3 && r.care);
  s.play += C.CARE.days * C.DAY + 1;
  ok('sug‘urta muddati tugaydi', !s.care);
  // olib-sotishda foyda yo'q
  const q = fresh({ card: 1e9 });
  q.buyCar('malibu');
  q.car = 'malibu';
  while (q.tune());
  q.car = 'nexia2';
  q.sellCar('malibu');
  ok('tuning qilib sotish foyda bermaydi', q.money < 1e9);
}

// ---------- topshiriqlar ----------
{
  ok(
    '12–15 ta topshiriq',
    QUESTS.length >= 12 && QUESTS.length <= 15 && new Set(QUESTS.map((q) => q.id)).size === QUESTS.length,
  );
  const s = fresh();
  check(s);
  ok('boshida birinchisi', s.quest === 0 && quest(s).id === 'taxi1' && daily(s).length === 3);
  s.count('taxi');
  const m = s.card,
    e = check(s);
  ok('bajarilsa mukofot va keyingisi', e?.t === 'quest' && s.card - m === QUESTS[0].pay && s.quest === 1);
  ok('mukofot ikki marta berilmaydi', check(s)?.t !== 'quest' && copy(s).quest === 1);
  const all = fresh({ earned: 1e9, home: { id: one('turar-joy').id }, quest: 0 });
  for (const k of [
    'taxi',
    'eat',
    'fuel',
    'courier',
    'post',
    'cargo',
    'station',
    'five',
    'biz',
    'till',
    'visit',
  ])
    all.count(k, 9);
  for (const k in C.GARAGE) all.n.by[k] = 600;
  for (const b of B.filter((b) => b.ownership.forSale).slice(0, 3))
    all.biz[b.id] = { till: 0, stock: 1, level: 1, debt: 0, missed: 0 };
  let n = 0;
  while (check(all) && n < 40) n++;
  ok('hammasini tugatsa bo‘ladi', !quest(all), all.quest);
  const L = Array.from({ length: 60 }, (_, i) => pickDaily(i));
  ok('kunlik uchtasi har xil', L.every((q) => new Set(q).size === 3) && new Set(L.map(String)).size > 25);
  const d = fresh();
  check(d);
  const was = { ...d.daily };
  for (const q of daily(d)) q.k === 'earned' ? (d.earned += 1e7) : d.count(q.k, 20);
  let got = 0,
    k = 0;
  while (k++ < 20) if (check(d)?.t === 'daily') got++;
  ok('kunlik topshiriqlar bir martadan', got === 3 && d.daily.d === was.d, got);
  d.play += C.DAY;
  check(d);
  ok('ertasi kuni yangilari', d.daily.d === was.d + 1 && daily(d).every((q) => !q.cur));
  const g = game(d);
  ok(
    'har telefon sahifasi 9 tugmadan oshmaydi',
    ['main', 'work', 'quest', 'nav', 'me', 'sos', 'garage', 'bag'].every(
      (p) => PAGES[p](g).items.length <= 9,
    ),
  );
}

// ---------- eski saqlov ----------
{
  const old = {
      cash: 7e6,
      card: 1e6,
      food: 50,
      water: 50,
      energy: 50,
      hp: 90,
      clock: 600,
      day: 4,
      play: 5000,
      xp: 900,
      stars: 4.4,
      fines: 0,
      shirt: 3,
      jobs: 31,
      earned: 9e6,
      restAt: 0,
      cars: { nexia2: { fuel: 20, cond: 80, dirt: 10 }, damas: { fuel: 30, cond: 90, dirt: 5, free: 1 } },
      car: 'damas',
      bag: { suv: 1 },
      biz: {},
    },
    s = fresh(old);
  ok(
    'eski yutuq ochiladi',
    s.cash === 7e6 && s.shirt === 3 && s.car === 'damas' && s.cars.damas.free && s.quest === 0 && !s.home.id,
  );
  ok('Damasda Yandex taksi yopiq', !!new Jobs({ businesses: B, nav, state: s, rng }).taxiBlocked());
  const k = Object.keys(JSON.parse(JSON.stringify(s)));
  ok(
    'eski maydonlar saqlovda qoladi',
    Object.keys(old).every((q) => k.includes(q)),
  );
  for (const junk of [
    { home: 5, look: 'x', n: null, daily: [], gems: { yoq: 3 }, wear: 7, cars: { nexia2: { tune: 'a' } } },
    { home: { id: 'yoq' } },
  ]) {
    const q = fresh(junk);
    check(q);
    ok('buzilgan yangi maydonlar xavfsiz', !q.home.id && Number.isFinite(q.power) && daily(q).length === 3);
  }
}

// ---------- birinchi biznesgacha qancha vaqt ----------
{
  // o'rtacha o'yinchi: oqim ichida 7,5 m/s, har safar to'xtash 20 s, ehtiyoj va yoqilg'iga pul sarflaydi
  const cheap = B.filter((b) => b.ownership.forSale).sort((a, c) => a.ownership.price - c.ownership.price)[0],
    T = [];
  for (let run = 0; run < 12; run++) {
    const s = fresh(),
      jobs = new Jobs({ businesses: B, nav, state: s, rng });
    let t = 0,
      p = jobs.ends(jobs.spots[Math.floor(rng() * jobs.spots.length)]);
    const pass = (sec) => {
      t += sec;
      s.play += sec;
      for (let i = 0; i < 5; i++) check(s);
    };
    while (s.money < s.down(cheap) + 200_000 && t < 6 * 3600) {
      // topshiriq so'ragan ishni bir marta bajarib ko'radi: manbaga borish 90 s
      const k = quest(s)?.id;
      if (['courier', 'post', 'cargo', 'station'].includes(k)) {
        const L = jobs.sources(k),
          c = jobs[k](L[Math.floor(rng() * L.length)]);
        if (c) {
          const len = c.drops ? c.drops.reduce((a, q) => a + q.len, 0) : c.to.len;
          Object.assign(c, { stage: 'ride', total: 100, left: 25, comfort: 88 });
          jobs.done(c);
          s.drive(len + 600, 0.6);
          pass(90 + len / 7.5 + 40 * (c.drops?.length || 1));
          continue;
        }
      }
      const c = p && jobs.taxi(p);
      if (!c) {
        p = jobs.ends(jobs.spots[Math.floor(rng() * jobs.spots.length)]);
        continue;
      }
      const m = c.from.len + c.to.len,
        sec = m / 7.5 + 20;
      s.drive(m, 0.6);
      Object.assign(c, { stage: 'ride', total: 100, left: 25, comfort: 88 });
      jobs.done(c);
      pass(sec + 4);
      p = c.to;
      if (s.fuel < 8) {
        s.refuel(20);
        pass(60);
      }
      // har 20 daqiqada ovqat
      if (Math.floor(t / 1200) > Math.floor((t - sec) / 1200)) {
        s.pay(50_000);
        s.count('eat');
        pass(60);
      }
    }
    T.push(t / 3600);
  }
  T.sort((a, b) => a - b);
  const mid = T[6];
  ok(
    'birinchi biznes 1–2 soatda',
    mid > 1 && mid < 2 && T.at(-1) < 2.5,
    T.map((x) => x.toFixed(2)).join(' ') + ` soat, ${cheap.name}`,
  );
}
// ---------- zaryadlash ----------
{
  const s = new GameState({ v: 1, cash: 1e6, cars: { seal6: { fuel: 30, bat: 5 } }, car: 'seal6' });
  ok('gibrid: batareyasi saqlovdan', s.plug && !s.electric && s.bat === 5 && s.batMax === 19);
  s.drive(1000, 1);
  ok('gibrid avval tokda yuradi', s.fuel === 30 && s.bat < 5, s.bat.toFixed(2));
  s.drive(9000, 1);
  ok('zaryad tugasa benzinga o‘tadi', s.bat === 0 && s.fuel < 30, s.fuel.toFixed(1));
  s.fuel = 0;
  ok('ikkalasi tugasa yurmaydi', s.power === 0);
  const c = s.chargeCost();
  ok('to‘liq zaryadlash', s.charge() && s.bat === 19 && s.cash === 1e6 - c && s.power > 0, c);
  ok('to‘la batareyaga pul olinmaydi', !s.charge() && s.cash === 1e6 - c);
  const n = new GameState({ v: 1, cash: 1e6, cars: { nexia2: { fuel: 5 } } });
  ok('benzinli mashina zaryadlanmaydi', !n.plug && !n.charge() && n.cash === 1e6);
  // to'liq elektromobil: ro'yxatda hali yo'q, nexia2 ning o'rniga sinab ko'riladi
  C.PLUG.nexia2 = {};
  ok('elektromobilga benzin quyilmaydi', n.electric && !n.refuel(10) && n.fuelCost() === 0);
  ok('elektromobil zaryadlanadi', n.charge(10) && n.fuel === 15 && n.cash === 1e6 - 25_000, n.cash);
  n.drive(100_000, 1);
  ok('zaryadsiz yurmaydi', n.fuel === 0 && n.power === 0);
  delete C.PLUG.nexia2;
}
process.exit(bad ? 1 : 0);
