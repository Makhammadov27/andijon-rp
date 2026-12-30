// Ob-havo va ichki xonalar tekshiruvi (brauzersiz)
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { Weather, WEATHER } from '../src/weather.js';
import { Room, roomKind, SIZE } from '../src/interior.js';
import { pushOut } from '../src/rp.js';
import { CityMap } from '../src/map.js';
import { Vehicle } from '../src/physics.js';
import { oshxona, taom } from '../src/game/oshxona.js';
let bad = 0;
const ok = (n, c, i = '') => {
  console.log(c ? 'OK  ' : 'XATO', n, i);
  if (!c) bad++;
};
// ---------- ob-havo ----------
const w = new Weather(new THREE.Scene());
w.set('yomgir', true);
ok('darhol almashadi', w.now.rain === 1 && w.now.wet === 1 && !w.auto);
w.set('ochiq');
let t = 0;
for (; t < 12; t += 0.05) w.step(t);
ok('yomg‘ir tinadi, yo‘l hali ho‘l', w.now.rain === 0 && w.now.wet > 0.5 && !w.drops.visible);
for (; t < 90; t += 0.05) w.step(t);
ok('keyin yo‘l ham quriydi', w.now.wet === 0 && w.step((t += 0.05)) === false);
w.set('auto');
const seen = new Set();
for (let i = 0; i < 400; i++) {
  w.left = -1;
  const a = w.name;
  w.step((t += 0.05));
  seen.add(w.name);
  if (a === w.name) seen.add('takror');
}
ok('tabiiy rejim hamma ob-havoni beradi, ketma-ket takrorlamaydi', seen.size === 4 && !seen.has('takror'));
w.set('yo‘q-narsa');
ok('noma’lum nom tabiiy rejimga tushadi', w.auto && !!WEATHER[w.name]);

// ---------- xonalar ----------
const ctx = new Proxy(
  {},
  { get: (o, k) => (k === 'measureText' ? () => ({ width: 100 }) : (o[k] ?? (() => {}))), set: () => true },
);
globalThis.document = { createElement: () => ({ getContext: () => ctx, width: 0, height: 0 }) };
const { businesses } = JSON.parse(readFileSync(new URL('../public/rp.json', import.meta.url))),
  box = () => {
    const g = new THREE.BoxGeometry(1, 1, 1);
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(72).fill(1), 3));
    return g;
  },
  lods = { a: [[box(), box()]], b: [[box(), box()]] };
