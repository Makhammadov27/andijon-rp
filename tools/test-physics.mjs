// Fizika sinovi: npm run test
import { readFileSync } from 'node:fs';
import { CityMap } from '../src/map.js';
import { Vehicle } from '../src/physics.js';
import { CARS } from '../src/cars.js';
const d = JSON.parse(readFileSync(new URL('../public/andijon.json', import.meta.url))),
  map = new CityMap(d);
let bad = 0;
const ok = (n, c, i = '') => {
  console.log(c ? 'OK  ' : 'XATO', n, i);
  if (!c) bad++;
};
const free = {
  d: { bounds: [-1e5, -1e5, 1e5, 1e5] },
  walls: { each() {} },
  posts: { each() {} },
  height: () => 0,
};
const run = (v, s, i) => {
  Object.assign(v.in, { gas: 0, brake: 0, steer: 0, hand: 0 }, i);
  for (let k = 0; k < s * 60; k++) v.step(1 / 60);
};
let v = new Vehicle(free),
  t = 0;
v.in.gas = 1;
while (v.fwd < 27.78 && t < 60) {
  v.step(1 / 60);
  t += 1 / 60;
}
ok('0-100 km/soat', t > 7 && t < 16, t.toFixed(1) + ' s');
const z0 = v.z;
let bt = 0;
v.in.gas = 0;
v.in.brake = 1;
while (v.fwd > 0.5 && bt < 20) {
  v.step(1 / 60);
  bt += 1 / 60;
}
ok("100 dan tormoz yo'li", v.z - z0 > 30 && v.z - z0 < 65, (v.z - z0).toFixed(0) + ' m');
run(v, 3, { brake: 1 });
ok('orqaga yurish', v.fwd < -3, (v.fwd * 3.6).toFixed(0));
run(v, 3, { gas: 1 });
ok('orqadan oldinga', v.fwd > 2, (v.fwd * 3.6).toFixed(0));
v.reset(0, 0, 0);
run(v, 60, { gas: 1 });
ok('eng yuqori tezlik', v.fwd * 3.6 > 140 && v.fwd * 3.6 < 200, (v.fwd * 3.6).toFixed(0));
for (const k of [30, 60, 100, 140]) {
  v.reset(0, 0, 0);
  v.vz = k / 3.6;
  let m = 0;
  v.in = { gas: 0.4, brake: 0, steer: 1, hand: 0 };
  for (let i = 0; i < 180; i++) {
    v.step(1 / 60);
    m = Math.max(m, Math.abs(Math.atan2(v.lat, Math.abs(v.fwd))));
  }
  ok(
    `${k} da to'liq rul`,
    m < 0.7 && v.h > 0.3 && isFinite(v.x),
    `burildi ${(v.h * 57.3).toFixed(0)}°, sirpanish ${(m * 57.3).toFixed(0)}°`,
  );
}
// har bir mashina: tezlanish, eng yuqori tezlik va rulda barqarorlik
for (const c of Object.values(CARS)) {
  const u = new Vehicle(free, c);
  let s = 0,
    h = 0,
    a = 0;
  u.in.gas = 1;
  while (s < 90) {
    u.step(1 / 60);
    s += 1 / 60;
    if (!h && u.fwd > 27.78) h = s;
  }
  const top = u.fwd * 3.6;
  u.reset(0, 0, 0);
  u.vz = 22;
  u.in = { gas: 0.4, brake: 0, steer: 1, hand: 0 };
  for (let i = 0; i < 180; i++) {
    u.step(1 / 60);
    a = Math.max(a, Math.abs(Math.atan2(u.lat, Math.abs(u.fwd))));
  }
  ok(
    `mashina: ${c.n}`,
    h > 6 && h < 40 && top > 100 && top < 240 && a < 0.7,
    `0-100 ${h.toFixed(1)} s, ${top.toFixed(0)} km/soat`,
  );
}
v.reset(0, 0, 0);
v.vz = 16;
let m = 0;
v.in = { gas: 0, brake: 0, steer: 1, hand: 1 };
for (let i = 0; i < 90; i++) {
  v.step(1 / 60);
  m = Math.max(m, Math.abs(Math.atan2(v.lat, Math.abs(v.fwd))));
}
ok("qo'l tormozi sirpantiradi", m > 0.3, (m * 57.3).toFixed(0) + '°');
// ko'prik: ustidan va ostidan
for (const b of d.bridges) {
  const n = b.h.length;
  let u = new Vehicle(map),
    mx = 0,
    hit = 0;
  u.onHit = () => hit++;
  u.reset(b.p[0], b.p[1], Math.atan2(b.p[2] - b.p[0], b.p[3] - b.p[1]));
  let i = 1;
  for (let s = 0; s < 90 * 60 && i < n - 1; s++) {
    while (i < n - 1 && Math.hypot(b.p[i * 2] - u.x, b.p[i * 2 + 1] - u.z) < 9) i++;
    let a = Math.atan2(b.p[i * 2] - u.x, b.p[i * 2 + 1] - u.z) - u.h;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    u.in = { gas: u.fwd < 15 ? 1 : 0, brake: 0, steer: Math.max(-1, Math.min(1, a * 3)), hand: 0 };
    u.step(1 / 60);
    mx = Math.max(mx, u.y);
  }
  ok("ko'prikdan o'tish", i >= n - 1 && mx > 7 && hit === 0, `balandlik ${mx.toFixed(1)}, zarba ${hit}`);
}
const mid = d.bridges[0],
  k = Math.floor(mid.h.length / 2);
