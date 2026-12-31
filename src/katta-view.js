// Avtobus va yuk mashinasining oddiy modeli. kocha.glb da haqiqiysi (avtobus_yaqin_paint ...) bo'lsa o'sha ishlatiladi.
// Tuzilishi turgan mashinalarniki bilan bir xil: [[yaqin bo'yoq, qolgani], [uzoq bo'yoq, qolgani]]
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const tone = (g, hex) => {
  g = g.index ? g.toNonIndexed() : g;
  g.deleteAttribute('uv');
  const n = g.attributes.position.count,
    a = new Float32Array(n * 3),
    c = new THREE.Color(hex);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
};
const box = (w, h, l, x, y, z, hex) => tone(new THREE.BoxGeometry(w, h, l).translate(x, y, z), hex);

// Yon ko'rinishi (z, y) bo'yicha kesilgan kuzov: burchaklari yumaloq, g'ildirak o'rni ochiq
function shell(W, z0, z1, y0, y1, r, wheels, R) {
  const s = new THREE.Shape();
  s.moveTo(z0, y0);
  for (const z of wheels.filter((z) => z > z0 && z < z1).sort((a, b) => a - b)) {
    s.lineTo(z - R, y0);
    s.absarc(z, y0, R, Math.PI, 0, true);
  }
  s.lineTo(z1, y0);
  s.lineTo(z1, y1 - r);
  s.quadraticCurveTo(z1, y1, z1 - r, y1);
  s.lineTo(z0 + r, y1);
  s.quadraticCurveTo(z0, y1, z0, y1 - r);
  s.closePath();
  const b = 0.06;
  return tone(
    new THREE.ExtrudeGeometry(s, {
      depth: W - b * 2,
      bevelThickness: b,
      bevelSize: b,
      bevelOffset: -b,
      bevelSegments: 1,
      curveSegments: 6,
    })
      .translate(0, 0, b - W / 2)
      .rotateY(-Math.PI / 2),
    0xffffff,
  );
}
const GLASS = 0x10161b,
  DARK = 0x121314,
  RUBBER = 0x15171a;
function wheels(s) {
  const L = [];
  for (const z of [s.zf, s.zr])
    for (const x of [s.x, -s.x]) {
      const g = (r, w, hex, dx) =>
        tone(
          new THREE.CylinderGeometry(r, r, w, 18)
            .rotateZ(Math.PI / 2)
            .translate(x + Math.sign(x) * dx, s.R, z),
          hex,
        );
      L.push(
        g(s.R, 0.26, RUBBER, 0),
        g(s.R * 0.58, 0.02, 0x9aa0a5, 0.135),
        g(s.R * 0.2, 0.03, 0x3a3d40, 0.14),
      );
    }
  return L;
}
const lamps = (s, y, w = 0.32) => [
  ...[1, -1].map((k) => box(w, 0.2, 0.05, k * (s.W / 2 - 0.28), y, s.front, 0xf4f0e2)),
  ...[1, -1].map((k) => box(0.16, 0.34, 0.05, k * (s.W / 2 - 0.18), y + 0.12, -s.rear, 0xa3120c)),
];
const plates = (s) => [
  box(0.5, 0.13, 0.03, 0, 0.5, s.front + 0.02, 0xe8e8e4),
  box(0.5, 0.13, 0.03, 0, 0.62, -s.rear - 0.02, 0xe8e8e4),
];

