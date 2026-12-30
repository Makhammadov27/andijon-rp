// O'yinchi holati va iqtisod. DOM va Three.js'ga bog'liq emas: keyin serverga ko'chirsa bo'ladi.
import {
  START,
  NEED,
  CAR,
  GARAGE,
  FIRST_CAR,
  CAR_SELL,
  BIZ,
  DAY,
  DEATH,
  JOB,
  ITEMS,
  BAG_MAX,
  ME,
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
  payFines() {
    if (!this.pay(this.fines)) return false;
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
  finish(pay, xp, stars) {
    const l = this.level;
    this.earn(pay);
    this.xp += xp;
    this.jobs++;
    if (stars) this.stars += (stars - this.stars) * 0.15;
    return this.level > l;
  }

  // ---------- ehtiyojlar va vaqt ----------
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
    else if (this.food > 35 && this.water > 35) this.hp = clamp(this.hp + dt * 0.12);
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
  sleep(price) {
    if (!this.pay(price)) return false;
    this.setClock(8 * 60);
    this.energy = 100;
    this.hp = clamp(this.hp + 30);
    this.food = Math.max(10, this.food - 20);
    this.water = Math.max(10, this.water - 25);
    return true;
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
    if (!this.bag[k]) return false;
    if (!--this.bag[k]) delete this.bag[k];
    this.apply(ITEMS[k]);
    return true;
  }

  // ---------- mashina ----------
  addCar(id, q = {}) {
    const { tank } = GARAGE[id];
    this.cars[id] = {
      fuel: clamp(num(q.fuel, tank), 0, tank),
      cond: clamp(num(q.cond, 100)),
      dirt: clamp(num(q.dirt, 0)),
      ...(q.free && { free: 1 }), // menyudan bepul tanlangan: sotilmaydi
    };
  }
  get tank() {
    return GARAGE[this.car].tank;
  }
  buyCar(id) {
    if (this.cars[id] || !this.pay(GARAGE[id].price)) return false;
    this.addCar(id);
    return true;
  }
  carPrice(id) {
    return Math.round((GARAGE[id].price * CAR_SELL * (0.6 + 0.004 * this.cars[id].cond)) / 1e4) * 1e4;
  }
  // minib turgan mashina sotilmaydi, shuning uchun bittasi doim qoladi
  sellCar(id) {
    if (!this.cars[id] || this.cars[id].free || id === this.car) return false;
    this.card += this.carPrice(id);
    delete this.cars[id];
    return true;
  }
  perk(kind) {
    return GARAGE[this.car][kind] || 1;
  }
  drive(m, gas) {
    const km = m / 1000;
    this.fuel = Math.max(0, this.fuel - km * CAR.lPerKm * GARAGE[this.car].use * (0.6 + 0.4 * gas));
    this.dirt = clamp(this.dirt + km * 5);
    this.cond = clamp(this.cond - km * 0.25);
  }
  // p: zarba tezligi, m/s
  hit(p) {
    this.cond = clamp(this.cond - Math.max(0, p - 1.5) * 0.9);
    this.hp = clamp(this.hp - Math.max(0, p - 8) * 2.4);
  }
  get power() {
    return this.fuel <= 0 ? 0 : this.cond < 15 ? 0.45 : 1;
  }
  fuelCost(l = this.tank) {
    return Math.ceil(Math.min(l, this.tank - this.fuel)) * CAR.fuelPrice;
  }
  refuel(l = this.tank) {
    const c = this.fuelCost(l);
    if (!c || !this.pay(c)) return false;
    this.fuel = Math.min(this.tank, this.fuel + l);
    return true;
  }
  get repairCost() {
    return Math.ceil(100 - this.cond) * CAR.repair;
  }
  repair() {
    if (!this.repairCost || !this.pay(this.repairCost)) return false;
    this.cond = 100;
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
    return p * BIZ.rate * Math.min(1, (BIZ.soft / p) ** 0.15) * (1 + (l - 1) * BIZ.perLevel);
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
  // har o'yin sutkasida: kredit to'lovlari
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
