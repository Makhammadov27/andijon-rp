// "Asaka": Blender'da yasalgan sedan (blender/car.py)
import * as THREE from 'three';
import { plateTexture } from './textures.js';
import { shadowOnly } from './soya.js';
import { createTurn } from './povorot.js';
import { Dents } from './avariya-view.js';
export const COLORS = [
  ['Oq', 0xe9e9e4],
  ['Anor', 0x6e0c14],
  ['Kumush', 0x9aa1a6],
  ['Zangori', 0x123c70],
  ['Qora', 0x0b0c0e],
  ['Yashil', 0x123c2d],
];
const SH = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });

// Chang va loy: pastda ko'proq. uYuv: shu chiziqdan orqada (z kichik) mashina allaqachon yuvilgan
function kirlan(m, u) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vKir;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKir = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vKir; uniform float uKir, uYuv;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float kq = sin(vKir.x * 7.3 + sin(vKir.z * 5.1)) * sin(vKir.z * 6.7 + vKir.y * 9.) * .5 + .5;
        float kir = uKir * mix(.95, .3, smoothstep(.3, 1.25, vKir.y)) * mix(.65, 1., kq) * smoothstep(-.12, .12, vKir.z - uYuv);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .2, .125), kir * .8);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .95, kir);',
      )
      .replace(
        '#include <lights_physical_fragment>',
        '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= 1. - kir;\n#endif',
      );
  };
  m.customProgramCacheKey = () => 'kir';
}

