// Butun shahar bitta GLB: node tools/export-city.mjs <tekstura papkasi> [lod]. Geometriya o'yindagi generatorning o'zidan olinadi (bir xil seed).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import * as THREE from 'three';
import { CityMap } from '../src/map.js';
import { TALL } from '../src/trees.js';
import {
  groundFlat,
  Solid,
  styleOf,
  addBuilding,
  addFence,
  addKerb,
  addMedian,
  addPipe,
  buildBridge,
} from '../src/citygeo.js';
const root = new URL('../', import.meta.url),
  TEX = process.argv[2],
  LOD = +(process.argv[3] ?? 1),
  J = (f) => JSON.parse(readFileSync(new URL('public/' + f, root)));
const d = J('andijon.json'),
  rp = J('rp.json');
new CityMap(d); // ko'prik chekkalari shu yerda hisoblanadi
const FAC = [
    'f_house',
    'f_flat',
    'f_office',
    'f_shop',
    'g_shifer',
    'g_bitumen',
    'f_fence',
    'f_gate',
    'g_concrete',
    'g_asphalt',
    'f_brick',
    'f_modern',
    'f_classic',
    'f_glass',
    'f_frame',
    'f_garage',
    'f_school',
  ],
  GND = [
    'g_asphalt',
    'g_paver',
    'g_soil',
    'g_grass',
    'g_concrete',
    'g_gravel',
    null,
    'g_grass',
    'g_soil',
    'g_concrete',
  ],
  GS = [4, 2.4, 5, 3, 4, 3, 1, 3, 5, 4];
const g = {
    asset: { version: '2.0', generator: 'Andijon RP' },
    scene: 0,
    scenes: [{ name: 'Andijon', nodes: [] }],
    nodes: [],
    meshes: [],
    materials: [],
    textures: [],
    images: [],
    samplers: [{ wrapS: 10497, wrapT: 10497, magFilter: 9729, minFilter: 9987 }],
    accessors: [],
    bufferViews: [],
    buffers: [],
  },
  bin = [];
let off = 0,
  tris = 0;
const view = (a, target) => {
  const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength),
    pad = (4 - (b.length % 4)) % 4;
  bin.push(b, Buffer.alloc(pad));
  g.bufferViews.push({
    buffer: 0,
    byteOffset: off,
    byteLength: b.length,
    ...(target ? { target } : {}),
    ...(target === 34962 && a.stride ? { byteStride: a.stride } : {}),
  });
  off += b.length + pad;
  return g.bufferViews.length - 1;
};
const acc = (a, type, comp, count, o = {}) => {
  g.accessors.push({
    bufferView: view(a, type === 'SCALAR' ? 34963 : 34962),
    componentType: comp,
    count,
    type,
    ...o,
  });
  return g.accessors.length - 1;
};
const mats = new Map(),
  material = (key, o, img) => {
    if (mats.has(key)) return mats.get(key);
    const m = { name: key, pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.9, ...o } };
    if (img) {
      g.images.push({
        name: img,
        mimeType: 'image/jpeg',
        bufferView: view(readFileSync(TEX + '/' + img + '.jpg')),
      });
      g.textures.push({ source: g.images.length - 1, sampler: 0 });
      m.pbrMetallicRoughness.baseColorTexture = { index: g.textures.length - 1 };
    }
    g.materials.push(m);
    mats.set(key, g.materials.length - 1);
    return g.materials.length - 1;
  };
