// Davlat raqamini mashinadagi o'z joyiga qo'yadi: node tools/raqam.mjs
// Haydaladigan (cars/*.glb) va ko'chadagi (kocha.glb) modellarni birga tuzatadi, qayta ishga tushirsa ham bo'ladi.
// Ko'chadagi modelda raqam umuman bo'lmasa (nexia2), haydaladigan modeldan ko'chirib qo'shadi.
// Balandliklar blender/mashinalar.py dagi `plate` bilan bir xil bo'lsin.
import { readFileSync, writeFileSync } from 'node:fs';
// raqam markazining balandligi (m): old, orqa
const Y = { nexia2: [0.475, 0.835], nexia3: [0.385, null], damas: [0.5, 0.94] };
const HW = 0.26, // yarim eni
  HH = 0.056, // yarim bo'yi
  GAP = 0.008; // kuzovdan masofa
const DIR = new URL('../public/models/cars/', import.meta.url);

function open(f) {
  const u = new URL(f, DIR),
    b = readFileSync(u),
    n = b.readUInt32LE(12),
    j = JSON.parse(b.subarray(20, 20 + n)),
    bin = 28 + n;
  const arr = (i) => {
    const a = j.accessors[i],
      v = j.bufferViews[a.bufferView],
      N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type],
      T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType],
      at = b.byteOffset + bin + (v.byteOffset || 0) + (a.byteOffset || 0),
      len = a.count * N * T.BYTES_PER_ELEMENT;
    const d = new T(b.buffer.slice(at, at + len));
    return { d, a, save: () => Buffer.from(d.buffer).copy(b, at - b.byteOffset) };
  };
  // accessor oxiriga qiymat qo'shish (saqlaganda yoziladi)
  const more = new Map();
  const add = (i, d) => more.set(i, Buffer.from(d.buffer, d.byteOffset, d.byteLength));
  // faylni saqlash: chegaralar (min/max) JSON ichida, qo'shilgan narsa bo'lsa BIN qismi qayta teriladi
  const save = () => {
    let rest = b.subarray(20 + n);
    if (more.size) {
      const L = [];
      let at = 0;
      j.bufferViews.forEach((v, i) => {
        // har accessorning o'z bufferView'i bor (Blender shunday yozadi)
        const k = j.accessors.findIndex((a) => a.bufferView === i),
          o = bin + (v.byteOffset || 0),
          q = [b.subarray(o, o + v.byteLength)];
        if (more.has(k)) {
          const a = j.accessors[k],
            size = v.byteLength / a.count;
          q.push(more.get(k));
          a.count += more.get(k).length / size;
        }
        const len = q.reduce((s, p) => s + p.length, 0),
          pad = (4 - (len % 4)) % 4;
        v.byteOffset = at;
        v.byteLength = len;
        L.push(...q, Buffer.alloc(pad));
        at += len + pad;
      });
      j.buffers[0].byteLength = at;
      const h = Buffer.alloc(8);
      h.writeUInt32LE(at, 0);
      h.write('BIN\0', 4, 'latin1');
      rest = Buffer.concat([h, ...L]);
    }
    let s = Buffer.from(JSON.stringify(j));
    s = Buffer.concat([s, Buffer.alloc((4 - (s.length % 4)) % 4, 32)]);
    const h = Buffer.alloc(20);
    b.copy(h, 0, 0, 20);
    h.writeUInt32LE(20 + s.length + rest.length, 8);
    h.writeUInt32LE(s.length, 12);
    writeFileSync(u, Buffer.concat([h, s, rest]));
  };
  return { j, arr, add, save };
}
const bounds = (P) => {
  P.a.min = [0, 1, 2].map((k) => P.d.reduce((m, v, i) => (i % 3 === k ? Math.min(m, v) : m), Infinity));
  P.a.max = [0, 1, 2].map((k) => P.d.reduce((m, v, i) => (i % 3 === k ? Math.max(m, v) : m), -Infinity));
};

