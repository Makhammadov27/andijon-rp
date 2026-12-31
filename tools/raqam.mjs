// Davlat raqamini mashinadagi o'z joyiga qo'yadi: node tools/raqam.mjs
// Haydaladigan (cars/*.glb) va ko'chadagi (kocha.glb) modellarni birga tuzatadi, qayta ishga tushirsa ham bo'ladi.
// Ko'chadagi modelda raqam umuman bo'lmasa (nexia2, k3, seal6), haydaladigan modeldan ko'chirib qo'shadi.
// Balandliklar blender/mashinalar.py dagi `plate` bilan bir xil bo'lsin.
import { readFileSync, writeFileSync } from 'node:fs';
// raqam markazining balandligi (m): old, orqa
const Y = {
  nexia2: [0.475, 0.835],
  nexia3: [0.385, null],
  damas: [0.5, 0.94],
  // bamperdagi nomer o'yig'i yoki taxtachasi
  cobalt: [null, 0.485],
  k5: [null, 0.425],
  k3: [0.532, 0.549],
  chazor: [null, 0.495],
  songplus: [0.6, 0.615],
  seal6: [0.545, 0.463],
};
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

// Raqam yuzasi: pastki chetidan yuqoriga (t: 0..1) va kuzovdan tashqariga (o)
const frame = (V, s) => {
  const ys = V.map((v) => v[1]),
    lo = Math.min(...ys),
    h = Math.max(...ys) - lo,
    z = (up) => V.find((v) => v[1] > lo + h / 2 === up)[2],
    zl = z(false),
    dz = z(true) - zl,
    L = Math.hypot(h, dz),
    N = [(-dz * s) / L, (h * s) / L],
    w = Math.max(...V.map((v) => v[0]));
  return {
    to: ([x, y, Z]) => {
      const o = (y - lo) * N[0] + (Z - zl) * N[1],
        t = ((y - lo) * h + (Z - zl) * dz) / (L * L);
      return Math.abs(x) < w + 0.002 && t > -0.01 && t < 1.01 && o > 0.001 && o < 0.006 ? [t, o] : null;
    },
    at: (x, [t, o]) => [x, lo + h * t + N[0] * o, zl + dz * t + N[1] * o],
    N: [0, ...N],
  };
};
let kocha = open('kocha.glb');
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
  const moved = [],
    text = []; // [eski yuza, yangi yuza]: ustidagi harflar uchun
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
      V = [...Array(P.a.count).keys()].filter(
        (i) => P.d[i * 3 + 2] * s > 0 && Math.abs(P.d[i * 3]) > 0.1, // k5 da nol o'lchamli ortiqcha bo'lak bor
      ),
      cy = V.reduce((q, i) => q + P.d[i * 3 + 1], 0) / V.length;
    const pts = () => V.map((i) => [...P.d.subarray(i * 3, i * 3 + 3)]),
      was = frame(pts(), s),
      // k5 harflari o'sha ortiqcha bo'lak bilan birga hisoblangan (cho'zilgan) yuzada terilgan
      all = [];
    for (let i = 0; i < P.d.length; i += 3) if (P.d[i + 2] * s > 0) all.push([...P.d.subarray(i, i + 3)]);
    const wide = all.length > V.length ? frame(all, s) : null;
    for (const i of V) {
      const old = [...P.d.subarray(i * 3, i * 3 + 3)],
        t = (Math.sign(old[1] - cy) * HH) / L,
        now = [old[0], y0 + t, s * (z0 + k * t)],
        nor = [0, -k / L, s / L];
      moved.push([old, now, nor]);
      P.d.set(now, i * 3);
      N.d.set(nor, i * 3);
    }
    const now = frame(pts(), s);
    text.push([was, now, s]);
    if (wide) text.push([wide, now, s]);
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
        if (!q) {
          for (const [was, now, s] of text) {
            const p = P.d[i + 2] * s > 0 && was.to(P.d.subarray(i, i + 3));
            if (!p) continue;
            P.d.set(now.at(P.d[i], p), i);
            N.d.set(now.N, i);
            break;
          }
          continue;
        }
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