ok(
  "ko'prik ostida yer",
  map.height(mid.p[k * 2], mid.p[k * 2 + 1], 0) === 0 && map.height(mid.p[k * 2], mid.p[k * 2 + 1], 7) > 7,
);
// tasodifiy haydash: devordan o'tib ketmaslik va binoga kirmaslik
const inP = (x, z, b) => {
  let c = false;
  for (let i = 3, j = b.length - 2; i < b.length; j = i, i += 2)
    if (b[i + 1] > z !== b[j + 1] > z && x < ((b[j] - b[i]) * (z - b[i + 1])) / (b[j + 1] - b[i + 1]) + b[i])
      c = !c;
  return c;
};
const [X0, Z0, X1, Z1] = d.bounds,
  ichki = d.roads.filter(
    (r) => r.c <= 3 && r.p[0] > X0 + 5 && r.p[0] < X1 - 5 && r.p[1] > Z0 + 5 && r.p[1] < Z1 - 5,
  );
let nan = 0,
  inB = 0;
for (let q = 0; q < 40; q++) {
  const r = ichki[(q * 37) % ichki.length],
    u = new Vehicle(map);
  u.reset(r.p[0], r.p[1], Math.atan2(r.p[2] - r.p[0], r.p[3] - r.p[1]));
  for (let s = 0; s < 1200; s++) {
    u.in = { gas: 1, brake: s % 400 > 330 ? 1 : 0, steer: Math.sin(s / 70 + q), hand: 0 };
    u.step(1 / 60);
  }
  if (!isFinite(u.x + u.z + u.h)) nan++;
  if (d.buildings.some((b) => b[0] !== 3 && inP(u.x, u.z, b))) inB++;
}
ok('40 ta tasodifiy haydash', !nan && !inB, `NaN ${nan}, bino ichida ${inB}`);
const rp = JSON.parse(readFileSync(new URL('../public/rp.json', import.meta.url)));
for (const s of rp.teleports) {
  const q = map.nearestRoad(s.p[0], s.p[1], 160, 3),
    u = new Vehicle(map),
    o = q.q.r.o ? 0 : q.q.r.w / 4;
  let h = 0;
  u.onHit = () => h++;
  u.reset(q.x - q.uz * o, q.z + q.ux * o, Math.atan2(q.ux, q.uz), q.y);
  run(u, 2, { gas: 1 });
  ok('mashina teleporti: ' + s.n, h === 0 && u.fwd > 5);
}
process.exit(bad ? 1 : 0);
