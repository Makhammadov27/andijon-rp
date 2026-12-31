// Uy: kvartira ijarasi yoki xaridi, bepul uyqu, narsalar javoni va garaj.
import { HOME, ITEMS, som, short } from './config.js';

const bagN = (o) => Object.values(o).reduce((a, b) => a + b, 0);

export function homeActions(b, g, add) {
  if (b.type !== 'turar-joy') return;
  const { state: s, say } = g,
    H = s.home,
    poor = (n) => (n > s.money ? 'Pul yetmaydi' : '');
  if (H.id === b.id) {
    add('Uyda uxlash', 'bepul', '', () => {
      const car = g.carNear(b);
      s.sleepHome(car);
      g.syncTime();
      say(car ? 'Xayrli tong. Mashinangiz garajda tozalandi' : 'Xayrli tong', 2200);
    });
    add('Javon', `${bagN(H.store)} / ${HOME.room}`, '', () => g.store(b));
    add('Kiyim almashtirish', '', '', () => g.wardrobe(b, true));
    add('Garaj', '', '', () => g.open('garage'));
  }
  if (!H.own) {
    if (H.id !== b.id)
      add('Kvartirani ijaraga olish', `kuniga ${short(HOME.rent)}`, poor(HOME.rent), () => {
        if (s.rent(b.id)) say('Uy topildi. Uxlash endi bepul', 2200);
      });
    else
      add('Ijaradan chiqish', '', '', () =>
        g.confirm('leave', 'Chiqish uchun yana bir marta bosing', () => s.leave()),
      );
    add('Kvartira sotib olish', short(HOME.price) + ' so‘m', poor(HOME.price), () =>
      g.confirm('home', 'Sotib olish uchun yana bir marta bosing', () => {
        if (s.buyHome(b.id)) say('Tabriklaymiz, uy endi sizniki', 2600);
      }),
    );
  } else if (H.id === b.id)
    add('Kvartirani sotish', short(HOME.price * HOME.sell) + ' so‘m', '', () =>
      g.confirm('homesell', 'Sotish uchun yana bir marta bosing', () => {
        const n = s.sellHome();
        if (n) say(som(n) + ' kartaga tushdi', 2000);
      }),
    );
}

// javon: sumkadan qo'yish va qaytarib olish
export function storePage(g) {
  const s = g.state,
    H = s.home,
    B = Object.keys(s.bag),
    S = Object.keys(H.store);
  return {
    title: 'Javon',
    rows: [
      ['Javonda', `${bagN(H.store)} / ${HOME.room}`],
      ['Sumkada', String(s.bagN)],
    ],
    items: [
      ...S.map((k) => ({
        n: `${ITEMS[k].n} olish`,
        p: H.store[k] + ' ta',
        no: s.canTake ? '' : 'sumka to‘la',
        run: () => s.move(k, false),
      })),
      ...B.map((k) => ({
        n: `${ITEMS[k].n} qo‘yish`,
        p: s.bag[k] + ' ta',
        no: bagN(H.store) < HOME.room ? '' : 'javon to‘la',
        run: () => s.move(k, true),
      })),
    ],
  };
}
