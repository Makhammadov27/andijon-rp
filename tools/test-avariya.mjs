// Avariya: mashinalar bir-birining ichidan o'tmaydi, massasiga qarab itariladi, oqim keyin tiklanadi (brauzersiz)
import * as THREE from 'three';
import { Dents } from '../src/avariya-view.js';
import { qozgalmas, shadowOnly, soyaQutisi, soyaSaqla, soyaYangila } from '../src/soya.js';
import { readFileSync } from 'node:fs';
import { CityMap } from '../src/map.js';
import { Vehicle } from '../src/physics.js';
import { Signals } from '../src/street.js';
import { CARS } from '../src/cars.js';
import { KINDS, BUS } from '../src/katta.js';
import { Streets, Traffic, clear } from '../src/traffic.js';
import { Police } from '../src/police.js';
import { Law } from '../src/game/law.js';
import { Nav } from '../src/game/nav.js';
import { hull, overlap, fault, body } from '../src/avariya.js';
let bad = 0;
const ok = (n, c, i = '') => {
  console.log(c ? 'OK  ' : 'XATO', n, i);
  if (!c) bad++;
};
const json = (f) => JSON.parse(readFileSync(new URL('../public/' + f, import.meta.url))),
  rp = json('rp.json'),
  map = new CityMap(json('andijon.json'), rp, json('models/b/manifest.json')),
  S = new Streets(map, rp, { phase: Signals.prototype.phase }),
  nav = new Nav(map);
// SEED=3 node tools/test-avariya.mjs: boshqa tasodifiy oqim bilan
const SEED = +(process.env.SEED || 0);
let seed = 5 + SEED;
const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  at = (id) => rp.teleports.find((t) => t.id === id).p,
  into = (a, b) => overlap(hull(a.spec, a), hull(b.spec, b))?.d || 0;
// to'siqsiz uzun ko'cha
const long = S.runs
  .filter((r) => r.n > 150 && r.c < 2 && r.Y.every((y) => y < 0.1) && r.Z.every((z) => z > -1300))
  .sort((a, b) => b.n - a.n)[0];
// bo'sh ko'chada: o'yinchi va berilgan mashinalar [turi, masofasi]
function lab(
  id,
  sp,
  list,
  { dt = 1 / 30, sec = 4, turn = 0, side = 0, gas = 0, drive = true, back = 14 } = {},
) {
  const T = new Traffic(S, { rng: () => 0.4, max: 0 }),
    v = new Vehicle(map, CARS[id]),
    E = [],
    cars = [];
  T.patrols = 0;
  T.crash.on = (e) => E.push(e);
  v.wake = (i) => T.crash.unpark(i);
  for (const [kind, m, kv = 0] of list) {
    const c = T.blank(KINDS.indexOf(kind), 40 + m);
    T.push(c, long);
    T.pose(c);
    c.v = kv;
    if (!kv) c.hold = 1e9;
    T.cars.push(c);
    cars.push(c);
  }
  const c = cars[0],
    h = c.h + turn,
    s = Math.sin(h),
    k = Math.cos(h);
  v.reset(c.x - s * back + k * side, c.z - k * back - s * side, h, c.y);
  v.vx = s * sp;
  v.vz = k * sp;
  v.in.gas = gas;
  const env = { x: v.x, z: v.z, sees: () => true, block: [], v, drive },
    R = { me: 0, cars: 0, vmin: 99, E, v, c, list: cars, T, env };
  const x0 = c.x,
    z0 = c.z;
  for (let f = 0; f < sec / dt; f++) {
    if (drive) v.step(dt);
    T.step(dt, f * dt, env);
    for (const q of cars) R.me = Math.max(R.me, into(v, q));
    for (let i = 0; i < cars.length; i++)
      for (let j = 0; j < i; j++) R.cars = Math.max(R.cars, into(cars[i], cars[j]));
    if (E.length && R.after === undefined) R.after = [v.fwd, c.v];
  }
  R.moved = Math.hypot(c.x - x0, c.z - z0);
  return R;
}