function bus(s, far) {
  const { W, H, front: f, rear: b } = s,
    x = W / 2,
    y0 = 0.36;
  const paint = [shell(W, -b, f, y0, H, 0.22, [s.zf, s.zr], s.R + 0.09)],
    rest = [
      box(W - 0.3, 0.7, f + b - 0.3, 0, 0.75, (f - b) / 2, DARK),
      // peshoyna va orqa oyna
      box(W - 0.26, 1.35, 0.04, 0, 1.85, f + 0.005, GLASS),
      box(W - 0.6, 0.75, 0.04, 0, 2.15, -b - 0.005, GLASS),
      // yo'nalish yozuvi
      box(1.3, 0.2, 0.05, 0, H - 0.24, f - 0.01, 0xffa21a),
      box(W + 0.02, 0.24, 0.08, 0, y0 + 0.14, f, DARK),
      ...lamps(s, 0.86),
      ...plates(s),
    ];
  for (const k of [1, -1]) {
    // yon oynalar, orasida ustunchalar
    const z0 = -b + 0.35,
      z1 = f - 0.3,
      n = far ? 1 : 6,
      w = (z1 - z0) / n;
    for (let i = 0; i < n; i++)
      rest.push(box(0.03, 0.92, w - (far ? 0 : 0.09), k * (x + 0.004), 1.98, z0 + w * (i + 0.5), GLASS));
    rest.push(box(0.03, 0.16, f + b - 0.3, k * (x + 0.004), 1.24, (f - b) / 2, 0x1d6fb8));
    if (far) continue;
    rest.push(box(0.06, 0.34, 0.2, k * (x + 0.2), 2.1, f + 0.16, DARK));
    rest.push(box(0.3, 0.04, 0.04, k * (x + 0.06), 2.3, f + 0.08, DARK));
  }
  // eshiklar o'ng tomonda (yurishga qarab o'ng: -x)
  for (const z of [f - 0.75, -0.15]) {
    rest.push(box(0.04, 1.98, 1.1, -(x + 0.012), 1.46, z, 0x2b3238));
    if (!far)
      for (const k of [-0.27, 0.27]) rest.push(box(0.05, 1.6, 0.44, -(x + 0.016), 1.55, z + k, GLASS));
  }
  if (!far) rest.push(box(1.5, 0.22, 1.7, 0, H + 0.1, -0.6, 0xd9dbd8));
  return [paint, rest];
}
function truck(s, far) {
  const { W, H, front: f, rear: b } = s,
    x = W / 2,
    back = f - 1.65, // kabina orqasi
    y0 = 0.42;
  const paint = [shell(W - 0.08, back, f, y0, 2.18, 0.2, [s.zf], s.R + 0.08)],
    rest = [
      // rama va oq quti
      box(0.8, 0.22, f + b - 1.6, 0, 0.72, (back - b) / 2, DARK),
      box(W, H - 0.95, back + b - 0.12, 0, (H + 0.95) / 2, (back - 0.12 - b) / 2, 0xe6e6e1),
      box(W + 0.02, 0.07, back + b - 0.1, 0, 0.98, (back - 0.12 - b) / 2, 0x7b8085),
      box(W - 0.3, 0.72, 0.04, 0, 1.68, f + 0.005, GLASS),
      box(W - 0.06, 0.24, 0.08, 0, y0 + 0.12, f, DARK),
      box(W - 0.8, 0.16, 0.04, 0, 1.06, f + 0.01, DARK),
      box(W - 0.3, 0.5, 1.4, 0, 0.7, f - 0.85, DARK),
      ...lamps(s, 0.86),
      ...plates(s),
    ];
  for (const k of [1, -1]) {
    rest.push(box(0.03, 0.6, 0.86, k * (x - 0.036), 1.7, f - 0.72, GLASS));
    if (!far) {
      rest.push(box(0.16, 0.36, 0.1, k * (x + 0.1), 1.7, f + 0.02, DARK));
      rest.push(box(0.04, H - 1.05, 0.05, k * 0.03, (H + 0.95) / 2, -b - 0.02, 0x7b8085));
      rest.push(box(0.05, 0.3, 1.5, k * (x - 0.1), 0.66, -0.1, 0x7b8085));
    }
  }
  return [paint, rest];
}

