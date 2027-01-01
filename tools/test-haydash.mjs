// Haydovchi paneli tekshiruvi (brauzersiz): burilish chiroqlari, faralar va tezlik cheklovi
import { readFileSync } from 'node:fs';
import { CityMap } from '../src/map.js';
import { Lamps, Limits } from '../src/haydash.js';
import { places, search, minutes, TABS, MAPKIND } from '../src/joylar.js';
import { Nav } from '../src/game/nav.js';
let bad = 0;
const ok = (n, c, i = '') => {
  console.log(c ? 'OK  ' : 'XATO', n, i);
  if (!c) bad++;
};
const json = (f) => JSON.parse(readFileSync(new URL('../public/' + f, import.meta.url))),
  rp = json('rp.json'),
  d = json('andijon.json'),
  map = new CityMap(d, rp, json('models/b/manifest.json')),
  DT = 1 / 60;

// ---------- burilish chiroqlari ----------
{
  const L = new Lamps(),
    v = { h: 3.1, steer: 0 };
  L.signal(1);
  let on = 0,
    ticks = 0;
  for (let i = 0; i < 300; i++) {
    ticks += !!L.step(DT, v);
    on += L.left;
    if (L.right) ok('o‘ng tomon yonmaydi', false);
  }
  ok('chap chiroq o‘chib-yonadi', on > 120 && on < 200 && ticks > 10, `${on}/300 kadr, ${ticks} chiqillash`);
  // chapga burilish: h oshadi va pi dan o'tib ketadi
  for (let i = 0; i < 90; i++) {
    v.h += 1.4 / 90;
    if (v.h > Math.PI) v.h -= Math.PI * 2;
    v.steer = 0.3;
    L.step(DT, v);
  }
  ok('burilish paytida yoniq', L.turn === 1);
  v.steer = 0;
  L.step(DT, v);
  ok('burilgach o‘zi o‘chadi', L.turn === 0);
  L.signal(-1);
  for (let i = 0; i < 60; i++) {
    v.h += 1 / 60;
    L.step(DT, v);
  }
  ok('teskari burilishda o‘chmaydi', L.turn === -1);
  L.signal(-1);
  ok('qayta bosilsa o‘chadi', !L.active);
  L.warn();
  L.step(DT, v);
  ok('avariyka ikkala tomonni yoqadi', L.left && L.right);
}
// ---------- faralar ----------
{
  const L = new Lamps();
  ok('kechasi yaqin chiroq o‘zi yonadi', L.low(true) && !L.low(false));
  L.toggleHigh();
  ok('uzoq chiroq yaqinini ham yoqadi', L.high && L.low(false));
  L.toggleLow(false);
  ok('yaqini o‘chsa uzog‘i ham o‘chadi', !L.high && !L.low(true));
  L.auto();
  ok('vaqt almashsa yana o‘zi boshqaradi', L.low(true));
}
// ---------- tezlik ----------
{
  const Q = new Limits(map, rp.signs),
    seen = {};
  for (const r of d.roads) {
    if (r.p.length < 4 || r.c > 4) continue;
    const x = (r.p[0] + r.p[2]) / 2,
      z = (r.p[1] + r.p[3]) / 2,
      b = Q.base(x, z);
    if (b) (seen[r.c] ||= new Set()).add(b[0]);
  }
  ok('katta ko‘chada 70', seen[0].has(70) && seen[0].size === 1, [...seen[0]].join());
  ok('mahallada 50, hovlida 30', seen[3].has(50) && seen[4].has(30));
  ok('50 belgilari topildi', Q.S.length > 30, Q.S.length);
  // har bir belgi yonidan haydovchi yo'nalishida va teskari o'tib ko'ramiz
  let hit = 0,
    back = 0,
    end = 0;
  for (const e of Q.S)
    for (const k of [1, -1]) {
      const q = new Limits(map, rp.signs),
        ux = -e.s * k,
        uz = -e.c * k,
        v = { h: Math.atan2(ux, uz), fwd: 12, y: 0, x: 0, z: 0 },
        near = map.nearestRoad(e.x, e.z, 20, 1),
        go = (a) => {
          v.x = (near?.x ?? e.x) + ux * a;
          v.z = (near?.z ?? e.z) + uz * a;
          return q.step(DT, v);
        };
      go(-20);
      if (q.kmh !== 70) continue;
      let m = 99;
      for (let a = -20; a < 8; a += 0.2) m = go(a);
      if (k > 0) {
        hit += m === 50;
        q.left = 0.05;
        end += go(9) === 70;
      } else back += m === 50;
    }
  ok('belgidan o‘tganda 50 bo‘ladi', hit > Q.S.length * 0.8, `${hit}/${Q.S.length}`);
  ok('zona tugagach yana 70', end > hit * 0.8, `${end}/${hit}`);
  ok('orqasidan qaragan belgi ta’sir qilmaydi', back < 4, back);
}
// ---------- xarita ro'yxati va qidiruv ----------
const nav = new Nav(map),
  me = { x: -88, z: -760 };
{
  for (const b of rp.businesses) b.ownership ??= { owner: null };
  const L = places(rp, d),
    [x0, z0, x1, z1] = d.bounds,
    find = (q) => search(L, q, 'joy', '', me);
  for (const [k, n] of TABS) ok(`bo‘limda joy bor: ${n}`, search(L, '', k, '', me).length > 9);
  ok(
    'hamma joy xarita ichida',
    L.every((o) => o.p[0] > x0 && o.p[0] < x1 && o.p[1] > z0 && o.p[1] < z1),
    L.length,
  );
  ok('tutuq belgisiz yozilsa ham topadi', find('osh kochasi')[0]?.n === "O'sh ko'chasi");
  ok('katta harf va bo‘shliq farq qilmaydi', find('  NAVOIY ')[0]?.n.includes('Navoiy'));
  ok('turi bo‘yicha topadi', find('dorixona').length > 3);
  ok('yo‘q narsa topilmaydi', !find('qwerty').length);
  ok('mashhur joy bir marta chiqadi', find('devonaboy').length === 1, find('devonaboy').length);
  for (const n of [
    'viloyati hokimligi',
    'drama teatri',
    'viloyat kutubxonasi',
    'o‘lkashunoslik muzeyi',
    'davlat universiteti',
    'dehqon bozori',
    'chinor',
    'bilol',
    'uyg‘ur jome',
  ])
    ok('eski shahar binosi topiladi: ' + n, find(n).length > 0, find(n)[0]?.n);
  ok(
    'nomlar lotincha',
    L.every((o) => !/[\u0370-\u04ff]/.test(o.n)),
    L.filter((o) => /[\u0370-\u04ff]/.test(o.n))
      .map((o) => o.n)
      .join(', '),
  );
  ok(
    'bino turi tanlanadi',
    search(L, '', 'bino', 'bank', me).every((o) => o.b.type === 'bank'),
  );
  ok(
    'tanlovlar bo‘sh emas',
    MAPKIND.slice(1, 8).every(([k]) => search(L, '', 'bino', k, me).length > 0),
  );
  const none = L.filter((o) => !nav.route(me.x, me.z, ...o.p, { h: 0 }));
  // xarita chetidagi ikki joyning ko'chasi tarmoqqa faqat o'yin tashqarisida ulangan
  ok('joylarga yo‘l bor', none.length <= 2, `yo‘lsiz: ${none.map((o) => o.n).join(', ')}`);
  ok('vaqt piyodada ko‘proq', minutes(2000, true) > minutes(2000, false));
}
console.log(bad ? `\n${bad} ta xato` : '\nHammasi joyida');
process.exit(bad ? 1 : 0);