// ---------- o'yinchi urdi ----------
for (const dt of [1 / 60, 1 / 20])
  for (const kmh of [40, 90, 160]) {
    const R = lab('cobalt', kmh / 3.6, [['gentra', 0]], { dt }),
      n = `${kmh} km/soat, ${Math.round(1 / dt)} kadr: turgan mashinaga`;
    ok(n + ' ichiga kirmaydi', R.me < 0.12, R.me.toFixed(2) + ' m');
    ok(
      n + ' urilish sezildi',
      R.E.length > 0 && R.E[0].v && R.E[0].hit > (kmh / 3.6) * 0.75,
      R.E[0]?.hit.toFixed(1),
    );
    ok(
      n + ' ikkalasi ham harakatlandi',
      R.moved > kmh / 40 && R.moved < kmh * 0.45,
      R.moved.toFixed(1) + ' m',
    );
    const P = R.after[0] * 1170 + R.after[1] * 1245;
    ok(
      n + ' impuls saqlanadi',
      Math.abs(P / ((1170 * kmh) / 3.6) - 1) < 0.2,
      (P / ((1170 * kmh) / 3.6)).toFixed(2),
    );
  }
{
  const R = lab(
    'cobalt',
    25,
    [
      ['nexia2', 0],
      ['spark', 6],
      ['damas', 12],
    ],
    { sec: 5 },
  );
  ok(
    'zanjir: mashinalar bir-birining ichidan o‘tmaydi',
    R.cars < 0.15 && R.me < 0.15,
    `${R.cars.toFixed(2)} / ${R.me.toFixed(2)} m`,
  );
  ok(
    'zanjir: oldidagisi ham surildi',
    R.list[1].dint && R.list[1].dmg !== undefined,
    R.list.map((c) => `${!!c.dint}/${!!c.free}`).join(' '),
  );
  const Q = lab('cobalt', 25, [['avtobus', 0]], { back: 18 }),
    W = lab('cobalt', 25, [['matiz', 0]]);
  ok(
    'avtobus yengil mashinadan kam suriladi',
    Q.moved < W.moved * 0.35,
    `${Q.moved.toFixed(1)} / ${W.moved.toFixed(1)} m`,
  );
  ok('avtobusga urilgan o‘yinchi ichiga kirmaydi', Q.me < 0.12, Q.me.toFixed(2));
  const Y = lab('cobalt', 20, [['gentra', 0]], { side: 1.2 });
  ok(
    'chetiga urilsa aylanadi',
    Math.abs(Y.c.h - Math.atan2(long.X[42] - long.X[40], long.Z[42] - long.Z[40])) > 0.15,
  );
  const Z = lab('cobalt', 16, [['gentra', 0]], { turn: -Math.PI / 2, back: 3.9 });
  ok('yonidan urilsa ichiga kirmaydi', Z.me < 0.12 && Z.E.length > 0, Z.me.toFixed(2));
  const B = lab('cobalt', 0, [['gentra', 0]], { back: 4.6, gas: 1, sec: 4 });
  ok(
    'gaz bosib itarsa suriladi',
    B.moved > 0.3 && B.me < 0.12,
    `${B.moved.toFixed(1)} m, ${B.me.toFixed(2)}`,
  );
  const H = lab('cobalt', 0, [['gentra', 0, 12]], { back: -16, turn: Math.PI, sec: 5 });
  ok('kelayotgan mashina turgan o‘yinchi oldida to‘xtaydi', !H.E.length && H.me < 0.05);
}

