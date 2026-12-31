// Poyezd tekshiruvi (brauzersiz): yo'l, jadval, shlagbaum, oqim, piyodalar va to'qnashuv
import { readFileSync } from 'node:fs';
import { CityMap } from '../src/map.js';
import { Signals } from '../src/street.js';
import { Streets, Traffic } from '../src/traffic.js';
import { Walks, People } from '../src/people.js';
import { Railway } from '../src/poyezd.js';
import { Vehicle } from '../src/physics.js';
let bad = 0;
const ok = (n, c, i = '') => {
  console.log(c ? 'OK  ' : 'XATO', n, i);
  if (!c) bad++;
};
const json = (f) => JSON.parse(readFileSync(new URL('../public/' + f, import.meta.url))),
  rp = json('rp.json'),
  d = json('andijon.json'),
  map = new CityMap(d, rp, json('models/b/manifest.json')),
  S = new Streets(map, rp, { phase: Signals.prototype.phase });
let seed = +(process.env.SEED || 1) * 7919 + 3;
const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  DT = 1 / 30,
  station = rp.teleports.find((t) => t.id === 'vokzal').p,
  R = new Railway(map, S, { rng, station }),
  T = R.track,
  mine = new Set(R.bars.map((b) => b.wall)),
  own = new Set(R.bars.map((b) => `${b.x} ${b.z}`));

