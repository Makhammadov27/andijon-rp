// Oqimdagi mashinalarni chizish: har tur va uzoqlik uchun bitta InstancedMesh.
// Yaqindagi mashinaning g'ildiragi alohida aylanadi, chiroqlari kechasi va tormozda yonadi.
import * as THREE from 'three';
import { KINDS, specOf } from './katta.js';
import { bigLods, helpLods } from './katta-view.js';
import { dentable } from './avariya-view.js';
import { TURN } from './povorot.js';

const NEAR = 26, // shundan yaqinda batafsil model
  M = new THREE.Matrix4(),
  W = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(0, 0, 0, 'YXZ'),
  P = new THREE.Vector3(),
  ONE = new THREE.Vector3(1, 1, 1),
  C = new THREE.Color();
// oqimdagi mashina rangi
export const paintOf = (c) => c.paint ?? CC[c.color % CC.length];
const CC = [
  0xe9e9e4, 0xe9e9e4, 0xe9e9e4, 0xe9e9e4, 0xe4e4df, 0xf0f0ea, 0x9aa1a6, 0x8b9196, 0x0d0e10, 0x23262a,
  0x123c70, 0x6e0c14, 0x5c6b58, 0xb9a98a,
];

// Yig'ma modeldan g'ildiraklarni ajratadi: [kuzov, bitta g'ildirak (o'qi markazda)]
export function splitWheels(geo, s) {
  const g = geo.index ? geo.toNonIndexed() : geo,
    p = g.attributes.position,
    names = Object.keys(g.attributes),
    out = [[], []];
  for (let i = 0; i < p.count; i += 3) {
    let far = 0,
      x = 0,
      z = 0;
    for (let j = i; j < i + 3; j++) {
      x += p.getX(j) / 3;
      z += p.getZ(j) / 3;
    }
    const cz = Math.abs(z - s.zf) < Math.abs(z - s.zr) ? s.zf : s.zr;
    for (let j = i; j < i + 3; j++)
      far = Math.max(
        far,
        Math.hypot(p.getY(j) - s.R, p.getZ(j) - cz) / s.R,
        Math.abs(Math.abs(p.getX(j)) - s.x) > 0.2 ? 9 : 0,
      );
    // g'ildirakning hammasi bir xil: faqat chap oldingisi olinadi
    if (far > 1.03) out[0].push(i);
    else if (x > 0 && cz === s.zf) out[1].push(i);
  }
  const make = (L, dx, dy, dz) => {
    const o = new THREE.BufferGeometry();
    for (const n of names) {
      const a = g.attributes[n],
        k = a.itemSize,
        v = new Float32Array(L.length * 3 * k);
      L.forEach((i, t) => {
        for (let j = 0; j < 3; j++)
          for (let c = 0; c < k; c++) v[(t * 3 + j) * k + c] = a.getComponent(i + j, c);
      });
      o.setAttribute(n, new THREE.BufferAttribute(v, k));
    }
    return o.translate(dx, dy, dz);
  };
  return out[1].length < 20 ? [geo, null] : [make(out[0], 0, 0, 0), make(out[1], -s.x, -s.R, -s.zf)];
}

const quad = (w, h, x, y, z, back) => {
  const g = new THREE.PlaneGeometry(w, h);
  if (back) g.rotateY(Math.PI);
  return g.translate(x, y, z);
};
function join(L) {
  const n = L.reduce((s, g) => s + g.attributes.position.count, 0),
    p = new Float32Array(n * 3),
    u = new Float32Array(n * 2),
    I = [];
  let k = 0;
  for (const g of L) {
    p.set(g.attributes.position.array, k * 3);
    u.set(g.attributes.uv.array, k * 2);
    for (const i of g.index.array) I.push(i + k);
    k += g.attributes.position.count;
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.BufferAttribute(p, 3));
  o.setAttribute('uv', new THREE.BufferAttribute(u, 2));
  o.setIndex(I);
  return o;
}

// mashina ostidagi yumshoq soya
function blot() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const q = c.getContext('2d');
  q.fillStyle = '#fff';
  q.fillRect(0, 0, 64, 128);
  q.filter = 'blur(6px)';
  q.fillStyle = '#2a2a2a';
  q.fillRect(14, 15, 36, 98);
  return new THREE.CanvasTexture(c);
}

