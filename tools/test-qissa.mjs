// Qissa: qahramonlar joyi, har bobni boshidan oxirigacha o'ynash, vaqt yetarlimi, yiqilish va takroriy ishlar
import { readFileSync } from 'node:fs';
import { CityMap } from '../src/map.js';
import { Nav } from '../src/game/nav.js';
import { GameState } from '../src/game/state.js';
import { Jobs } from '../src/game/jobs.js';
import { RASTA, placeStalls } from '../src/rasta.js';
import { Qissa } from '../src/game/qissa.js';
import { BOB, GAP, ISH, KIM, YUK } from '../src/game/qissa-matn.js';
let bad = 0,
  seed = 7;
const ok = (n, c, i = '') => {
    console.log(c ? 'OK  ' : 'XATO', n, i);
    if (!c) bad++;
  },
  rng = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646,
  J = (f) => JSON.parse(readFileSync(new URL('../public/' + f, import.meta.url))),
  rp = J('rp.json'),
  d = J('andijon.json'),
  map = new CityMap(d, rp, J('models/b/manifest.json')),
  nav = new Nav(map),
  byId = new Map(rp.businesses.map((b) => [b.id, b]));
for (const o of placeStalls(map, rp, d)) map.addBox(o.x, o.z, o.h, RASTA[o.k].w, RASTA[o.k].d, RASTA[o.k].y1);
const yangi = (i = 0) => {
  const state = new GameState({ qissa: i }, byId),
    v = { x: 0, z: 0, h: 0 },
    q = new Qissa({
      map,
      nav,
      state,
      byId,
      rng,
      gulzor: rp.gulzor,
      parked: () => ({ x: v.x, z: v.z - 2.8, cx: v.x, cz: v.z }),
    });
  return { state, q, v };
};

