// transport.glb, hayot.glb va xizmat.glb: kelishilgan nom, o'lcham va og'irlik; salonning oynasi, eshigi va o'rindig'i joyida (brauzersiz)
import { existsSync, readFileSync } from 'node:fs';
let bad = 0;
const ok = (n, c, i = '') => {
  console.log(c ? 'OK  ' : 'XATO', n, i);
  if (!c) bad++;
};
// nomi: [eni, bo'yi, chuqurligi, uchburchak chegarasi, qo'shimcha qismlari, eng past nuqtasi]
const FILES = {
  transport: {
    salon: [2.5, 2.55, 11.6, 6000, 'nur', 0.25],
    salon_eshik: [0.04, 2, 0.68, 60],
    lokomotiv: [3, 4.3, 17, 3500, 'nur uzoq'],
    vagon: [3, 4.2, 20, 3000, 'nur uzoq'],
    vagon_yuk: [3, 4.1, 14, 1500, 'uzoq'],
    shlagbaum: [0.7, 3.2, 0.5, 500, 'nur'],
    shlagbaum_tayoq: [5.6, 0.18, 0.08, 60, '', -0.09],
  },
  hayot: {
    charx_gildirak: [30.2, 30.2, 5.4, 2500, 'nur', -15.1],
    charx_ustun: [17, 18.45, 8, 900],
    charx_kabina: [1.9, 2.18, 1.9, 300, '', -2.1],
    karusel_asos: [9.6, 1.06, 9.95, 500],
    karusel: [9, 5.25, 9, 5000, 'nur', 0.35],
    yuk_non: [0.5, 0.28, 0.38, 350],
    yuk_tarvuz: [0.32, 0.3, 0.32, 350],
    yuk_qovun: [0.42, 0.24, 0.24, 350],
    yuk_yashik: [0.5, 0.26, 0.34, 350],
    yuk_qop: [0.46, 0.56, 0.3, 350],
    yuk_quti: [0.42, 0.3, 0.32, 350],
    yuk_gul: [0.34, 0.52, 0.34, 350],
    yuk_osh: [0.42, 0.18, 0.42, 350],
    yuk_nishon: [1.24, 0.01, 1.24, 350, 'nur'],
    kaptar_tana: [0.12, 0.22, 0.32, 350, '', 0],
    kaptar_qanot: [0.3, 0.03, 0.12, 60, '', -0.01],
    kaptar_uzoq: [0.12, 0.22, 0.32, 40],
    mushuk_tana: [0.18, 0.15, 0.44, 300, '', 0.14],
    mushuk_bosh: [0.14, 0.16, 0.15, 200, '', -0.03],
    mushuk_oyoq: [0.04, 0.18, 0.07, 60, '', -0.17],
    mushuk_dum: [0.04, 0.26, 0.26, 60, '', -0.02],
    mushuk_uzoq: [0.18, 0.46, 0.76, 150],
    kuchuk_tana: [0.28, 0.28, 0.74, 300, '', 0.26],
    kuchuk_bosh: [0.28, 0.2, 0.31, 200, '', -0.05],
    kuchuk_oyoq: [0.08, 0.33, 0.11, 60, '', -0.32],
    kuchuk_dum: [0.07, 0.32, 0.34, 60, '', -0.03],
    kuchuk_uzoq: [0.28, 0.74, 1.24, 150],
  },
  xizmat: {
    tez_yordam: [2, 2.65, 5.6, 2500, 'nur uzoq'],
    evakuator: [2.2, 2.7, 8, 2500, 'nur uzoq'],
    evakuator_rampa: [2, 0.06, 1.62, 150, '', -0.06],
    konus: [0.36, 0.7, 0.36, 200],
    uchburchak: [0.48, 0.44, 0.14, 200],
    tosiq: [1.8, 1.05, 0.5, 300, 'nur'],
    zambil: [0.6, 0.85, 2, 500],
    sumka: [0.42, 0.3, 0.21, 200],
    siniq_bamper: [1.6, 0.22, 0.44, 300],
    siniq_kapot: [1.3, 0.25, 0.94, 300],
    siniq_eshik: [1.05, 0.18, 1.02, 300],
    siniq_gildirak: [0.62, 0.2, 0.62, 300],
    siniq_oyna: [1.2, 0.02, 1, 300],
  },
};
const read = (n) => {
  const u = new URL(`../public/models/${n}.glb`, import.meta.url);
  if (!existsSync(u)) return null;
  const f = readFileSync(u),
    N = f.readUInt32LE(12),
    j = JSON.parse(f.subarray(20, 20 + N).toString()),
    get = (i) => {
      const a = j.accessors[i],
        v = j.bufferViews[a.bufferView],
        k = { SCALAR: 1, VEC3: 3, VEC4: 4 }[a.type],
        size = { 5126: 4, 5125: 4, 5123: 2 }[a.componentType],
        at = (o) =>
          a.componentType === 5126 ? f.readFloatLE(o) : size === 2 ? f.readUInt16LE(o) : f.readUInt32LE(o),
        o = 28 + N + (v.byteOffset || 0) + (a.byteOffset || 0);
      return Array.from({ length: a.count }, (_, q) =>
        Array.from({ length: k }, (_, c) => at(o + q * (v.byteStride || size * k) + c * size)),
      );
    },
    o = {};
  for (const q of j.nodes) {
    if (q.mesh === undefined) continue;
    const s = {
      T: [],
      min: [1e9, 1e9, 1e9],
      dye: 0, // bo'yaladigan (oq, kulrang) nuqtalar
      max: [-1e9, -1e9, -1e9],
      plain: !q.translation && !q.rotation && !q.scale,
    };
    for (const p of j.meshes[q.mesh].primitives) {
      const P = get(p.attributes.POSITION),
        I = get(p.indices).flat();
      if (n === 'xizmat')
        for (const v of get(p.attributes.COLOR_0)) {
          const c = v.slice(0, 3).map((q) => q / 65535),
            lo = Math.min(...c);
          if (lo > 0.6 && Math.max(...c) - lo < 0.06) s.dye++;
        }
      s.plain &&=
        p.attributes.COLOR_0 !== undefined && p.attributes.NORMAL !== undefined && p.material === undefined;
      for (const v of P)
        for (let i = 0; i < 3; i++) {
          s.min[i] = Math.min(s.min[i], v[i]);
          s.max[i] = Math.max(s.max[i], v[i]);
        }
      for (let i = 0; i < I.length; i += 3) s.T.push([P[I[i]], P[I[i + 1]], P[I[i + 2]]]);
    }
    o[q.name] = s;
  }
  return o;
};
// a nuqtadan b nuqtagacha old yuzasi bilan to'sgan birinchi uchburchakkacha masofa (0..1), bo'lmasa null
const hit = (T, a, b) => {
  const d = b.map((v, i) => v - a[i]);
  let best = null;
  for (const [p, q, r] of T) {
    const e = q.map((v, i) => v - p[i]),
      f = r.map((v, i) => v - p[i]),
      h = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]],
      D = e[0] * h[0] + e[1] * h[1] + e[2] * h[2];
    if (D < 1e-9) continue; // orqa yuza ko'rinmaydi
    const s = a.map((v, i) => v - p[i]),
      u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / D,
      w = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]],
      v = (d[0] * w[0] + d[1] * w[1] + d[2] * w[2]) / D,
      t = (f[0] * w[0] + f[1] * w[1] + f[2] * w[2]) / D;
    if (u >= 0 && v >= 0 && u + v <= 1 && t > 0 && t < 1 && (best === null || t < best)) best = t;
  }
  return best;
};