export class TrafficView {
  constructor(scene, world, max) {
    this.world = world;
    const inst = (g, m, n, shadow) => {
      const o = new THREE.InstancedMesh(g, m, n);
      o.frustumCulled = false;
      o.count = 0;
      o.castShadow = !!shadow;
      scene.add(o);
      return o;
    };
    const P0 = world.parked.m,
      ready = (L) => L?.length === 2 && L.every((q) => q[0] && q[1]);
    const soft = new Map(),
      // ezilishi mumkin bo'lgan nusxa: geometriyasi umumiy, faqat ezilgan joyi alohida
      crush = (g, m) => {
        const o = new THREE.BufferGeometry();
        o.index = g.index;
        for (const n in g.attributes) o.setAttribute(n, g.attributes[n]);
        for (const q of g.groups) o.addGroup(q.start, q.count, q.materialIndex);
        if (!soft.has(m)) soft.set(m, dentable(m));
        return [o, soft.get(m)];
      };
    this.K = KINDS.map((id, k) => {
      const s = specOf(k),
        own = world.A.lods[id] || helpLods(id, world.A.xizmat),
        // avtobus va yuk mashinasi: tayyor modeli bo'lmasa oddiysi
        L =
          P0[k] ||
          (ready(own) ? own : bigLods(s)).map((q, l) =>
            q.map((geometry, i) => ({ geometry, material: P0[0][l][i].material })),
          ),
        [body, wheel] = splitWheels(L[0][1].geometry, s),
        dint = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(
          THREE.DynamicDrawUsage,
        );
      const T = TURN[id];
      return {
        s,
        dint,
        // avariya chirog'ining joyi: old va orqa fonarning burilish qismi
        haz: [
          ['f', 1, s.head],
          ['r', -1, s.tail],
        ].map(([n, e, at]) => {
          const x = T ? T[n][0] + (T[n][1] - T[n][0]) * 0.4 : s.turn?.[n][0] || at?.[0] || s.W * 0.4,
            y = T ? (T[n][2] + T[n][3]) / 2 : s.turn?.[n][1] || at?.[1] || 0.8;
          // shu nuqtadagi kuzov yuzasi: shu'la havoda osilib qolmaydi
          let z = 0;
          for (const g of [L[0][0].geometry, body]) {
            const a = g.attributes.position;
            for (let i = 0; i < a.count; i++)
              if (Math.abs(a.getX(i) - x) < 0.1 && Math.abs(a.getY(i) - y) < 0.08)
                z = Math.max(z, a.getZ(i) * e);
          }
          return [x, y, e * ((z || (e > 0 ? s.front : s.rear)) + 0.02)];
        }),
        head: s.head && [...s.head, s.front + 0.1].slice(0, 3),
        tail: s.tail && [...s.tail, s.back || s.rear + 0.1].slice(0, 3),
        lod: L.map(([a, b], l) => {
          if (l) return [inst(a.geometry, a.material, max, true), inst(b.geometry, b.material, max)];
          const A = crush(a.geometry, a.material),
            B = crush(body, b.material);
          for (const [g] of [A, B]) g.setAttribute('dint', dint);
          return [inst(...A, max, true), inst(...B, max)];
        }),
        wheel: wheel && inst(wheel, L[0][1].material, max * 4),
      };
    });
    const glow = (color) =>
      new THREE.MeshBasicMaterial({
        color,
        map: world.glowMat.map,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
    // o'lchami 1 bo'lgan mashina uchun, keyin turiga qarab cho'ziladi
    this.head = inst(
      join([
        quad(0.5, 0.42, 0.37, 0.68, 0.5),
        quad(0.5, 0.42, -0.37, 0.68, 0.5),
        new THREE.PlaneGeometry(2.6, 2.4).rotateX(-Math.PI / 2).translate(0, 0.05, 1.5),
      ]),
      glow(0xffe9c0),
      max,
    );
    this.tail = inst(
      join([quad(0.34, 0.3, 0.4, 0.82, -0.5, 1), quad(0.34, 0.3, -0.4, 0.82, -0.5, 1)]),
      glow(0xff2412),
      max,
    );
    this.haz = inst(new THREE.PlaneGeometry(0.34, 0.26), glow(0xff8a14), max * 2);
    this.head.renderOrder = this.tail.renderOrder = this.haz.renderOrder = 5;
    this.under = inst(
      new THREE.PlaneGeometry(1.5, 1.24).rotateX(-Math.PI / 2).translate(0, 0.035, 0),
      new THREE.MeshBasicMaterial({
        map: blot(),
        blending: THREE.MultiplyBlending,
        premultipliedAlpha: true,
        transparent: true,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
      max,
    );
    this.under.renderOrder = 2;
  }
  update(cars, cam, t = 0) {
    const { world } = this,
      night = world.t?.night || 0;
    for (const k of this.K) {
      for (const L of k.lod) for (const o of L) o.count = 0;
      if (k.wheel) k.wheel.count = 0;
    }
    this.head.count = this.tail.count = this.under.count = this.haz.count = 0;
    for (const c of cars) {
      if (c.inside) continue; // o'yinchi shu avtobusning ichida: o'rniga salon chiziladi
      const d = Math.hypot(c.x - cam.x, c.z - cam.z);
      if (d > world.far || (!world.view.sees(c.x, c.z, c.spec.big ? 9 : 5) && d > 40)) continue;
      const k = this.K[c.kind],
        L = k.lod[d < NEAR || !k.lod[1] ? 0 : 1],
        gone = Math.max(c.fade || 0, c.rise || 0), // ishi tugagan xizmat mashinasi so'nib yo'qoladi
        i = L[0].count;
      if (gone > 0.5 && L !== k.lod[0]) continue;
      Q.setFromEuler(E.set(c.pitch, c.h, 0));
      M.compose(P.set(c.x, c.y, c.z), Q, ONE);
      for (const o of L) {
        o.setMatrixAt(i, M);
        o.count = i + 1;
      }
      if (L === k.lod[0]) {
        const q = c.dint;
        k.dint.setXYZ(i, q ? q[0] : 0, q ? q[1] : 0, gone ? -gone : q ? q[2] : 0);
      }
      // avariya chirog'i
      if (c.haz && (t + c.id * 0.13) % 0.8 < 0.44)
        for (const [x, y, z] of k.haz)
          for (const e of [1, -1]) {
            Q.setFromEuler(E.set(0, z < 0 ? Math.PI : 0, 0));
            W.compose(P.set(x * e, y, z), Q, ONE).premultiply(M);
            if (this.haz.count < this.haz.instanceMatrix.count) this.haz.setMatrixAt(this.haz.count++, W);
          }
      L[0].setColorAt(i, C.set(paintOf(c)));
      if (L === k.lod[0] && k.wheel && gone < 0.5)
        for (const [x, z] of [
          [k.s.x, k.s.zf],
          [-k.s.x, k.s.zf],
          [k.s.x, k.s.zr],
          [-k.s.x, k.s.zr],
        ]) {
          const st = z > 0 ? Math.max(-0.5, Math.min(0.5, c.steer || 0)) : 0;
          // o'ng tomondagisi 180° buriladi, aylanishi teskari bo'ladi
          Q.setFromEuler(E.set((x < 0 ? -1 : 1) * c.spin, (x < 0 ? Math.PI : 0) + st, 0));
          W.compose(P.set(x, k.s.R, z), Q, ONE).premultiply(M);
          k.wheel.setMatrixAt(k.wheel.count++, W);
        }
      // to: chiroqning joyi [x, y, z] (cars.js va katta.js da). Soya mashina o'lchamida cho'ziladi
      const lit = (o, a, to, x0, y0) => {
        if (to) W.makeScale(to[0] / x0, to[1] / y0, Math.abs(to[2]) * 2).setPosition(0, 0, 0);
        else W.makeScale(k.s.W, 1, k.s.L).setPosition(0, 0, (k.s.front - k.s.rear) / 2);
        o.setMatrixAt(o.count, W.premultiply(M));
        o.setColorAt(o.count++, C.setScalar(a));
      };
      if (gone > 0.4) continue;
      if (d < 90) lit(this.under, 1);
      if (night > 0.05) lit(this.head, night * 0.7, k.head, 0.37, 0.68);
      if (c.brake || night > 0.05) lit(this.tail, c.brake ? 1 : 0.42 * night, k.tail, 0.4, 0.82);
    }
    const flush = (o) => {
      o.visible = o.count > 0;
      if (!o.count) return;
      o.instanceMatrix.needsUpdate = true;
      if (o.instanceColor) o.instanceColor.needsUpdate = true;
    };
    for (const k of this.K) {
      if (k.lod[0][0].count) k.dint.needsUpdate = true;
      for (const L of k.lod) L.forEach(flush);
      if (k.wheel) flush(k.wheel);
    }
    flush(this.head);
    flush(this.tail);
    flush(this.haz);
    flush(this.under);
  }
}
