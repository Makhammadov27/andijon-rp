// Yoqilg'i va zaryadlash shoxobchalari: joylari, quyish hisobi, do'kon xonasi, xizmatlar va yoqilgi.glb (brauzersiz)
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { CARS } from '../src/cars.js';
import { CityMap } from '../src/map.js';
import { Room, roomKind } from '../src/interior.js';
import { pushOut } from '../src/rp.js';
import { actions } from '../src/game/actions.js';
import { CAR, GARAGE, TOK } from '../src/game/config.js';
import { GameState } from '../src/game/state.js';
import { IDORA_JIHOZ } from '../src/idora.js';
import { JIHOZ } from '../src/tibbiyot.js';
import * as M from '../src/shoxobcha.js';
let bad = 0;
const ok = (n, c, i = '') => {
  console.log(c ? 'OK  ' : 'XATO', n, i);
  if (!c) bad++;
};
const J = (f) => JSON.parse(readFileSync(new URL('../public/' + f, import.meta.url))),
  rp = J('rp.json'),
  d = J('andijon.json'),
  map = new CityMap(d, rp, J('models/b/manifest.json')),
  byId = new Map(rp.businesses.map((b) => [b.id, b])),
  all = rp.businesses.filter((b) => M.shoxKind(b)),
  azs = all.filter((b) => M.shoxKind(b) === 'azs'),
  tok = all.filter((b) => M.shoxKind(b) === 'tok');
ok('shoxobchalar', azs.length === 6 && tok.length === 3 && all.every((b) => roomKind(b) === M.shoxKind(b)));

// ---------- joylar ----------
const bosh = (x, z, r) => !map.inside(x, z) && !pushOut(map, { x, z, y: 0 }, r, 1.4);
for (const b of all) {
  const U = M.ustunlar(b),
    T = M.toxtash(b),
    h = b.entrance.h;
  ok(
    `${b.id}: ustunlar bor, to‘xtash joyi bo‘sh`,
    U.length === (M.shoxKind(b) === 'azs' ? 4 : 2) && T.every((p) => bosh(...p, 0.9)),
    U.length,
  );
  // yo'ldan to'xtash joyigacha mashina o'tadi
  const was = new Set(),
    Q = [[...b.interaction.p]],
    yetdi = new Set();
  let yol = false;
  while (Q.length && was.size < 160000) {
    const [x, z] = Q.shift();
    T.forEach((p, i) => Math.hypot(p[0] - x, p[1] - z) < 1 && yetdi.add(i));
    yol ||= Math.hypot(b.access.x - x, b.access.z - z) < 2.5;
    for (const [i, k] of [
      [0.5, 0],
      [-0.5, 0],
      [0, 0.5],
      [0, -0.5],
    ]) {
      const n = [x + i, z + k],
        key = n.map((v) => v.toFixed(1)).join();
      if (was.has(key) || Math.hypot(n[0] - b.access.x, n[1] - b.access.z) > 100) continue;
      if (!bosh(...n, 1)) continue;
      was.add(key);
      Q.push(n);
    }
  }
  ok(`${b.id}: yo‘l, kolonka va do‘kon eshigi bir-biriga ulangan`, yetdi.size === T.length && yol);
  // mashina to'g'ri qo'yilsa, ustun yetadi va xodim mashinaga boradi
  const spec = CARS.cobalt;
  T.forEach((p, i) => {
    const v = {
        x: p[0],
        z: p[1],
        h: M.shoxKind(b) === 'azs' ? h + Math.PI / 2 : b.parking[i].h,
        spec,
      },
      u = M.eshik(v, U),
      yaxshi = u && M.oraliq(v, u) < M.YETADI,
      k = u && M.bak(v, u),
      Y = u && M.yol(u, v),
      // kuzov ichiga kirmaydi
      ichida = ([x, z]) => {
        const a = x - v.x,
          c = z - v.z,
          f = a * Math.sin(v.h) + c * Math.cos(v.h),
          e = a * Math.cos(v.h) - c * Math.sin(v.h);
        return Math.abs(e) < spec.W / 2 && f < spec.front && f > -spec.rear;
      };
    let toza = !!Y;
    for (let j = 1; toza && j < Y.length; j++)
      for (let t = 0; t <= 1; t += 0.05) {
        const q = [0, 1].map((o) => Y[j - 1][o] + (Y[j][o] - Y[j - 1][o]) * t);
        if (ichida(q) || map.inside(...q)) toza = false;
        if (M.shoxKind(b) === 'azs' && pushOut(map, { x: q[0], z: q[1], y: 0 }, 0.1, 1.5)) toza = false;
      }
    ok(
      `${b.id}: ${i + 1}-joyda shlang yetadi, xodim yo‘li ochiq`,
      yaxshi && toza && Math.abs(M.oraliq(v, k)) < 0.01,
      u ? M.oraliq(v, u).toFixed(1) : '',
    );
  });
  ok(
    `${b.id}: ustun oldida begona mashina turmaydi`,
    !T.some((p) => {
      for (let i = 0; i < d.parked.length; i += 4)
        if (Math.hypot(d.parked[i] - p[0], d.parked[i + 1] - p[1]) < 2.2) return true;
      return false;
    }),
  );
}
// tumshug'i bilan tiralib turgan mashina ham: yo'l kuzovni aylanib o'tadi
{
  const b = azs[1],
    [x, z] = M.toxtash(b)[0],
    u = M.ustunlar(b)[0],
    spec = CARS.cobalt,
    h = b.entrance.h + Math.PI,
    v = { x: x - Math.sin(h) * 1.9, z: z - Math.cos(h) * 1.9, h, spec },
    Y = M.yol(u, v);
  let eng = 99;
  for (let j = 1; j < Y.length; j++)
    for (let t = 0; t <= 1; t += 0.05) {
      const q = {
        x: Y[j - 1][0] + (Y[j][0] - Y[j - 1][0]) * t,
        z: Y[j - 1][1] + (Y[j][1] - Y[j - 1][1]) * t,
      };
      eng = Math.min(eng, M.oraliq(v, q));
    }
  ok(
    'ustunga tik turgan mashina: xodim kuzovni aylanib o‘tadi',
    eng > 0.1 && M.eshik(v, [u]) === u,
    eng.toFixed(2),
  );
}
ok('uzoqdagi ustun topilmaydi', !M.eshik({ x: 0, z: 0, h: 0, spec: CARS.cobalt }, all.flatMap(M.ustunlar)));

