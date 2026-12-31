// Ilgari xizmati yo'q bizneslar: pochta, elektronika, go'zallik, gullar, zargarlik, madaniyat, kassa, idora, vokzal.
import { GEAR, GEMS, VISIT, NEAT, DOC, ITEMS, BAG_MAX, LAW, som } from './config.js';

const STATION = ['vokzal', 'avtovokzal'];
export const isStation = (b) => STATION.includes(b.type);

// add(nomi, narx yozuvi, nega bo'lmasligi, bajarish)
export function services(b, g, add) {
  const { state: s, jobs, say } = g,
    poor = (n) => (n > s.money ? 'Pul yetmaydi' : ''),
    lombard = /lombard/i.test(b.name);

  if (b.type === 'pochta')
    add('Posilka yetkazish', 'ish', jobs.cur ? 'Sizda buyurtma bor' : jobs.blocked(), () =>
      g.begin(jobs.post(b)),
    );
  if (isStation(b))
    add(
      'Yo‘lovchi olish',
      'haqi yuqori',
      jobs.cur
        ? 'Sizda buyurtma bor'
        : jobs.taxiBlocked()
          ? jobs.blocked() || 'Bu mashina taksiga olinmaydi'
          : g.carNear(b)
            ? ''
            : 'Mashinani yaqinroq qo‘ying',
      () => g.begin(jobs.station(b)),
    );

  if (b.type === 'elektronika')
    for (const k in GEAR) {
      const q = GEAR[k];
      add(`${q.n}\n${q.d}`, som(q.p), s.gear[k] ? 'sizda bor' : poor(q.p), () => {
        if (s.buyGear(k)) say(`${q.n} olindi`, 1600);
      });
    }

  if (b.type === 'gozallik') {
    for (const [k, q] of Object.entries(NEAT.cuts))
      add(q.n, som(q.p), poor(q.p), () => {
        s.pay(q.p);
        s.groom(k);
        g.dress();
        say('Yarashdi. Yo‘lovchilar choychaqani ko‘proq beradi', 2200);
      });
  }
  if (/tozalash/i.test(b.name) && b.type === 'xizmat')
    add('Kiyimni tozalash', som(NEAT.clean), poor(NEAT.clean), () => {
      s.pay(NEAT.clean);
      s.groom();
      say('Kiyimingiz top-toza', 1500);
    });
  if (b.type === 'gullar')
    add(
      `${ITEMS.gul.n}\ntaksi yo‘lovchisiga sovg‘a`,
      som(ITEMS.gul.p),
      s.bagN >= BAG_MAX ? 'Sumka to‘la' : poor(ITEMS.gul.p),
      () => {
        s.take('gul');
        say('Guldasta sumkada. Keyingi yo‘lovchiga beriladi', 2200);
      },
    );

  if (b.type === 'zargarlik')
    for (const k in GEMS) {
      const p = s.gemPrice(k);
      add(`${GEMS[k].n} olish`, som(p), poor(p), () => {
        if (s.buyGem(k)) say(`${GEMS[k].n} olindi. Narxi oshganda soting`, 2000);
      });
    }
  if (b.type === 'zargarlik' || lombard)
    for (const k in s.gems) {
      const p = s.gemSell(k, lombard);
      add(`${GEMS[k].n} sotish (${s.gems[k]} ta)`, '+' + som(p), '', () => {
        if (s.sellGem(k, lombard)) say('+' + som(p), 1600);
      });
    }

  const v = VISIT[b.type];
  if (v)
    add(
      v.n,
      v.p ? som(v.p) : 'bepul',
      s.seen[b.id] === s.today ? 'Bugun kirgansiz' : poor(v.p),
      () => s.visit(b.id, v) && say(`${v.t}\nTajriba +${v.xp}`, 2000),
    );

  if (b.type === 'kassa') {
    const n = s.fineCost(LAW.discount),
      d = s.dues();
    add(
      'Jarimalarni to‘lash (10% arzon)',
      som(n),
      n ? poor(n) : 'jarima yo‘q',
      () => s.payFines(LAW.discount) && say('Jarimalar to‘landi', 1500),
    );
    add(
      'Kreditlarning kunlik to‘lovi',
      som(d),
      d ? poor(d) : 'kredit yo‘q',
      () => s.payDues() && say('Kredit to‘lovi qabul qilindi', 1600),
    );
  }
  if (b.type === 'idora')
    add(
      `${DOC.n}\nbizneslar tushumi +${Math.round(DOC.gain * 100)}%`,
      som(DOC.p),
      s.doc ? 'sizda bor' : poor(DOC.p),
      () => s.buyDoc() && say('Guvohnoma tayyor', 1600),
    );
  if (b.type === 'xizmat')
    add(
      'Mashinani mayda ta’mirlash',
      som(NEAT.fix),
      s.cond > 79 ? 'Mashina soz' : g.carNear(b) ? poor(NEAT.fix) : 'Mashinani yaqinroq qo‘ying',
      () => {
        s.pay(NEAT.fix);
        s.apply({ cond: 20 });
        say('Mayda nosozliklar tuzatildi', 1500);
      },
    );
  if (b.type === 'zaryadlash')
    for (const k of [10, 1e9]) {
      const c = s.chargeCost(k);
      add(
        k === 10 ? 'Zaryad 10 kVt·soat' : 'To‘liq zaryadlash',
        som(c),
        !s.plug
          ? 'Bu mashina tokda yurmaydi'
          : !c
            ? 'Batareya to‘la'
            : g.carNear(b)
              ? poor(c)
              : 'Mashinani yaqinroq qo‘ying',
        () => s.charge(k) && say('Mashina zaryadlandi', 1400),
      );
    }
}
