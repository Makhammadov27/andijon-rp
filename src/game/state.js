// O'yinchi holati va iqtisod. DOM va Three.js'ga bog'liq emas: keyin serverga ko'chirsa bo'ladi.
import {
  START,
  NEED,
  CAR,
  GARAGE,
  FIRST_CAR,
  PLUG,
  TOK,
  CAR_SELL,
  BIZ,
  DAY,
  DEATH,
  JOB,
  ITEMS,
  BAG_MAX,
  ME,
  GEAR,
  GEMS,
  GEM,
  NEAT,
  DOC,
  HOME,
  TUNE,
  CARE,
  WEAR,
  LAW,
} from './config.js';

const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const num = (v, d) => (Number.isFinite(v) ? v : d);

export class GameState {
  constructor(saved = null, byId = new Map()) {
    const s = saved && typeof saved === 'object' ? saved : {};
    this.byId = byId;
    for (const k in START) this[k] = num(s[k], START[k]);
    this.clock = num(s.clock, 9 * 60); // daqiqa, 0..1439
    this.day = num(s.day, 1);
    this.play = num(s.play, 0); // o'ynalgan vaqt: to'lovlar shu bo'yicha, soatni surish ta'sir qilmaydi
    this.xp = num(s.xp, 0);
    this.stars = num(s.stars, 5);
    this.fines = num(s.fines, 0);
    this.shirt = num(s.shirt, 0);
    this.jobs = num(s.jobs, 0);
    this.earned = num(s.earned, 0);
    this.restAt = num(s.restAt, -1e9);
    // garaj: har mashinaning yoqilg'isi, holati va kirligi alohida
    this.cars = {};
    for (const k in s.cars || {}) if (GARAGE[k] && s.cars[k]) this.addCar(k, s.cars[k]);
    if (!Object.keys(this.cars).length) this.addCar(FIRST_CAR, { ...s, fuel: num(s.fuel, 25) });
    this.car = this.cars[s.car] ? s.car : Object.keys(this.cars)[0];
    this.bag = {};
    for (const k in s.bag || {}) if (ITEMS[k] && s.bag[k] > 0) this.bag[k] = Math.floor(s.bag[k]);
    // ---- qism-mazmun: yangi maydonlar, eski saqlovda bo'lmasligi mumkin ----
    const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}),
      only = (v, ok, min = 0) =>
        Object.fromEntries(Object.entries(obj(v)).filter(([k, n]) => ok[k] && Number.isFinite(n) && n > min));
    this.gear = only(s.gear, GEAR);
    this.gems = only(s.gems, GEMS);
    this.doc = s.doc ? 1 : 0;
    this.net = num(s.net, 0); // internet tarifi tugaydigan vaqt
    this.soliq = num(s.soliq, 0); // keshbek olingandagi "jami topilgan"
    this.neat = num(s.neat, 0); // shu vaqtgacha ozoda ko'rinadi
    this.seen = obj(s.seen);
    this.n = { ...obj(s.n), by: { ...obj(s.n?.by) } }; // sanoqlar: topshiriqlar uchun
    this.quest = num(s.quest, 0);
    this.qissa = num(s.qissa, 0); // qissaning nechanchi bobi
    this.daily = { d: num(s.daily?.d, -1), L: [], done: [], base: {}, ...obj(s.daily) };
    const h = obj(s.home);
    this.home = { id: byId.has(h.id) ? h.id : null, own: h.own ? 1 : 0, store: only(h.store, ITEMS) };
    this.look = { pants: 0, cap: 0, jacket: 0, hair: 0, beard: 0 };
    for (const k in this.look) this.look[k] = num(s.look?.[k], 0);
    this.wear = {};
    for (const k in WEAR)
      this.wear[k] = [
        ...new Set([0, k === 'shirt' ? this.shirt : this.look[k], ...(s.wear?.[k] || [])]),
      ].filter((i) => WEAR[k].c[i]);
    this.biz = {};
    for (const k in s.biz || {}) {
      const q = s.biz[k];
      if (!byId.has(k) || !q) continue;
      this.biz[k] = {
        till: num(q.till, 0),
        stock: num(q.stock, 1),
        level: num(q.level, 1),
        debt: num(q.debt, 0),
        missed: num(q.missed, 0),
      };
    }
  }
  toJSON() {
    const { byId, ...o } = this;
    return o;
  }

  // ---------- pul ----------
  get money() {
    return this.cash + this.card;
  }
  pay(n) {
    if (n > this.money) return false;
    const c = Math.min(this.cash, n);
    this.cash -= c;
    this.card -= n - c;
    return true;
  }
  earn(n) {
    this.cash += n;
    this.earned += n;
  }
  deposit(n = this.cash) {
    n = Math.min(n, this.cash);
    this.cash -= n;
    this.card += n;
    return n;
  }
  withdraw(n = this.card) {
    n = Math.min(n, this.card);
    this.card -= n;
    this.cash += n;
    return n;
  }
  // Patrul undirishi: bor pulicha to'lanadi, qolgani ko'pi bilan LAW.debt. Aks holda ish ham yopiq qolardi
  seize() {
    const n = Math.min(this.fines, this.money);
    this.pay(n);
    this.fines = Math.min(this.fines - n, LAW.debt);
    return n;
  }
  fineCost(off = 0) {
    return Math.round((this.fines * (1 - off)) / 1000) * 1000;
  }
  // bir qismini to'lash
  payPart(n) {
    if (!this.pay(n)) return false;
    this.fines = Math.max(0, this.fines - n);
    return true;
  }
  payFines(off = 0) {
    if (!this.pay(this.fineCost(off))) return false;
    this.fines = 0;
    return true;
  }

  // ---------- tajriba ----------
  get level() {
    return Math.floor(Math.sqrt(this.xp / 100)) + 1;
  }
  get bonus() {
    return 1 + Math.min(JOB.maxBonus, (this.level - 1) * JOB.levelBonus);
  }
  // ish tugadi: yangi darajaga chiqqan bo'lsa true
  finish(pay, xp, stars, kind) {
    const l = this.level;
    this.earn(pay);
    this.xp += xp;
    this.jobs++;
    if (kind) this.count(kind);
    if (stars === 5 && kind === 'taxi') this.count('five');
    if (stars) this.stars += (stars - this.stars) * 0.15;
    return this.level > l;
  }

  // topshiriq mukofoti: "jami topilgan" ga qo'shilmaydi
  gift(n, xp = 0) {
    this.card += n;
    this.xp += xp;
  }
  count(k, n = 1) {
    this.n[k] = (this.n[k] || 0) + n;
  }

  // ---------- ehtiyojlar va vaqt ----------
  // o'ynalgan kun: soatni surish yoki uxlash ta'sir qilmaydi
  get today() {
    return Math.floor(this.play / DAY);
  }
  apply(it) {
    for (const k of ['food', 'water', 'energy', 'hp', 'cond']) if (it[k]) this[k] = clamp(this[k] + it[k]);
  }
  // Qaytaradi: hodisalar ro'yxati
  tick(dt, run = 0) {
    const ev = [];
    for (const k in NEED) {
      const a = this[k];
      this[k] = clamp(a - (dt * 100) / NEED[k]);
      if (a >= 20 && this[k] < 20) ev.push({ t: 'low', k });
    }
    if (run) this.energy = clamp(this.energy - dt * 0.12);
    const bad = (this.food <= 0) + (this.water <= 0);
    if (bad) this.hp = clamp(this.hp - dt * 0.35 * bad);
    else if (this.hp > 0 && this.food > 35 && this.water > 35) this.hp = clamp(this.hp + dt * 0.12);
    this.clock += dt * (1440 / DAY);
    if (this.clock >= 1440) {
      this.clock -= 1440;
      this.day++;
    }
    this.work(dt);
    const d = Math.floor(this.play / DAY);
    this.play += dt;
    if (Math.floor(this.play / DAY) > d) ev.push(...this.bills());
    if (this.hp <= 0) ev.push({ t: 'dead' });
    return ev;
  }
  setClock(min) {
    if (min <= this.clock) this.day++;
    this.clock = min;
  }
  // min daqiqa o'tdi
  vaqt(min) {
    this.setClock((this.clock + min) % 1440);
  }
  sleep(price) {
    if (!this.pay(price)) return false;
    this.setClock(8 * 60);
    this.energy = 100;
    this.hp = clamp(this.hp + 30);
    this.food = Math.max(10, this.food - 20);
    this.water = Math.max(10, this.water - 25);
    return true;
  }
  sleepHome(car) {
    this.sleep(0);
    if (!car) return;
    this.dirt = 0;
    this.cond = clamp(this.cond + 8);
  }
  revive() {
    const n = Math.round(Math.min(this.cash * DEATH.share, DEATH.max));
    this.cash -= n;
    this.hp = 60;
    for (const k in NEED) this[k] = Math.max(this[k], 45);
    return n;
  }

  // ---------- sumka ----------
  get bagN() {
    return Object.values(this.bag).reduce((a, b) => a + b, 0);
  }
  take(k) {
    if (this.bagN >= BAG_MAX || !this.pay(ITEMS[k].p)) return false;
    this.bag[k] = (this.bag[k] || 0) + 1;
    return true;
  }
  use(k) {
    if (!this.bag[k] || ITEMS[k].gift) return false;
    if (!--this.bag[k]) delete this.bag[k];
    this.apply(ITEMS[k]);
    return true;
  }

  // ---------- xizmatlar ----------
  buyGear(k) {
    if (this.gear[k] || !this.pay(GEAR[k].p)) return false;
    this.gear[k] = 1;
    return true;
  }
  buyDoc() {
    if (this.doc || !this.pay(DOC.p)) return false;
    this.doc = 1;
    return true;
  }
  // soch, soqol va ozodalik
  groom(k) {
    if (k === 'hair' || k === 'wave') this.look.hair = k === 'hair' ? 1 : 0;
    if (k === 'beard' || k === 'shave') this.look.beard = k === 'beard' ? 1 : 0;
    this.neat = this.play + NEAT.days * DAY;
  }
  get tipK() {
    return this.play < this.neat ? NEAT.tip : 1;
  }
  gemPrice(k) {
    const d = this.today,
      i = Object.keys(GEMS).indexOf(k);
    return (
      Math.round(
        (GEMS[k].p * (1 + GEM.swing * (0.7 * Math.sin(d * 1.3 + i * 2) + 0.3 * Math.sin(d * 0.47 + i)))) /
          1e4,
      ) * 1e4
    );
  }
  gemSell(k, pawn) {
    return Math.round((this.gemPrice(k) * (pawn ? GEM.pawn : 1 - GEM.fee)) / 1e4) * 1e4;
  }
  buyGem(k) {
    if (!this.pay(this.gemPrice(k))) return false;
    this.gems[k] = (this.gems[k] || 0) + 1;
    return true;
  }
  sellGem(k, pawn) {
    if (!this.gems[k]) return false;
    this.card += this.gemSell(k, pawn);
    if (!--this.gems[k]) delete this.gems[k];
    return true;
  }
  visit(id, v) {
    if (this.seen[id] === this.today || !this.pay(v.p)) return false;
    this.seen[id] = this.today;
    this.xp += v.xp;
    this.count('visit');
    return true;
  }
  // t: shirt, pants, cap, jacket. Bor kiyim bepul almashtiriladi
  putOn(t, i) {
    if (!this.wear[t].includes(i)) {
      if (!this.pay(WEAR[t].p)) return false;
      this.wear[t].push(i);
    }
    if (t === 'shirt') this.shirt = i;
    else this.look[t] = i;
    return true;
  }

  // ---------- uy ----------
  rent(id) {
    if (this.home.own || !this.pay(HOME.rent)) return false;
    this.home.id = id;
    return true;
  }
  leave() {
    if (!this.home.own) this.home.id = null;
  }
  buyHome(id) {
    if (this.home.own || !this.pay(HOME.price)) return false;
    Object.assign(this.home, { id, own: 1 });
    return true;
  }
  sellHome() {
    if (!this.home.own) return 0;
    const n = HOME.price * HOME.sell;
    this.card += n;
    Object.assign(this.home, { id: null, own: 0 });
    return n;
  }
  get canTake() {
    return this.bagN < BAG_MAX;
  }
  move(k, home) {
    const [a, b] = home ? [this.bag, this.home.store] : [this.home.store, this.bag];
    if (!a[k] || (!home && !this.canTake)) return false;
    if (!--a[k]) delete a[k];
    b[k] = (b[k] || 0) + 1;
    return true;
  }

  // ---------- mashina ----------
  addCar(id, q = {}) {
    const { tank } = GARAGE[id],
      kwh = PLUG[id]?.kwh;
    this.cars[id] = {
      fuel: clamp(num(q.fuel, tank), 0, tank),
      cond: clamp(num(q.cond, 100)),
      dirt: clamp(num(q.dirt, 0)),
      // shundan qanchasi kuzov shikasti. Eski saqlovda yozilmagan: yo'qotishning ko'pi avariyadan bo'ladi
      kuz: clamp(num(q.kuz, (100 - clamp(num(q.cond, 100))) * 0.6)),
      ...(kwh && { bat: clamp(num(q.bat, kwh), 0, kwh) }),
      ...(q.free && { free: 1 }), // menyudan bepul tanlangan: sotilmaydi
      ...(q.tune > 0 && !q.free && { tune: clamp(Math.floor(num(q.tune, 0)), 0, TUNE.length) }),
      ...(q.care > 0 && !q.free && { care: num(q.care, 0) }),
      ...(q.korik > 0 && { korik: num(q.korik, 0) }),
    };
  }
  get tank() {
    return GARAGE[this.car].tank;
  }
  get plug() {
    return !!PLUG[this.car];
  }
  // faqat tokda yuradi: fuel va tank benzin emas, kVt·soat
  get electric() {
    return this.plug && !PLUG[this.car].gibrid;
  }
  // gibridning batareyasi
  get bat() {
    return this.cars[this.car].bat || 0;
  }
  get batMax() {
    return PLUG[this.car]?.kwh || 0;
  }
  buyCar(id) {
    if ((this.cars[id] && !this.cars[id].free) || !this.pay(GARAGE[id].price)) return false;
    this.addCar(id);
    return true;
  }
  // tuning va sug'urta: faqat sotib olingan mashinaga
  get tuned() {
    return TUNE.slice(0, this.cars[this.car].tune || 0);
  }
  get care() {
    return (this.cars[this.car].care || 0) > this.play;
  }
  tuneCost() {
    const q = this.cars[this.car],
      t = TUNE[q.tune || 0];
    return q.free || !t ? 0 : Math.round((GARAGE[this.car].price * t.p) / 1e4) * 1e4;
  }
  tune() {
    const c = this.tuneCost(),
      q = this.cars[this.car];
    if (!c || !this.pay(c)) return false;
    q.tune = (q.tune || 0) + 1;
    return true;
  }
  // texnik ko'rik: shu mashinaga, muddatli
  get korik() {
    return (this.cars[this.car].korik || 0) > this.play;
  }
  tekshir({ p, days }) {
    if (this.korik || !this.pay(p)) return false;
    this.cars[this.car].korik = this.play + days * DAY;
    return true;
  }
  // tezkor internet tarifi
  get tarif() {
    return this.net > this.play;
  }
  ulan({ p, days }) {
    if (this.tarif || !this.pay(p)) return false;
    this.net = this.play + days * DAY;
    return true;
  }
  // soliq keshbeki: oxirgi olgandan beri topilgan puldan. ol: kartaga o'tkazish
  keshbek({ k, max }, ol) {
    const n = Math.min(max, Math.floor(((this.earned - this.soliq) * k) / 1000) * 1000);
    if (ol && n > 0) {
      this.soliq = this.earned;
      this.gift(n);
    }
    return Math.max(0, n);
  }
  careCost() {
    return this.cars[this.car].free ? 0 : Math.round((GARAGE[this.car].price * CARE.p) / 1e4) * 1e4;
  }
  insure() {
    const c = this.careCost();
    if (!c || this.care || !this.pay(c)) return false;
    this.cars[this.car].care = this.play + CARE.days * DAY;
    return true;
  }
  carPrice(id) {
    // tuningga ketgan pulning yarmi qaytadi
    const q = this.cars[id],
      t = TUNE.slice(0, q.tune || 0).reduce((a, x) => a + x.p, 0) / 2;
    return Math.round((GARAGE[id].price * (CAR_SELL + t) * (0.6 + 0.004 * q.cond)) / 1e4) * 1e4;
  }
  // minib turgan mashina sotilmaydi, shuning uchun bittasi doim qoladi
  sellCar(id) {
    if (!this.cars[id] || this.cars[id].free || id === this.car) return false;
    this.card += this.carPrice(id);
    delete this.cars[id];
    return true;
  }
  perk(kind) {
    return (GARAGE[this.car][kind] || 1) * this.tuned.reduce((a, t) => a * (t.pay || 1), 1);
  }
  drive(m, gas) {
    const km = m / 1000;
    const use = this.tuned.reduce((a, t) => a * (t.use || 1), GARAGE[this.car].use);
    let u = km * use * (0.6 + 0.4 * Math.min(1, gas));
    if (this.bat > 0) {
      // batareya yetmagan qismi benzinga o'tadi
      const need = u * TOK.perKm,
        b = Math.min(need, this.bat);
      this.cars[this.car].bat -= b;
      u *= 1 - b / (need || 1);
    }
    this.fuel = Math.max(0, this.fuel - u * (this.electric ? TOK.perKm : CAR.lPerKm));
    this.count('km', km);
    this.n.by[this.car] = (this.n.by[this.car] || 0) + m;
    this.dirt = clamp(this.dirt + km * 5);
    this.cond = clamp(this.cond - km * 0.25);
  }
  // p: zarba tezligi, m/s
  hit(p) {
    const n = Math.max(0, p - 1.5) * 0.9 * (this.care ? CARE.hit : 1),
      { kuzov } = this.nosoz;
    this.cond = clamp(this.cond - n);
    this.cars[this.car].kuz = clamp(kuzov + n);
    this.hp = clamp(this.hp - Math.max(0, p - 8) * 2.4);
  }
  get power() {
    return this.fuel <= 0 && this.bat <= 0
      ? 0
      : this.cond < 15
        ? 0.45
        : this.tuned.reduce((a, t) => a * (t.gas || 1), 1);
  }
  fuelCost(l = this.tank) {
    if (this.electric) return 0;
    return Math.ceil(Math.min(l, this.tank - this.fuel)) * CAR.fuelPrice;
  }
  refuel(l = this.tank) {
    const c = this.fuelCost(l);
    if (!c || !this.pay(c)) return false;
    this.fuel = Math.min(this.tank, this.fuel + l);
    this.count('fuel');
    return true;
  }
  // zaryadlash: gibridda batareya, elektromobilda asosiy zaryad
  chargeLeft() {
    return !this.plug ? 0 : this.electric ? this.tank - this.fuel : this.batMax - this.bat;
  }
  chargeCost(k = 1e9) {
    return Math.ceil(Math.min(k, this.chargeLeft())) * TOK.price;
  }
  charge(k = 1e9) {
    const c = this.chargeCost(k),
      n = Math.min(k, this.chargeLeft());
    if (!c || !this.pay(c)) return false;
    if (this.electric) this.fuel += n;
    else this.cars[this.car].bat = this.bat + n;
    this.count('fuel');
    return true;
  }
  // nosozlik ikki xil: kuzov (avariyadan) va motor bilan yurish qismi (yo'l bosganidan), yig'indisi 100 - cond
  get nosoz() {
    const j = 100 - this.cond,
      kuzov = Math.min(j, this.cars[this.car].kuz || 0);
    return { kuzov, motor: j - kuzov };
  }
  fixCost(k) {
    return Math.ceil(this.nosoz[k]) * CAR.repair * (this.care ? CARE.repair : 1);
  }
  get repairCost() {
    return Math.ceil(100 - this.cond) * CAR.repair * (this.care ? CARE.repair : 1);
  }
  // k: 'kuzov' yoki 'motor', berilmasa hammasi
  repair(k) {
    const q = this.nosoz,
      c = k ? this.fixCost(k) : this.repairCost;
    if (!c || !this.pay(c)) return false;
    this.cond = k ? clamp(this.cond + q[k]) : 100;
    this.cars[this.car].kuz = k === 'motor' ? q.kuzov : 0;
    return true;
  }
  wash() {
    if (this.dirt < 1 || !this.pay(CAR.wash)) return false;
    this.dirt = 0;
    return true;
  }

  // ---------- biznes ----------
  gross(b) {
    // kunlik tushum
    const p = b.ownership.price,
      l = this.biz[b.id]?.level || 1;
    return (
      p *
      BIZ.rate *
      Math.min(1, (BIZ.soft / p) ** 0.15) *
      (1 + (l - 1) * BIZ.perLevel) *
      (1 + this.doc * DOC.gain)
    );
  }
  down(b) {
    return Math.round(b.ownership.price * BIZ.down);
  }
  buy(b, credit = false) {
    const o = b.ownership;
    if (!o.forSale || o.owner || this.biz[b.id]) return false;
    if (!this.pay(credit ? this.down(b) : o.price)) return false;
    this.biz[b.id] = {
      till: 0,
      stock: 1,
      level: 1,
      missed: 0,
      debt: credit ? Math.round((o.price - this.down(b)) * BIZ.markup) : 0,
    };
    o.owner = ME;
    this.count('biz');
    return true;
  }
  work(dt) {
    for (const id in this.biz) {
      const q = this.biz[id],
        g = this.gross(this.byId.get(id)),
        cap = g * BIZ.tillDays;
      if (q.stock <= 0 || q.till >= cap) continue;
      q.till = Math.min(cap, q.till + (g * dt) / DAY);
      q.stock = Math.max(0, q.stock - dt / (DAY * BIZ.stockDays));
    }
  }
  collect(id) {
    const q = this.biz[id],
      n = q ? Math.floor(q.till) : 0;
    if (n) {
      q.till -= n;
      this.earn(n);
      this.count('till');
    }
    return n;
  }
  restockCost(b) {
    return Math.round((1 - this.biz[b.id].stock) * BIZ.stockDays * this.gross(b) * BIZ.stockCost);
  }
  // pul to'liq yetmasa, boriga yarasha to'ldiriladi
  restock(b) {
    const c = this.restockCost(b),
      n = Math.min(c, Math.floor(this.money)),
      q = this.biz[b.id];
    if (n <= 0 || !this.pay(n)) return false;
    q.stock += (1 - q.stock) * (n / c);
    return true;
  }
  upgradeCost(b) {
    return Math.round(b.ownership.price * BIZ.upgrade * this.biz[b.id].level);
  }
  upgrade(b) {
    const q = this.biz[b.id];
    if (q.level >= BIZ.maxLevel || !this.pay(this.upgradeCost(b))) return false;
    q.level++;
    return true;
  }
  sellPrice(b) {
    return Math.round(b.ownership.price * BIZ.sell + this.biz[b.id].till - this.biz[b.id].debt);
  }
  // qarz narxdan ko'p bo'lsa sotib bo'lmaydi
  sell(b) {
    const n = this.biz[b.id] ? this.sellPrice(b) : -1;
    if (n < 0) return false;
    this.card += n;
    this.drop(b);
    return true;
  }
  drop(b) {
    delete this.biz[b.id];
    b.ownership.owner = null;
  }
  // kreditni muddatidan oldin yopish
  payDebt(b) {
    const q = this.biz[b.id];
    if (!q?.debt || !this.pay(q.debt)) return false;
    q.debt = q.missed = 0;
    return true;
  }
  // hamma kreditning bitta kunlik to'lovi: kassada oldindan to'lash
  dues() {
    return Object.keys(this.biz).reduce((a, id) => a + this.due(id), 0);
  }
  due(id) {
    return Math.min(this.biz[id].debt, Math.round(this.byId.get(id).ownership.price * BIZ.daily));
  }
  payDues() {
    const n = this.dues();
    if (!n || !this.pay(n)) return false;
    for (const id in this.biz) {
      this.biz[id].debt -= this.due(id);
      this.biz[id].missed = 0;
    }
    return true;
  }
  // har o'yin sutkasida: ijara va kredit to'lovlari
  bills() {
    const ev = [];
    let paid = 0;
    for (const id in this.biz) {
      const q = this.biz[id],
        b = this.byId.get(id);
      if (!q.debt) continue;
      const n = Math.min(q.debt, Math.round(b.ownership.price * BIZ.daily));
      // avval biznesning o'z kassasidan, yetmasa egasining hisobidan
      const own = Math.min(n, Math.floor(q.till));
      if (this.pay(n - own)) {
        q.till -= own;
        q.debt -= n;
        q.missed = 0;
        paid += n;
      } else if (++q.missed >= BIZ.missed) {
        this.drop(b);
        ev.push({ t: 'lost', b });
      } else ev.push({ t: 'missed', b, n, left: BIZ.missed - q.missed });
    }
    if (paid) ev.push({ t: 'bill', n: paid });
    if (this.home.id && !this.home.own && !this.pay(HOME.rent)) {
      this.home.id = null; // javondagi narsalar saqlanib turadi
      ev.push({ t: 'evict' });
    }
    return ev;
  }
}
// joriy mashinaning ko'rsatkichlari: state.fuel, state.cond, state.dirt
for (const k of ['fuel', 'cond', 'dirt'])
  Object.defineProperty(GameState.prototype, k, {
    get() {
      return this.cars[this.car][k];
    },
    set(v) {
      this.cars[this.car][k] = v;
    },
  });