const all = {};
for (const [file, L] of Object.entries(FILES)) {
  const X = (all[file] = read(file));
  if (!X) {
    console.log(`     ${file}.glb yo‘q, o‘yin usiz ham ishlaydi`);
    continue;
  }
  for (const [n, [w, h, d, tri, more = '', low = 0]] of Object.entries(L)) {
    const s = X[n],
      extra = more.split(' ').filter(Boolean),
      miss = [n, ...extra.map((q) => `${n}_${q}`)].filter((q) => !X[q]);
    if (miss.length) {
      ok(`${n}: modeli bor`, false, miss.join());
      continue;
    }
    const e = [0, 1, 2].map((i) => s.max[i] - s.min[i]),
      far = X[n + '_uzoq'];
    ok(
      `${n}: o‘lchami, tagi va og‘irligi joyida`,
      [w, h, d].every((v, i) => Math.abs(e[i] - v) < v * 0.05 + 0.02) &&
        Math.abs(s.min[1] - low) < 0.03 &&
        s.T.length <= tri &&
        s.plain &&
        extra.every((q) => X[`${n}_${q}`].plain) &&
        (!far ||
          (far.T.length <= (tri > 2000 ? 300 : 150) &&
            [0, 1, 2].every((i) => Math.abs(far.max[i] - far.min[i] - e[i]) < 0.35))),
      e.map((v) => v.toFixed(2)).join(' x ') + ', ' + s.T.length,
    );
  }
}