// ---------- matn ----------
{
  const s = [...BOB.flatMap((b) => [b.L, ...b.Q.map((q) => q.L)]), ...Object.values(ISH).map((w) => w.L)]
    .filter(Boolean)
    .flat();
  ok(
    'suhbatlarda notanish odam yo‘q',
    s.every(([k, t]) => (k === 'siz' || KIM[k]) && t.length > 5),
    s.length + ' ta gap',
  );
  ok(
    'gap oynaga sig‘adi',
    s.every(([, t]) => t.length < 150),
    Math.max(...s.map(([, t]) => t.length)),
  );
  ok('o‘zbekcha tutuq belgisi', !/[a-z]'[a-z]/i.test(JSON.stringify([BOB, KIM, GAP, ISH, YUK])));
  ok(
    'hamma bobda haq va qahramon bor',
    BOB.every((b) => b.pay > 0 && KIM[b.kim]),
  );
  ok(
    'har qahramonning ishi bor',
    Object.keys(KIM).every((k) => GAP[k].length === 3 && BOB.some((b) => b.kim === k)),
  );
}
// ---------- joylar ----------
{
  const { q } = yangi();
  for (const k of Object.values(q.kim)) {
    const r = nav.route(-470, -534, k.at.x, k.at.z, { walk: true }),
      e = byId.get(k.joy.b).interaction.p;
    ok(
      `${k.n}: ochiq joyda, yetib borsa bo‘ladi`,
      q.bosh(k.at.x, k.at.z, 0.75) && !!r,
      `eshikdan ${Math.hypot(k.at.x - e[0], k.at.z - e[1]).toFixed(0)} m`,
    );
  }
}
// ---------- har bobni o'ynash ----------
// o'yinchi: yo'l bo'ylab o'rtacha tez soniyasiga tez metr
function oyna(g, { tez = 9.5, m } = {}) {
  const { q, v } = g,
    p = { x: 0, z: 0 },
    ev = [];
  let vaqt = 0,
    eng = 1;
  const add = (L) => (ev.push(...(L || [])), L),
    use = () => {
      if (!q.tip(p)) return false;
      add(q.use(p));
      while (q.gap) add(q.use(p));
      return true;
    },
    yur = (x, z, act, sp) => {
      const r = nav.route(act === 'drive' ? v.x : p.x, act === 'drive' ? v.z : p.z, x, z, {
          walk: act === 'walk',
        }),
        a = act === 'drive' ? v : p,
        len = Math.max(r?.len || 0, Math.hypot(a.x - x, a.z - z)),
        n = Math.max(1, Math.ceil(len / sp)),
        o = [a.x, a.z],
        s = q.cur;
      for (let i = 1; i <= n && q.cur === s; i++) {
        vaqt++;
        a.x = o[0] + ((x - o[0]) * i) / n;
        a.z = o[1] + ((z - o[1]) * i) / n;
        if (act === 'drive') Object.assign(p, { x: v.x, z: v.z });
        const e = s?.q;
        add(q.step(1, { act, x: a.x, z: a.z, speed: act === 'drive' && i < n ? sp : 0 }));
        if (e?.jami) eng = Math.min(eng, e.left / e.jami);
      }
    };
  if (m) add(q.boshla(m, p));
  else {
    const k = q.kim[q.bob.kim].at;
    Object.assign(v, { x: k.x + 12, z: k.z });
    Object.assign(p, { x: k.x + 1, z: k.z });
    if (!use()) return { ev, why: 'gaplashib bo‘lmadi' };
  }
  for (let n = 0; q.cur && n < 60; n++) {
    const s = q.cur.q;
    if (s.t === 'tez') {
      if (s.on) Object.assign(v, q.joy({ b: 'shifoxona-26', t: 'yol' }));
      else Object.assign(p, q.kim.dilnoza.at);
      add(q.almashdi(s.on, v));
    } else if (s.t === 'tamom') add(q.keyingi(p));
    else {
      const t = q.target;
      if (!t) return { ev, why: s.t + ': nuqta yo‘q' };
      if (['gap', 'yuk', 'top'].includes(s.t)) {
        const o = s.t === 'top' ? s : t;
        yur(o.x, o.z, 'walk', 2.4);
        if (!use()) return { ev, why: s.t + ': E ishlamadi' };
      } else yur(t.x, t.z, 'drive', tez);
    }
  }
  return { ev, vaqt, eng, why: ev.find((e) => e.t === 'yiqildi')?.why };
}
{
  const g = yangi();
  for (const [i, b] of BOB.entries()) {
    const pul = g.state.money,
      r = oyna(g);
    ok(
      `${i + 1}-bob. ${b.n}`,
      g.state.qissa === i + 1 && g.state.money - pul === b.pay && r.ev.some((e) => e.t === 'bobtamom'),
      r.why ||
        `${Math.round(r.vaqt / 60)} daqiqa, eng qisqa qadamda vaqtning ${Math.round(r.eng * 100)}% i ortdi`,
    );
    if (g.state.qissa !== i + 1) break;
  }
  ok('qissa tugadi', g.q.tugadi && !g.q.kutyapti && !g.q.cur);
  const s = new GameState(JSON.parse(JSON.stringify(g.state)), byId);
  ok('saqlovda qoladi', s.qissa === BOB.length);
  // juda sekin yurgan ulgurmaydi: vaqt bekorga qo'yilmagan
  const sekin = ['sinov', 'navbat', 'poyga', 'gul'].filter((id) => {
    const i = BOB.findIndex((b) => b.id === id);
    return oyna(yangi(i), { tez: 4.5 }).why === 'Vaqt tugadi';
  });
  ok('sekin yurgan kechikadi', sekin.length === 4, sekin.join(' '));
}
// ---------- uzuk ko'rinadigan joyda ----------
{
  const { q } = yangi(BOB.findIndex((b) => b.id === 'uzuk')),
    G = rp.gulzor;
  q.boshla(q.bob, q.kim.temur.at);
  const u = q.cur.q;
  let d = 99;
  for (let i = 0; i < G.length; i += 6) {
    const a = u.x - G[i],
      b = u.z - G[i + 1],
      c = Math.cos(G[i + 2]),
      s = Math.sin(G[i + 2]);
    d = Math.min(d, Math.max(Math.abs(a * c - b * s) - G[i + 3] / 2, Math.abs(a * s + b * c) - G[i + 4] / 2));
  }
  ok('uzuk gulzor ichida emas', d > 0.5, d.toFixed(1) + ' m');
  const s = new GameState({}, byId);
  s.hp = 0;
  ok(
    'jon tugasa to‘q odam ham hushidan ketadi',
    s.tick(0.03).some((e) => e.t === 'dead'),
  );
}
// ---------- to'yda hamma bor ----------
{
  const g = yangi(BOB.length - 1),
    { q } = g;
  q.boshla(q.bob, { x: 0, z: 0 });
  q.keyingi({ x: 0, z: 0 });
  const A = Object.values(q.kim).map((k) => k.at);
  let min = 99;
  A.forEach((a, i) => A.slice(i + 1).forEach((b) => (min = Math.min(min, Math.hypot(a.x - b.x, a.z - b.z)))));
  const e = byId.get('restoran-5').interaction.p;
  ok(
    'to‘yda olti qahramon ham eshik oldida, ustma-ust emas',
    min > 1.5 && A.every((a) => Math.hypot(a.x - e[0], a.z - e[1]) < 40),
    min.toFixed(1) + ' m',
  );
}
// ---------- yiqilish va chegaralar ----------
{
  const i = BOB.findIndex((b) => b.id === 'tort'),
    { q, state, v } = yangi(i);
  const at = q.kim.xolida.at;
  Object.assign(v, { x: at.x + 10, z: at.z });
  q.boshla(q.bob, at);
  const o = q.target;
  q.use(o);
  ok('qo‘lda yuk bilan gaplashilmaydi', q.qol === 'quti' && !/gaplash/.test(q.tip(at) || ''));
  ok(
    'yuk bilan ko‘chib o‘tib bo‘lmaydi',
    (q.step(0.1, { act: 'walk', ...o, speed: 0 }), true) &&
      q.step(0.1, { act: 'walk', x: o.x + 300, z: o.z, speed: 0 })[0]?.t === 'yiqildi',
  );
  q.boshla(q.bob, at);
  q.use(q.target);
  q.use(q.target);
  ok('tort mashinada', q.cur.q.t === 'bor' && q.mashinada);
  q.zarba(2);
  const but = q.cur.but;
  q.zarba(8);
  ok(
    'tort zarbadan buziladi, bob boshidan boshlanadi',
    but < 100 && but > 50 && !q.cur && state.qissa === i && q.kutyapti === 'xolida',
  );
}
{
  const { q, state } = yangi(1),
    j = new Jobs({ businesses: rp.businesses, nav, state, rng });
  j.band = () => !!q.cur;
  q.boshla(q.bob, q.kim.xolida.at);
  ok('bob paytida boshqa ish olinmaydi', /topshirig/.test(j.blocked()) && /topshirig/.test(j.taxiBlocked()));
  q.yiqil('x');
  ok('keyin yana olinadi', !j.blocked());
  q.toxtat = () => 'band';
  q.use({ ...q.kim.xolida.at });
  ok('buyurtma paytida bob boshlanmaydi', q.gap.L[0][1] === 'band' && !q.gap.fn);
  ok(
    'uzoqlashsa suhbat yopiladi',
    q.step(0.1, { act: 'walk', x: 0, z: 0, speed: 0 })[0].t === 'gaptamom' && !q.gap && !q.cur,
  );
}
// ---------- takroriy ishlar ----------
for (const k of Object.keys(ISH)) {
  ok(`${ISH[k].n}: bobi tugamaguncha yo‘q`, !yangi(0).q.ishi(k) && !!yangi(BOB.length).q.ishi(k));
  let n = 0,
    pay = [];
  const why = new Set();
  for (let i = 0; i < 8; i++) {
    const g = yangi(BOB.length),
      m = g.q.takror(k);
    if (!m) {
      why.add('joy topilmadi');
      continue;
    }
    const at = g.q.kim[k].at;
    Object.assign(g.v, { x: at.x + 8, z: at.z });
    const r = oyna(g, { m });
    if (r.ev.some((e) => e.t === 'bobtamom') && g.state.qissa === BOB.length) n++;
    else why.add(r.why);
    pay.push(m.pay);
  }
  ok(
    `${ISH[k].n}: 8 tadan ${n} tasi bajarildi`,
    n >= 7,
    `${Math.min(...pay) / 1000}–${Math.max(...pay) / 1000} ming ${[...why].join(', ')}`,
  );
}
console.log(bad ? `${bad} ta xato` : 'Hammasi joyida');
process.exit(bad ? 1 : 0);