class Prim {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.c = [];
    this.i = [];
    this.k = 0;
  }
  out(m) {
    const n = this.k,
      P = new Float32Array(this.p),
      mn = [1e9, 1e9, 1e9],
      mx = [-1e9, -1e9, -1e9];
    for (let i = 0; i < P.length; i++) {
      const a = i % 3;
      if (P[i] < mn[a]) mn[a] = P[i];
      if (P[i] > mx[a]) mx[a] = P[i];
    }
    const N = new Int8Array(n * 4);
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) N[i * 4 + a] = this.n[i * 3 + a] * 127;
    N.stride = 4;
    const cl = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      for (let a = 0; a < 3; a++)
        cl[i * 4 + a] = Math.max(0, Math.min(255, Math.round(this.c[i * 3 + a] * 255)));
      cl[i * 4 + 3] = 255;
    }
    const at = {
      POSITION: acc(P, 'VEC3', 5126, n, { min: mn.map(Math.fround), max: mx.map(Math.fround) }),
      NORMAL: acc(N, 'VEC3', 5120, n, { normalized: true }),
      COLOR_0: acc(cl, 'VEC4', 5121, n, { normalized: true }),
    };
    if (this.u.length) at.TEXCOORD_0 = acc(new Float32Array(this.u), 'VEC2', 5126, n);
    tris += this.i.length / 3;
    return {
      attributes: at,
      indices: acc(
        n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i),
        'SCALAR',
        n > 65535 ? 5125 : 5123,
        this.i.length,
      ),
      material: m,
    };
  }
}
const node = (name, prims, extra = {}) => {
  if (!prims.length) return;
  g.meshes.push({ name, primitives: prims });
  g.nodes.push({ name, mesh: g.meshes.length - 1, ...extra });
  g.scenes[0].nodes.push(g.nodes.length - 1);
};
const split = (tri, layOf, fill, matOf) => {
  const L = new Map();
  for (let i = 0; i < tri.length; i += 3) {
    const l = layOf(tri[i]);
    let q = L.get(l);
    if (!q) L.set(l, (q = { m: new Map(), q: new Prim() }));
    for (let j = 0; j < 3; j++) {
      const v = tri[i + j];
      let k = q.m.get(v);
      if (k === undefined) {
        k = q.q.k++;
        q.m.set(v, k);
        fill(q.q, v, l);
      }
      q.q.i.push(k);
    }
  }
  return [...L].map(([l, q]) => q.q.out(matOf(l)));
};
{
  // yer: qatlamlar ustma-ust tushmasligi uchun chizilish tartibi bo'yicha bir necha santimetr ko'tariladi
  const f = groundFlat(d, rp),
    T = [];
  for (let i = 0; i < f.i.length; i += 3) {
    const [a, b, c] = [f.i[i], f.i[i + 1], f.i[i + 2]],
      s =
        (f.p[b * 3] - f.p[a * 3]) * (f.p[c * 3 + 2] - f.p[a * 3 + 2]) -
        (f.p[b * 3 + 2] - f.p[a * 3 + 2]) * (f.p[c * 3] - f.p[a * 3]);
    T.push(a, ...(s > 0 ? [c, b] : [b, c]));
  }
  node(
    'yer',
    split(
      T,
      (v) => f.l[v],
      (q, v, l) => {
        const x = f.p[v * 3],
          z = f.p[v * 3 + 2];
        q.p.push(x, v < 4 ? -0.3 : -0.06 + (0.16 * v) / f.n, z);
        q.n.push(0, 1, 0);
        q.u.push(x / GS[l], z / GS[l]);
        for (let a = 0; a < 3; a++) q.c.push(f.c[v * 3 + a] / (l === 0 ? 2.2 : 1.12));
      },
      (l) => material('yer_' + (GND[l] || 'chiziq'), {}, GND[l]),
    ),
  );
}
const solidNode = (name, s) =>
  node(
    name,
    split(
      s.i,
      (v) => s.t[v * 4 + 2],
      (q, v) => {
        q.p.push(s.p[v * 3], s.p[v * 3 + 1] < 0.03 ? -0.35 : s.p[v * 3 + 1], s.p[v * 3 + 2]);
        q.n.push(s.n[v * 4] / 127, s.n[v * 4 + 1] / 127, s.n[v * 4 + 2] / 127);
        q.u.push(s.t[v * 4] * 0.25, 1 - s.t[v * 4 + 1] * 0.25);
        q.c.push(s.c[v * 4] / 255, s.c[v * 4 + 1] / 255, s.c[v * 4 + 2] / 255);
      },
      (l) => material(FAC[l], { roughnessFactor: FAC[l] === 'f_glass' ? 0.35 : 0.88 }, FAC[l]),
    ),
  );
{
  const T = new Map(),
    at = (x, z) => {
      const k = Math.floor((x + 1813) / 640) + '_' + Math.floor((z + 1361) / 640);
      let s = T.get(k);
      s || T.set(k, (s = new Solid()));
      return s;
    };
  d.buildings.forEach((b, i) => addBuilding(at(b[3], b[4]), b, i + 1, styleOf(d, i), LOD));
  for (let i = 0; i < d.fences.length; i += 5) addFence(at(d.fences[i], d.fences[i + 1]), d.fences, i);
  for (let i = 0; i < d.kerbs.length; i += 5) addKerb(at(d.kerbs[i], d.kerbs[i + 1]), d.kerbs, i);
  for (let i = 0; i < rp.pipe.length; i += 4) addPipe(at(rp.pipe[i], rp.pipe[i + 1]), rp.pipe, i, 1);
  for (const m of rp.medians)
    for (let i = 2; i < m.p.length; i += 2)
      addMedian(at(m.p[i], m.p[i + 1]), [m.p[i - 2], m.p[i - 1]], [m.p[i], m.p[i + 1]], m.w, i / 2, LOD);
  for (const [k, s] of T) solidNode('dahalar_' + k, s);
  const br = new Solid();
  buildBridge(d, br);
  solidNode('yol_koprigi', br);
}
const PBR = {
  m_metall: [0.5, 0.35],
  m_oyna: [0.12, 0.2],
  m_granit: [0.45, 0],
  m_bronza: [0.4, 0.7],
  m_yozuv: [0.6, 0],
};
for (const l of rp.landmarks) {
  // har biri alohida nom bilan
  const f = new URL('public/models/b/' + l.id + '.glb', root);
  if (!existsSync(f)) continue;
  const b = readFileSync(f),
    jl = b.readUInt32LE(12),
    j = JSON.parse(b.subarray(20, 20 + jl)),
    B = b.subarray(28 + jl),
    R = (i) => {
      const a = j.accessors[i],
        v = j.bufferViews[a.bufferView],
        n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type],
        [S, rd, mx] = {
          5126: [4, 'readFloatLE', 1],
          5125: [4, 'readUInt32LE', 1],
          5123: [2, 'readUInt16LE', 65535],
          5121: [1, 'readUInt8', 255],
          5120: [1, 'readInt8', 127],
        }[a.componentType],
        st = v.byteStride || S * n,
        o = (v.byteOffset || 0) + (a.byteOffset || 0),
        r = new Float64Array(a.count * n);
      for (let k = 0; k < a.count; k++)
        for (let c = 0; c < n; c++) r[k * n + c] = B[rd](o + k * st + c * S) / (a.normalized ? mx : 1);
      return [r, n, a.count];
    };
  const want = 'LOD' + (l.ref === 'taxminiy' ? 2 : 1),
    N = [];
  const walk = (i, on) => {
    const q = j.nodes[i],
      h = on || q.name === want;
    if (h && q.mesh !== undefined) N.push(q.mesh);
    for (const c of q.children || []) walk(c, h);
  };
  for (const i of j.scenes[0].nodes) walk(i, false);
  const prims = [];
  for (const m of N)
    for (const p of j.meshes[m].primitives) {
      const [P, , n] = R(p.attributes.POSITION),
        [Q] = R(p.attributes.NORMAL),
        K = p.attributes.COLOR_0 !== undefined ? R(p.attributes.COLOR_0) : null,
        [I] = R(p.indices),
        q = new Prim(),
        mn = j.materials[p.material].name,
        [r, mt] = PBR[mn] || [0.88, 0];
      for (let i = 0; i < P.length; i++) q.p.push(i % 3 === 1 && P[i] < 0.03 ? -0.35 : P[i]);
      for (const v of Q) q.n.push(v);
      for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) q.c.push(K ? K[0][i * K[1] + a] : 0.8);
      for (const v of I) q.i.push(v);
      q.k = n;
      prims.push(q.out(material(mn, { roughnessFactor: r, metallicFactor: mt })));
    }
  node(l.id, prims, { translation: [l.x, 0, l.z], extras: { nom: l.name, tur: l.t, model: l.ref } });
}
{
  const q = new Prim(),
    S = [new THREE.IcosahedronGeometry(1, 0), new THREE.ConeGeometry(1, 2.3, 7)].map((x) =>
      x.index ? x.toNonIndexed() : x,
    ),
    put = (P, N, col, f) => {
      for (let i = 0; i < P.count; i++) {
        q.p.push(...f(P.getX(i), P.getY(i), P.getZ(i)));
        q.n.push(N.getX(i), N.getY(i), N.getZ(i));
        q.c.push(...col);
        q.i.push(q.k++);
      }
    },
    tr = new THREE.CylinderGeometry(0.12, 0.17, 1, 5, 1, true).toNonIndexed(),
    T = d.trees;
  for (let i = 0; i < T.length; i += 4) {
    const [x, z, k, s] = T.slice(i, i + 4),
      H = [9, 12, 6.4, 10][k] * s * TALL[k],
      w = [3.4, 1.2, 2.5, 2.4][k] * s,
      h = (Math.sin(i) + 1) * 0.02,
      b = k === 3 ? 0.18 : 0.26,
      y = (H * (1 - b)) / 2;
    put(tr.attributes.position, tr.attributes.normal, [0.3, 0.22, 0.15], (a, c, e) => [
      x + a * s,
      (c + 0.5) * H * 0.4,
      z + e * s,
    ]);
    const g0 = S[k === 3 ? 1 : 0];
    put(
      g0.attributes.position,
      g0.attributes.normal,
      k === 3 ? [0.03, 0.12, 0.04] : [0.07 + h, 0.2 + h, 0.03],
      (a, c, e) => [x + a * w, H * b + y + (c / (k === 3 ? 1.15 : 1)) * y, z + e * w],
    );
  }
  node('daraxtlar', [q.out(material('daraxt', {}))]);
}
g.buffers.push({ byteLength: off });
let js = Buffer.from(JSON.stringify(g));
js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 32)]);
const body = Buffer.concat(bin),
  head = Buffer.alloc(20),
  h2 = Buffer.alloc(8);
head.write('glTF', 0);
head.writeUInt32LE(2, 4);
head.writeUInt32LE(28 + js.length + body.length, 8);
head.writeUInt32LE(js.length, 12);
head.write('JSON', 16);
h2.writeUInt32LE(body.length, 0);
h2.write('BIN\0', 4);
mkdirSync(new URL('export/', root), { recursive: true });
writeFileSync(new URL('export/andijon-shahar.glb', root), Buffer.concat([head, js, h2, body]));
console.log(
  'andijon-shahar.glb',
  ((28 + js.length + body.length) / 1e6).toFixed(1),
  'MB',
  tris,
  'uchburchak',
  g.nodes.length,
  'obyekt',
  g.materials.length,
  'material',
);
