// Avariyaning ko'rinishi: ezilgan kuzov, uchqun va shisha siniqlari, kapotdan tutun
import * as THREE from 'three';

const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  P = new THREE.Vector3(),
  S = new THREE.Vector3(),
  C = new THREE.Color(),
  hash = (x, y, z) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
    return s - Math.floor(s) - 0.5;
  };

// Kuzov nuqtasi ezilganda qayerga siljiydi. d: [x, z, chuqurligi] (kuzovga nisbatan). Shader'dagisi bilan bir xil
export function press(x, y, z, d) {
  const R = 0.5 + d[2] * 1.7,
    a = x - d[0],
    b = z - d[1],
    c = (y - 0.62) * 0.75,
    q = Math.max(0, 1 - Math.sqrt(a * a + b * b + c * c) / R),
    w = q * q * (3 - 2 * q) * d[2],
    l = Math.hypot(d[0], d[1]) || 1,
    n = hash(Math.round(x * 9), Math.round(y * 9), Math.round(z * 9)) * w * 0.5;
  return [x - (d[0] / l) * w + n, y + n * 0.7, z - (d[1] / l) * w - n, w];
}
// O'yinchi mashinasi: modelning o'zi eziladi, ta'mirda asl holiga qaytadi
export class Dents {
  constructor(body) {
    this.m = [];
    this.list = [];
    body.traverse((o) => {
      const g = o.geometry;
      if (o.isMesh && g?.attributes.position && !o.position.lengthSq()) this.m.push([o, g, null]);
    });
  }
  add(d) {
    // bitta joyga qayta urilsa chuqurlashadi, lekin mashina butunlay yo'qolib qolmaydi
    const old = this.list.find((q) => Math.hypot(q[0] - d[0], q[1] - d[1]) < 0.6);
    if (old) old[2] = Math.min(0.5, Math.max(old[2], d[2]) + 0.05);
    else if (this.list.length < 8) this.list.push([...d]);
    else return;
    for (const q of this.m) {
      const [o, g] = q;
      if (!q[2]) {
        q[2] = g.clone();
        o.geometry = q[2];
      }
      const a = g.attributes.position,
        b = q[2].attributes.position,
        N = g.attributes.normal,
        K = q[2].attributes.normal;
      for (let i = 0; i < a.count; i++) {
        let p = [a.getX(i), a.getY(i), a.getZ(i)],
          w = 0;
        for (const e of this.list) {
          p = press(p[0], p[1], p[2], e);
          w = Math.max(w, p[3]);
        }
        b.setXYZ(i, p[0], p[1], p[2]);
        if (N && w > 0.01) {
          const r = Math.min(0.9, w * 3.2),
            h = [hash(p[0], p[1], 1), hash(p[1], p[2], 2), hash(p[2], p[0], 3)];
          P.set(N.getX(i) + h[0] * r, N.getY(i) + h[1] * r, N.getZ(i) + h[2] * r).normalize();
          K.setXYZ(i, P.x, P.y, P.z);
        }
      }
      b.needsUpdate = true;
      if (K) K.needsUpdate = true;
    }
  }
  clear() {
    if (!this.list.length) return;
    this.list = [];
    for (const q of this.m)
      if (q[2]) {
        q[0].geometry = q[1];
        q[2].dispose();
        q[2] = null;
      }
  }
}
// Oqimdagi mashinalar: har nusxaning ezilgan joyi shader'ga beriladi
export function dentable(mat) {
  const m = mat.clone(),
    old = mat.onBeforeCompile,
    key = mat.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    old.call(m, s, r);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec3 dint;
varying float vYoq;
float dHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453) - .5; }`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vYoq = max(0., -dint.z); // manfiysi: mashina so'nib yo'qolyapti
if (dint.z > .02) {
  float dR = .5 + dint.z * 1.7;
  float dQ = max(0., 1. - length(vec3(position.xz - dint.xy, (position.y - .62) * .75)) / dR);
  float dW = dQ * dQ * (3. - 2. * dQ) * dint.z, dN = dHash(floor(position * 9. + .5)) * dW * .5;
  vec2 dD = normalize(dint.xy) * dW;
  transformed += vec3(dN - dD.x, dN * .7, -dN - dD.y);
}`,
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vYoq;')
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
if (vYoq > 0. && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) < vYoq) discard;`,
      );
  };
  m.customProgramCacheKey = () => key + 'ezilgan';
  return m;
}

const smokeMap = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d'),
    q = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  q.addColorStop(0, 'rgba(255,255,255,.75)');
  q.addColorStop(0.5, 'rgba(255,255,255,.32)');
  q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = q;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
};
const BITS = 220,
  PUFF = 90;
export class CrashFx {
  constructor(scene) {
    const inst = (g, m, n) => {
      const o = new THREE.InstancedMesh(g, m, n);
      o.frustumCulled = false;
      o.count = 0;
      o.visible = false;
      scene.add(o);
      return o;
    };
    this.bits = inst(
      new THREE.BoxGeometry(1, 0.25, 0.7),
      new THREE.MeshLambertMaterial({ color: 0xffffff }),
      BITS,
    );
    this.puff = inst(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: smokeMap(), transparent: true, depthWrite: false, opacity: 0.55 }),
      PUFF,
    );
    this.puff.renderOrder = 6;
    this.B = [];
    this.S = [];
    this.t = new Map();
  }
  // siniqlar: oyna, bo'yoq va plastik
  burst(x, y, z, hit, paint = 0xe9e9e4) {
    const n = Math.min(60, Math.round(hit * 4)),
      r = Math.random;
    for (let i = 0; i < n; i++) {
      if (this.B.length >= BITS) this.B.shift();
      const a = r() * 6.283,
        v = (0.4 + r()) * Math.min(6, 1 + hit * 0.25),
        k = r();
      this.B.push({
        x,
        y: y + 0.45 + r() * 0.3,
        z,
        vx: Math.sin(a) * v,
        vy: 1 + r() * Math.min(4.5, 1 + hit * 0.2),
        vz: Math.cos(a) * v,
        g: y + 0.02,
        a: r() * 6,
        w: (r() - 0.5) * 20,
        s: 0.025 + r() * r() * 0.11,
        t: 9 + r() * 8,
        c: k < 0.5 ? 0xcfe3e6 : k < 0.72 ? paint : k < 0.88 ? 0x1b1c1e : 0xb3140f,
      });
    }
    for (let i = 0; i < Math.min(7, hit * 0.6); i++) this.fume(x, y + 0.4, z, 0.62, 1.6);
  }
  fume(x, y, z, shade, k = 1) {
    if (this.S.length >= PUFF) this.S.shift();
    const r = Math.random;
    this.S.push({
      x: x + (r() - 0.5) * 0.5,
      y,
      z: z + (r() - 0.5) * 0.5,
      vx: (r() - 0.5) * 0.5 * k,
      vy: 0.7 + r() * 0.5,
      vz: (r() - 0.5) * 0.5 * k,
      t: 0,
      T: 2.2 + r() * 1.2,
      c: shade,
    });
  }
  // mashina kapotidan tutun. who: kalit, k: kuchi 0..1
  hood(dt, who, c, k) {
    const t = (this.t.get(who) || 0) - dt;
    if (t > 0) return this.t.set(who, t);
    this.t.set(who, 0.3 - 0.18 * k);
    const f = c.spec.front - 0.55;
    this.fume(c.x + Math.sin(c.h) * f, (c.y || 0) + 0.95, c.z + Math.cos(c.h) * f, 0.8 - 0.45 * k);
  }
  step(dt) {
    this.B = this.B.filter((b) => (b.t -= dt) > 0);
    for (const b of this.B) {
      if (b.y <= b.g && b.vy <= 0) {
        b.y = b.g;
        if (b.vy < -1.5) b.vy *= -0.3;
        else b.vy = b.w = 0;
        b.vx *= Math.exp(-dt * 7);
        b.vz *= Math.exp(-dt * 7);
      } else b.vy -= 9.8 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.a += b.w * dt;
    }
    this.S = this.S.filter((s) => (s.t += dt) < s.T);
    for (const s of this.S) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      s.vy *= Math.exp(-dt * 0.4);
    }
  }
  draw(cam, night) {
    const { bits, puff } = this;
    this.B.forEach((b, i) => {
      const s = b.s * Math.min(1, b.t);
      bits.setMatrixAt(
        i,
        M.compose(P.set(b.x, b.y, b.z), Q.setFromEuler(E.set(b.a, b.a * 0.7, 0)), S.set(s, s, s)),
      );
      bits.setColorAt(i, C.set(b.c));
    });
    // uzoqdagisi birinchi chiziladi
    this.S.sort((a, b) => (b.x - cam.x) ** 2 + (b.z - cam.z) ** 2 - (a.x - cam.x) ** 2 - (a.z - cam.z) ** 2);
    this.S.forEach((s, i) => {
      const k = s.t / s.T,
        z = (0.35 + k * 1.7) * Math.min(1, (1 - k) * 3) * Math.min(1, s.t * 5 + 0.2);
      puff.setMatrixAt(
        i,
        M.compose(
          P.set(s.x, s.y, s.z),
          Q.setFromEuler(E.set(0, Math.atan2(cam.x - s.x, cam.z - s.z), 0)),
          S.set(z, z, z),
        ),
      );
      puff.setColorAt(i, C.setScalar(s.c * (1 - 0.72 * night)));
    });
    for (const [o, n] of [
      [bits, this.B.length],
      [puff, this.S.length],
    ]) {
      o.count = n;
      o.visible = n > 0;
      if (!n) continue;
      o.instanceMatrix.needsUpdate = true;
      o.instanceColor.needsUpdate = true;
    }
  }
}
