// Burilish chirog'i: fara yoki fonarning o'z shakli yonadi. Qaysi bo'lagi yonishi pastdagi jadvalda.
import * as THREE from 'three';

// [x0, x1, y0, y1] metrda, chap tomon uchun (o'ngi ko'zgudagidek): f oldi, r orqasi
export const TURN = {
  asaka: { f: [0.6, 0.76, 0.58, 0.76], r: [0.62, 0.8, 0.67, 0.89] },
  malibu: { f: [0.68, 0.88, 0.6, 0.77], r: [0.62, 0.84, 0.7, 0.95] },
  onix: { f: [0.6, 0.8, 0.66, 0.82], r: [0.62, 0.82, 0.77, 0.9] },
  nexia3: { f: [0.58, 0.76, 0.58, 0.8], r: [0.64, 0.82, 0.7, 1] },
  nexia2: { f: [0.6, 0.78, 0.58, 0.76], r: [0.6, 0.78, 0.76, 0.96] },
  spark: { f: [0.58, 0.72, 0.76, 0.91], r: [0.48, 0.68, 0.92, 1.04] },
  damas: { f: [0.42, 0.69, 0.51, 0.61], r: [0.58, 0.72, 0.94, 1.06] },
  labo: { f: [0.62, 0.74, 0.78, 0.92], r: [0.52, 0.65, 0.44, 0.56] },
  matiz: { f: [0.32, 0.43, 0.54, 0.65], r: [0.55, 0.73, 0.7, 0.96] },
  lacetti: { f: [0.6, 0.78, 0.58, 0.78], r: [0.52, 0.76, 0.86, 1.05] },
  cobalt: { f: [0.66, 0.84, 0.6, 0.9], r: [0.58, 0.84, 0.85, 0.92] },
  gentra: { f: [0.6, 0.79, 0.6, 0.8], r: [0.54, 0.78, 0.86, 1] },
  k3: { f: [0.73, 0.82, 0.37, 0.58], r: [0.55, 0.72, 0.82, 0.94] },
  tracker: { f: [0.66, 0.85, 0.74, 0.92], r: [0.62, 0.84, 0.92, 1.08] },
  chazor: { f: [0.72, 0.93, 0.67, 0.9], r: [0.66, 0.9, 0.8, 1] },
  songplus: { f: [0.74, 0.94, 0.74, 0.99], r: [0.66, 0.92, 0.95, 1.16] },
  captiva: { f: [0.6, 0.86, 0.95, 1.08], r: [0.6, 0.84, 1.07, 1.24] },
  seal6: { f: [0.68, 0.86, 0.7, 0.91], r: [0.62, 0.85, 0.85, 1.02] },
  k5: { f: [0.7, 0.89, 0.63, 0.87], r: [0.63, 0.8, 0.73, 0.84] },
};
const SKIP = /^(paint|glass|plate|rubber|black|trim|alloy|disc|cloth)$/;

let map = null;
const glow = () => {
  if (map) return map;
  const c = document.createElement('canvas'),
    g = c.getContext('2d');
  c.width = c.height = 64;
  const q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  q.addColorStop(0, 'rgba(255,255,255,.9)');
  q.addColorStop(0.35, 'rgba(255,255,255,.28)');
  q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = q;
  g.fillRect(0, 0, 64, 64);
  return (map = new THREE.CanvasTexture(c));
};

// fonarning belgilangan bo'lagiga tegadigan uchburchaklar: { pos, mid } yoki null
export function cut(parts, [x0, x1, y0, y1], s, near) {
  const pos = [],
    mid = [0, 0, 0, 0];
  for (const { geometry: g, material: m } of parts) {
    if (SKIP.test(m.name)) continue;
    const a = g.attributes.position,
      I = g.index?.array,
      n = I ? I.length : a.count;
    for (let i = 0; i < n; i += 3) {
      const T = [0, 1, 2].map((k) => {
        const v = I ? I[i + k] : i + k;
        return [a.getX(v), a.getY(v), a.getZ(v)];
      });
      const X = T.map((p) => p[0] * s),
        Y = T.map((p) => p[1]);
      if (Math.max(...X) < x0 || Math.min(...X) > x1 || Math.max(...Y) < y0 || Math.min(...Y) > y1) continue;
      if (!T.every((p) => near(p[2]))) continue;
      for (const p of T) pos.push(...p);
      const [A, B, C] = T,
        w =
          Math.hypot(
            (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]),
            (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]),
            (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]),
          ) + 1e-9;
      for (let k = 0; k < 3; k++) mid[k] += (w * (A[k] + B[k] + C[k])) / 3;
      mid[3] += w;
    }
  }
  return pos.length ? { pos, mid: mid.slice(0, 3).map((v) => v / mid[3]) } : null;
}

// chap va o'ng chiroqlar: qaytaradi [chap, o'ng], har biri { set(0..1, tun) }
export function createTurn(body, parts, spec) {
  const T = TURN[spec.id];
  return [1, -1].map((s) => {
    const L = [];
    for (const [k, near] of [
      ['f', (z) => z > spec.front - 0.95],
      ['r', (z) => z < 0.95 - spec.rear],
    ]) {
      const box = T?.[k],
        q = box && cut(parts, box, s, near);
      if (!q) continue;
      const g = new THREE.BufferGeometry(),
        m = new THREE.ShaderMaterial({
          uniforms: {
            box: { value: new THREE.Vector4(...box) },
            side: { value: s },
            on: { value: 0 },
          },
          vertexShader: `varying vec3 p;
void main() {
  p = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
          // chetlari yumshoq, o'rtasi oqarib yonadi
          fragmentShader: `uniform vec4 box;
uniform float side, on;
varying vec3 p;
void main() {
  vec2 q = vec2(p.x * side, p.y), a = q - box.xz, b = box.yw - q;
  float e = min(min(a.x, b.x), min(a.y, b.y));
  if (e < 0.0) discard;
  vec2 c = abs(q - (box.xz + box.yw) * 0.5) / (box.yw - box.xz) * 2.0;
  float core = 1.0 - smoothstep(0.0, 1.1, length(c));
  gl_FragColor = vec4(mix(vec3(1.0, 0.22, 0.0), vec3(1.0, 0.6, 0.12), core), on * 0.94 * smoothstep(0.0, 0.012, e));
  #include <colorspace_fragment>
}`,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -6,
          side: THREE.DoubleSide,
        }),
        o = new THREE.Mesh(g, m),
        h = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: glow(),
            color: 0xff8a14,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            toneMapped: false,
            fog: false,
          }),
        );
      g.setAttribute('position', new THREE.Float32BufferAttribute(q.pos, 3));
      o.renderOrder = 4;
      h.renderOrder = 5;
      // kichik shu'la fonarning o'rtasida, sal tashqarida
      h.position.set(
        (s * (box[0] + box[1])) / 2,
        (box[2] + box[3]) / 2,
        q.mid[2] + (k === 'f' ? 0.12 : -0.12),
      );
      h.scale.setScalar(0.34);
      o.visible = h.visible = false;
      body.add(o, h);
      L.push([o, h]);
    }
    let now = 0;
    return {
      L,
      // birdan emas, tez yonib tez so'nadi
      set(on, night) {
        now += ((on ? 1 : 0) - now) * 0.45;
        if (Math.abs(now - (on ? 1 : 0)) < 0.03) now = on ? 1 : 0;
        for (const [o, h] of L) {
          o.visible = h.visible = now > 0;
          o.material.uniforms.on.value = now;
          h.material.opacity = now * (0.22 + 0.4 * night);
        }
      },
    };
  });
}
