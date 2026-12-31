// Ichki xonalar yangi jihoz modellari bilan: yo'l ochiqmi, modellar kelishilgan nom va o'lchamdami (brauzersiz)
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { Room, roomKind } from '../src/interior.js';
import { pushOut } from '../src/rp.js';
let bad = 0;
const ok = (n, c, i = '') => {
  console.log(c ? 'OK  ' : 'XATO', n, i);
  if (!c) bad++;
};
// nomi: [eni, balandligi, chuqurligi, uchburchak chegarasi, _nur qismi bormi]
export const XONA = {
  javon_baland: [0.9, 2.3, 0.46, 400],
  javon_past: [0.9, 1.4, 0.46, 400],
  peshtaxta: [1, 1.04, 0.74, 400],
  kassa: [0.4, 0.4, 0.35, 700, 1],
  muzlatgich: [0.75, 2, 0.65, 1200, 1],
  kiyim_ilgich: [1.6, 1.5, 0.5, 1200],
  ...Object.fromEntries(
    'ovqat ichimlik dori elektronika gozallik ehtiyot gul zargarlik kiyim'
      .split(' ')
      .map((n) => ['mol_' + n, [0.84, 0.34, 0.32, 250]]),
  ),
  stol_kafe: [0.88, 0.76, 0.88, 700],
  stul: [0.42, 0.99, 0.44, 400],
  qahva_mashina: [0.6, 0.46, 0.42, 700],
  vitrina: [1.1, 0.42, 0.4, 700, 1],
  choy: [0.4, 0.3, 0.4, 700],
  taom_osh: [0.35, 0.2, 0.35, 700],
  taom_lavash: [0.35, 0.2, 0.35, 700],
  taom_burger: [0.35, 0.2, 0.35, 700],
  lampa: [0.4, 1.05, 0.4, 700, 1],
  osimlik: [0.6, 1.2, 0.6, 700],
  bankomat: [0.75, 1.75, 0.6, 700, 1],
  kutish: [0.55, 0.85, 0.55, 400],
  navbat: [1.6, 0.95, 0.28, 700],
  karavot: [1.7, 0.95, 2.1, 1200],
  televizor: [1.8, 1.4, 0.42, 700, 1],
  shkaf: [1.5, 2.2, 0.6, 700],
  gilam: [3.2, 0.03, 2.4, 1200],
  xontaxta: [1.1, 0.6, 0.75, 700],
  korpacha: [2.6, 0.55, 0.75, 1200],
  sandiq: [1.1, 1.3, 0.6, 1200],
  divan: [1.9, 0.85, 0.85, 700],
};
// balandligi taxminiy aytilganlar: faqat chegaradan oshmasin
const LOOSE = /^(mol_|choy|taom_|lampa|osimlik|xontaxta)/;

const ctx = new Proxy(
  {},
  { get: (o, k) => (k === 'measureText' ? () => ({ width: 100 }) : (o[k] ?? (() => {}))), set: () => true },
);
globalThis.document = { createElement: () => ({ getContext: () => ctx, width: 0, height: 0 }) };
const solid = (w, h, d, y = h / 2) => {
    const g = new THREE.BoxGeometry(w, h, d).translate(0, y, 0);
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(72).fill(1), 3));
    return g;
  },
  xona = {};
for (const [n, [w, h, d, , nur]] of Object.entries(XONA)) {
  const y = n === 'lampa' ? -h / 2 : h / 2;
  xona[n] = solid(w, h, d, y);
  if (n === 'osimlik') xona[n].scale(0.7, 1, 0.7); // dumaloq: burilganda burchagi chiqmaydi
  if (nur) xona[n + '_nur'] = solid(w / 2, h / 2, d / 2, y);
  xona[n].userData.n = n;
  if (nur) xona[n + '_nur'].userData.n = n;
}
const { businesses } = JSON.parse(readFileSync(new URL('../public/rp.json', import.meta.url))),
  types = [...new Set(businesses.map((b) => b.type))].filter((t) => roomKind({ type: t })),
  used = new Set(),
  part = () => solid(0.2, 0.4, 0.2, 0),
  folk = {
    ayol: Object.fromEntries(
      ['tana', 'etak', 'bosh', 'yelka', 'bilak', 'son', 'boldir', 'uzoq'].map((n) => [n, part()]),
    ),
  };
