// Avariya joyidagi buyumlarni chizish: xizmat.glb dagi konus, uchburchak, to'siq va uzilgan qismlar.
// Mantig'i: src/avariya-joyi.js. Modeli yuklanmagan bo'lsa hech narsa chizilmaydi.
import * as THREE from 'three';
import { PROP } from './avariya-joyi.js';

const KIND = ['konus', 'uchburchak', 'tosiq', 'siniq_bamper', 'siniq_oyna', 'siniq_kapot'],
  M = new THREE.Matrix4(),
  W = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(0, 0, 0, 'YXZ'),
  P = new THREE.Vector3(),
  S = new THREE.Vector3(),
  C = new THREE.Color();

export class PropsView {
  constructor(scene, xizmat, glow) {
    const lam = new THREE.MeshLambertMaterial({ vertexColors: true }),
      inst = (g, m, shadow) => {
        const o = new THREE.InstancedMesh(g, m, PROP.max);
        o.frustumCulled = false;
        o.castShadow = o.receiveShadow = !!shadow;
        o.visible = false;
        o.count = 0;
        scene.add(o);
        return o;
      };
    this.L = {};
    for (const k of KIND) if (xizmat[k]) this.L[k] = inst(xizmat[k], lam, true);
    if (xizmat.tosiq_nur) {
      // to'siqdagi sariq chiroqlar: o'zi va shu'lasi
      this.nur = inst(
        xizmat.tosiq_nur,
        new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
      );
      this.halo = inst(
        new THREE.PlaneGeometry(0.7, 0.7),
        new THREE.MeshBasicMaterial({
          map: glow,
          color: 0xff9a1a,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      this.halo.renderOrder = 5;
    }
  }
  get ready() {
    return !!this.L.konus;
  }
  update(all, cam, t) {
    const L = [...Object.values(this.L), this.nur, this.halo].filter(Boolean);
    for (const o of L) o.count = 0;
    for (const p of all) {
      const o = this.L[p.kind];
      if (!o || Math.hypot(p.x - cam.x, p.z - cam.z) > 150) continue;
      // yiqilgani yonboshlaydi: yerga botib qolmasin
      const lift = p.down && !p.bit ? Math.sin(p.pitch) * (p.kind === 'konus' ? 0.17 : 0.06) : 0.01;
      Q.setFromEuler(E.set(p.pitch, p.h, 0));
      M.compose(P.set(p.x, p.y + lift, p.z), Q, S.setScalar(Math.max(0.01, p.up)));
      o.setMatrixAt(o.count, M);
      o.setColorAt(o.count++, C.set(p.paint ?? 0xffffff));
      if (p.kind !== 'tosiq' || !this.nur) continue;
      const on = t % 1 < 0.5;
      this.nur.setMatrixAt(this.nur.count, M);
      this.nur.setColorAt(this.nur.count++, C.setScalar(on ? 1.3 : 0.3));
      if (!on || this.halo.count > PROP.max - 2) continue;
      for (const x of [0.72, -0.72]) {
        P.set(x, 0.99, 0).applyMatrix4(M);
        W.makeRotationY(Math.atan2(cam.x - P.x, cam.z - P.z)).setPosition(P);
        this.halo.setMatrixAt(this.halo.count++, W);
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