export class Car {
  // model: loadCar natijasi, spec: cars.js dagi yozuv, shade: soya uchun yengil geometriyalar
  constructor(model, spec, shade, color = COLORS[0][1]) {
    this.spec = spec;
    const DS = spec.id === 'asaka' ? THREE.FrontSide : THREE.DoubleSide;
    const g = (this.group = new THREE.Group()),
      body = (this.body = new THREE.Group());
    g.add(body);
    g.rotation.order = 'YXZ';
    const S = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, side: DS, ...o });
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
      amber: S({ color: 0xa8540f, roughness: 0.2, vertexColors: false }),
      plate: S({ map: plateTexture(), roughness: 0.5, vertexColors: false, side: THREE.DoubleSide }),
    });
    m.mat = S({ color: 0xffffff, roughness: 0.72 });
    m.gloss = S({ color: 0xffffff, roughness: 0.2 });
    m.plate.map.flipY = false;
    this.uk = { uKir: { value: 0 }, uYuv: { value: -99 } };
    for (const n of ['paint', 'black', 'trim', 'rubber', 'alloy', 'chrome', 'plate', 'mat'])
      kirlan(m[n], this.uk);
    this.paint = m.paint;
    // rasmli chiroqlar: rasm yorug'lik manbai ham bo'ladi
    const textured = (n, map) => {
      if (map && !m[n])
        m[n] = S({
          map,
          roughness: 0.15,
          emissiveMap: map,
          emissive: n === 'headtex' ? 0xfff0d2 : n === 'tailtex' ? 0xff2a18 : 0,
          emissiveIntensity: 0,
        });
      return m[n];
    };
    const make = (list, to, mirror) => {
      for (const s of list) {
        const n = s.material.name,
          o = new THREE.Mesh(s.geometry, (/tex$/.test(n) ? textured(n, s.material.map) : m[n]) || m.black);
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
    for (const q of shade) body.add(shadowOnly(new THREE.Mesh(q, SH)));
    this.wheels = [
      [spec.x, spec.zf],
      [-spec.x, spec.zf],
      [spec.x, spec.zr],
      [-spec.x, spec.zr],
    ].map(([x, z], i) => {
      const st = new THREE.Group(),
        w = new THREE.Group(),
        in2 = new THREE.Group();
      st.position.set(x, spec.R, z);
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
        new THREE.PlaneGeometry(spec.W * 1.6, spec.L * 1.26).rotateX(-Math.PI / 2),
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
      sh.position.set(0, 0.035, (spec.front - spec.rear) / 2);
      sh.renderOrder = 2;
      this.soya = sh;
      g.add(sh);
    }
    if (spec.lamps) this.addLamps(model.carbody);
    // damasda reflektor faqat orqa fonarda: old fara bilan birga yonmasin
    this.shine = model.carbody.some((q) => {
      if (q.material.name !== 'reflector') return false;
      const a = q.geometry.attributes.position;
      for (let i = 0; i < a.count; i++) if (a.getZ(i) > 0) return true;
    });
    this.turn = createTurn(body, model.carbody, spec);
    this.dents = new Dents(body);
    this.night = 0;
    this.beam = new THREE.SpotLight(0xffefcf, 0, 80, 0.55, 0.75, 0.9);
    this.beam.position.set(0, 0.68, spec.front);
    this.beam.target.position.set(0, -0.35, 16);
    g.add(this.beam, this.beam.target);
  }
  // Salon kamerasi: oyna tiniq bo'ladi, chiroqlarning orqasi ko'rinmaydi
  inside(on) {
    if (this.in === on) return;
    this.in = on;
    this.m.glass.opacity = on ? 0.1 : 0.66;
    this.m.head.visible = this.m.reflector.visible = !on;
    if (this.m.headtex) this.m.headtex.visible = !on;
  }
  // Modelida lampochkasi yo'q mashinalar: old shisha markaziga kechasi yonadigan doira
  addLamps(parts) {
    const lens = parts.find((q) => q.material.name === 'lens');
    if (!lens) return;
    const a = lens.geometry.attributes.position,
      c = [0, 0, 0, 0];
    for (let i = 0; i < a.count; i++) {
      const x = Math.abs(a.getX(i)),
        y = a.getY(i),
        z = a.getZ(i);
      if (z < this.spec.front - 0.75 || y < 0.5) continue;
      c[0] += x;
      c[1] += y;
      c[2] += z;
      c[3]++;
    }
    if (!c[3]) return;
    this.lamps = new THREE.Group();
    const m = new THREE.MeshBasicMaterial({ color: 0xfff3da }),
      g = new THREE.CircleGeometry(0.075, 20);
    for (const s of [1, -1]) {
      const o = new THREE.Mesh(g, m);
      o.position.set((s * c[0]) / c[3], c[1] / c[3], c[2] / c[3] + 0.07);
      this.lamps.add(o);
    }
    this.lamps.visible = false;
    this.body.add(this.lamps);
  }
  // night: qorong'ilik (0..1), low va high: yaqin va uzoq chiroq yoniqmi
  lights(night, low = night > 0.2, high = false) {
    const on = low || high;
    this.low = on;
    this.night = night;
    this.beam.visible = night > 0.2; // kunduz yo'lga tushgan nur ko'rinmaydi
    this.beam.intensity = on ? (high ? 520 : 210) * night : 0;
    this.beam.distance = high ? 150 : 80;
    this.beam.target.position.y = high ? 0.3 : -0.35;
    this.m.head.emissiveIntensity = on ? (high ? 8 : 5) : 0;
    if (this.lamps) this.lamps.visible = on;
    if (this.m.headtex) this.m.headtex.emissiveIntensity = on && !this.lamps ? (high ? 4.5 : 3) : 0;
    if (this.spec.id !== 'asaka' && this.shine) {
      this.m.reflector.emissive.set(0xfff0d2);
      this.m.reflector.emissiveIntensity = on ? (high ? 1.6 : 0.9) : 0;
    }
  }
  // x, z: urilgan joy (dunyo koordinatasi), dv: tezlik o'zgarishi
  hit(v, x, z, dv) {
    const d = Math.min(0.4, (dv - 1.5) * 0.04);
    if (d < 0.03) return;
    const s = Math.sin(v.h),
      k = Math.cos(v.h),
      dx = x - v.x,
      dz = z - v.z;
    this.dents.add([dx * k - dz * s, dx * s + dz * k, d]);
  }
  // p: kirligi, foiz; z: shu joygacha (orqadan) yuvilgan
  kir(p, z = -99) {
    this.kirK = p / 100;
    this.uk.uKir.value = this.kirK;
    this.uk.uYuv.value = z;
  }
  // cond: holati, kuz: shundan kuzov shikasti. Kuzov tuzatilsa ezigi yo'qoladi; eski mashina ezik holda chiqadi
  wear(cond, kuz = 100 - cond) {
    const L = this.dents.list;
    if (L.length && (kuz < 0.1 || kuz < (this.kuz ?? kuz) - 15)) this.dents.clear();
    else if (!L.length && kuz > 20 && this.cond === undefined) {
      const { front: f, rear: r, W } = this.spec,
        P = [
          [W * 0.38, f - 0.05],
          [-W * 0.42, 0.05 - r],
          [-W * 0.4, f - 0.1],
          [W / 2, -0.4],
        ];
      for (let i = 0; i < (kuz - 12) / 18; i++) this.dents.add([...P[i], 0.16 + i * 0.04]);
    }
    this.cond = cond;
    this.kuz = kuz;
  }
  signal(left, right) {
    this.turn[0].set(left, this.night);
    this.turn[1].set(right, this.night);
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
    this.m.tail.emissiveIntensity = v.braking ? 1.5 : this.low ? 0.22 : 0.05;
    if (this.m.tailtex) this.m.tailtex.emissiveIntensity = this.m.tail.emissiveIntensity * 2;
    this.m.reverse.emissiveIntensity = v.rev && v.in.brake > 0 ? 1.5 : 0;
  }
}