for (const kind in SIZE) {
  const b = businesses.find((q) => roomKind(q) === kind),
    sc = new THREE.Scene(),
    r = new Room(sc, { b, man: [box(), box()], lods, night: 0 }),
    S = r.S;
  const free = (x, z) => {
    const p = { x, z, y: r.y };
    return !pushOut(r, p, 0.32, 1.75);
  };
  // eshikdan kassagacha yo'l ochiq (panjara bo'yicha qidiruv)
  const Q = [[0, S.f - 2.9]],
    was = new Set([Q[0].map((v) => v.toFixed(1)).join()]);
  let desk = false,
    door = false;
  while (Q.length) {
    const [x, z] = Q.pop();
    if (Math.hypot(x, z) < 1) desk = true;
    if (r.atDoor(r.x + x, r.z + z)) door = true;
    for (const [i, j] of [
      [0.2, 0],
      [-0.2, 0],
      [0, 0.2],
      [0, -0.2],
    ]) {
      const n = [x + i, z + j],
        k = n.map((v) => v.toFixed(1)).join();
      if (was.has(k) || Math.abs(n[0]) > S.w || n[1] > S.f || n[1] < -S.b || !free(r.x + n[0], r.z + n[1]))
        continue;
      was.add(k);
      Q.push(n);
    }
  }
  ok(`${kind}: kirish joyi bo‘sh, kassa va eshikka yo‘l bor`, free(...r.start) && desk && door);
  ok(
    `${kind}: kamera devordan o‘tmaydi`,
    r.sight(r.x, r.z, r.x, r.z + 50) * 50 < S.f && r.sight(r.x, r.z, r.x + 0.5, r.z) === 1,
  );
  r.close();
  ok(`${kind}: yopilganda sahnadan ketadi`, sc.children.length === 0);
}
ok(
  'shifoxona va maktabda xona yo‘q',
  !roomKind({ type: 'shifoxona' }) && !roomKind({ type: 'talim' }) && !roomKind(null),
);
// ---------- suratga qarab yasalgan binolar ----------
{
  const J = (p) => JSON.parse(readFileSync(new URL('../' + p, import.meta.url))),
    rp = J('public/rp.json'),
    man = J('public/models/b/manifest.json'),
    ids = ['hokimlik', 'jiddai-masjidi', 'hyundai', 'kuranti', 'royal-garden', 'mehmonxona-13'].concat([
      'restoran-1',
      'restoran-4',
      'restoran-5',
      'restoran-6',
      'fastfud-1',
      'fastfud-13',
      'kafe-12',
    ]);
  const bad = { model: [], tosiq: [], baland: [] };
  for (const id of ids) {
    const b = rp.businesses.find((q) => q.id === id),
      l = rp.landmarks.find((q) => q.id === id),
      m = man[id];
    if (!b || !l || !m || l.ref === 'taxminiy' || !l.src) {
      bad.model.push(id);
      continue;
    }
    // eshik oldida (interaction) devor yoki ustun turmasin
    const [x, z] = [b.interaction.p[0] - l.x, b.interaction.p[1] - l.z];
    for (const c of m.col) {
      const d =
        c[0] === 'c'
          ? Math.hypot(c[1] - x, c[2] - z) - c[3]
          : (() => {
              const [, a, e, g, h] = c,
                k = (g - a) ** 2 + (h - e) ** 2 || 1,
                u = Math.max(0, Math.min(1, ((x - a) * (g - a) + (z - e) * (h - e)) / k));
              return Math.hypot(x - a - u * (g - a), z - e - u * (h - e));
            })();
      if (d < 0.35 && id !== 'kuranti') bad.tosiq.push(id);
    }
    // o'yin eshikni 2 m balandlikkacha taniydi
    for (const q of m.deck) if (Math.max(q[4], q[5]) >= 2) bad.baland.push(id);
  }
  ok('suratli binolar: model, manba va biznes joyida ' + bad.model, !bad.model.length);
  ok('suratli binolar: eshik oldi bo‘sh ' + bad.tosiq, !bad.tosiq.length);
  ok('suratli binolar: zina eshik nishonidan baland emas ' + bad.baland, !bad.baland.length);
}
// ---------- zinalar, to'xtash joylari va kuryer oshxonalari ----------
{
  const J = (p) => JSON.parse(readFileSync(new URL('../' + p, import.meta.url))),
    rp = J('public/rp.json'),
    d = J('public/andijon.json'),
    man = J('public/models/b/manifest.json'),
    map = new CityMap(d, rp, man),
    h = rp.landmarks.find((l) => l.id === 'hokimlik'),
    q = man.hokimlik.deck.find((k) => k[4] !== k[5]),
    [A, B] = q[4] > q[5] ? [q.slice(0, 2), q.slice(2, 4)] : [q.slice(2, 4), q.slice(0, 2)],
    l = Math.hypot(B[0] - A[0], B[1] - A[1]),
    u = [(B[0] - A[0]) / l, (B[1] - A[1]) / l],
    at = (o) => ({ x: h.x + A[0] + u[0] * o, z: h.z + A[1] + u[1] * o });
  // to'g'ri zinaga yuramiz: mashina pastda to'xtaydi, piyoda tepaga chiqadi
  const p = { ...at(l + 3), y: 0 };
  for (let i = 0; i < 160; i++) {
    p.x -= u[0] * 0.05;
    p.z -= u[1] * 0.05;
    p.y = map.ground(p.x, p.z, p.y);
    pushOut(map, p, 0.3, 1.7);
  }
  ok('piyoda hokimlik zinasiga chiqadi', p.y > 1.7, p.y.toFixed(2));
  const car = new Vehicle(map),
    c0 = at(l + 8);
  car.reset(c0.x, c0.z, Math.atan2(-u[0], -u[1]));
  car.in.gas = 1;
  let near = 1e9;
  for (let i = 0; i < 60 * 6; i++) {
    car.step(1 / 60);
    near = Math.min(near, (car.x - h.x - A[0]) * u[0] + (car.z - h.z - A[1]) * u[1]);
  }
  ok('mashina hokimlik zinasiga kirmaydi', near > l + 1 && near < l + 6, (near - l).toFixed(1) + ' m');
  // zina ustida turgan mashina yoki to'xtash joyi yo'q
  const D = rp.landmarks.flatMap((k) =>
      (man[k.id]?.deck || [])
        .filter((c) => Math.max(c[4], c[5]) >= 0.2 && Math.min(c[4], c[5]) < 1.4)
        .map((c) => [k.x + c[0], k.z + c[1], k.x + c[2], k.z + c[3], c[6] / 2]),
    ),
    on = (x, z) =>
      D.some(([a, b, c, e, w]) => {
        const k = (c - a) ** 2 + (e - b) ** 2 || 1,
          t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (e - b)) / k));
        return Math.hypot(x - a - t * (c - a), z - b - t * (e - b)) < w + 0.9;
      });
  let n = 0;
  for (let i = 0; i < d.parked.length; i += 4) n += on(d.parked[i], d.parked[i + 1]);
  for (const b of rp.businesses) for (const p of b.parking) n += on(...p.p);
  ok('zina ustida mashina turmaydi', n === 0, n);
  // har bir eshik oldidan piyoda ko'chaga chiqa oladi: qidiruv eng uzoq nuqtadan davom etadi
  const qamalgan = rp.businesses.filter((b) => {
    const [X, Z] = b.interaction.p,
      p = { x: X, z: Z, y: map.ground(X, Z, 1.9) },
      far = (q) => Math.hypot(q.x - X, q.z - Z),
      seen = new Set(),
      Q = [p];
    pushOut(map, p, 0.32, 1.75);
    while (Q.length && seen.size < 9000) {
      let m = 0;
      for (let i = 1; i < Q.length; i++) if (far(Q[i]) > far(Q[m])) m = i;
      const [e] = Q.splice(m, 1);
      if (far(e) > 40) return false;
      for (let a = 0; a < 8; a++) {
        const q = { ...e };
        for (let k = 0; k < 4; k++) {
          q.x += Math.cos((a * Math.PI) / 4) * 0.1;
          q.z += Math.sin((a * Math.PI) / 4) * 0.1;
          q.y = map.ground(q.x, q.z, q.y);
          pushOut(map, q, 0.32, 1.75);
        }
        const key = Math.round(q.x / 0.35) + ',' + Math.round(q.z / 0.35);
        if (!seen.has(key)) (seen.add(key), Q.push(q));
      }
    }
    return true;
  });
  ok('hamma eshikdan ko‘chaga chiqsa bo‘ladi', !qamalgan.length, qamalgan.map((b) => b.id).join(' '));
  const K = rp.businesses.filter(oshxona);
  ok(
    'kuryer oshxonalari: EVOS, Oqtepa Lavash, Bananza',
    ['EVOS', 'Oqtepa Lavash', 'Bananza'].every((m) => K.some((b) => b.name === m && b.model && taom(b))),
    K.map((b) => b.id).join(' '),
  );
}
console.log(bad ? `${bad} ta xato` : 'Hammasi joyida');
process.exit(bad ? 1 : 0);
