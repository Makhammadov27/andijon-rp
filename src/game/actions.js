// Biznes oynasidagi amallar. Har biri: { n: nomi, p: narx yozuvi, no: nega bo'lmasligi, run }
import { SHOP, ITEMS, CAR, BIZ, BAG_MAX, CARGO_FROM, TUNE, CARE, som, short } from './config.js';
import { oshxona } from './oshxona.js';
import { services } from './xizmat.js';
import { homeActions } from './home.js';

const pct = (v) => Math.round(v * 100) + '%';

export function actions(b, g) {
  const { state: s, jobs, say } = g,
    A = [],
    shop = SHOP[b.type] || {},
    mine = s.biz[b.id],
    poor = (n) => (n > s.money ? 'Pul yetmaydi' : ''),
    add = (n, p, no, run) => A.push({ n, p, no: no || '', run }),
    car = () => (g.carNear(b) ? '' : 'Mashinani yaqinroq qo‘ying');

  if (mine) {
    add('Kassani olish', som(Math.floor(mine.till)), mine.till < 1000 ? 'Kassa bo‘sh' : '', () =>
      say('+' + som(s.collect(b.id)), 1600),
    );
    const r = Math.min(s.restockCost(b), Math.floor(s.money));
    add(
      'Omborni to‘ldirish',
      som(r),
      mine.stock > 0.95 ? 'Ombor to‘la' : r < 1000 ? 'Pul yetmaydi' : '',
      () => {
        s.restock(b) && say('Ombor to‘ldirildi', 1300);
      },
    );
    if (mine.level < BIZ.maxLevel) {
      const u = s.upgradeCost(b);
      add(
        `${mine.level + 1}-darajaga oshirish`,
        short(u) + ' so‘m',
        poor(u),
        () => s.upgrade(b) && say('Biznes kengaydi', 1500),
      );
    }
    if (mine.debt)
      add('Kreditni yopish', short(mine.debt) + ' so‘m', poor(mine.debt), () => {
        s.payDebt(b) && say('Kredit yopildi', 1500);
      });
    const v = s.sellPrice(b);
    add('Sotish', short(v) + ' so‘m', v < 0 ? 'Avval kreditni kamaytiring' : '', () =>
      g.confirm('sell:' + b.id, 'Sotish uchun yana bir marta bosing', () => {
        s.sell(b);
        g.owner(b, null);
        say(short(v) + ' so‘m kartaga tushdi', 2000);
      }),
    );
  }

  for (const it of shop.eat || [])
    add(it.n, som(it.p), poor(it.p), () => {
      s.pay(it.p);
      s.apply(it);
      if (it.food) s.count('eat');
      say(it.food ? 'Yoqimli ishtaha' : 'Maza qiling', 1200);
    });
  for (const k of shop.bag || []) {
    const it = ITEMS[k];
    add(it.n, som(it.p), s.bagN >= BAG_MAX ? 'Sumka to‘la' : poor(it.p), () => {
      s.take(k);
      say(`${it.n} sumkaga solindi`, 1200);
    });
  }
  if (shop.fuel) {
    for (const l of [10, s.tank]) {
      const c = s.fuelCost(l);
      add(
        l === 10 ? 'Benzin 10 l' : 'Bakni to‘ldirish',
        som(c),
        s.electric ? 'Mashinangiz tokda yuradi' : c ? car() || poor(c) : 'Bak to‘la',
        () => s.refuel(l) && say('Yoqilg‘i quyildi', 1400),
      );
    }
  }
  if (shop.cars) add('Mashinalar', 'olish va sotish', '', () => g.salon(b));
  if (shop.wash)
    add(
      'Mashinani yuvish',
      som(CAR.wash),
      s.dirt < 1 ? 'Mashina toza' : car() || poor(CAR.wash),
      () => s.wash() && say('Mashina yaraqlab turibdi', 1400),
    );
  if (shop.repair) {
    const c = s.repairCost;
    add(
      'Mashinani ta’mirlash',
      som(c),
      c ? car() || poor(c) : 'Mashina soz',
      () => s.repair() && say('Mashina ta’mirlandi', 1400),
    );
  }
  if (shop.repair && !s.cars[s.car].free) {
    const t = TUNE[s.cars[s.car].tune || 0],
      c = s.tuneCost();
    if (t) add(`${t.n}\n${t.d}`, som(c), car() || poor(c), () => s.tune() && say(`${t.n} o‘rnatildi`, 1600));
  }
  if (shop.sleep && s.home.id !== b.id)
    add('Ertalabgacha uxlash', som(shop.sleep), poor(shop.sleep), () => {
      if (!s.sleep(shop.sleep)) return;
      g.syncTime();
      say('Xayrli tong', 2000);
    });
  if (shop.heal)
    add('Shifokor ko‘rigi', som(shop.heal), s.hp > 99 ? 'Sog‘ligingiz joyida' : poor(shop.heal), () => {
      s.pay(shop.heal);
      s.hp = 100;
      say('Sog‘ayib ketdingiz', 1500);
    });
  if (shop.wear) add('Kiyimlar', 'ko‘ylak, shim, do‘ppi, kurtka', '', () => g.wardrobe(b, false));
  if (shop.study)
    add('Dars olish', som(shop.study), s.energy < 30 ? 'Juda charchagansiz' : poor(shop.study), () => {
      s.pay(shop.study);
      s.energy -= 25;
      s.xp += 60;
      say('Tajriba +60', 1500);
    });
  if (shop.rest)
    add('O‘tirib dam olish', 'bepul', s.play - s.restAt < 180 ? 'Hozirgina dam oldingiz' : '', () => {
      s.restAt = s.play;
      s.apply({ energy: 18 });
      say('Biroz tetiklashdingiz', 1400);
    });
  if (shop.bank) {
    add('Naqdni kartaga solish', som(s.cash), s.cash ? '' : 'Naqd pul yo‘q', () => {
      say(som(s.deposit()) + ' kartaga tushdi', 1500);
    });
    add('1 mln so‘m naqd olish', som(1e6), s.card < 1e6 ? 'Kartada yetarli emas' : '', () => {
      s.withdraw(1e6);
      say('Naqd pul olindi', 1300);
    });
  }

  if (shop.cars) {
    const c = s.careCost();
    add(
      `Sug‘urta, ${CARE.days} kun\nta’mir va zarar arzon tushadi`,
      c ? som(c) : '',
      !c ? 'faqat sotib olingan mashinaga' : s.care ? 'sug‘urta bor' : poor(c),
      () => s.insure() && say('Mashina sug‘urtalandi', 1600),
    );
  }
  homeActions(b, g, add);
  services(b, g, add);

  if (oshxona(b))
    add('Kuryerlik buyurtmasi', 'ish', jobs.cur ? 'Sizda buyurtma bor' : jobs.blocked(), () =>
      g.begin(jobs.courier(b)),
    );
  if (CARGO_FROM.includes(b.type) && b.access.ok)
    add('Yuk olish', 'ish', jobs.cur ? 'Sizda buyurtma bor' : jobs.blocked() || car(), () =>
      g.begin(jobs.cargo(b)),
    );

  if (!mine && b.ownership.forSale && !b.ownership.owner) {
    const p = b.ownership.price,
      d = s.down(b);
    const buy = (credit) => () =>
      g.confirm(`buy${+credit}:` + b.id, 'Sotib olish uchun yana bir marta bosing', () => {
        if (!s.buy(b, credit)) return;
        g.owner(b);
        say(`${b.name} endi sizniki`, 2600);
      });
    add('Kreditga olish', short(d) + ' so‘m', poor(d), buy(true));
    add('To‘liq sotib olish', short(p) + ' so‘m', poor(p), buy(false));
  }
  return A;
}

// Egalik haqidagi qatorlar
export function facts(b, s) {
  const q = s.biz[b.id];
  if (!q)
    return b.ownership.forSale && !b.ownership.owner ? [['Kunlik tushum', short(s.gross(b)) + ' so‘m']] : [];
  return [
    ['Daraja', `${q.level} / ${BIZ.maxLevel}`],
    ['Kunlik tushum', short(s.gross(b)) + ' so‘m'],
    ['Kassa', som(Math.floor(q.till))],
    ['Ombor', pct(q.stock)],
    ...(q.debt
      ? [
          ['Kredit qoldig‘i', short(q.debt) + ' so‘m'],
          ['Kunlik to‘lov', short(b.ownership.price * BIZ.daily) + ' so‘m'],
        ]
      : []),
  ];
}
