// Avtoservis va avtomoyka: xonalar, nosozlik turlari, ish jarayoni va servis.glb modellari (brauzersiz)
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { Room, roomKind } from '../src/interior.js';
import { pushOut } from '../src/rp.js';
import { CARS } from '../src/cars.js';
import { actions, facts } from '../src/game/actions.js';
import { GARAGE } from '../src/game/config.js';
import { GameState } from '../src/game/state.js';
import { ISH, SERVIS_JIHOZ } from '../src/servis.js';
let bad = 0;
const ok = (n, c, i = '') => {
  console.log(c ? 'OK  ' : 'XATO', n, i);
  if (!c) bad++;
};
const { businesses } = JSON.parse(readFileSync(new URL('../public/rp.json', import.meta.url))),
  hammasi = businesses.filter((b) => /^avto(servis|moyka)$/.test(b.type)),
  S1 = hammasi.find((b) => b.type === 'avtoservis'),
  M1 = hammasi.find((b) => b.type === 'avtomoyka');
ok('hamma servis va moykaga kirsa bo‘ladi', hammasi.length === 30 && hammasi.every(roomKind), hammasi.length);

// ---------- modellar ----------
const url = new URL('../public/models/servis.glb', import.meta.url),
  geo = {};
if (existsSync(url)) {
  const f = readFileSync(url),
    j = JSON.parse(f.subarray(20, 20 + f.readUInt32LE(12)).toString()),
    yomon = [];
  for (const q of j.nodes) {
    const p = j.meshes[q.mesh].primitives[0],
      a = j.accessors[p.attributes.POSITION],
      e = [0, 1, 2].map((i) => a.max[i] - a.min[i]),
      J = SERVIS_JIHOZ[q.name],
      tri = (p.indices === undefined ? a.count : j.accessors[p.indices].count) / 3;
    const g = new THREE.BoxGeometry(...e).translate(...[0, 1, 2].map((i) => (a.max[i] + a.min[i]) / 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(72).fill(1), 3));
    geo[q.name] = g;
    if (
      !J ||
      e.some((v, i) => Math.abs(v - J[i]) > J[i] * 0.04 + 0.005) ||
      tri > J[3] ||
      Math.abs(a.min[1]) > 0.02 ||
      q.translation ||
      q.rotation ||
      q.scale ||
      p.attributes.COLOR_0 === undefined
    )
      yomon.push(q.name);
  }
  ok(
    'servis.glb: nomi, o‘lchami va og‘irligi joyida',
    !yomon.length,
    yomon.join(' ') || Object.keys(geo).length,
  );
} else console.log('OK   servis.glb hali yo‘q, oddiy shakllar ishlatiladi');

// ---------- nosozlik ----------
const byId = new Map(businesses.map((b) => [b.id, b])),
  holat = (o) => new GameState({ cash: 5e7, ...o }, byId);
{
  const s = holat({});
  s.hit(21.5);
  s.drive(60_000, 0.5);
  const q = s.nosoz;
  ok(
    'avariya kuzovni, yo‘l motorni yeydi',
    q.kuzov > 17 && q.motor > 14 && Math.abs(q.kuzov + q.motor - (100 - s.cond)) < 1e-9,
    `${q.kuzov.toFixed(0)} + ${q.motor.toFixed(0)}`,
  );
  const jami = s.repairCost,
    k = s.fixCost('kuzov'),
    m = s.fixCost('motor'),
    pul = s.money;
  s.repair('kuzov');
  ok(
    'faqat kuzov tuzaladi',
    s.nosoz.kuzov === 0 && Math.abs(s.nosoz.motor - q.motor) < 1e-9 && pul - s.money === k && k < jami,
  );
  const n = new GameState(JSON.parse(JSON.stringify(s)), byId);
  ok('saqlovda turi ham qoladi', n.nosoz.kuzov === 0 && Math.abs(n.nosoz.motor - q.motor) < 1e-6);
  s.repair('motor');
  ok('keyin motor: mashina soz', s.cond > 99.99 && !s.repairCost);
  ok('bo‘lib tuzatish qimmat emas', Math.abs(k + m - jami) <= 9000, `${k + m} / ${jami}`);
  const e = JSON.parse(JSON.stringify(s));
  for (const c in e.cars) {
    e.cars[c].cond = 50;
    delete e.cars[c].kuz;
  }
  const o = new GameState(e, byId).nosoz;
  ok('eski saqlov ham ochiladi', Math.round(o.kuzov) === 30 && Math.round(o.motor) === 20);
  s.hit(40);
  s.apply({ cond: 200 });
  ok('boshqa yo‘l bilan tuzalsa ham hisob buzilmaydi', s.nosoz.kuzov === 0 && s.nosoz.motor === 0);
}