// har bosqich faylga yoziladi va qayta ochiladi: `add` bitta accessorga bir marta qo'sha oladi
const next = () => {
  kocha.save();
  kocha = open('kocha.glb');
};
next();
// ko'cha modeliga yangi uchlar qo'shish
const append = (m, pos, nor, col, idx) => {
  const { attributes: A, indices } = m.primitives[0],
    a = kocha.arr(A.POSITION).a,
    c = kocha.arr(A.COLOR_0),
    k = c.d instanceof Float32Array ? 1 : 65535;
  kocha.add(
    indices,
    kocha.arr(indices).d.constructor.from(idx, (i) => i + a.count),
  );
  kocha.add(A.POSITION, Float32Array.from(pos));
  kocha.add(A.NORMAL, Float32Array.from(nor));
  kocha.add(
    A.COLOR_0,
    c.d.constructor.from(col, (v) => v * k),
  );
};
// ---------- ko'chadagi mashinalar raqamining yozuvi ----------
// Ko'cha modelida tekstura yo'q, shuning uchun harflar yuzada kichik to'rtburchaklar bilan teriladi (faqat yaqin LOD).
const TEXT = {
  malibu: '60 A 482 BD',
  onix: '60 O 715 MA',
  nexia2: '60 K 903 CA',
  nexia3: '60 S 164 FB',
  spark: '60 H 257 LA',
  damas: '60 L 295 YA',
  labo: '60 L 418 CA',
  avtobus: '60 B 214 AA',
  isuzu: '60 C 731 BA',
  tracker: '60 M 310 BA',
  captiva: '60 C 777 AA',
  chazor: '60 B 505 DA',
  songplus: '60 B 707 YA',
  seal6: '60 D 606 SA',
  cobalt: '60 K 412 FA',
  matiz: '60 H 184 KA',
  k3: '60 F 330 LA',
  k5: '60 A 555 MA',
  lacetti: '60 S 218 HA',
  gentra: '60 Y 842 CA',
};
const FONT = {
  0: '01110 10001 10001 10001 10001 10001 01110',
  1: '00100 01100 00100 00100 00100 00100 01110',
  2: '01110 10001 00001 00110 01000 10000 11111',
  3: '11110 00001 00001 01110 00001 00001 11110',
  4: '00010 00110 01010 10010 11111 00010 00010',
  5: '11111 10000 11110 00001 00001 10001 01110',
  6: '00110 01000 10000 11110 10001 10001 01110',
  7: '11111 00001 00010 00100 01000 01000 01000',
  8: '01110 10001 10001 01110 10001 10001 01110',
  9: '01110 10001 10001 01111 00001 00010 01100',
  A: '01110 10001 10001 11111 10001 10001 10001',
  B: '11110 10001 10001 11110 10001 10001 11110',
  C: '01110 10001 10000 10000 10000 10001 01110',
  D: '11110 10001 10001 10001 10001 10001 11110',
  F: '11111 10000 10000 11110 10000 10000 10000',
  H: '10001 10001 10001 11111 10001 10001 10001',
  K: '10001 10010 10100 11000 10100 10010 10001',
  L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001',
  O: '01110 10001 10001 10001 10001 10001 01110',
  S: '01111 10000 10000 01110 00001 00001 11110',
  Y: '10001 10001 01010 00100 00100 00100 00100',
};
for (const m of kocha.j.meshes) {
  const id = m.name.split('_')[0];
  if (!m.name.endsWith('yaqin_rest') || !TEXT[id] || m.extras?.raqam) continue;
  const car = open(id + '.glb');
  let P = null;
  for (const q of car.j.meshes)
    if (q.name === 'carbody')
      for (const p of q.primitives)
        if (car.j.materials[p.material].name === 'plate') P = car.arr(p.attributes.POSITION).d;
  const pos = [],
    nor = [],
    col = [],
    idx = [];
  for (const s of P ? [1, -1] : []) {
    const V = [];
    for (let i = 0; i < P.length; i += 3)
      if (P[i + 2] * s > 0 && Math.abs(P[i]) > 0.1) V.push([P[i], P[i + 1], P[i + 2]]);
    if (!V.length) continue;
    const lo = Math.min(...V.map((v) => v[1])),
      hi = Math.max(...V.map((v) => v[1])),
      zl = V.find((v) => v[1] < (lo + hi) / 2)[2],
      zh = V.find((v) => v[1] > (lo + hi) / 2)[2],
      w = Math.max(...V.map((v) => v[0])),
      h = hi - lo,
      L = Math.hypot(h, zh - zl),
      N = [0, (-(zh - zl) * s) / L, (h / L) * 1].map((v, i) => (i === 2 ? v * s : v));
    // (u, v): raqam yuzasida 0..1, chapdan o'ngga va pastdan yuqoriga
    const quad = (u0, u1, v0, v1, c, o = 0.003) => {
      const n = pos.length / 3;
      for (const [u, v] of [
        [u0, v0],
        [u1, v0],
        [u1, v1],
        [u0, v1],
      ]) {
        pos.push((u * 2 - 1) * w * s + N[0] * o, lo + h * v + N[1] * o, zl + (zh - zl) * v + N[2] * o);
        nor.push(...N);
        col.push(...c, 1);
      }
      idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    };
    const B = [0.012, 0.012, 0.012];
    for (const q of [
      [0, 1, 0, 0.05],
      [0, 1, 0.95, 1],
      [0, 0.011, 0, 1],
      [0.989, 1, 0, 1],
      [0.205, 0.216, 0, 1],
    ])
      quad(...q, B);
    const put = (t, u, px) => {
      for (const ch of t) {
        if (ch !== ' ')
          FONT[ch].split(' ').forEach((r, j) => {
            for (const k of r.matchAll(/1+/g))
              quad(
                u + k.index * px,
                u + (k.index + k[0].length) * px,
                0.17 + (6 - j) * 0.095,
                0.17 + (7 - j) * 0.095,
                B,
              );
          });
        u += ch === ' ' ? px * 2.6 : px * 6.2;
      }
    };
    put(TEXT[id].slice(0, 2), 0.035, 0.0135);
    put(TEXT[id].slice(3), 0.245, 0.0142);
    [
      [0.01, 0.45, 0.8],
      [0.8, 0.8, 0.8],
      [0.01, 0.4, 0.08],
    ].forEach((c, i) => quad(0.9, 0.97, 0.7 - i * 0.12, 0.82 - i * 0.12, c));
  }
  if (!pos.length) continue;
  append(m, pos, nor, col, idx);
  m.extras = { ...m.extras, raqam: TEXT[id] };
  console.log(m.name, TEXT[id], pos.length / 3, 'uch');
}
// ---------- damas farasi ----------
next();
// Ko'cha modelida fara soddalashtirilganda qirrali uchburchaklarga aylanib qolgan: ustiga silliq oyna qoplanadi.
for (const m of kocha.j.meshes) {
  if (m.name !== 'damas_yaqin_rest' || m.extras?.fara) continue;
  const car = open('damas.glb'),
    tris = [];
  for (const q of car.j.meshes)
    if (q.name === 'carbody')
      for (const p of q.primitives)
        if (car.j.materials[p.material].name !== 'plate')
          tris.push([car.arr(p.attributes.POSITION).d, car.arr(p.indices).d]);
  const front = (x, y) => {
    let best = -Infinity;
    for (const [d, I] of tris)
      for (let i = 0; i < I.length; i += 3) {
        const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3];
        if (d[a + 2] < 1.4) continue;
        const D = (d[b + 1] - d[c + 1]) * (d[a] - d[c]) + (d[c] - d[b]) * (d[a + 1] - d[c + 1]);
        if (Math.abs(D) < 1e-12) continue;
        const u = ((d[b + 1] - d[c + 1]) * (x - d[c]) + (d[c] - d[b]) * (y - d[c + 1])) / D,
          v = ((d[c + 1] - d[a + 1]) * (x - d[c]) + (d[a] - d[c]) * (y - d[c + 1])) / D;
        if (u < 0 || v < 0 || u + v > 1) continue;
        best = Math.max(best, u * d[a + 2] + v * d[b + 2] + (1 - u - v) * d[c + 2]);
      }
    return best;
  };
  const [X0, X1, Y0, Y1, NX, NY] = [0.292, 0.684, 0.806, 0.966, 28, 12],
    Z = (x, y) => Math.max(1.6, front(x, y)) + 0.012,
    pos = [],
    nor = [],
    col = [],
    idx = [];
  for (const s of [1, -1]) {
    const at = pos.length / 3;
    for (let j = 0; j <= NY; j++)
      for (let i = 0; i <= NX; i++) {
        const x = X0 + ((X1 - X0) * i) / NX,
          y = Y0 + ((Y1 - Y0) * j) / NY,
          z = Z(x * s, y),
          e = 0.012,
          gx = (Z(Math.min(X1, x + e) * s, y) - Z(Math.max(X0, x - e) * s, y)) / (2 * e),
          l = Math.hypot(gx, 0.15, 1),
          r = Math.hypot(x - 0.47, y - 0.886),
          rim = Math.min(i, NX - i, j, NY - j) === 0;
        pos.push(x * s, y, z);
        nor.push((-gx * s) / l, 0.15 / l, 1 / l);
        // qora hoshiya, kulrang oyna, o'rtaga qarab yorishadigan reflektor
        const k = Math.max(0, Math.min(1, (0.085 - r) / 0.06)),
          c = rim ? 0.03 : 0.3 + 0.5 * k * k * (3 - 2 * k);
        col.push(c, c * 1.01, c * 1.03, 1);
      }
    for (let j = 0; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        const a = at + j * (NX + 1) + i,
          q = [a, a + 1, a + NX + 2, a, a + NX + 2, a + NX + 1];
        idx.push(...(s > 0 ? q : [q[0], q[2], q[1], q[3], q[5], q[4]]));
      }
  }
  // sakrab ketgan nuqtalarni qo'shnilariga tenglash
  const z = pos.filter((_, i) => i % 3 === 2);
  z.forEach((v, i) => {
    const N = [i - 1, i + 1, i - NX - 1, i + NX + 1].map((k) => z[k]).filter((k) => k !== undefined);
    N.sort((a, b) => a - b);
    const q = N[N.length >> 1];
    if (Math.abs(v - q) > 0.02) pos[i * 3 + 2] = q;
  });
  append(m, pos, nor, col, idx);
  m.extras = { ...m.extras, fara: 1 };
  console.log(m.name, 'fara', idx.length / 3, 'uchburchak');
}
kocha.save();