// ---------- yo'l ----------
{
  let gap = 0,
    turn = 0,
    inB = 0,
    near = 9,
    at = '';
  for (let i = 1; i < T.n; i++) gap = Math.max(gap, Math.hypot(T.X[i] - T.X[i - 1], T.Z[i] - T.Z[i - 1]));
  const A = {},
    B = {};
  for (let s = 0; s < T.n - 20; s += 2) {
    T.at(s, A);
    T.at(s + 14, B);
    turn = Math.max(turn, Math.acos(Math.min(1, A.ux * B.ux + A.uz * B.uz)));
  }
  for (let s = T.a; s < T.b; s++) {
    const { x, z } = T.at(s, A);
    if (map.inside(x, z)) inB++;
    const see = (e, q) =>
      e < near && ((near = e), (at = `${Math.round(q.x ?? q.ax)} ${Math.round(q.z ?? q.az)}`));
    map.walls.each(x, z, 3, (w) => {
      if (mine.has(w) || w.y1 < 0.3 || w.y0 > 4.4) return;
      const dx = w.bx - w.ax,
        dz = w.bz - w.az,
        t = Math.max(0, Math.min(1, ((x - w.ax) * dx + (z - w.az) * dz) / (dx * dx + dz * dz || 1)));
      see(Math.hypot(x - w.ax - dx * t, z - w.az - dz * t), w);
    });
    map.posts.each(x, z, 4, (p) => see(Math.hypot(x - p.x, z - p.z) - p.r, p));
  }
  ok('rels uzilmaydi', gap < 1.05, gap.toFixed(2) + ' m');
  ok('keskin burilish yo‘q', turn < 0.2, ((turn * 180) / Math.PI).toFixed(1) + '°');
  ok('yo‘lida bino, devor va ustun yo‘q', !inB && near > 1.9, `eng yaqini ${near.toFixed(2)} m, ${at}`);
}
// b nuqtadan p chizig'igacha
const railGap = (p, b) => {
  let m = 1e9;
  for (let i = 2; i < p.length; i += 2) {
    const dx = p[i] - p[i - 2],
      dz = p[i + 1] - p[i - 1],
      t = Math.max(
        0,
        Math.min(1, ((b.x - p[i - 2]) * dx + (b.z - p[i - 1]) * dz) / (dx * dx + dz * dz || 1)),
      );
    m = Math.min(m, Math.hypot(b.x - p[i - 2] - dx * t, b.z - p[i - 1] - dz * t));
  }
  return m;
};
// ---------- kesishmalar ----------
{
  ok('kesishmalar topildi', R.X.length === 3, R.X.map((c) => d.names[c.r.n]).join(', '));
  ok(
    'har kesishmada oqim to‘xtaydi',
    R.X.every((c) => c.runs > 0),
  );
  const wrong = R.bars.filter((b) => {
    const q = map.nearestRoad(b.x, b.z, 12, 4);
    let near = false;
    map.posts.each(b.x, b.z, 1, (p) => {
      if (!own.has(`${p.x} ${p.z}`) && Math.hypot(p.x - b.x, p.z - b.z) < 0.6) near = true;
    });
    return near || map.inside(b.x, b.z) || q.d < 0.2 || d.rails.some((p) => railGap(p, b) < 2.2);
  });
  ok(
    'shlagbaum yo‘l va rels ustida turmaydi',
    !wrong.length,
    `${R.bars.length} ta, relsdan ${R.bars.map((b) => b.arm.toFixed(1)).join(', ')} m`,
  );
}
// ---------- jadval: to'rt poyezd ----------
{
  const L = [];
  for (let i = 0; i < 4; i++) {
    const t = R.send();
    let time = 0,
      still = 0,
      far = 0;
    while (R.train && time < 900) {
      R.step(DT);
      time += DT;
      if (t.v < 0.05) {
        still += DT;
        const m = T.at(t.s - (t.dir * t.L) / 2, {});
        far = Math.hypot(m.x - station[0], m.z - station[1]);
      }
    }
    L.push({ k: t.cars[1].k, dir: t.dir, time, still, far, L: t.L });
  }
  ok(
    'poyezdlar oxirigacha boradi',
    L.every((q) => q.time < 500),
    L.map((q) => Math.round(q.time) + ' s').join(', '),
  );
  ok('ikki tomonga yuradi', new Set(L.map((q) => q.k + q.dir)).size === 4);
  const P = L.filter((q) => q.k === 'vagon');
  ok(
    'yo‘lovchi poyezdi vokzalda to‘xtaydi',
    P.every((q) => q.still > 20 && q.far < 110),
    P.map((q) => Math.round(q.far) + ' m').join(', '),
  );
}
// ---------- oqim va piyodalar ----------
for (const c of R.X) {
  for (const q of S.Z) q.busy = 0;
  const tr = new Traffic(S, { rng, max: 34 }),
    folk = new People(new Walks(map, S.Z), { max: 40, rng }),
    // o'yinchi yo'l chetida, kesishmaga yaqin
    env = {
      x: c.x + 22,
      z: c.z + 22,
      sees: () => true,
      block: [],
      cars: tr.cars,
      rail: R,
      v: null,
      man: null,
    };
  let t = 0,
    hit = 0,
    ped = 0,
    openArm = 0,
    shut = 0,
    most = 0,
    wait = 0,
    pass = 0,
    onRail = 0,
    held = 0,
    dead = 0;
  const side = new Map();
  R.train = null;
  for (let i = 0; i < 4; i++) {
    const q = R.send();
    // kesishmaga 400 m qolgan joydan
    q.stop = null;
    q.s = c.s - q.dir * 400;
    while (R.train && (R.gap(c.s) > -q.L - 5 || R.gap(c.s) > 0)) one();
    R.train = null;
    for (let k = 0; k < 40 / DT; k++) one();
  }
  function one() {
    R.step(DT);
    tr.step(DT, t, env);
    folk.step(DT, t, env);
    t += DT;
    if (c.shut) most = Math.max(most, (shut += DT));
    else shut = 0;
    if (R.touch(c.x, c.z, 0.1) && c.a < 1) openArm++;
    for (const k of tr.cars) {
      const s = Math.sin(k.h),
        h = Math.cos(k.h);
      for (let o = -k.spec.rear; o <= k.spec.front; o += 1)
        if (R.touch(k.x + s * o, k.z + h * o, k.spec.W / 2)) {
          hit++;
          break;
        }
      const q = T.near(k.x, k.z, 9);
      if (c.shut && c.t > 8 && q && Math.abs(q.o) < 2) onRail++;
      if (q) {
        const was = side.get(k.id);
        if (was && was * q.o < 0) pass++;
        side.set(k.id, q.o);
      }
      if (k.red && c.shut && k.v < 0.2 && Math.hypot(k.x - c.x, k.z - c.z) < 24) wait++;
      if (k.dead && Math.hypot(k.x - c.x, k.z - c.z) < 60) dead++;
    }
    for (const p of folk.all) {
      if (R.touch(p.x, p.z, 0.3)) ped++;
      if (p.st !== 'idle' && c.shut && R.holds(p.x, p.z, ...folk.dir(p))) held++;
    }
  }
  const n = `${d.names[c.r.n]} (${Math.round(c.x)}, ${Math.round(c.z)})`;
  console.log(
    `--   ${n}: ${pass} mashina o‘tdi, navbatda ${(wait * DT).toFixed(0)} s, piyoda kutdi ${(held * DT).toFixed(0)} s`,
  );
  ok('poyezd mashinani urmaydi', !hit, hit + ' kadr');
  ok('poyezd odamni urmaydi', !ped, ped + ' kadr');
  ok('poyezd o‘tayotganda shlagbaum yopiq', !openArm, openArm + ' kadr');
  ok('yopiq paytda rels ustida mashina yo‘q', !onRail, (onRail * DT).toFixed(1) + ' s');
  ok('uzoq yopiq turmaydi', most > 10 && most < 60, most.toFixed(0) + ' s');
  ok('ochilgach mashinalar o‘tadi', pass > 3, pass + ' ta');
  ok('kesishmada tiqilib qolmaydi', !dead, (dead * DT).toFixed(1) + ' s');
}
// ---------- o'yinchi ----------
{
  const c = R.X[0];
  R.train = null;
  const t = R.send();
  t.stop = null;
  t.s = c.s - t.dir * 60;
  const v = new Vehicle(map);
  Object.assign(v, { x: c.x, z: c.z, y: 0, h: Math.atan2(c.ux, c.uz), vx: 0, vz: 0 });
  v.onHit = () => {};
  let hit = 0,
    jump = 0,
    x = v.x,
    z = v.z;
  for (let i = 0; i < 25 / DT; i++) {
    R.step(DT, [v]);
    v.step(DT);
    hit = Math.max(hit, R.bump(v, DT, true));
    jump = Math.max(jump, Math.hypot(v.x - x, v.z - z) / DT);
    x = v.x;
    z = v.z;
  }
  ok(
    'relsdagi mashinani poyezd urib chetga suradi',
    hit > 8 && Math.abs(T.near(v.x, v.z, 60)?.o ?? 60) > 2,
    `zarba ${hit.toFixed(0)} m/s`,
  );
  ok('zarbada mashina sakramaydi', jump < 40, jump.toFixed(0) + ' m/s');
  // yopiq tayoqqa urilib to'xtaydi
  R.train = null;
  const q = R.send();
  q.stop = null;
  q.V = q.v = 0;
  q.s = c.s - q.dir * 40;
  for (let i = 0; i < 10 / DT; i++) R.step(DT);
  const b = R.bars.find((b) => b.c === c),
    m = c.o ? 0 : c.w / 4,
    go = new Vehicle(map);
  Object.assign(go, {
    ...{ x: c.x - b.ux * (b.arm + 9) - b.uz * m, z: c.z - b.uz * (b.arm + 9) + b.ux * m },
    ...{ y: 0, h: Math.atan2(b.ux, b.uz), vx: 0, vz: 0 },
  });
  go.onHit = () => {};
  go.in.gas = 0.4;
  for (let i = 0; i < 6 / DT; i++) {
    R.step(DT, [go]);
    go.step(DT);
  }
  const f = (go.x - c.x) * b.ux + (go.z - c.z) * b.uz;
  ok('yopiq shlagbaum mashinani to‘xtatadi', c.a === 1 && f < -b.arm - 1, f.toFixed(1) + ' m');
  // chetlab o'tgan haydovchiga jarima, ochiq bo'lsa yo'q
  const pass = () => {
    R.was = null;
    let n = 0;
    for (let i = -5; i <= 5; i += 0.5) n += R.jump({ x: c.x + c.ux * i, z: c.z + c.uz * i, y: 0 });
    return n;
  };
  ok('yopiq kesishmadan o‘tganga jarima', pass() === 1);
  R.train = null;
  for (let i = 0; i < 8 / DT; i++) R.step(DT);
  R.train = null;
  R.pause = 99;
  R.step(DT);
  ok('ochiq kesishmada jarima yo‘q', pass() === 0 && !c.shut && c.a === 0);
  // piyoda
  const w = R.send();
  w.stop = null;
  const man = { ...T.at(1500, {}) };
  man.x += 0.4;
  w.s = 1500 - w.dir * 12;
  let struck = 0;
  for (let i = 0; i < 4 / DT; i++) {
    R.step(DT);
    if (R.shove(man, 0.4)) struck++;
  }
  ok('piyoda vagon ichida qolmaydi', struck > 0 && !R.touch(man.x, man.z, 0.35), struck + ' marta');
}
console.log(bad ? `\n${bad} ta xato` : '\nHammasi joyida');
process.exit(bad ? 1 : 0);
