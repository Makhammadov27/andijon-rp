// Ob-havo va ichki xonalar tekshiruvi (brauzersiz)
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { Weather, WEATHER } from '../src/weather.js';
import { Room, roomKind, SIZE } from '../src/interior.js';
import { pushOut } from '../src/rp.js';
let bad = 0;
const ok = (n, c) => {
  console.log(c ? 'OK  ' : 'XATO', n);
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
console.log(bad ? `${bad} ta xato` : 'Hammasi joyida');
process.exit(bad ? 1 : 0);