// ---------- turgan mashinalar ----------
{
  const P = map.d.parked;
  let i = -1;
  for (let o = 0; o < P.length && i < 0; o += 4) {
    const s = Math.sin(P[o + 2]),
      k = Math.cos(P[o + 2]);
    let free = true;
    for (let q = -14; q < -3 && free; q += 1) free = clear(map, P[o] + s * q, P[o + 1] + k * q, 0, 1);
    if (free) i = o;
  }
  const T = new Traffic(S, { rng, max: 0 }),
    v = new Vehicle(map, CARS.cobalt),
    hid = [];
  T.patrols = 0;
  T.crash.hide = (...a) => hid.push(a.join());
  v.wake = (q) => T.crash.unpark(q);
  const h = P[i + 2];
  v.reset(P[i] - Math.sin(h) * 11, P[i + 1] - Math.cos(h) * 11, h);
  v.vx = Math.sin(h) * 20;
  v.vz = Math.cos(h) * 20;
  const env = { x: v.x, z: v.z, sees: () => true, block: [], v, drive: true };
  let m = 0;
  for (let f = 0; f < 90; f++) {
    v.step(1 / 30);
    T.step(1 / 30, f / 30, env);
    for (const c of T.cars) m = Math.max(m, into(v, c));
  }
  const c = T.cars[0];
  ok(
    'turgan mashina urilganda joyidan qo‘zg‘aladi',
    !!c?.parked && Math.hypot(c.x - P[i], c.z - P[i + 1]) > 1 && m < 0.12,
    m.toFixed(2),
  );
  ok('turgan mashina oqimga qo‘shilib ketmaydi', c.loose && c.free);
  env.x += 900;
  T.step(1 / 30, 5, env);
  ok(
    'uzoqlashgach joyiga qaytadi',
    !T.cars.length && hid.join('|') === `${i},true|${i},false` && map.cars[i].every((w) => w.y1 > 1),
  );
}

// ---------- kim aybdor ----------
{
  const e = (va, h, n, was) => ({ c: { h: 0 }, va, n, was, me: { h } });
  ok('turgan mashinaga urgan aybdor', fault(e([0, 15], 0, [0, -1])) === 'men');
  ok('orqasidan urilgan aybdor emas', fault(e([0, 5], 0, [0, 1])) === 'u');
  ok('turgan o‘yinchi aybdor emas', fault(e([0, 0], 1.5, [1, 0])) === 'u');
  ok('qarama-qarshi yo‘lakdagi aybdor', fault(e([0, -9], Math.PI, [0, 1]), true) === 'men');
}

