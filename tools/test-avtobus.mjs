// Avtobusda yurish tekshiruvi (brauzersiz): bekatlar, yo'nalish, kutish, yo'l va tushish
import { readFileSync } from 'node:fs';
import { CityMap } from '../src/map.js';
import { Signals } from '../src/street.js';
import { BUS } from '../src/katta.js';
import { Streets, Traffic } from '../src/traffic.js';
import { BusLine, stopNames } from '../src/avtobus.js';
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
  dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  fresh = () => {
    for (const q of S.Z) q.busy = 0;
    const T = new Traffic(S, { rng, max: 34 });
    return [T, new BusLine(T, rp)];
  };

// ---------- bekatlar ----------
{
  const L = new BusLine(new Traffic(S, { rng }), rp, stopNames(rp, d, map)),
    A = L.stops;
  ok('bekatlar yetarli', A.length > 80, A.length + ' ta');
  ok('bekat nomlari takrorlanmaydi', new Set(A.map((q) => q.n)).size === A.length);
  let no = 0;
  for (const a of A) for (const b of A) if (a !== b && L.length(a, b) > 2e4) no++;
  ok('har bekatdan har bekatga borsa bo‘ladi', !no, no + ' ta yo‘q');
  // yo'nalishdagi yo'llar bir-biriga ulangan
  let cut = 0;
  for (let i = 0; i < 300; i++) {
    const a = A[Math.floor(rng() * A.length)],
      b = A[Math.floor(rng() * A.length)];
    if (a === b) continue;
    let r = a.r;
    for (const q of L.path(a.r, a.k, b).runs) {
      if (!r.wide.includes(q)) cut++;
      r = q;
    }
    if (r !== b.r) cut++;
  }
  ok('yo‘nalish uzilmaydi', !cut, cut + ' uzilish');
}

// ---------- safarlar ----------
// leave: 'end' manzilgacha, 'ask' keyingi bekatda tushadi
function trip(leave) {
  const [T, L] = fresh(),
    A = L.stops,
    near = (a) => A.filter((b) => b !== a && L.length(a, b) > 500 && L.length(a, b) < 1600),
    // chetdagi bekatdan mos manzil topilmasligi mumkin
    from = A.filter((a) => near(a).length),
    a = from[Math.floor(rng() * from.length)],
    B = near(a),
    b = B[Math.floor(rng() * B.length)],
    me = { x: a.x, z: a.z },
    env = { x: a.x, z: a.z, sees: () => false, block: [] },
    q = L.call(a, b),
    R = { wait: 0, ride: 0, end: '', far: 0, open: true, jump: 0 };
  let px, pz;
  for (let t = 0; t < 900; t += DT) {
    T.step(DT, t, env);
    const e = L.step(DT, env, me);
    if (q.st === 'ride') {
      R.ride += DT;
      if (px !== undefined) R.jump = Math.max(R.jump, Math.hypot(q.bus.x - px, q.bus.z - pz));
      px = q.bus.x;
      pz = q.bus.z;
      me.x = env.x = px;
      me.z = env.z = pz;
    } else R.wait += DT;
    if (e === 'here') {
      R.open = L.open(me);
      L.board();
      q.ask = leave === 'ask';
    } else if (e && e !== 'stop') {
      R.end = e;
      R.far = q.last ? dist(q.bus, q.last) : 99;
      const c = q.bus;
      L.end();
      R.free = c && !c.keep && !c.route;
      break;
    }
  }
  return R;
}
for (const [leave, want, n] of [
  ['end', 'end', 8],
  ['ask', 'off', 4],
]) {
  const Q = Array.from({ length: n }, () => trip(leave)),
    max = (k) => Math.max(...Q.map((q) => q[k])),
    t = want === 'end' ? 'manzilga yetadi' : 'so‘ralgan bekatda tushiradi';
  ok(
    `avtobus ${t}`,
    Q.every((q) => q.end === want || (want === 'off' && q.end === 'end')),
    Q.map((q) => q.end).join(),
  );
  ok('  bekatning yonida to‘xtaydi', max('far') < 11, max('far').toFixed(1) + ' m');
  ok(
    '  eshigi yetarli joyda ochiladi',
    Q.every((q) => q.open),
  );
  ok('  uzoq kutdirmaydi', max('wait') < 240, `eng ko‘pi ${max('wait').toFixed(0)} s`);
  ok('  yo‘lda sakramaydi', max('jump') < 1, max('jump').toFixed(2) + ' m');
  ok(
    '  keyin oddiy oqimga qaytadi',
    Q.every((q) => q.free),
  );
}

// ---------- boshqa holatlar ----------
{
  const [T, L] = fresh(),
    a = L.stops[10],
    b = L.stops.find((q) => q !== a && L.length(a, q) > 800),
    me = { x: a.x, z: a.z },
    env = { x: a.x, z: a.z, sees: () => false, block: [] };
  // chiqmasa kutib turmaydi
  L.call(a, b);
  let e = '',
    held = null;
  for (let t = 0; t < 500 && e !== 'gone'; t += DT) {
    T.step(DT, t, env);
    held = L.trip?.bus || held;
    e = L.step(DT, env, me) || e;
  }
  ok('chiqilmasa avtobus ketadi', e === 'gone' && !L.trip && !held.keep, e);
  // bekatdan ketib qolsa bekor bo'ladi
  L.call(a, b);
  e = L.step(DT, env, { x: a.x + 60, z: a.z });
  ok('bekatdan uzoqlashsa kutish bekor', e === 'far' && !L.trip, e);
  ok('avtobuslar ortib ketmaydi', T.cars.filter((c) => c.kind === BUS).length <= 4);
}
process.exit(bad ? 1 : 0);
