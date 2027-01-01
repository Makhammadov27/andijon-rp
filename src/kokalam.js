// Ko'kalamzor: gulzor, buta va nihollarni chizishga tayyor ro'yxatga yoyadi, maysa hududini belgilaydi.
// Joylari xarita yasalganda tanlangan: tools/bog.mjs
// r: egallaydigan joyi, metr
export const NIHOL = {
  1: { m: 'shar', r: 0.55 },
  2: { m: 'konus', r: 0.5 },
  3: { m: 'ot', r: 0.55 },
  4: { m: 'lavanda', r: 0.5 },
};
// model nomlari, tartibi `ekinlar` dagi tur raqami
export const EKIN = ['buta', 'shar', 'konus', 'ot', 'lavanda', 'qizil', 'pushti', 'sariq', 'oq'];
// gulzor ranglari: chetidan o'rtasiga
export const RANG = [
  [8, 5],
  [7, 5],
  [4, 8],
  [6, 8],
  [5, 7],
  [4, 6],
];
// uzoqdan ko'rinadigan rangi (chiziqli)
export const BOYOQ = {
  4: [0.16, 0.1, 0.34],
  5: [0.42, 0.02, 0.02],
  6: [0.5, 0.15, 0.24],
  7: [0.55, 0.26, 0.02],
  8: [0.5, 0.5, 0.44],
};
const aniq = (x, z) => {
  const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return s - Math.floor(s);
};
// ajratgichda ekin sig'adimi, ikki qatori o'qdan qancha narida
export const ajratgich = (m) =>
  m.w >= 2.1 ? { en: m.w - 0.83, off: Math.min(1.3, (m.w - 0.83) / 4 + 0.1) } : null;

// [x, z, burchak, tur, kattalik, bo'y] qatorlari
export function ekinlar(d, rp) {
  const D = [],
    G = rp.gulzor || [],
    B = rp.buta || [],
    N = rp.nihol || [],
    put = (x, z, h, k, s = 1, t = 1) => D.push(x, z, h, k, s, t);
  for (let i = 0; i < B.length; i += 4) {
    const [x, z, h, n] = [B[i], B[i + 1], B[i + 2], B[i + 3]],
      c = Math.cos(h),
      s = Math.sin(h);
    for (let k = 0; k < n; k++) {
      const o = (k - (n - 1) / 2) * 2;
      put(x + c * o, z - s * o, h + (aniq(x + k, z) < 0.5 ? Math.PI : 0), 0);
    }
  }
  for (let i = 0; i < N.length; i += 4)
    put(N[i], N[i + 1], N[i + 2], N[i + 3], 0.85 + aniq(N[i], N[i + 1]) * 0.3);
  for (let i = 0; i < G.length; i += 6) {
    const [x, z, h, L, W, q] = G.slice(i, i + 6),
      [a, b] = RANG[q],
      c = Math.cos(h),
      s = Math.sin(h);
    if (L === W) {
      // dumaloq: o'rtada konus archa yoki bezak o't, atrofida ikki halqa gul
      const R = L / 2;
      put(x, z, 0, q % 2 ? 2 : 3, 1.15);
      for (const [r, k] of [
        [R - 0.55, a],
        [R - 1.4, b],
      ]) {
        if (r < 0.7) continue;
        const n = Math.round((r * 6.283) / 0.92);
        for (let j = 0; j < n; j++) {
          const t = (j / n) * 6.283;
          put(x + Math.cos(t) * r, z + Math.sin(t) * r, -t, k, 0.95, k === b ? 1.2 : 1);
        }
      }
      continue;
    }
    const n = Math.round((L - 0.3) / 0.95);
    for (let j = 0; j < n; j++) {
      const o = (j - (n - 1) / 2) * ((L - 0.3) / n),
        // rang bo'lak-bo'lak almashadi, o'rtasida bezak o't
        k = Math.abs(o) < L * 0.2 ? b : a;
      put(x + c * o, z - s * o, h, k, W * 0.86, 0.9);
    }
  }
  // keng ajratgichlar: 12 metrdan almashib turadigan gul, lavanda va past buta
  const Z = new Map(),
    kat = (x, z) => Math.floor(x / 40) * 10007 + Math.floor(z / 40);
  for (const q of d.crossings)
    for (const i of [-1, 0, 1])
      for (const j of [-1, 0, 1]) {
        const k = kat(q[0] + i * 40, q[1] + j * 40);
        (Z.get(k) || Z.set(k, []).get(k)).push(q);
      }
  rp.medians.forEach((m, mi) => {
    const A = ajratgich(m);
    if (!A) return;
    let acc = 0;
    for (let i = 2; i < m.p.length; i += 2) {
      const [ax, az, bx, bz] = m.p.slice(i - 2, i + 2),
        l = Math.hypot(bx - ax, bz - az) || 1,
        ux = (bx - ax) / l,
        uz = (bz - az) / l,
        h = Math.atan2(-uz, ux),
        blok = Math.floor(acc / 12),
        t = (blok + mi) % 3,
        oq = (Z.get(kat(ax, az)) || []).some((q) => Math.hypot(q[0] - ax, q[1] - az) < q[3] / 2 + 6);
      acc += l;
      if (oq) continue;
      for (const sd of [1, -1]) {
        const o = A.off * sd,
          at = (s) => [ax + ux * s - uz * o, az + uz * s + ux * o],
          tor = Math.min(1, A.en / 2.6); // tor joyda o'simlik ham kichik
        if (t === 1 && A.en > 1.9) {
          // 3 metrli bo'lakka bitta yarim buta
          put(...at(l / 2), h, 0, Math.min(1.4, l / 2), 0.55);
          continue;
        }
        const n = Math.max(1, Math.round(l / (0.95 * tor)));
        for (let j = 0; j < n; j++)
          put(
            ...at(((j + 0.5) * l) / n),
            h,
            t === 1 ? 4 : RANG[(blok + mi) % 6][sd > 0 ? 0 : 1],
            0.95 * tor,
            0.9 / Math.max(0.7, tor),
          );
      }
    }
  });
  return D;
}