for (const type of types) {
  const b = businesses.find((q) => q.type === type),
    sc = new THREE.Scene(),
    r = new Room(sc, {
      b,
      man: [part(), part()],
      lods: { a: [[part(), part()]] },
      night: 0,
      xona,
      folk,
    }),
    S = r.S,
    free = (x, z) => !pushOut(r, { x: r.x + x, z: r.z + z, y: r.y }, 0.32, 1.75);
  const Q = [[0, S.f - 2.9]],
    was = new Set();
  let desk = false,
    door = false;
  while (Q.length) {
    const [x, z] = Q.pop();
    desk ||= Math.hypot(x, z) < 1;
    door ||= r.atDoor(r.x + x, r.z + z);
    for (const [i, j] of [
      [0.2, 0],
      [-0.2, 0],
      [0, 0.2],
      [0, -0.2],
    ]) {
      const n = [x + i, z + j],
        k = n.map((v) => v.toFixed(1)).join();
      if (was.has(k) || Math.abs(n[0]) > S.w || n[1] > S.f || n[1] < -S.b || !free(...n)) continue;
      was.add(k);
      Q.push(n);
    }
  }
  // jihoz devordan chiqib ketmasin
  const out = new Set(),
    B = new THREE.Box3(),
    M = new THREE.Matrix4();
  r.group.traverse((m) => {
    if (!m.isInstancedMesh) return;
    const n = m.geometry.userData.n;
    used.add(n);
    m.geometry.computeBoundingBox();
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, M);
      B.copy(m.geometry.boundingBox).applyMatrix4(M);
      const e = 0.03;
      if (
        B.min.x < -S.w - e ||
        B.max.x > S.w + e ||
        B.min.z < -S.b - e ||
        B.max.z > S.f + e ||
        B.max.y > S.h + e
      )
        out.add(n);
    }
  });
  ok(`${type}: kassa va eshikka yo‘l bor`, free(0, S.f - 2.9) && desk && door);
  ok(`${type}: jihozlar devor ichida`, !out.size, [...out].join(' '));
  const own = Object.values(xona);
  let killed = 0;
  own.forEach((g) => g.addEventListener('dispose', () => killed++));
  r.close();
  ok(`${type}: yopilganda asl modellar qoladi`, !killed && !sc.children.length);
}
const idle = Object.keys(XONA).filter((n) => !used.has(n) && !['taom_burger', 'mol_ichimlik'].includes(n));
ok('hamma jihoz qayerdadir ishlatiladi', !idle.length, idle.join(' '));

// ---------- tayyor fayllar ----------
const read = (n) => {
  const u = new URL(`../public/models/${n}.glb`, import.meta.url);
  if (!existsSync(u)) return null;
  const f = readFileSync(u),
    j = JSON.parse(f.subarray(20, 20 + f.readUInt32LE(12)).toString()),
    o = {};
  for (const q of j.nodes) {
    if (q.mesh === undefined) continue;
    const s = { min: [9, 9, 9], max: [-9, -9, -9], tri: 0, plain: !q.translation && !q.rotation && !q.scale };
    for (const p of j.meshes[q.mesh].primitives) {
      const a = j.accessors[p.attributes.POSITION];
      s.tri += (p.indices === undefined ? a.count : j.accessors[p.indices].count) / 3;
      s.plain &&= p.attributes.COLOR_0 !== undefined;
      for (let i = 0; i < 3; i++) {
        s.min[i] = Math.min(s.min[i], a.min[i]);
        s.max[i] = Math.max(s.max[i], a.max[i]);
      }
    }
    o[q.name] = s;
  }
  return o;
};
const X = read('xona');
if (X)
  for (const [n, [w, h, d, tri, nur]] of Object.entries(XONA)) {
    const s = X[n];
    if (!s || (nur && !X[n + '_nur'])) {
      ok(`${n}: modeli bor`, false);
      continue;
    }
    const all = [s, X[n + '_nur']].filter(Boolean),
      e = [0, 1, 2].map((i) => Math.max(...all.map((q) => q.max[i])) - Math.min(...all.map((q) => q.min[i]))),
      loose = LOOSE.test(n),
      fits = [w, h, d].every((v, i) => e[i] < v * 1.08 + 0.02 && (loose || e[i] > v * 0.85 - 0.02)),
      foot = n === 'lampa' ? s.max[1] < 0.02 : Math.abs(s.min[1]) < 0.02;
    ok(
      `${n}: o‘lchami, tagi va og‘irligi joyida`,
      fits && foot && s.plain && all.reduce((a, q) => a + q.tri, 0) <= tri * 1.05,
      e.map((v) => v.toFixed(2)).join(' x ') + ', ' + s.tri,
    );
  }