// ---------- quyish ----------
const yangi = (car, o = {}) => {
    const s = new GameState({ cash: 5e6 }, byId);
    s.addCar(car, { free: 1 });
    s.car = car;
    Object.assign(s, o);
    return s;
  },
  U0 = M.ustunlar(azs[0])[0],
  U1 = M.ustunlar(tok[0])[0],
  yur = (q, n = 4000, f = () => true) => {
    const e = [];
    for (let i = 0; i < n && q.faza !== 'tamom'; i++) {
      const r = q.step(1 / 30, f(i));
      if (r) e.push(r);
    }
    return e.join();
  };
{
  const s = yangi('cobalt', { fuel: 7 }),
    q = new M.Quyish(s, U0, 10),
    m = s.money;
  ok('10 litr: ulanadi, quyadi, uziladi', yur(q) === 'ulandi,boldi,tugadi' && Math.abs(s.fuel - 17) < 1e-6);
  ok('10 litr puli', m - s.money === 10 * CAR.fuelPrice && q.summa === 10 * CAR.fuelPrice, m - s.money);
}
const sekin = [];
for (const id of Object.keys(GARAGE)) {
  const s = yangi(id);
  s.fuel = 3.3;
  const m = s.money + 4e7;
  s.card += 4e7;
  const q = new M.Quyish(s, s.electric ? U1 : U0),
    t = (() => {
      let n = 0;
      while (q.faza !== 'tamom' && n++ < 3000) q.step(1 / 30);
      return n / 30;
    })();
  if (s.fuel !== s.tank || t > 17 || Math.abs(m - s.money - (s.tank - 3.3) * q.narx) > 100)
    sekin.push([id, s.fuel, s.tank, t, m - s.money]);
}
ok('hamma mashinaning baki 17 soniyadan tez to‘ladi', !sekin.length, sekin.join(' '));
{
  const s = yangi('cobalt', { fuel: 5 }),
    q = new M.Quyish(s, U0),
    m = s.money;
  for (let i = 0; i < 150; i++) q.step(1 / 30);
  q.toxtat();
  const e = yur(q);
  ok(
    'o‘rtada to‘xtatsa, quyilganiga to‘laydi',
    e === 'boldi,tugadi' &&
      s.fuel > 6 &&
      s.fuel < s.tank &&
      Math.abs(m - s.money - (s.fuel - 5) * CAR.fuelPrice) <= 100,
    [s.fuel.toFixed(2), m - s.money],
  );
}
{
  const s = yangi('cobalt', { fuel: 5 }),
    q = new M.Quyish(s, U0),
    m = s.money;
  ok(
    'mashina siljib ketsa to‘xtaydi',
    yur(q, 4000, (i) => i < 50) === 'boldi,tugadi' && s.money === m && s.fuel === 5,
  );
}
{
  const s = yangi('cobalt', { fuel: 5, cash: 30_000, card: 0 });
  yur(new M.Quyish(s, U0));
  ok('pul tugasa to‘xtaydi, qarzga kirmaydi', s.money >= 0 && s.money < CAR.fuelPrice && s.fuel <= 7.51, [
    s.money,
    s.fuel,
  ]);
}
{
  const s = yangi('chazor');
  s.cars.chazor.bat = 2;
  const m = s.money,
    f = s.fuel,
    q = new M.Quyish(s, U1);
  yur(q);
  ok(
    'gibridda batareya zaryadlanadi, benzin o‘zgarmaydi',
    Math.abs(s.bat - s.batMax) < 1e-6 &&
      s.fuel === f &&
      Math.abs(m - s.money - (s.batMax - 2) * TOK.price) <= 100,
    [s.bat, m - s.money],
  );
}
{
  const s = yangi('cobalt', { fuel: 5 }),
    q = new M.Quyish(s, U0);
  let k0 = 0,
    sakrash = 0;
  for (let i = 0; i < 4000 && q.faza !== 'tamom'; i++) {
    if (i === 40) q.toxtat();
    q.step(1 / 30);
    sakrash = Math.max(sakrash, Math.abs(q.k - k0));
    k0 = q.k;
  }
  ok('xodim sakramay qaytadi', sakrash < 0.03 && q.k === 0, sakrash.toFixed(3));
}

