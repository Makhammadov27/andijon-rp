// Mashina modellari: davlat raqami kuzov yuzasida, burilish va orqa chiroqlar fonarning ustida (brauzersiz)
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { CARS } from '../src/cars.js';
import { TURN, cut } from '../src/povorot.js';
let bad = 0;
const ok = (n, c, i = '') => {
  console.log(c ? 'OK  ' : 'XATO', n, i);
  if (!c) bad++;
};
const read = (f) => {
  const b = readFileSync(new URL('../public/models/' + f, import.meta.url)),
    n = b.readUInt32LE(12),
    j = JSON.parse(b.subarray(20, 20 + n));
  const get = (i) => {
    const a = j.accessors[i],
      v = j.bufferViews[a.bufferView],
      N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type],
      T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType],
      o = b.byteOffset + 28 + n + (v.byteOffset || 0) + (a.byteOffset || 0);
    return new T(b.buffer.slice(o, o + a.count * N * T.BYTES_PER_ELEMENT));
  };
  return { j, get };
};
const LIGHT = /^(tail|tailtex|lens|head|headtex|amber|reflector|chrome)$/,
  // bamperda nomer joyi bor mashinalar: orqa raqamning balandligi
  LOW = { cobalt: 0.485, k5: 0.425, chazor: 0.495, songplus: 0.615, seal6: 0.463 },
  street = read('cars/kocha.glb');

for (const id in CARS) {
  const s = CARS[id],
    { j, get } = read(id === 'asaka' ? 'asaka.glb' : `cars/${id}.glb`),
    parts = [];
  for (const m of j.meshes)
    if (m.name === 'carbody' || id === 'asaka')
      for (const p of m.primitives) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(get(p.attributes.POSITION), 3));
        g.setIndex(new THREE.BufferAttribute(get(p.indices), 1));
        parts.push({ geometry: g, material: { name: j.materials[p.material].name } });
      }
  // burilish chirog'i har to'rt burchakda bor
  const near = { f: (z) => z > s.front - 0.95, r: (z) => z < 0.95 - s.rear };
  const none = ['f', 'r'].flatMap((k) =>
    [1, -1].filter((e) => !cut(parts, TURN[id][k], e, near[k])).map((e) => k + e),
  );
  ok(`${id}: to‘rtala burilish chirog‘i`, !none.length, none.join());
  // oqimdagi qizil va oq shu'la fonarga tegib turadi
  for (const [n, [x, y, z], e] of [
    ['old', s.head, 1],
    ['orqa', s.tail, -1],
  ]) {
    let best = 9;
    for (const q of parts) {
      if (!LIGHT.test(q.material.name)) continue;
      const a = q.geometry.attributes.position;
      for (let i = 0; i < a.count; i++)
        best = Math.min(best, Math.hypot(a.getX(i) - x, a.getY(i) - y, (a.getZ(i) - z * e) * 0.5));
    }
    ok(`${id}: ${n} shu’la fonarda`, best < 0.18, best.toFixed(2) + ' m');
  }
  // raqam: kuzovga botmagan va undan uzoqda ham emas
  const P = parts.find((q) => q.material.name === 'plate')?.geometry.attributes.position.array;
  if (!P) continue;
  for (const e of [1, -1]) {
    const V = [];
    for (let i = 0; i < P.length; i += 3)
      if (P[i + 2] * e > 0 && Math.abs(P[i]) > 0.1) V.push([P[i], P[i + 1], P[i + 2]]);
    if (!V.length) continue;
    const y = V.reduce((q, v) => q + v[1], 0) / V.length,
      z = V.reduce((q, v) => q + v[2], 0) / V.length,
      rays = [-0.2, -0.1, 0, 0.1, 0.2].flatMap((x) =>
        [-0.05, 0, 0.05].map(
          (d) => new THREE.Raycaster(new THREE.Vector3(x, y + d, e * 9), new THREE.Vector3(0, 0, -e)),
        ),
      );
    let far = Infinity;
    for (const q of parts) {
      if (q.material.name === 'plate') continue;
      const m = new THREE.Mesh(q.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
      // panjara ustidagi raqam: eng yaqin to'sin hisobga olinadi
      for (const r of rays) far = Math.min(far, r.intersectObject(m)[0]?.distance ?? Infinity);
    }
    const gap = (z * e - (9 - far)) * 1000;
    ok(`${id}: ${e > 0 ? 'old' : 'orqa'} raqam yuzada`, gap > -25 && gap < 80, `${gap.toFixed(0)} mm`);
    if (e < 0 && LOW[id]) ok(`${id}: orqa raqam bamperda`, Math.abs(y - LOW[id]) < 0.01, y.toFixed(3));
    // ko'chadagi nusxada ham shu joyda, harflari bilan
    if (id === 'asaka') continue;
    const S = street.j.meshes.find((m) => m.name === id + '_yaqin_rest'),
      A = street.get(S.primitives[0].attributes.POSITION);
    let same = 0,
      text = 0;
    for (let i = 0; i < A.length; i += 3) {
      if (V.some((v) => Math.hypot(A[i] - v[0], A[i + 1] - v[1], A[i + 2] - v[2]) < 2e-3)) same++;
      else if (
        Math.abs(A[i]) < 0.262 &&
        Math.abs(A[i + 1] - y) < 0.057 &&
        Math.abs(A[i + 2] * e - z * e) < 0.03
      )
        text++;
    }
    ok(
      `${id}: ko‘chada ${e > 0 ? 'old' : 'orqa'} raqam va harflar`,
      same >= 4 && text > 200,
      `${same}, ${text}`,
    );
  }
}
console.log(bad ? `\n${bad} ta xato` : '\nHammasi joyida');
process.exit(bad ? 1 : 0);