// Shahar maysasi: katta ko'cha va ko'p qavatli uylar atrofida 1, mahalla hovlilari va dalada 0
export const KATAK = 8;
export function maysa(d) {
  const P = 60,
    [x0, z0] = [d.bounds[0] - P, d.bounds[1] - P],
    w = Math.ceil((d.bounds[2] + P - x0) / KATAK),
    h = Math.ceil((d.bounds[3] + P - z0) / KATAK),
    A = new Float32Array(w * h),
    U = new Float32Array(w * h),
    dog = (M, x, z, r, R) => {
      for (
        let j = Math.max(0, Math.floor((z - R - z0) / KATAK));
        j <= Math.min(h - 1, (z + R - z0) / KATAK);
        j++
      )
        for (
          let i = Math.max(0, Math.floor((x - R - x0) / KATAK));
          i <= Math.min(w - 1, (x + R - x0) / KATAK);
          i++
        ) {
          const e = Math.hypot((i + 0.5) * KATAK + x0 - x, (j + 0.5) * KATAK + z0 - z),
            v = e < r ? 1 : e > R ? 0 : (R - e) / (R - r);
          if (v > M[j * w + i]) M[j * w + i] = v;
        }
    };
  for (const r of d.roads)
    if (r.c <= 2)
      for (let i = 2; i < r.p.length; i += 2) {
        const l = Math.hypot(r.p[i] - r.p[i - 2], r.p[i + 1] - r.p[i - 1]),
          n = Math.ceil(l / 12);
        for (let k = 0; k <= n; k++)
          dog(
            A,
            r.p[i - 2] + ((r.p[i] - r.p[i - 2]) * k) / n,
            r.p[i - 1] + ((r.p[i + 1] - r.p[i - 1]) * k) / n,
            30,
            48,
          );
      }
  for (const b of d.buildings) {
    const k = b[0] % 10;
    if (k === 3) continue;
    let x = 0,
      z = 0;
    const n = (b.length - 3) / 2;
    for (let i = 3; i < b.length; i += 2) {
      x += b[i] / n;
      z += b[i + 1] / n;
      if (k) dog(A, b[i], b[i + 1], k === 1 ? 26 : 16, k === 1 ? 42 : 28);
    }
    if (!k) dog(U, x, z, 10, 20);
  }
  const o = new Uint8Array(w * h);
  for (let i = 0; i < o.length; i++) o[i] = 255 * A[i] * (1 - 0.42 * U[i]);
  return { data: o, w, h, x0, z0 };
}