// ---------- modellar ----------
const geo = {},
  oqi = (f) => {
    const url = new URL(`../public/models/${f}.glb`, import.meta.url);
    if (!existsSync(url)) return null;
    const d = readFileSync(url),
      j = JSON.parse(d.subarray(20, 20 + d.readUInt32LE(12)).toString());
    return j.nodes.map((q) => {
      const p = j.meshes[q.mesh].primitives[0],
        a = j.accessors[p.attributes.POSITION],
        e = [0, 1, 2].map((i) => a.max[i] - a.min[i]),
        g = new THREE.BoxGeometry(...e).translate(...[0, 1, 2].map((i) => (a.max[i] + a.min[i]) / 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(72).fill(1), 3));
      g.userData.n = q.name;
      geo[q.name] = g;
      return {
        n: q.name,
        e,
        y: a.min[1],
        tri: (p.indices === undefined ? a.count : j.accessors[p.indices].count) / 3,
        toza: !q.translation && !q.rotation && !q.scale && p.attributes.COLOR_0 !== undefined,
      };
    });
  };
oqi('xona');
const G = oqi('yoqilgi');
const HAMMA = { ...M.SHOX_JIHOZ, ...M.SHOX_KOCHA };
if (G) {
  const yomon = Object.entries(HAMMA).filter(([n, J]) => {
    const q = G.find((m) => m.n === n);
    return (
      !q ||
      q.e.some((v, i) => Math.abs(v - J[i]) > J[i] * 0.04 + 0.005) ||
      q.tri > J[3] ||
      Math.abs(q.y) > 0.02 ||
      !q.toza
    );
  });
  ok('yoqilgi.glb: nomi, o‘lchami va og‘irligi joyida', !yomon.length, yomon.map((q) => q[0]).join(' '));
} else {
  console.log('OK   yoqilgi.glb hali yo‘q, oddiy shakllar ishlatiladi');
  for (const [n, [w, h, d]] of Object.entries(HAMMA)) {
    const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(72).fill(1), 3));
    g.userData.n = n;
    geo[n] = g;
  }
}

