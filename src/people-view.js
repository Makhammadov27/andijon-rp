// Odamlarni chizish: yaqindagilar qo'l-oyog'i bilan yuradi, uzoqdagilar bitta yengil model.
import * as THREE from 'three';

const NEAR = 42,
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
  SHIRT = [
    0xf2f2ee, 0x2f4f7a, 0x7a2f33, 0x3b5a44, 0x8a8f96, 0x1f2226, 0xc9a26a, 0x5a7fa8, 0xd8d2c4, 0x64406e,
    0xb5653a, 0x9fb7c9,
  ],
  LEGS = [
    [1, 1, 1],
    [1.5, 1.55, 1.8],
    [2.1, 1.9, 1.5],
    [0.7, 0.7, 0.75],
  ];

export class PeopleView {
  constructor(scene, parts, far, max) {
    const inst = (g, m, n, shadow) => {
        const o = new THREE.InstancedMesh(g, m, n);
        o.frustumCulled = false;
        o.count = 0;
        o.castShadow = !!shadow;
        scene.add(o);
        return o;
      },
      mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.p = {};
    for (const [n, k] of Object.entries({
      tana: 1,
      bosh: 1,
      doppi: 1,
      yelka: 2,
      bilak: 2,
      son: 2,
      boldir: 2,
    }))
      this.p[n] = inst(parts[n], mat, max * k, true);
    this.far = far.map((g) => inst(g, mat, max));
  }
  // o'yinchi modeli (Walker.pose) bilan bir xil harakat
  one(p, t) {
    const k = clamp(p.v / 2.6, 0, 1),
      r = clamp((p.v - 3) / 4, 0, 1),
      A = k * (0.5 + r * 0.45),
      s = Math.sin(p.ph),
      c = Math.cos(p.ph),
      idle = 1 - k,
      f = p.fall || 0;
    E.set((-f * Math.PI) / 2, p.h, 0);
    M.compose(
      P.set(p.x, p.y + f * 0.13 - 0.03 * k + Math.abs(c) * 0.045 * k, p.z),
      Q.setFromEuler(E),
      S.setScalar(p.size),
    );
    const put = (n, m, col) => {
        const o = this.p[n],
          i = o.count++;
        o.setMatrixAt(i, m);
        if (col) o.setColorAt(i, C.set(col));
      },
      at = (out, par, x, y, z, rx, ry = 0, rz = 0) => {
        T.makeRotationFromEuler(E.set(rx, ry, rz)).setPosition(x, y, z);
        return out.multiplyMatrices(par, T);
      },
      shirt = SHIRT[p.look % SHIRT.length],
      L = LEGS[p.look % 7 < 4 ? 0 : p.look % LEGS.length];
    const talk = p.st === 'idle' && p.look % 3 === 0 ? Math.max(0, Math.sin(t * 0.7 + p.look)) : 0;
    at(J, M, 0, 0.97, 0, 0.03 + r * 0.16, s * k * 0.08);
    put('tana', J, shirt);
    at(K, J, 0, 0.59, 0.01, -r * 0.1, idle * 0.45 * Math.sin(t * 0.45 + p.look));
    put('bosh', K);
    if (p.look % 5 < 2) put('doppi', K);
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
      put('yelka', K, shirt);
      at(
        K,
        K.clone(),
        0,
        -0.28,
        0,
        -0.15 - k * 0.2 - r * 1.1 - (i ? talk * (1.1 + 0.25 * Math.sin(t * 5)) : 0),
      );
      put('bilak', K);
    }
    for (const i of [0, 1]) {
      const q = i ? -s : s,
        d = i ? -c : c;
      at(K, M, (i ? -1 : 1) * 0.095, 0.93, 0, -q * A - f * (i ? 0.5 : 0.1));
      this.p.son.setColorAt(this.p.son.count, C.setRGB(...L));
      put('son', K);
      at(K, K.clone(), 0, -0.43, 0, Math.max(0, d) * k * (0.7 + r * 0.9) + r * 0.25 + f * (i ? 0.8 : 0.2));
      this.p.boldir.setColorAt(this.p.boldir.count, C.setRGB(...L));
      put('boldir', K);
    }
  }
  update(all, cam, view, t) {
    const L = [...Object.values(this.p), ...this.far];
    for (const o of L) o.count = 0;
    for (const p of all) {
      const d = Math.hypot(p.x - cam.x, p.z - cam.z);
      if (d > FAR || (d > 20 && !view.sees(p.x, p.z, 2))) continue;
      if (d < NEAR || p.fall) this.one(p, t);
      else {
        const i = this.far[0].count;
        M.compose(P.set(p.x, p.y, p.z), Q.setFromEuler(E.set(0, p.h, 0)), S.setScalar(p.size));
        for (const o of this.far) {
          o.setMatrixAt(i, M);
          o.count = i + 1;
        }
        this.far[0].setColorAt(i, C.set(SHIRT[p.look % SHIRT.length]));
      }
    }
    for (const o of L) {
      o.visible = o.count > 0;
      if (!o.count) continue;
      o.instanceMatrix.needsUpdate = true;
      if (o.instanceColor) o.instanceColor.needsUpdate = true;
    }
  }
}
