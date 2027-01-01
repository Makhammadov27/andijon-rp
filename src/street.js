// Ko'cha jihozlari geometriyasi: hammasi GPU instancing bilan chiziladi
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { C } from './citygeo.js';
const paint = (g, col) => {
  g = g.index ? g.toNonIndexed() : g;
  g.deleteAttribute('uv');
  const c = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < c.length; i += 3) c.set(col, i);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
};
export const trunk = (h, r, col, n = 6, k = 0.62) =>
  paint(new THREE.CylinderGeometry(r * k, r, h, n, 1, true).translate(0, h / 2, 0), col);
export const box = (w, h, d, x, y, z, col) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), col);
const ball = (r, x, y, z, col, n = 7) => paint(new THREE.SphereGeometry(r, n, 5).translate(x, y, z), col),
  rod = (a, b, r, col, n = 5) => {
    const A = new THREE.Vector3(...a),
      B = new THREE.Vector3(...b),
      d = B.clone().sub(A),
      g = new THREE.CylinderGeometry(r, r, d.length(), n, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    return paint(g, col);
  };
const W = C(0xf4f1e2),
  ring = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2, i)).flat();
// chiroqlar: oddiy, tilla gulsafsar (Amir Temur), yashil gul (Bobur shoh), qo'sh shoxli (Mashrab)
export function lampGeos() {
  const gr = C(0x7f878c),
    au = C(0xb8892c),
    gn = C(0x1f7a4a),
    st = C(0x9aa2a6),
    petal = (a, h, r, c, up) => [
      rod([0, h - 0.5, 0], [Math.sin(a) * r * 0.75, h - 0.1, Math.cos(a) * r * 0.75], 0.05, c),
      rod(
        [Math.sin(a) * r * 0.75, h - 0.1, Math.cos(a) * r * 0.75],
        [Math.sin(a) * r, h + up, Math.cos(a) * r],
        0.05,
        c,
      ),
      ball(0.17, Math.sin(a) * r, h + up + 0.14, Math.cos(a) * r, W),
    ];
  return [
    mergeGeometries([
      trunk(8, 0.1, gr, 6),
      box(0.09, 0.09, 2.2, 0, 7.95, 1, gr),
      box(0.3, 0.12, 0.7, 0, 7.92, 2.1, C(0xdadfe2)),
    ]),
    mergeGeometries([
      trunk(6.9, 0.13, au, 8),
      trunk(0.9, 0.26, au, 8, 0.5),
      ball(0.2, 0, 3.2, 0, au),
      ...ring(5, (a) => petal(a, 7, 0.95, au, 0.75)),
      ball(0.24, 0, 7.9, 0, W),
      rod([0, 6.8, 0], [0, 7.8, 0], 0.05, au),
    ]),
    mergeGeometries([
      trunk(6.6, 0.12, gn, 8),
      trunk(0.8, 0.24, gn, 8, 0.5),
      ...ring(4, (a) => petal(a, 6.8, 0.8, gn, 0.35)),
      ...ring(6, (a) => [rod([0, 6.4, 0], [Math.sin(a) * 0.5, 7.5, Math.cos(a) * 0.5], 0.04, C(0x37a868))]),
      ball(0.22, 0, 7.5, 0, W),
    ]),
    mergeGeometries([
      trunk(9.6, 0.13, st, 7),
      ...[1, -1].flatMap((s) => [
        ...[0, 0.28, 0.56].map((k) =>
          rod([0, 7.6 + k * 1.8, 0], [0, 8.9 + k * 0.9, s * (2.4 - k * 0.5)], 0.04, st),
        ),
        box(0.3, 0.12, 0.8, 0, 8.88, s * 2.5, C(0xe4e8ea)),
      ]),
    ]),
    // bog' chirog'i: ingichka qora ustun, yassi gardish
    mergeGeometries([
      trunk(3.5, 0.055, C(0x1d2023), 8, 0.9),
      trunk(0.12, 0.13, C(0x1d2023), 10, 1),
      paint(new THREE.CylinderGeometry(0.36, 0.3, 0.07, 18).translate(0, 3.58, 0), C(0x1d2023)),
      paint(new THREE.CylinderGeometry(0.27, 0.27, 0.03, 18).translate(0, 3.53, 0), W),
    ]),
  ];
}
// bog'dagi zamonaviy skameyka: beton oyoqli, yog'och taxtali
export function orindiqGeo() {
  const wood = C(0xa8713f),
    bt = C(0xc9c6bf);
  return mergeGeometries([
    ...[-0.78, 0.78].map((x) => box(0.26, 0.42, 0.56, x, 0.21, 0, bt)),
    ...[0, 1, 2, 3].map((i) => box(1.98, 0.05, 0.115, 0, 0.445, -0.2 + i * 0.135, wood)),
    ...[0, 1, 2].map((i) => box(1.98, 0.1, 0.04, 0, 0.62 + i * 0.13, -0.3 - i * 0.025, wood)),
    ...[-0.78, 0.78].map((x) => box(0.05, 0.46, 0.05, x, 0.66, -0.34, C(0x26292c))),
  ]);
}
// 0 skameyka, 1 urna, 2 belgi ustuni, 3 ko'cha nomi ustuni, 4 bekat, 5 reklama, 6 svetofor
export function propGeos() {
  const wood = C(0x8a5a32),
    ir = C(0x26292c),
    gr = C(0x8d9498),
    bl = C(0x0b4c9c),
    gl = C(0x9fb8c4);
  return [
    mergeGeometries([
      ...[0, 1, 2].map((i) => box(1.7, 0.05, 0.12, 0, 0.46, -0.16 + i * 0.16, wood)),
      ...[0, 1].map((i) => box(1.7, 0.12, 0.05, 0, 0.66 + i * 0.18, -0.29, wood)),
      ...[-0.7, 0.7].flatMap((x) => [
        box(0.06, 0.44, 0.42, x, 0.22, 0, ir),
        box(0.06, 0.5, 0.05, x, 0.68, -0.32, ir),
      ]),
    ]),
    mergeGeometries([trunk(0.75, 0.2, C(0x2f6b45), 8, 1.15), box(0.05, 0.8, 0.05, 0.24, 0.4, 0, ir)]),
    mergeGeometries([trunk(2.9, 0.035, gr, 6, 1)]),
    mergeGeometries([trunk(3.1, 0.04, gr, 6, 1)]),
    mergeGeometries([
      box(5.4, 0.12, 2, 0, 2.55, 0, bl),
      box(5.4, 0.3, 0.06, 0, 2.42, 1, bl),
      ...[-2.6, 2.6].flatMap((x) => [
        box(0.09, 2.5, 0.09, x, 1.25, -0.85, gr),
        box(0.09, 2.5, 0.09, x, 1.25, 0.85, gr),
      ]),
      box(5.1, 1.7, 0.04, 0, 1.35, -0.87, gl),
      box(0.04, 1.7, 1.2, -2.6, 1.35, -0.2, gl),
      box(4, 0.06, 0.4, 0, 0.48, -0.55, wood),
      ...[-1.7, 0, 1.7].map((x) => box(0.06, 0.46, 0.34, x, 0.23, -0.55, ir)),
      box(6, 0.1, 2.6, 0, 0.05, 0, C(0xb9b5ac)),
    ]),
    mergeGeometries([
      trunk(3.7, 0.2, gr, 8, 0.9),
      box(6.2, 3.2, 0.24, 0, 5.1, 0, C(0x33373b)),
      box(6.4, 0.08, 0.7, 0, 3.4, 0, gr),
    ]),
    mergeGeometries([
      trunk(3.3, 0.07, C(0xd8d8d2), 7, 1),
      box(0.36, 1.05, 0.26, 0, 3.35, 0, C(0x15171a)),
      ...[0, 1, 2].map((i) => box(0.3, 0.03, 0.2, 0, 3.83 - i * 0.32, 0.2, C(0x15171a))),
      box(0.5, 0.4, 0.5, 0, 0.2, 0, gr),
    ]),
  ];
}
export class Signals {
  // svetoforlar: chorrahada qarama-qarshi yo'nalishlar navbatlashadi
  constructor(scene, S) {
    this.S = S;
    const n = S.length / 4,
      m = (this.m = new THREE.InstancedMesh(
        new THREE.CircleGeometry(0.1, 12),
        new THREE.MeshBasicMaterial({ toneMapped: false }),
        n * 3,
      )),
      M = new THREE.Matrix4(),
      q = new THREE.Vector3();
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 3; k++) {
        const h = S[i * 4 + 2];
        q.set(S[i * 4] + Math.sin(h) * 0.135, 3.68 - k * 0.32, S[i * 4 + 1] + Math.cos(h) * 0.135);
        M.makeRotationY(h).setPosition(q);
        m.setMatrixAt(i * 3 + k, M);
        m.setColorAt(i * 3 + k, new THREE.Color(0x101010));
      }
    m.frustumCulled = false;
    scene.add(m);
    this.p = -1;
  }
  phase(j, t) {
    const u = (t + (j >> 1) * 7.3) % 40,
      a = j & 1 ? (u + 20) % 40 : u;
    return a < 16 ? 2 : a < 19 ? 1 : 0;
  } // 0 qizil, 1 sariq, 2 yashil
  update(t) {
    const s = Math.floor(t * 4);
    if (s === this.p) return;
    this.p = s;
    const c = new THREE.Color(),
      ON = [0xff2418, 0xffb000, 0x18ff6a],
      OFF = [0x2a0806, 0x2a1c04, 0x062a12];
    for (let i = 0; i < this.S.length / 4; i++) {
      const f = this.phase(this.S[i * 4 + 3], t);
      for (let k = 0; k < 3; k++) this.m.setColorAt(i * 3 + k, c.set(f === k ? ON[k] : OFF[k]));
    }
    this.m.instanceColor.needsUpdate = true;
  }
}
export function fountain([x, z, r], K = {}) {
  const g = new THREE.Group(),
    st = new THREE.MeshLambertMaterial({ color: 0xc9bfae }),
    L = (p) =>
      new THREE.LatheGeometry(
        p.map((q) => new THREE.Vector2(...q)),
        32,
      );
  const bowl = new THREE.Mesh(
    L([
      [r + 0.25, 0],
      [r + 0.25, 0.5],
      [r - 0.15, 0.55],
      [r - 0.2, 0.1],
    ]),
    st,
  );
  st.side = THREE.DoubleSide;
  bowl.castShadow = bowl.receiveShadow = true;
  // chiroq.glb dagi tosh kosa (kichik: 4,6 m, katta: 7,5 m)
  const big = r > 6,
    own = K[big ? 'favvora_katta' : 'favvora_kichik'];
  if (own) {
    const m = new THREE.Mesh(own, new THREE.MeshLambertMaterial({ vertexColors: true }));
    m.scale.set(r / (big ? 7.5 : 4.6), 1, r / (big ? 7.5 : 4.6));
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  } else
    g.add(
      bowl,
      new THREE.Mesh(
        L([
          [0, 0.1],
          [0.5, 0.1],
          [0.34, 0.9],
          [1.1, 1.3],
          [1.15, 1.42],
          [0, 1.36],
        ]),
        st,
      ),
    );
  const wt = new THREE.Mesh(
    new THREE.CircleGeometry(r - 0.15, 32).rotateX(-Math.PI / 2).translate(0, 0.38, 0),
    new THREE.MeshStandardMaterial({ color: 0x3f7f92, roughness: 0.08, metalness: 0.2 }),
  );
  g.add(wt);
  const jm = new THREE.MeshBasicMaterial({
      color: 0xeaf6fb,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
    // to'qqizta oqim bitta buyruqda chiziladi
    water = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.03, 0.12, 1, 6, 1, true).translate(0, 0.5, 0),
      jm,
      9,
    ),
    jets = [];
  water.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, 0), r + 2);
  g.add(water);
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * 6.283,
      j = new THREE.Object3D();
    i < 8
      ? (j.position.set(Math.cos(a) * r * 0.62, 0.38, Math.sin(a) * r * 0.62),
        (j.rotation.z = Math.cos(a) * 0.22),
        (j.rotation.x = -Math.sin(a) * 0.22))
      : j.position.set(0, 1.4, 0);
    jets.push(j);
  }
  g.position.set(x, 0, z);
  g.userData.tick = (t) => {
    jets.forEach((j, i) => {
      j.scale.y = (i < 8 ? 1.5 : 2.8) * (0.85 + 0.15 * Math.sin(t * 5 + i * 1.9));
      j.updateMatrix();
      water.setMatrixAt(i, j.matrix);
    });
    water.instanceMatrix.needsUpdate = true;
  };
  g.userData.tick(0);
  return g;
}

