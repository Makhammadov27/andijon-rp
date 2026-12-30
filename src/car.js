// "Asaka": Blender'da yasalgan sedan (blender/car.py)
import * as THREE from 'three';
import { plateTexture } from './textures.js';
import { shadowOnly } from './world.js';
export const COLORS = [
  ['Oq', 0xe9e9e4],
  ['Anor', 0x6e0c14],
  ['Kumush', 0x9aa1a6],
  ['Zangori', 0x123c70],
  ['Qora', 0x0b0c0e],
  ['Yashil', 0x123c2d],
];
const SH = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
const ZF = 1.3,
  ZR = -1.25,
  WR = 0.3;

export class Car {
  constructor(model, color = COLORS[0][1]) {
    const g = (this.group = new THREE.Group()),
      body = (this.body = new THREE.Group());
    g.add(body);
    g.rotation.order = 'YXZ';
    const S = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
    const m = (this.m = {
      paint: new THREE.MeshPhysicalMaterial({
        color,
        vertexColors: true,
        metalness: 0.12,
        roughness: 0.42,
        clearcoat: 1,
        clearcoatRoughness: 0.035,
        side: THREE.DoubleSide,
      }),
      glass: S({
        color: 0x0b1215,
        metalness: 0.15,
        roughness: 0.02,
        transparent: true,
        opacity: 0.66,
        envMapIntensity: 1.5,
        vertexColors: false,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      lens: S({
        color: 0xdfe8ee,
        roughness: 0.03,
        metalness: 0.1,
        transparent: true,
        opacity: 0.2,
        envMapIntensity: 1.6,
        vertexColors: false,
        depthWrite: false,
      }),
      black: S({ color: 0x0c0c0d, roughness: 0.62 }),
      rubber: S({ color: 0x131313, roughness: 0.92 }),
      trim: S({ color: 0x1a1a1b, roughness: 0.75 }),
      cloth: S({ color: 0x2b2b2e, roughness: 0.95 }),
      chrome: S({ color: 0xdcdee0, metalness: 1, roughness: 0.12 }),
      alloy: S({ color: 0xaeb3b8, metalness: 0.9, roughness: 0.28 }),
      disc: S({ color: 0x77736e, metalness: 0.9, roughness: 0.42 }),
      reflector: S({ color: 0xe6e8ea, metalness: 1, roughness: 0.14 }),
      head: S({
        color: 0xf2f2ee,
        emissive: 0xfff0d2,
        emissiveIntensity: 0,
        roughness: 0.3,
        vertexColors: false,
      }),
      tail: S({
        color: 0x7e0508,
        emissive: 0xff1408,
        emissiveIntensity: 0.08,
        roughness: 0.08,
        vertexColors: false,
      }),
      reverse: S({
        color: 0xdadada,
        emissive: 0xffffff,
        emissiveIntensity: 0,
        roughness: 0.15,
        vertexColors: false,
      }),
      amber: S({ color: 0xd97614, roughness: 0.2, vertexColors: false }),
      plate: S({ map: plateTexture(), roughness: 0.5, vertexColors: false, side: THREE.DoubleSide }),
    });
    m.plate.map.flipY = false;
    this.paint = m.paint;
    const make = (list, to, mirror) => {
      for (const s of list) {
        const o = new THREE.Mesh(s.geometry, m[s.material.name] || m.black);
        o.receiveShadow = s.material.name === 'paint';
        if (/glass|lens/.test(s.material.name)) o.renderOrder = 3;
        to.add(o);
      }
      if (mirror) to.scale.x = -1;
    };
    make(model.carbody, body);
    body.traverse((o) => {
      o.castShadow = false;
    });
    for (const k of ['lodpaint', 'lodrest']) body.add(shadowOnly(new THREE.Mesh(model[k][0].geometry, SH)));
    this.wheels = [
      [0.735, ZF],
      [-0.735, ZF],
      [0.735, ZR],
      [-0.735, ZR],
    ].map(([x, z], i) => {
      const st = new THREE.Group(),
        w = new THREE.Group(),
        in2 = new THREE.Group();
      st.position.set(x, WR, z);
      st.add(w);
      w.add(in2);
      make(model.wheel, in2, x < 0);
      g.add(st);
      return { st, w, front: i < 2 };
    });
    // mashina ostidagi soya
    {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 128;
      const q = c.getContext('2d');
      q.fillStyle = '#fff';
      q.fillRect(0, 0, 64, 128);
      q.filter = 'blur(6px)';
      q.fillStyle = '#1c1c1c';
      q.fillRect(13, 14, 38, 100);
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.7, 5.6).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({
          map: new THREE.CanvasTexture(c),
          blending: THREE.MultiplyBlending,
          premultipliedAlpha: true,
          transparent: true,
          depthWrite: false,
          fog: false,
          toneMapped: false,
        }),
      );
      sh.position.y = 0.035;
      sh.renderOrder = 2;
      g.add(sh);
    }
    this.beam = new THREE.SpotLight(0xffefcf, 0, 80, 0.55, 0.75, 0.9);
    this.beam.position.set(0, 0.68, 2.2);
    this.beam.target.position.set(0, -0.35, 16);
    g.add(this.beam, this.beam.target);
  }
  lights(night) {
    this.night = night;
    this.beam.intensity = night > 0.2 ? 210 * night : 0;
    this.beam.visible = night > 0.2;
    this.m.head.emissiveIntensity = night > 0.2 ? 5 : 0;
  }
  update(v) {
    const g = this.group;
    g.position.set(v.x, v.y, v.z);
    g.rotation.set(-v.slope, v.h, 0);
    this.body.rotation.set(v.pitch, 0, v.roll);
    this.body.position.y = -Math.abs(v.roll) * 0.1;
    for (const w of this.wheels) {
      w.st.rotation.y = w.front ? v.steer : 0;
      w.w.rotation.x = v.spin;
    }
    this.m.tail.emissiveIntensity = v.braking ? 1.5 : this.night > 0.2 ? 0.22 : 0.05;
    this.m.reverse.emissiveIntensity = v.rev && v.in.brake > 0 ? 1.5 : 0;
  }
}