// matolar tepadan ko'rinsin: yuzi teskari aylangan bo'lsa, o'yinda pol ko'rinib qoladi
if (X) {
  const f = readFileSync(new URL('../public/models/xona.glb', import.meta.url)),
    n = f.readUInt32LE(12),
    j = JSON.parse(f.subarray(20, 20 + n).toString()),
    get = (i) => {
      const a = j.accessors[i],
        v = j.bufferViews[a.bufferView],
        vec = a.type === 'VEC3',
        size = a.componentType === 5123 ? 2 : 4,
        st = v.byteStride || (vec ? 12 : size),
        o = 28 + n + (v.byteOffset || 0) + (a.byteOffset || 0);
      return Array.from({ length: a.count }, (_, k) =>
        vec
          ? [0, 4, 8].map((q) => f.readFloatLE(o + k * st + q))
          : size === 2
            ? f.readUInt16LE(o + k * st)
            : f.readUInt32LE(o + k * st),
      );
    };
  for (const [name, x, z, y] of [
    ['gilam', 0.37, 0.55, 0.016],
    ['karavot', 0.3, 0.4, 0.52],
    ['xontaxta', 0.4, 0.05, 0.371],
    ['korpacha', 0.35, 0.25, 0.1],
  ]) {
    let top = -1;
    for (const p of j.meshes[j.nodes.find((q) => q.name === name).mesh].primitives) {
      const P = get(p.attributes.POSITION),
        I = get(p.indices);
      for (let i = 0; i < I.length; i += 3) {
        const [a, b, c] = [P[I[i]], P[I[i + 1]], P[I[i + 2]]],
          up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
        if (up < 1e-9) continue;
        const u = ((z - a[2]) * (c[0] - a[0]) - (x - a[0]) * (c[2] - a[2])) / up,
          w = ((b[2] - a[2]) * (x - a[0]) - (b[0] - a[0]) * (z - a[2])) / up;
        if (u >= 0 && w >= 0 && u + w <= 1) top = Math.max(top, a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * w);
      }
    }
    ok(`${name}: matosi tepadan ko‘rinadi`, top > y, top.toFixed(3) + ' m');
  }
}
const L = read('chiroq');
if (L)
  for (const [n, h, tri] of [
    ['chiroq_oddiy', 8, 700],
    ['chiroq_tilla', 8.1, 700],
    ['chiroq_yashil', 7.7, 700],
    ['chiroq_qosh', 9.6, 700],
    ['favvora_kichik', 1.42, 2500],
    ['favvora_katta', 1.42, 2500],
  ]) {
    const s = L[n],
      lamp = n.startsWith('chiroq');
    ok(
      `${n}: o‘lchami va og‘irligi joyida`,
      s && s.plain && Math.abs(s.max[1] - h) < 0.35 && s.tri <= tri && (!lamp || L[n + '_uzoq']?.tri <= 130),
      s ? s.max[1].toFixed(2) + ' m, ' + s.tri : 'yo‘q',
    );
  }
console.log(bad ? `${bad} ta xato` : 'Hammasi joyida');
process.exit(bad ? 1 : 0);