// ---------- xonalar ----------
const ctx = new Proxy(
  {},
  {
    get: (o, k) =>
      k === 'measureText'
        ? () => ({ width: 100 })
        : k === 'createRadialGradient'
          ? () => ({ addColorStop() {} })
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
  odam = () =>
    Object.fromEntries(
      ['tana', 'bosh', 'doppi', 'yelka', 'bilak', 'son', 'boldir', 'uzoq'].map((n) => [n, part()]),
    ),
  parts = { erkak: odam(), yigit: odam() },
  mashina = (id) => ({
    spec: CARS[id],
    group: new THREE.Group(),
    soya: { visible: true },
    kirK: 0.8,
    wear(c, k) {
      this.ezik = k;
    },
    kir(p) {
      this.kirK = p / 100;
    },
  }),
  xona = (b, car, s, model = true) =>
    new Room(new THREE.Scene(), {
      b,
      man: [part(), part()],
      lods: {},
      night: 0,
      xona: model ? geo : {},
      folk: { yigit: odam() },
      parts,
      car,
      holat: () => s,
    });
// eng uzun va eng baland mashinalar
const ids = Object.keys(CARS).filter((id) => CARS[id].L),
  max = (k) => ids.reduce((a, b) => (CARS[b][k] > CARS[a][k] ? b : a));
for (const b of [S1, M1])
  for (const id of [null, max('L'), max('H')]) {
    const s = holat({}),
      r = xona(b, id && mashina(id), s),
      S = r.S,
      free = (x, z) => !pushOut(r, { x: r.x + x, z: r.z + z, y: r.y }, 0.32, 1.75),
      Q = [[0, S.f - 2.9]],
      was = new Set();
    let desk = false,
      door = false;
    while (Q.length) {
      const [x, z] = Q.pop();
      desk ||= Math.hypot(x, z) < 1;
      door ||= r.atDoor(r.x + x, r.z + z);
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
    const box = new THREE.Box3();
    r.group.updateMatrixWorld(true);
    r.group.traverse((m) => m.isMesh && box.union(new THREE.Box3().setFromObject(m)));
    ok(
      `${b.type}, ${id || 'mashinasiz'}: usta va eshikka yo‘l bor, jihoz devor ichida`,
      desk &&
        door &&
        box.min.x > r.x - S.w - 0.35 &&
        box.max.x < r.x + S.w + 0.05 &&
        box.max.y < r.y + S.h + 0.05 &&
        box.min.z > r.z - S.b - 0.05 &&
        box.max.z < r.z + S.f + 0.05,
      [
        desk,
        door,
        ...box.min.toArray().map((v, i) => (v - [r.x, r.y, r.z][i]).toFixed(1)),
        ...box.max.toArray().map((v, i) => (v - [r.x, r.y, r.z][i]).toFixed(1)),
      ].join(' '),
    );
    if (id) {
      const q = CARS[id],
        z = r.usta.poza.z - r.z;
      ok(
        `${b.type}, ${id}: mashina sig‘adi`,
        z - q.rear > -S.b + 0.3 && z + q.front < S.f - 0.3,
        q.L.toFixed(2),
      );
    }
    r.close();
  }

// ---------- ish jarayoni ----------
const kadr = (r, t0, sek, f) => {
  for (let i = 0; i <= sek * 30; i++) {
    r.usta.step(t0 + i / 30);
    f?.(r.usta);
  }
  return t0 + sek + 1 / 30;
};
for (const k of ['kuzov', 'motor', 'tola', 'tuning']) {
  const s = holat({}),
    c = mashina(max('H')),
    r = xona(S1, c, s),
    u = r.usta;
  let n = 0,
    eng = 0,
    tom = 0,
    ovoz = 0;
  u.step(0);
  u.boshla(k, () => n++);
  ok(`${k}: ikkinchi ish boshlanmaydi`, !u.boshla(k, () => n++));
  kadr(r, 0, ISH[k].t + 3, (q) => {
    eng = Math.max(eng, q.h);
    tom = Math.max(tom, q.poza.y - r.y + c.spec.H);
    ovoz += !!q.ovoz.zarb;
  });
  ok(
    `${k}: bir marta tugaydi, ko‘targich tushadi`,
    n === 1 && !u.band && u.h === 0 && eng > 0.25 && ovoz > 30,
    `${eng.toFixed(2)} m`,
  );
  ok(`${k}: mashina tomi to‘singa tegmaydi`, tom < 2.72, tom.toFixed(2));
  kadr(r, 40, 4);
  ok(`${k}: usta joyiga qaytadi`, Math.hypot(u.usta.x - u.uy[0], u.usta.z - u.uy[1]) < 0.1);
  r.close();
}
{
  const s = holat({}),
    c = mashina('cobalt'),
    r = xona(M1, c, s);
  let n = 0,
    lo = 9,
    hi = -9,
    qisildi = 9;
  s.cars[s.car].dirt = 80;
  r.usta.yangila();
  ok('kirli mashina kirli ko‘rinadi', c.kirK === 0.8);
  s.wash();
  r.usta.step(0);
  r.usta.boshla('yuvish', () => n++);
  kadr(r, 0, ISH.yuvish.t + 1, (u) => {
    lo = Math.min(lo, u.o);
    hi = Math.max(hi, u.o);
    for (const i of [0, 1])
      if (u.band && Math.abs(u.o) < c.spec.L / 2 - 0.2)
        qisildi = Math.min(qisildi, Math.abs(u.qism['chotka' + i].position.x - u.x) - c.spec.W / 2);
  });
  ok('portal mashinaning boshidan oxirigacha o‘tadi', lo < -2.6 && hi > 2.6 && n === 1 && c.kirK === 0);
  ok('cho‘tka kuzovga tegadi, lekin ichiga kirmaydi', qisildi > 0.3 && qisildi < 0.45, qisildi.toFixed(2));
  r.close();
  const r2 = xona(M1, c, s);
  r2.usta.step(0);
  r2.usta.boshla('yuvish', () => n++);
  kadr(r2, 0, 2);
  r2.close();
  ok('yarmida chiqib ketilsa ham ish tugaydi', n === 2);
}
// ---------- amallar ----------
{
  const s = holat({}),
    gap = [],
    ish = [];
  let yaqin = true,
    band = false;
  const g = {
    state: s,
    say: (t) => gap.push(t),
    jobs: { blocked: () => '' },
    carNear: () => yaqin,
    usta: (k, t) => ish.push([k, t]),
    ustaBand: () => band,
  };
  const A = (b, re) => actions(b, g).find((a) => re.test(a.n));
  ok('soz mashina tuzatilmaydi', !!A(S1, /^Mashinani ta’mirlash/).no && !A(S1, /^Faqat/));
  s.hit(21.5);
  s.drive(60_000, 0.5);
  ok('tashxis ko‘rinadi', facts(S1, s)[0][0] === 'Kuzov' && /%/.test(facts(S1, s)[1][1]), facts(S1, s)[0][1]);
  yaqin = false;
  ok('mashina uzoqda bo‘lsa ish yo‘q', /yaqinroq/.test(A(S1, /^Mashinani ta’mirlash/).no));
  yaqin = true;
  A(S1, /^Faqat kuzov/).run();
  A(S1, /^Mashinani ta’mirlash/).run();
  A(M1, /yuvish/).run();
  ok(
    'ishlar ustaga beriladi',
    ish.map((q) => q[0]).join(' ') === 'kuzov motor yuvish',
    ish.map((q) => q[1]).join('; '),
  );
  band = true;
  const L = actions(S1, g);
  ok('usta ishlayotganda boshqa amal yo‘q', L.length === 1 && !!L[0].no);
}
ok(
  'garajdagi har mashinaning o‘lchami ma’lum',
  Object.keys(GARAGE).every((id) => CARS[id]?.L && CARS[id].W),
);
console.log(bad ? `${bad} ta xato` : 'Hammasi joyida');
process.exit(bad ? 1 : 0);