// ---------- xonalar ----------
const ctx = new Proxy(
  {},
  {
    get: (o, k) =>
      /Gradient/.test(String(k))
        ? () => ({ addColorStop() {} })
        : k === 'measureText'
          ? () => ({ width: 100 })
          : (o[k] ?? (() => {})),
    set: () => true,
  },
);
globalThis.document = { createElement: () => ({ getContext: () => ctx, width: 0, height: 0 }) };
const part = () => {
    const g = new THREE.BoxGeometry(0.2, 0.4, 0.2);
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(72).fill(1), 3));
    return g;
  },
  folk = {
    yigit: Object.fromEntries(
      ['tana', 'bosh', 'yelka', 'bilak', 'son', 'boldir', 'uzoq'].map((n) => [n, part()]),
    ),
  },
  used = new Set(),
  och = (b, model, o = {}) => {
    const sc = new THREE.Scene();
    return [
      sc,
      new Room(sc, { b, man: [part(), part()], lods: {}, night: 0, xona: model ? geo : {}, folk, ...o }),
    ];
  };
for (const b of all)
  for (const model of [1, 0]) {
    const [sc, r] = och(b, model),
      S = r.S,
      t = b.name + (model ? '' : ' (modelsiz)'),
      free = (x, z) => !pushOut(r, { x: r.x + x, z: r.z + z, y: r.y }, 0.32, 1.75),
      Q = [[0, r.start[1] - r.z]],
      was = new Set(),
      joy = new Set();
    let desk = false,
      door = false;
    while (Q.length) {
      const [x, z] = Q.pop(),
        s = r.spot(r.x + x, r.z + z);
      desk ||= Math.hypot(x, z) < 1 && !s;
      door ||= r.atDoor(r.x + x, r.z + z);
      if (s) joy.add(s.joy);
      for (const [i, k] of [
        [0.2, 0],
        [-0.2, 0],
        [0, 0.2],
        [0, -0.2],
      ]) {
        const n = [x + i, z + k],
          key = n.map((v) => v.toFixed(1)).join();
        if (was.has(key) || Math.abs(n[0]) > S.w || n[1] > S.f || n[1] < -S.b || !free(...n)) continue;
        was.add(key);
        Q.push(n);
      }
    }
    ok(
      `${t}: kassa, eshik va hamma joyga yo‘l bor`,
      free(0, r.start[1] - r.z) && desk && door && joy.size === r.spots.length,
      [desk, door, `${joy.size}/${r.spots.length}`].join(' '),
    );
    ok(
      `${t}: joylar bir-biriga aralashmaydi`,
      r.spots.every((p, i) =>
        r.spots.every((q, j) => i === j || Math.hypot(p.x - q.x, p.z - q.z) > Math.max(p.r, q.r)),
      ),
    );
    if (model) {
      const m4 = new THREE.Matrix4(),
        quti = [],
        out = new Set(),
        ust = [],
        e = 0.03;
      r.group.traverse((m) => {
        const n = m.geometry?.userData.n;
        if (n) used.add(n);
        if (!m.isInstancedMesh) return;
        m.geometry.computeBoundingBox();
        for (let i = 0; i < m.count; i++) {
          m.getMatrixAt(i, m4);
          const q = m.geometry.boundingBox.clone().applyMatrix4(m4);
          if (
            q.min.x < -S.w - e ||
            q.max.x > S.w + e ||
            q.min.z < -S.b - e ||
            q.max.z > S.f + e ||
            q.max.y > S.h
          )
            out.add(n);
          if (!(n || '').endsWith('_nur')) quti.push([n || '?', q.expandByScalar(-0.03)]);
        }
      });
      ok(`${t}: jihozlar devor ichida`, !out.size, [...out].join(' '));
      // stul stol tagiga kiradi, tovar javonda, buyum vitrinada turadi
      quti.forEach(([n, a], i) =>
        quti.slice(i + 1).forEach(([m, c]) => {
          if (a.intersectsBox(c) && !/^stul|javon_|mol_|kassa|peshtaxta|eksponat/.test(n + ' ' + m))
            ust.push(n + '+' + m);
        }),
      );
      ok(`${t}: jihozlar bir-birining ichiga kirmaydi`, !ust.length, [...new Set(ust)].join(' '));
    }
    r.close();
    ok(`${t}: yopilganda sahnadan ketadi`, !sc.children.length);
  }