const kocha = open('kocha.glb');
for (const id in Y) {
  const car = open(id + '.glb'),
    tris = [];
  let plate;
  for (const m of car.j.meshes)
    if (m.name === 'carbody')
      for (const p of m.primitives) {
        const P = car.arr(p.attributes.POSITION);
        if (car.j.materials[p.material].name === 'plate')
          plate = { P, N: car.arr(p.attributes.NORMAL), I: car.arr(p.indices).d };
        else tris.push([P.d, car.arr(p.indices).d]);
      }
  // (x, y) nuqtada kuzovning eng tashqi yuzasi; s: 1 old, -1 orqa
  const surface = (x, y, s) => {
    let best = -Infinity;
    for (const [d, I] of tris)
      for (let i = 0; i < I.length; i += 3) {
        const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3],
          D = (d[b + 1] - d[c + 1]) * (d[a] - d[c]) + (d[c] - d[b]) * (d[a + 1] - d[c + 1]);
        if (Math.abs(D) < 1e-12) continue;
        const u = ((d[b + 1] - d[c + 1]) * (x - d[c]) + (d[c] - d[b]) * (y - d[c + 1])) / D,
          v = ((d[c + 1] - d[a + 1]) * (x - d[c]) + (d[a] - d[c]) * (y - d[c + 1])) / D;
        if (u < 0 || v < 0 || u + v > 1) continue;
        best = Math.max(best, s * (u * d[a + 2] + v * d[b + 2] + (1 - u - v) * d[c + 2]));
      }
    return best;
  };
  const moved = [];
  for (const s of [1, -1]) {
    const y0 = Y[id][s > 0 ? 0 : 1];
    if (y0 === null) continue;
    // kuzov qiyaligiga moslash
    const S = [];
    for (let i = -4; i <= 4; i++)
      for (let k = -3; k <= 3; k++) {
        const y = (k / 3) * HH,
          z = surface((i / 4) * HW, y0 + y, s);
        if (z > 1) S.push([y, z]);
      }
    const my = S.reduce((q, p) => q + p[0], 0) / S.length,
      mz = S.reduce((q, p) => q + p[1], 0) / S.length;
    let k =
      S.reduce((q, p) => q + (p[0] - my) * (p[1] - mz), 0) / S.reduce((q, p) => q + (p[0] - my) ** 2, 0);
    k = Math.max(-0.35, Math.min(0.35, k));
    const z0 = Math.max(...S.map(([y, z]) => z - k * y)) + GAP,
      L = Math.hypot(1, k);
    const { P, N } = plate,
      V = [...Array(P.a.count).keys()].filter((i) => P.d[i * 3 + 2] * s > 0),
      cy = V.reduce((q, i) => q + P.d[i * 3 + 1], 0) / V.length;
    for (const i of V) {
      const old = [...P.d.subarray(i * 3, i * 3 + 3)],
        t = (Math.sign(old[1] - cy) * HH) / L,
        now = [old[0], y0 + t, s * (z0 + k * t)],
        nor = [0, -k / L, s / L];
      moved.push([old, now, nor]);
      P.d.set(now, i * 3);
      N.d.set(nor, i * 3);
    }
    console.log(
      id,
      s > 0 ? 'old' : 'orqa',
      'y',
      y0,
      'z',
      (s * z0).toFixed(3),
      'qiyalik',
      k.toFixed(2),
      'nuqta',
      S.length,
    );
  }
  plate.P.save();
  plate.N.save();
  bounds(plate.P);
  car.save();
  for (const m of kocha.j.meshes)
    if (m.name.startsWith(id) && m.name.endsWith('rest')) {
      const { attributes: A, indices } = m.primitives[0],
        P = kocha.arr(A.POSITION),
        N = kocha.arr(A.NORMAL);
      let n = 0;
      for (let i = 0; i < P.d.length; i += 3) {
        const q = moved.find(([o]) => Math.hypot(P.d[i] - o[0], P.d[i + 1] - o[1], P.d[i + 2] - o[2]) < 1e-3);
        if (!q) continue;
        P.d.set(q[1], i);
        N.d.set(q[2], i);
        n++;
      }
      P.save();
      N.save();
      bounds(P);
      if (!n) {
        const v = plate.P.a.count,
          c = kocha.arr(A.COLOR_0),
          k = c.d instanceof Float32Array ? 1 : 65535;
        kocha.add(A.POSITION, plate.P.d);
        for (const q of ['min', 'max']) P.a[q] = P.a[q].map((v, i) => Math[q](v, plate.P.a[q][i]));
        kocha.add(A.NORMAL, plate.N.d);
        kocha.add(
          A.COLOR_0,
          new c.d.constructor(v * 4).map((_, i) => (i % 4 === 3 ? 1 : 0.75) * k),
        );
        kocha.add(
          indices,
          kocha.arr(indices).d.constructor.from(plate.I, (i) => i + P.a.count),
        );
      }
      console.log('  ', m.name, n ? n + ' uch' : 'qo‘shildi');
    }
}
kocha.save();