// ---------- avariya xizmati ----------
if (all.xizmat) {
  const X = all.xizmat,
    dye = ['evakuator', 'evakuator_uzoq', 'tez_yordam', 'tez_yordam_uzoq', 'siniq_bamper', 'siniq_kapot'];
  ok(
    'xizmat: bo‘yaladigan qismlari ajraladi',
    !dye.some((n) => !(X[n].dye > 20)),
    dye.map((n) => X[n].dye).join(' '),
  );
  // har chiroq 12 ta uchburchakli quti: src/yordam-view.js shunga tayanadi
  ok(
    'xizmat: mayoqcha qutilari butun',
    ['evakuator_nur', 'tez_yordam_nur', 'tosiq_nur'].every((n) => {
      const T = X[n].T;
      return T.length % 12 === 0 && T.every((t, i) => t.every((v) => v[0] > 0 === T[i - (i % 12)][0][0] > 0));
    }),
  );
}
// ---------- avtobus saloni ----------
if (all.transport?.salon) {
  const T = all.transport.salon.T,
    WIN = [
      [-1, [2.7, 0.9, -1.7, -2.9, -4.4]],
      [1, [4.5, 2.7, 0.9, -0.6, -1.7, -2.9, -4.1]],
    ],
    shut = [];
  for (const [s, L] of WIN)
    for (const z of L)
      for (const y of [1.35, 1.85, 2.38])
        if (hit(T, [s * 1.1, y, z], [s * 1.4, y, z]) !== null) shut.push(s * z);
  for (const z of [4.48, -0.61])
    for (const y of [0.5, 1.3, 2.2]) if (hit(T, [-1.1, y, z], [-1.4, y, z]) !== null) shut.push('eshik ' + z);
  ok('salon: oyna va eshiklari ochiq', !shut.length, shut.join(' '));
  ok(
    'salon: oyna orasidagi devor ichkaridan ko‘rinadi',
    [
      [-1, 0.6, 0.9],
      [1, 0.6, 0.9],
    ].every(
      ([s, y, z]) =>
        hit(T, [s * 0.3, 1.1, z], [s * 1.4, 1.1, z]) !== null &&
        hit(T, [s * 1.1, y, z], [s * 1.4, y, z]) !== null,
    ),
  );
  // o'rindiqlar (src/avtobus-view.js dagi SEATS bilan bir xil joyda)
  const SEATS = [
      ...[1.35, 0.6].flatMap((z) => [-0.94, -0.5, 0.5, 0.94].map((x) => [x, z, 0.36])),
      ...[-2, -2.8, -3.6, -4.4].flatMap((z) => [-0.94, -0.5, 0.5, 0.94].map((x) => [x, z, 0.72])),
      ...[-0.92, -0.46, 0, 0.46, 0.92].map((x) => [x, -5.3, 0.72]),
      [0.62, 4.45, 0.45],
    ],
    off = SEATS.filter(([x, z, y]) => {
      const t = hit(T, [x, y + 0.95, z + 0.05], [x, y, z + 0.05]);
      return t === null || Math.abs(0.95 - t * 0.95 - 0.45) > 0.04;
    });
  ok('salon: hamma o‘rindiq joyida', !off.length, off.map((q) => q.slice(0, 2)).join(' '));
  ok('salon: yo‘lak bo‘sh', hit(T, [0, 1.6, 3.4], [0, 1.6, -4.9]) === null);
}
console.log(bad ? `${bad} ta xato` : 'Hammasi joyida');
process.exit(bad ? 1 : 0);