// ---------- shaharda: o'yinchi hammaga uriladi, oqim tiklanadi ----------
for (const [id, s0] of [
  ['giotto', 3],
  ['yangi-bozor', 8],
  ['vokzal', 21],
]) {
  seed = (s0 + SEED) * 7919 + 1;
  const [x, z] = at(id),
    T = new Traffic(S, { rng, max: 34 }),
    pol = new Police(T, nav, {}),
    v = new Vehicle(map, CARS.k5),
    env = { x, z, sees: () => true, block: [], v, drive: true },
    p = { x, z, y: 0, speed: 0, walk: false, hidden: false };
  v.wake = (i) => T.crash.unpark(i);
  v.y = -50;
  v.x = 1e5;
  let hits = 0,
    deep = 0,
    self = 0,
    wall = 0,
    far = 0,
    bads = 0;
  T.crash.on = (e) => hits++;
  const DT = 1 / 30;
  // har 6 soniyada bitta mashina orqasidan 25 m/s bilan kelib uradi
  for (let f = 0; f < 180 / DT; f++) {
    const k = f % 180;
    if (f < 90 / DT && k === 0) {
      const L = T.cars.filter((c) => !c.free && c.y < 1 && Math.hypot(c.x - x, c.z - z) < 140);
      const c = L[Math.floor(rng() * L.length)];
      if (c) {
        const s = Math.sin(c.h),
          q = Math.cos(c.h);
        v.reset(c.x - s * 9, c.z - q * 9, c.h, c.y);
        v.vx = s * (c.v + 18);
        v.vz = q * (c.v + 18);
        v.old = null;
      }
    }
    v.in.brake = k > 40 ? 1 : 0;
    if (v.fwd < 0.5) v.in.brake = 0;
    if (f > 90 / DT) {
      v.y = -50;
      v.x = 1e5;
      env.drive = false;
    } else v.step(DT);
    T.step(DT, f * DT, env);
    for (const c of T.cars) {
      if (!isFinite(c.x + c.z + c.h)) bads++;
      if (c.loose && c.y < 2 && map.inside(c.x, c.z)) wall++;
      if (k > 12 && Math.abs(c.y - v.y) < 1.5) self = Math.max(self, into(v, c));
      for (const o of T.cars)
        if (o.id < c.id && Math.abs(o.y - c.y) < 1.5 && Math.hypot(o.x - c.x, o.z - c.z) < 11) {
          const d = into(c, o);
          if (d > 0.5) deep++;
        }
    }
  }
  const loose = T.cars.filter((c) => c.loose && !c.parked).length,
    n = `${id}: ketma-ket avariyalar:`;
  ok(n + ' urilishlar bo‘ldi', hits >= 8, hits);
  ok(
    n + ' hech kim ichidan o‘tmaydi',
    deep < 20 && self < 0.3,
    `${deep} kadr, o‘yinchi ${self.toFixed(2)} m`,
  );
  ok(n + ' binoga kirib ketmaydi', !wall && !bads, wall);
  ok(n + ' bir yarim daqiqada yo‘l ochiladi', loose <= 2, `${loose} ta hali turibdi`);
  const mv = T.cars.filter((c) => !c.parked && c.v > 1).length;
  ok(n + ' oqim yuradi', mv >= 10, `${mv} / ${T.cars.length}`);
}
// ---------- yangi qoidalar ----------
{
  const law = () => new Law(map, rp, { phase: () => 2 });
  // to'g'ri yurganlar jarima olmaydi: oqimdagi mashinalar qoida bo'yicha tekshiriladi
  const n = { lane: 0, oneway: 0, path: 0 },
    laws = new Map();
  let km = 0;
  for (const id of ['giotto', 'yangi-bozor', 'bobur-haykali']) {
    const [x, z] = at(id),
      T = new Traffic(S, { rng, max: 34 }),
      env = { x, z, sees: () => false, block: [] };
    laws.clear();
    for (let f = 0; f < 3 * 1800; f++) {
      T.step(1 / 30, f / 30, env);
      for (const c of T.cars) {
        if (c.spec.big || c.free) continue;
        if (!laws.has(c.id)) laws.set(c.id, law());
        const e = laws.get(c.id).step(1 / 30, 0, { x: c.x, z: c.z, h: c.h, y: c.y, fwd: c.v, limit: 200 });
        if (e && e.t in n) {
          n[e.t]++;
        }
        km += c.v / 30000;
      }
    }
  }
  ok(
    'to‘g‘ri haydagan jarima olmaydi',
    !n.lane && !n.oneway && !n.path,
    `${JSON.stringify(n)}, ${km.toFixed(0)} km`,
  );
  const go = (r, side, back) => {
    const L = law(),
      out = [];
    for (let k = 20; k < r.n - 20; k += 0.4) {
      const i = back ? r.n - 1 - Math.floor(k) : Math.floor(k),
        a = Math.max(1, Math.min(r.n - 2, i)),
        h = Math.atan2(r.X[a + 1] - r.X[a - 1], r.Z[a + 1] - r.Z[a - 1]) + (back ? Math.PI : 0),
        q = { x: r.X[i] - Math.cos(h) * side, z: r.Z[i] + Math.sin(h) * side, h, y: 0, fwd: 10, limit: 200 },
        e = L.step(0.04, 0, q);
      if (e) out.push(e.t);
    }
    return out;
  };
  const flat = S.runs.filter((r) => r.n > 160 && r.Y.every((y) => y < 0.1)),
    far = (r) => rp.junctions.every(([x, z]) => Math.hypot(r.X[r.n >> 1] - x, r.Z[r.n >> 1] - z) > 60),
    wide = (r) => map.nearestRoad(r.X[r.n >> 1], r.Z[r.n >> 1], 14, 3)?.q.r.w > 6.5,
    two = flat.filter((r) => !r.o && r.c < 3 && far(r) && wide(r)),
    one = flat.filter((r) => r.o && r.c < 3 && far(r)),
    hit = (L, t, ...a) => L.filter((r) => go(r, ...a).includes(t)).length / (L.length || 1),
    A = hit(two, 'lane', -2.4),
    B = hit(one, 'oneway', 0, true);
  ok('qarama-qarshi yo‘lak uchun jarima bor', A > 0.8, `${two.length} ko‘cha, ${A.toFixed(2)}`);
  ok('o‘z yo‘lagida jarima yo‘q', hit(two, 'lane', 2.4) === 0);
  ok('bir tomonlama ko‘chada teskari yurganga jarima bor', B > 0.8, `${one.length} ko‘cha, ${B.toFixed(2)}`);
  const L = law();
  ok(
    'tezlikni faqat patrul ko‘rsa yozadi',
    !L.speeding({ fwd: 30, limit: 70 }, () => false) &&
      !L.speeding({ fwd: 22, limit: 70 }, () => true) &&
      L.speeding({ fwd: 30, limit: 70 }, () => true)?.kmh === 108,
  );
}
ok(
  'avtobusning og‘irligi bor',
  body(CARS.k5).M < body({ ...CARS.k5, m: 0, id: 'avtobus', body: null }).M && BUS >= 0,
);
// ---------- ezilgan kuzov ----------
{
  // soya qobig'i urilgandan keyin ham ekranda ko'rinmaydi, soyasi esa qoladi
  const body = new THREE.Group(),
    o = shadowOnly(
      new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.4, 4.5, 6, 6, 12), new THREE.MeshBasicMaterial()),
    );
  body.add(o);
  const D = new Dents(body),
    sun = new THREE.DirectionalLight(),
    shown = () => o.frustumCulled && o.intersectsFrustum(new THREE.Frustum()),
    shade = () => o.castShadow && o.intersectsFrustum(sun.shadow.getFrustum());
  soyaQutisi(sun);
  D.add([0, 2.2, 0.3]);
  ok('urilgan kuzovda soya qobig‘i ko‘rinmaydi', !shown() && shade());
  D.clear();
  ok('ta’mirdan keyin ham', !shown() && shade());
}
// ---------- saqlangan soya ----------
{
  const sun = new THREE.DirectionalLight(),
    uy = qozgalmas(new THREE.Mesh()),
    mashina = new THREE.Mesh(),
    R = {
      shadowMap: { enabled: true, render: (_, s) => R.L.push(...s.children) },
      clear() {},
      initRenderTarget() {},
      copyTextureToTexture: () => R.nusxa++,
    },
    kadr = () => {
      R.L = [];
      R.nusxa = 0;
      R.shadowMap.render([sun], { children: [uy, mashina, sun] }, null);
      return R.L.includes(mashina) && R.nusxa === 1 && R.L.includes(uy);
    };
  sun.shadow.map = { depthTexture: { type: THREE.UnsignedIntType } };
  soyaSaqla(R, sun);
  ok('birinchi kadrda uy soyasi chiziladi', kadr());
  ok('keyingisida saqlangani olinadi, mashinaniki esa chiziladi', !kadr() && R.L.includes(mashina));
  sun.position.x += 8;
  ok('o‘yinchi surilsa, uy soyasi yangilanadi', kadr() && !kadr());
  soyaYangila();
  ok('turgan mashina joyidan ketsa ham', kadr() && !kadr());
}
console.log(bad ? `\n${bad} ta xato` : '\nHammasi joyida');
process.exit(bad ? 1 : 0);