// Tez yordam: oq furgon, qizil chiziqli. Yozuvi va chirog'i src/yordam-view.js da
function van(s, far) {
  const { W, H, front: f, rear: b } = s,
    x = W / 2,
    y0 = 0.36;
  const paint = [
      shell(W, -b, f - 0.85, y0, H, 0.16, [s.zr], s.R + 0.09),
      shell(W - 0.04, f - 0.9, f, y0, 1.18, 0.16, [s.zf], s.R + 0.09),
      // qiya peshoyna ustuni
      tone(
        new THREE.CylinderGeometry(0.62, 0.92, 1.3, 4, 1)
          .rotateY(Math.PI / 4)
          .scale((W - 0.1) / 1.3, 1, 1.1)
          .translate(0, 1.8, f - 1.05),
        0xffffff,
      ),
    ],
    rest = [
      box(W - 0.3, 0.5, f + b - 0.3, 0, 0.6, (f - b) / 2, DARK),
      tone(new THREE.PlaneGeometry(W - 0.42, 0.92).rotateX(-0.27).translate(0, 1.72, f - 0.315), GLASS),
      box(W, 0.24, 0.08, 0, y0 + 0.12, f, DARK),
      box(W - 0.8, 0.14, 0.04, 0, 0.92, f + 0.01, DARK),
      box(W - 0.5, 0.6, 0.04, 0, 1.9, -b - 0.005, GLASS),
      box(0.03, H - 0.7, 0.03, 0, 1.45, -b - 0.01, DARK),
      ...lamps(s, 0.86, 0.28),
      ...plates(s),
    ];
  for (const k of [1, -1]) {
    rest.push(box(0.03, 0.62, 0.8, k * (x + 0.004), 1.78, f - 1.42, GLASS));
    rest.push(box(0.03, 0.14, f + b - 0.5, k * (x + 0.006), 1.06, (f - b) / 2 - 0.2, 0xc8161d));
    rest.push(box(0.03, 0.5, 1.5, k * (x + 0.004), 1.86, -1.6, 0xb9c4c9));
    if (!far) rest.push(box(0.16, 0.3, 0.1, k * (x + 0.1), 1.5, f - 0.78, DARK));
  }
  return [paint, rest];
}
// Evakuator: kabina va tekis platforma. Rampasi alohida (src/yordam-view.js)
function tow(s, far) {
  const { W, H, front: f, rear: b, bed } = s,
    x = W / 2,
    back = f - 1.65,
    y0 = 0.42,
    [y, z0, z1] = bed,
    mid = (z0 + z1) / 2,
    L = z1 - z0;
  const paint = [shell(W - 0.08, back, f, y0, H - 0.25, 0.22, [s.zf], s.R + 0.08)],
    rest = [
      box(0.8, 0.22, f + b - 1.6, 0, 0.72, (back - b) / 2, DARK),
      box(W - 0.02, 0.1, L, 0, y - 0.05, mid, 0x84898d),
      box(W - 0.3, 0.72, 0.04, 0, 1.78, f + 0.005, GLASS),
      box(W - 0.06, 0.24, 0.08, 0, y0 + 0.12, f, DARK),
      box(W - 0.8, 0.16, 0.04, 0, 1.12, f + 0.01, DARK),
      box(W - 0.3, 0.5, 1.4, 0, 0.7, f - 0.85, DARK),
      // chig'ir (lebedka)
      box(0.7, 0.3, 0.26, 0, y + 0.15, z1 - 0.05, 0x3a3d40),
      box(W - 0.2, 1.1, 0.08, 0, y + 0.55, z1 + 0.1, 0x6d7276),
      ...lamps(s, 0.86),
      ...plates(s),
    ];
  for (const k of [1, -1]) {
    rest.push(box(0.03, 0.62, 0.86, k * (x - 0.036), 1.8, f - 0.72, GLASS));
    rest.push(box(0.07, 0.2, L, k * (x - 0.035), y + 0.04, mid, 0xf0a31c));
    if (far) continue;
    rest.push(box(0.16, 0.36, 0.1, k * (x + 0.1), 1.8, f + 0.02, DARK));
    rest.push(box(0.05, 0.3, 2, k * (x - 0.1), 0.66, -0.3, 0x84898d));
    // platformadagi yo'laklar
    rest.push(box(0.46, 0.02, L - 0.5, k * 0.68, y + 0.01, mid - 0.2, 0x5f6569));
  }
  return [paint, rest];
}

const MAKE = { avtobus: bus, isuzu: truck, tez: van, evakuator: tow };
export const bigLods = (s) =>
  [false, true].map((far) => {
    const [p, r] = MAKE[s.id](s, far);
    return [mergeGeometries(p), mergeGeometries([...r, ...wheels(s)])];
  });

// xizmat.glb dagi mashina: oq va kulrang yuzalari bo'yoqqa, qolgani alohida ajratiladi
const FILE = { tez: 'tez_yordam', evakuator: 'evakuator' };
export function paintSplit(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo,
    a = g.attributes.color,
    out = [[], []];
  for (let i = 0; i < a.count; i += 3) {
    const c = [a.getX(i), a.getY(i), a.getZ(i)],
      lo = Math.min(...c);
    out[+!(lo > 0.6 && Math.max(...c) - lo < 0.06)].push(i, i + 1, i + 2);
  }
  return out.map((L) => {
    const o = new THREE.BufferGeometry();
    for (const [n, k] of [
      ['position', 3],
      ['normal', 3],
      ['color', 3],
    ]) {
      const q = g.attributes[n],
        v = new Float32Array(L.length * k);
      L.forEach((i, t) => {
        for (let j = 0; j < k; j++) v[t * k + j] = q.getComponent(i, j);
      });
      o.setAttribute(n, new THREE.BufferAttribute(v, k));
    }
    return o;
  });
}
export const helpLods = (id, xizmat = {}) => {
  const L = [xizmat[FILE[id]], xizmat[FILE[id] + '_uzoq']];
  return L[0] && L[1] ? L.map(paintSplit) : null;
};
