// Odamlarni chizish: yaqindagilar qo'l-oyog'i bilan yuradi, uzoqdagilar bitta yengil model.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { KINDS } from './odamlar.js';
import { ajrat, qachon } from './soya.js';

const NEAR = 42,
  SOYA = 26, // shundan uzoqdagi odamning soyasi bir necha piksel: chizilmaydi
  FAR = 125,
  M = new THREE.Matrix4(),
  T = new THREE.Matrix4(),
  J = new THREE.Matrix4(),
  K = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(0, 0, 0, 'YXZ'),
  P = new THREE.Vector3(),
  S = new THREE.Vector3(),
  C = new THREE.Color(),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  LEGS = [
    [1, 1, 1],
    [1.5, 1.55, 1.8],
    [2.1, 1.9, 1.5],
    [0.7, 0.7, 0.75],
  ];

// Yaqindagi odam 12 bo'lakdan iborat, lekin bir turdagi hamma odam bitta buyruqda chiziladi: bo'laklar
// bitta geometriyaga yig'ilgan, har bo'lakning joyi (3 satrli matritsa) va kiyim rangi teksturadan o'qiladi.
const SLOT = {
    tana: [0],
    etak: [1],
    bosh: [2],
    doppi: [3],
    yelka: [4, 5],
    bilak: [6, 7],
    son: [8, 9],
    boldir: [10, 11],
  },
  WIDE = 38, // 12 bo'lak x 3 satr + ko'ylak va shim rangi
  ROWS = 96,
  CLOTH = { tana: 1, etak: 1, yelka: 1 };

// Kiyim rangi faqat oq va kulrang joylarga tushadi: teri, kamar va poyabzal o'z rangida qoladi.
const GRAY = `bool gray( vec3 c ) {
  float hi = max( c.r, max( c.g, c.b ) ), lo = min( c.r, min( c.g, c.b ) );
  return lo > .12 && hi - lo < .06;
}`;
const posed = (m, tex) => {
  m.onBeforeCompile = (s) => {
    s.uniforms.uPose = { value: tex };
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform highp sampler2D uPose;
        attribute vec2 part;
        attribute float row;
        ${GRAY}
        vec4 cell( int i ) { return texelFetch( uPose, ivec2( i, int( row + .5 ) ), 0 ); }
        mat4 pose() {
          int i = int( part.x + .5 ) * 3;
          return transpose( mat4( cell( i ), cell( i + 1 ), cell( i + 2 ), vec4( 0., 0., 0., 1. ) ) );
        }`,
      )
      .replace(
        '#include <color_vertex>',
        `vColor = vec4( color, 1. );
        if ( part.y > 1.5 ) vColor.rgb *= cell( 37 ).rgb;
        else if ( part.y > .5 && gray( color ) ) vColor.rgb *= cell( 36 ).rgb;`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\nobjectNormal = mat3( pose() ) * objectNormal;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed = ( pose() * vec4( position, 1. ) ).xyz;',
      );
  };
  m.customProgramCacheKey = () => 'odam' + m.type;
  return m;
};
// uzoqdagi yaxlit model: faqat bo'yindan pasti bo'yaladi (oq soqol yoki ro'mol emas)
const dyed = () => {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GRAY).replace(
      '#include <color_vertex>',
      `vColor = vec4( color.rgb, 1. );
      #ifdef USE_INSTANCING_COLOR
        if ( position.y < 1.47 && gray( color.rgb ) ) vColor.rgb *= instanceColor;
      #endif`,
    );
  };
  m.customProgramCacheKey = () => 'odam-uzoq';
  return m;
};
// bir turning bo'laklari -> bitta geometriya
function join(kit, legs) {
  const P = [],
    N = [],
    C3 = [],
    A = [];
  for (const [n, slots] of Object.entries(SLOT)) {
    if (!kit[n]) continue;
    const g = kit[n].index ? kit[n].toNonIndexed() : kit[n],
      { position: p, normal: m, color: c } = g.attributes,
      paint = CLOTH[n] ? 1 : legs && (n === 'son' || n === 'boldir') ? 2 : 0;
    for (const s of slots)
      for (let i = 0; i < p.count; i++) {
        P.push(p.getX(i), p.getY(i), p.getZ(i));
        N.push(m.getX(i), m.getY(i), m.getZ(i));
        C3.push(c.getX(i), c.getY(i), c.getZ(i));
        A.push(s, paint);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C3, 3));
  g.setAttribute('part', new THREE.Float32BufferAttribute(A, 2));
  const v = mergeVertices(g, 1e-5),
    o = new THREE.InstancedBufferGeometry();
  o.setIndex(v.index);
  for (const k in v.attributes) o.setAttribute(k, v.attributes[k]);
  o.setAttribute('row', new THREE.InstancedBufferAttribute(new Float32Array(ROWS), 1));
  o.instanceCount = 0;
  return o;
}