// Ko'cha savdosi (src/rasta.js), tartibi ORDER bilan bir xil: tarvuz rastasi, non aravachasi, do'koncha, konteyner
export function rastaGeos() {
  const wood = C(0x8a5a32),
    plank = C(0xb98a54),
    ir = C(0x3a3f44),
    red = C(0xc23a2e),
    cream = C(0xf1ead8),
    cone = (r, h, y, col, n = 8) => paint(new THREE.ConeGeometry(r, h, n, 1, true).translate(0, y, 0), col),
    disc = (r, x, y, z, col) =>
      paint(new THREE.CylinderGeometry(r, r * 0.94, 0.05, 12).translate(x, y, z), col),
    // uyum: pastda ko'p, tepada oz
    heap = (x0, z0, cols, r, col) =>
      [0, 1, 2].flatMap((l) =>
        Array.from({ length: cols - l }, (_, i) =>
          Array.from({ length: 3 - l }, (_, j) =>
            ball(
              r,
              x0 + (i - (cols - l - 1) / 2) * r * 2,
              r + 0.42 + l * r * 1.5,
              z0 + (j - (2 - l) / 2) * r * 2,
              col[(i + j + l) % col.length],
              8,
            ),
          ),
        ).flat(),
      );
  const melon = [C(0x2f6b34), C(0x3d7f3c), C(0x27592e)],
    qovun = [C(0xd9b23c), C(0xe3c45a)];
  return [
    mergeGeometries([
      box(3, 0.08, 1.1, 0, 0.38, 0.42, plank),
      ...[-1.35, 1.35].flatMap((x) => [0, 0.85].map((z) => box(0.09, 0.36, 0.09, x, 0.18, z, wood))),
      box(3, 0.2, 0.05, 0, 0.48, 0.95, wood),
      ...heap(-0.7, 0.42, 4, 0.17, melon),
      ...heap(0.85, 0.42, 3, 0.15, qovun),
      trunk(2.5, 0.04, ir, 6, 1).translate(-0.6, 0, -0.5),
      cone(1.75, 0.55, 2.5, red).translate(-0.6, 0, -0.5),
      // tarozi
      box(0.3, 0.12, 0.26, 0.15, 0.49, 0.8, C(0xd8dcde)),
      box(0.4, 0.4, 0.4, 1.2, 0.2, -0.7, wood),
    ]),
    mergeGeometries([
      box(1.7, 0.5, 0.8, 0, 0.62, 0.45, cream),
      box(1.8, 0.05, 0.9, 0, 0.9, 0.45, plank),
      box(1.7, 0.12, 0.02, 0, 0.72, 0.86, red),
      ...[-0.6, 0.6].flatMap((x) =>
        [0.12, 0.78].map((z) =>
          paint(
            new THREE.CylinderGeometry(0.24, 0.24, 0.06, 12).rotateX(Math.PI / 2).translate(x, 0.24, z),
            ir,
          ),
        ),
      ),
      ...[-0.55, 0, 0.55].flatMap((x, i) =>
        [0.25, 0.65].flatMap((z, j) =>
          [0, 1, 2]
            .slice(0, 3 - ((i + j) % 2))
            .flatMap((l) => [
              disc(0.2, x, 0.96 + l * 0.055, z, C(0xc98a45)),
              disc(0.1, x, 0.975 + l * 0.055, z, C(0xe2b878)),
            ]),
        ),
      ),
      ...[-0.8, 0.8].map((x) => box(0.05, 1.3, 0.05, x, 1.5, 0.1, ir)),
      box(1.9, 0.06, 1.2, 0, 2.15, 0.35, red),
      box(1.9, 0.16, 0.03, 0, 2.06, 0.95, cream),
    ]),
    mergeGeometries([
      box(2.5, 0.95, 0.06, 0, 0.475, 0.94, C(0x2b6f9e)),
      box(2.5, 2.4, 0.06, 0, 1.2, -0.94, C(0xe6e2d6)),
      ...[-1.22, 1.22].map((x) => box(0.06, 2.4, 1.88, x, 1.2, 0, C(0xe6e2d6))),
      box(2.6, 0.06, 0.42, 0, 0.98, 1.0, C(0xd9d4c6)),
      box(2.7, 0.14, 2.5, 0, 2.47, 0.15, C(0x2b6f9e)),
      box(2.5, 0.3, 0.05, 0, 2.27, 0.95, cream),
      box(2.44, 0.05, 1.8, 0, 0.03, 0, C(0x8d8a82)),
      // tokchadagi mahsulotlar
      ...[1.15, 1.55, 1.95].flatMap((y, l) => [
        box(2.3, 0.04, 0.28, 0, y, -0.76, plank),
        ...Array.from({ length: 9 }, (_, i) =>
          box(
            0.17,
            0.2 + ((i * 7 + l) % 3) * 0.04,
            0.16,
            -1 + i * 0.25,
            y + 0.13,
            -0.76,
            C([0xd2452f, 0xe9b52e, 0x2f8a55, 0x3a74b8, 0xf2efe6][(i + l * 2) % 5]),
          ),
        ),
      ]),
      ...[-0.95, -0.7, -0.45].map((x) => trunk(0.26, 0.05, C(0x8fc7dd), 6, 0.6).translate(x, 1.01, 1.02)),
      ...[0.5, 0.8].map((x) => box(0.24, 0.12, 0.2, x, 1.07, 1.02, C(0xe07a2c))),
    ]),
    mergeGeometries([
      box(1.24, 0.85, 0.9, 0, 0.6, 0, C(0x2f6b45)),
      ...[-0.5, -0.17, 0.17, 0.5].map((x) => box(0.05, 0.8, 0.96, x, 0.6, 0, C(0x285c3b))),
      box(1.3, 0.07, 1, 0, 1.06, 0, C(0x1f4a30)),
      box(1.28, 0.1, 0.5, 0, 1.14, -0.24, C(0x24563a)),
      ...[-0.52, 0.52].flatMap((x) => [-0.36, 0.36].map((z) => box(0.1, 0.18, 0.12, x, 0.09, z, ir))),
    ]),
  ];
}