const idle = Object.keys(M.SHOX_JIHOZ).filter((n) => !used.has(n));
ok('hamma jihoz ishlatiladi', !idle.length, idle.join(' '));
ok(
  'jihoz nomlari boshqa fayllarnikidan farq qiladi',
  Object.keys(HAMMA).every((n) => !JIHOZ[n] && !IDORA_JIHOZ[n]),
);

// ---------- xizmatlar ----------
const oyna = (b, s, o = {}) => {
  const g = {
      state: s,
      gap: [],
      say: (t) => g.gap.push(t),
      jobs: { blocked: () => '', taxiBlocked: () => '', cur: null, station: (q) => ({ src: q }) },
      carNear: () => true,
      syncTime() {},
      kolonka: () => U0,
      quyish: null,
      quy: (u, n) => (g.quyildi = [u, n]),
      rulda: () => true,
      tush: () => (g.tushdi = true),
      ...o,
    },
    top = (r, q = b) => actions(q, g).find((e) => r.test(e.n)),
    bos = (r, q) => {
      const a = top(r, q);
      if (!a || a.no) return false;
      a.run();
      return true;
    };
  return { g, top, bos, kol: { ...b, id: b.id + '-kolonka', bosh: b.id, joy: 'kolonka' } };
};
{
  const s = yangi('cobalt', { fuel: 5, cond: 80 }),
    a = oyna(azs[0], s);
  ok(
    'kolonkada faqat kerakli amallar',
    actions(a.kol, a.g).length === 4,
    actions(a.kol, a.g)
      .map((e) => e.n)
      .join(', '),
  );
  ok('kolonkada benzin', a.bos(/10 l/, a.kol) && a.g.quyildi[1] === 10 && a.g.quyildi[0] === U0);
  ok(
    'dam berish kuniga bir marta',
    a.bos(/dam berish/, a.kol) && s.cond === 83 && !a.bos(/dam berish/, a.kol),
  );
  ok('mashinadan tushish', a.bos(/tushish/, a.kol) && a.g.tushdi);
  ok(
    'do‘konda qahva, hot-dog, suv va ta’mir to‘plami',
    ['Issiq qahva', 'Hot-dog', 'Suv', 'Ta’mir'].every((n) => a.bos(new RegExp(n))),
  );
  ok('motor moyi', a.bos(/moyini/) && s.cond === 91 && !a.bos(/moyini/));
  a.g.kolonka = () => null;
  ok('mashina kolonkada bo‘lmasa aytadi', /kolonkaga/.test(a.top(/10 l/).no));
  a.g.kolonka = () => U0;
  a.g.quyish = { band: true };
  ok('quyilayotganda ikkinchi marta bosilmaydi', /quyilyapti/.test(a.top(/to‘ldirish/).no));
}
{
  const s = yangi('songplus'),
    a = oyna(tok[0], s, { kolonka: () => U1 });
  s.fuel = 10;
  ok('elektromobil zaryadlanadi', a.bos(/To‘liq/, a.kol) && a.g.quyildi[0] === U1);
  ok('elektromobilga benzin quyilmaydi', /tokda/.test(oyna(azs[0], s).top(/10 l/).no));
  ok(
    'benzinli mashina zaryadlanmaydi',
    /yurmaydi/.test(oyna(tok[0], yangi('cobalt', { fuel: 5 })).top(/10 kVt/).no),
  );
}
console.log(bad ? `\n${bad} ta xato` : '\nHammasi joyida');
process.exit(bad ? 1 : 0);