export class PeopleView {
  // kits: { erkak: { tana, bosh, ..., uzoq }, ayol: { ..., etak } }
  constructor(scene, kits, max) {
    this.d = new Float32Array(WIDE * ROWS * 4);
    this.tex = new THREE.DataTexture(this.d, WIDE, ROWS, THREE.RGBAFormat, THREE.FloatType);
    const mat = posed(new THREE.MeshLambertMaterial({ vertexColors: true }), this.tex),
      depth = posed(new THREE.MeshDepthMaterial(), this.tex),
      far = dyed();
    this.k = {};
    this.rest = [];
    for (const [kind, kit] of Object.entries(kits)) {
      const near = new THREE.Mesh(join(kit, KINDS[kind].legs), mat),
        uzoq = new THREE.InstancedMesh(kit.uzoq, far, max);
      near.customDepthMaterial = depth;
      near.castShadow = true;
      uzoq.frustumCulled = false;
      near.matrixAutoUpdate = uzoq.matrixAutoUpdate = false;
      // soyasi kerak bo'lganlar qator boshida turadi
      const g = near.geometry;
      g.userData.n = g.userData.sh = 0;
      qachon(
        near,
        () => g.userData.n > 0,
        () => g.userData.sh > 0,
      );
      near.onBeforeShadow = () => {
        g.instanceCount = g.userData.sh;
      };
      near.onAfterShadow = () => {
        g.instanceCount = g.userData.n;
      };
      near.visible = uzoq.visible = false;
      uzoq.setColorAt(0, C.set(0xffffff));
      ajrat(uzoq);
      scene.add(near, uzoq);
      this.k[kind] = { near, uzoq, etak: !!kit.etak, doppi: !!kit.doppi };
    }
  }
  // o'yinchi modeli (Walker.pose) bilan bir xil harakat
  one(p, t) {
    const k = clamp(p.v / 2.6, 0, 1),
      r = clamp((p.v - 3) / 4, 0, 1),
      // etakda qadam kaltaroq
      A = k * (0.5 + r * 0.45) * (this.k[p.kind].etak ? 0.7 : 1),
      s = Math.sin(p.ph),
      c = Math.cos(p.ph),
      idle = 1 - k,
      D = KINDS[p.kind],
      B = this.k[p.kind],
      f = p.fall || 0;
    E.set((-f * Math.PI) / 2, p.h, 0);
    M.compose(
      P.set(p.x, p.y + f * 0.13 - 0.03 * k + Math.abs(c) * 0.045 * k, p.z),
      Q.setFromEuler(E),
      S.setScalar(p.size),
    );
    const g = B.near.geometry,
      row = this.rows++,
      o = row * WIDE * 4,
      D4 = this.d;
    g.attributes.row.array[g.instanceCount++] = row;
    D4.fill(0, o, o + WIDE * 4);
    const put = (slot, m) => {
        const e = m.elements;
        for (let r = 0, q = o + slot * 12; r < 3; r++) for (let c = 0; c < 4; c++) D4[q++] = e[r + c * 4];
      },
      at = (out, par, x, y, z, rx, ry = 0, rz = 0) => {
        T.makeRotationFromEuler(E.set(rx, ry, rz)).setPosition(x, y, z);
        return out.multiplyMatrices(par, T);
      },
      L = LEGS[p.look % 7 < 4 ? 0 : p.look % LEGS.length];
    C.set(D.cloth[p.look % D.cloth.length]).toArray(D4, o + 144);
    D4.set(L, o + 148);
    const talk = p.st === 'idle' && p.look % 3 === 0 ? Math.max(0, Math.sin(t * 0.7 + p.look)) : 0;
    at(J, M, 0, 0.97, 0, 0.03 + r * 0.16 + (D.lean || 0), s * k * 0.08);
    put(0, J);
    if (B.etak) {
      // etak oyoq bilan birga oldinga-orqaga kengayadi
      at(K, M, 0, 0.97, 0, 0.02 + r * 0.05, s * k * 0.08);
      put(1, K.scale(P.set(1, 1, 1 + Math.abs(s) * A * 0.6)));
    }
    at(K, J, 0, 0.59, 0.01, -r * 0.1 - (D.lean || 0) * 0.8, idle * 0.45 * Math.sin(t * 0.45 + p.look));
    put(2, K);
    if (B.doppi && p.look % 5 < 2) put(3, K);
    for (const i of [0, 1]) {
      const e = i ? -1 : 1,
        q = i ? s : -s;
      at(
        K,
        J,
        e * 0.205,
        0.45,
        0,
        -q * A * 0.8 + idle * 0.03 * Math.sin(t * 1.6 + p.look) - (i ? talk * 0.5 : 0) - f * 0.3,
        0,
        e * (0.07 + f * 0.5),
      );
      put(4 + i, K);
      at(
        K,
        K.clone(),
        0,
        -0.28,
        0,
        -0.15 - k * 0.2 - r * 1.1 - (i ? talk * (1.1 + 0.25 * Math.sin(t * 5)) : 0),
      );
      put(6 + i, K);
    }
    for (const i of [0, 1]) {
      const q = i ? -s : s,
        d = i ? -c : c;
      at(K, M, (i ? -1 : 1) * 0.095, 0.93, 0, -q * A - f * (i ? 0.5 : 0.1));
      put(8 + i, K);
      at(K, K.clone(), 0, -0.43, 0, Math.max(0, d) * k * (0.7 + r * 0.9) + r * 0.25 + f * (i ? 0.8 : 0.2));
      put(10 + i, K);
    }
  }
  update(all, cam, view, t) {
    this.rows = 0;
    for (const k in this.k) this.k[k].uzoq.count = this.k[k].near.geometry.instanceCount = 0;
    const rest = this.rest;
    rest.length = 0;
    // avval soyasi tushadigan yaqinlar
    for (const p of all) {
      const d = Math.hypot(p.x - cam.x, p.z - cam.z);
      if (d > FAR || (d > 20 && !view.sees(p.x, p.z, 2))) continue;
      if (d < SOYA && this.rows < ROWS) this.one(p, t);
      else rest.push(p, d);
    }
    for (const k in this.k) {
      const g = this.k[k].near.geometry;
      g.userData.sh = g.instanceCount;
    }
    for (let i = 0; i < rest.length; i += 2) {
      const p = rest[i];
      if ((rest[i + 1] < NEAR || p.fall) && this.rows < ROWS) this.one(p, t);
      else {
        const o = this.k[p.kind].uzoq,
          Z = KINDS[p.kind].cloth;
        if (o.count >= o.instanceMatrix.count) continue;
        M.compose(P.set(p.x, p.y, p.z), Q.setFromEuler(E.set(0, p.h, 0)), S.setScalar(p.size));
        o.setMatrixAt(o.count, M);
        o.setColorAt(o.count++, C.set(Z[p.look % Z.length]));
      }
    }
    if (this.rows) this.tex.needsUpdate = true;
    for (const { near, uzoq: o } of Object.values(this.k)) {
      const g = near.geometry;
      g.userData.n = g.instanceCount;
      if ((near.visible = g.instanceCount > 0)) g.attributes.row.needsUpdate = true;
      if (!(o.visible = o.count > 0)) continue;
      // faqat ishlatilgan qismi videokartaga yuboriladi
      for (const a of [o.instanceMatrix, o.instanceColor]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, o.count * a.itemSize);
        a.needsUpdate = true;
      }
    }
  }
}
