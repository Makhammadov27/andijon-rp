// Haydovchi paneli tekshiruvi (brauzersiz): burilish chiroqlari, faralar va tezlik cheklovi
import { readFileSync } from 'node:fs';
import { CityMap } from '../src/map.js';
import { Lamps, Limits } from '../src/haydash.js';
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
console.log(bad ? `\n${bad} ta xato` : '\nHammasi joyida');
process.exit(bad ? 1 : 0);
