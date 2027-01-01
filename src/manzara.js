// Kino ekrani, sahna orqasi va muzey rasmlari: hammasi shu yerda chiziladi (tayyor rasm fayli yo'q)
// Har manzara: (g, W, H, t) => chizadi, t: soniya, qimirlamaydigan rasm uchun 0
const rgb = (n) => [n >> 16, (n >> 8) & 255, n & 255],
  hex = (n) => '#' + n.toString(16).padStart(6, '0'),
  aral = (a, b, k) => {
    const A = rgb(a),
      B = rgb(b);
    return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join()})`;
  },
  rnd = (n) => {
    const x = Math.sin(n * 127.1) * 43758.5453;
    return x - Math.floor(x);
  };
const osmon = (g, W, H, a, b, n = 28) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = aral(a, b, i / (n - 1));
    g.fillRect(0, (i * H) / n, W, H / n + 1);
  }
};
const doira = (g, x, y, r, c, ry = r) => {
  g.fillStyle = hex(c);
  g.beginPath();
  g.ellipse(x, y, r, ry, 0, 0, 7);
  g.fill();
};
const shakl = (g, c, ...p) => {
  g.fillStyle = hex(c);
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.fill();
};
const tosh = (g, c, x, y, w, h) => {
  g.fillStyle = hex(c);
  g.fillRect(x, y, w, h);
};
// tepaliklar: y o'rtacha balandligi, a to'lqini, s siljishi
const tepa = (g, W, H, y, a, c, s = 0) => {
  const p = [[0, H]];
  for (let i = 0; i <= 32; i++) {
    const x = i / 32;
    p.push([x * W, y + Math.sin(x * 7 + s) * a + Math.sin(x * 17 + s * 2.3) * a * 0.35]);
  }
  shakl(g, c, ...p, [W, H]);
};
const chiziq = (g, c, w, ...p) => {
  g.strokeStyle = hex(c);
  g.lineWidth = w;
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
};
const gumbaz = (g, x, y, r, c, d) => {
  tosh(g, c, x - r * 1.15, y - r * 0.9, r * 2.3, r * 0.9);
  tosh(g, c, x - r * 0.8, y - r * 1.35, r * 1.6, r * 0.5);
  doira(g, x, y - r * 1.35, r * 0.82, d, r * 0.95);
  tosh(g, c, x - r * 0.8, y - r * 1.35, r * 1.6, r * 0.45);
  chiziq(g, d, Math.max(1, r * 0.06), [x, y - r * 2.2], [x, y - r * 2.6]);
  // ravoq
  tosh(g, 0x2a2018, x - r * 0.3, y - r * 0.5, r * 0.6, r * 0.5);
  doira(g, x, y - r * 0.5, r * 0.3, 0x2a2018, r * 0.28);
};
const minora = (g, x, y, w, h, c, d) => {
  shakl(g, c, [x - w / 2, y], [x - w * 0.36, y - h], [x + w * 0.36, y - h], [x + w / 2, y]);
  tosh(g, d, x - w * 0.55, y - h * 1.03, w * 1.1, h * 0.05);
  doira(g, x, y - h * 1.03, w * 0.34, d, w * 0.5);
};
const terak = (g, x, y, h, c, e = 0) => {
  tosh(g, 0x5a4028, x - h * 0.02, y - h * 0.2, h * 0.04, h * 0.2);
  doira(g, x + e, y - h * 0.58, h * 0.13, c, h * 0.44);
};
const daraxt = (g, x, y, h, c, meva) => {
  tosh(g, 0x6b4a2c, x - h * 0.05, y - h * 0.45, h * 0.1, h * 0.45);
  for (const [a, b, r] of [
    [-0.24, 0.6, 0.26],
    [0.24, 0.6, 0.26],
    [0, 0.8, 0.3],
  ])
    doira(g, x + a * h, y - b * h, r * h, c);
  if (meva)
    for (let i = 0; i < 9; i++)
      doira(g, x + (rnd(i) - 0.5) * h * 0.8, y - h * (0.48 + rnd(i + 9) * 0.5), h * 0.035, meva);
};
// ot yoki tuya, o: o'rkachli, s: bo'yi, f: qadam fazasi
const ot = (g, x, y, s, c, f, o, chavandoz) => {
  for (const [a, k] of [
    [-0.34, 0],
    [-0.26, 3.1],
    [0.26, 1.6],
    [0.34, 4.7],
  ]) {
    const e = Math.sin(f + k) * 0.12 * s;
    chiziq(g, c, s * 0.07, [x + a * s, y - s * 0.5], [x + a * s + e, y]);
  }
  doira(g, x, y - s * 0.6, s * 0.46, c, s * 0.19);
  if (o) {
    chiziq(g, c, s * 0.13, [x + s * 0.36, y - s * 0.62], [x + s * 0.56, y - s * 1.02]);
    doira(g, x + s * 0.66, y - s * 1.02, s * 0.15, c, s * 0.08);
    chiziq(g, c, s * 0.05, [x - s * 0.44, y - s * 0.64], [x - s * 0.58, y - s * 0.3]);
  } else {
    // otning bo'yni kalta va yo'g'on, yoli va dumi bor
    shakl(
      g,
      c,
      [x + s * 0.2, y - s * 0.74],
      [x + s * 0.47, y - s * 1.02],
      [x + s * 0.6, y - s * 0.92],
      [x + s * 0.45, y - s * 0.52],
    );
    shakl(
      g,
      c,
      [x + s * 0.45, y - s * 1.1],
      [x + s * 0.56, y - s * 1.03],
      [x + s * 0.78, y - s * 0.84],
      [x + s * 0.72, y - s * 0.76],
      [x + s * 0.5, y - s * 0.86],
    );
    chiziq(g, 0x1c140f, s * 0.06, [x + s * 0.18, y - s * 0.76], [x + s * 0.44, y - s * 1.05]);
    chiziq(
      g,
      0x1c140f,
      s * 0.08,
      [x - s * 0.44, y - s * 0.66],
      [x - s * 0.62, y - s * 0.5],
      [x - s * 0.66, y - s * 0.24],
    );
  }
  if (o) for (const a of [-0.17, 0.15]) doira(g, x + a * s, y - s * 0.8, s * 0.13, c, s * 0.17);
  if (!chavandoz) return;
  doira(g, x - s * 0.02, y - s * 1.02, s * 0.13, chavandoz, s * 0.25);
  doira(g, x, y - s * 1.33, s * 0.09, 0xd9a87c);
  doira(g, x, y - s * 1.4, s * 0.12, 0xf4efe2, s * 0.07);
};
const odamcha = (g, x, y, s, c, f = 0) => {
  const e = Math.sin(f) * s * 0.13;
  chiziq(g, 0x2a2622, s * 0.09, [x, y - s * 0.45], [x + e, y]);
  chiziq(g, 0x2a2622, s * 0.09, [x, y - s * 0.45], [x - e, y]);
  doira(g, x, y - s * 0.6, s * 0.14, c, s * 0.24);
  doira(g, x, y - s * 0.92, s * 0.1, 0xd9a87c);
  tosh(g, 0x1f1b18, x - s * 0.09, y - s * 1.05, s * 0.18, s * 0.08);
};
const parovoz = (g, x, y, s, t, vagon = 3) => {
  for (let i = 1; i <= vagon; i++) {
    tosh(g, i % 2 ? 0x7a2a22 : 0x2f5a3c, x - s * (0.35 + i * 1.12), y - s * 0.62, s * 1.04, s * 0.5);
    for (let q = 0; q < 4; q++)
      tosh(g, 0xf3d489, x - s * (0.25 + i * 1.12) + q * s * 0.24, y - s * 0.5, s * 0.14, s * 0.16);
    for (const a of [0.2, 0.8]) doira(g, x - s * (0.35 + i * 1.12 - a), y - s * 0.08, s * 0.09, 0x1c1c1e);
  }
  tosh(g, 0x1f2224, x - s * 0.3, y - s * 0.95, s * 0.42, s * 0.8);
  tosh(g, 0xe9d9a8, x - s * 0.2, y - s * 0.82, s * 0.22, s * 0.22);
  tosh(g, 0x2b2f32, x + s * 0.1, y - s * 0.62, s * 0.86, s * 0.42);
  doira(g, x + s * 0.96, y - s * 0.41, s * 0.06, 0x3c4246, s * 0.21);
  tosh(g, 0x1f2224, x + s * 0.74, y - s * 0.92, s * 0.12, s * 0.32);
  shakl(g, 0x8c1f1a, [x + s * 0.96, y - s * 0.2], [x + s * 1.16, y], [x + s * 0.9, y]);
  for (const a of [0.0, 0.34, 0.68]) {
    doira(g, x + s * a, y - s * 0.13, s * 0.15, 0x9c2a22);
    chiziq(
      g,
      0xd9d2c0,
      s * 0.02,
      [x + s * a, y - s * 0.13],
      [x + s * a + Math.cos(t * 6) * s * 0.13, y - s * 0.13 + Math.sin(t * 6) * s * 0.13],
    );
  }
  for (let i = 0; i < 6; i++) {
    const k = (i / 6 + t * 0.4) % 1;
    g.globalAlpha = 0.5 * (1 - k);
    doira(g, x + s * 0.8 - k * s * 1.8, y - s * (1 + k * 0.7), s * (0.08 + k * 0.2), 0xe8e6e2);
  }
  g.globalAlpha = 1;
};
const quyosh = (g, x, y, r, c) => {
  g.globalAlpha = 0.25;
  doira(g, x, y, r * 1.7, c);
  g.globalAlpha = 1;
  doira(g, x, y, r, c);
};
const shaharcha = (g, W, y, c, n, yor) => {
  for (let i = 0; i < n; i++) {
    const w = W / n,
      h = w * (0.7 + rnd(i + n) * 1.5);
    tosh(g, c, i * w, y - h, w + 1, h);
    if (yor)
      for (let q = 0; q < 6; q++)
        if (rnd(i * 7 + q) > 0.45)
          tosh(
            g,
            yor,
            i * w + w * (0.2 + (q % 2) * 0.4),
            y - h + h * (0.12 + Math.floor(q / 2) * 0.27),
            w * 0.16,
            h * 0.1,
          );
  }
};

export const MANZARA = {
  // tungi ko'cha: mashina ichidan ko'rinish
  tun(g, W, H, t) {
    osmon(g, W, H, 0x0a1026, 0x33406a);
    for (let i = 0; i < 40; i++) doira(g, rnd(i) * W, rnd(i + 50) * H * 0.4, H * 0.003, 0xdfe6ff);
    quyosh(g, W * 0.8, H * 0.18, H * 0.06, 0xf3efd8);
    shaharcha(g, W, H * 0.56, 0x141a2e, 15, 0xf0c560);
    tosh(g, 0x1f2a22, 0, H * 0.55, W, H);
    shakl(g, 0x2b2e34, [W * 0.47, H * 0.55], [W * 0.53, H * 0.55], [W * 1.05, H], [-W * 0.05, H]);
    for (let i = 0; i < 8; i++) {
      const k = ((i + t * 2.4) % 8) / 8,
        a = k * k,
        y = H * (0.55 + 0.45 * a);
      tosh(g, 0xe8e4d2, W / 2 - W * 0.008 * a * 2, y, W * 0.016 * a * 2, H * 0.07 * a);
      for (const s of [-1, 1]) {
        const x = W / 2 + s * W * (0.05 + a * 0.62);
        chiziq(g, 0x596070, H * 0.012 * a + 0.5, [x, y], [x, y - H * 0.5 * a]);
        doira(g, x - s * W * 0.02 * a, y - H * 0.5 * a, H * 0.018 * a + 0.5, 0xffe2a0);
      }
    }
    const x = W * (0.52 + Math.sin(t * 0.7) * 0.05),
      q = H * 0.1;
    tosh(g, 0xb8bcc4, x - q, H * 0.66, q * 2, q * 0.6);
    tosh(g, 0x20242c, x - q * 0.7, H * 0.62, q * 1.4, q * 0.45);
    for (const s of [-0.8, 0.55]) tosh(g, 0xff3b30, x + s * q, H * 0.69, q * 0.26, q * 0.14);
  },
  // gullagan bog' va yigit
  bog(g, W, H, t) {
    osmon(g, W, H, 0x6db7e8, 0xe4f3fa);
    quyosh(g, W * 0.2, H * 0.2, H * 0.08, 0xfff2b8);
    tepa(g, W, H, H * 0.55, H * 0.05, 0x8fb7a0, 1);
    tepa(g, W, H, H * 0.66, H * 0.03, 0x6fa355, 2);
    for (let i = 0; i < 9; i++)
      terak(g, W * (0.06 + i * 0.11), H * 0.68, H * 0.34, 0x3f7a3f, Math.sin(t + i) * 2);
    tosh(g, 0x7fb04e, 0, H * 0.72, W, H);
    for (let i = 0; i < 5; i++)
      daraxt(g, W * (0.1 + i * 0.21), H * 0.86, H * 0.32, i % 2 ? 0x4b8b3b : 0x5b9a45, 0xd8342a);
    odamcha(g, W * ((0.15 + t * 0.035) % 1.1), H * 0.95, H * 0.26, 0xf2efe6, t * 6);
  },
  // sahroda karvon
  karvon(g, W, H, t) {
    osmon(g, W, H, 0x6a3f6e, 0xf6b25e);
    quyosh(g, W * 0.68, H * 0.5, H * 0.12, 0xffe2a0);
    tepa(g, W, H, H * 0.62, H * 0.06, 0xc27a45, 0.5);
    tepa(g, W, H, H * 0.74, H * 0.04, 0xa85f34, 2.2);
    for (let i = 0; i < 4; i++)
      ot(
        g,
        W * (0.84 - i * 0.2 + ((t * 0.01) % 0.1)),
        H * 0.84,
        H * 0.22,
        0x3c2418,
        t * 3 + i,
        1,
        i % 2 ? 0 : 0x8c2f39,
      );
    tepa(g, W, H, H * 0.9, H * 0.03, 0x7c4426, 4);
  },
  // Andijon qal'asi
  qala(g, W, H, t) {
    osmon(g, W, H, 0x4f9bd1, 0xf2e6c8);
    tepa(g, W, H, H * 0.5, H * 0.07, 0x9fb0bd, 3);
    gumbaz(g, W * 0.5, H * 0.56, H * 0.1, 0xc9a06c, 0x2e8fa8);
    gumbaz(g, W * 0.68, H * 0.57, H * 0.07, 0xc9a06c, 0x3aa0a0);
    minora(g, W * 0.36, H * 0.6, H * 0.07, H * 0.36, 0xc79a62, 0x2e8fa8);
    tosh(g, 0xb98a55, W * 0.08, H * 0.56, W * 0.84, H * 0.24);
    for (let i = 0; i < 24; i++) tosh(g, 0xb98a55, W * (0.08 + i * 0.0352), H * 0.525, W * 0.02, H * 0.05);
    for (const x of [0.08, 0.38, 0.62, 0.92])
      tosh(g, 0xa87a48, W * x - W * 0.03, H * 0.48, W * 0.06, H * 0.32);
    tosh(g, 0x4a301c, W * 0.46, H * 0.64, W * 0.08, H * 0.16);
    doira(g, W * 0.5, H * 0.64, W * 0.04, 0x4a301c, H * 0.05);
    tosh(g, 0x8fa35a, 0, H * 0.8, W, H);
    for (let i = 0; i < 3; i++)
      ot(
        g,
        W * (0.2 + i * 0.13 + ((t * 0.03) % 0.4)),
        H * 0.95,
        H * 0.15,
        [0x3a2418, 0x6b4428, 0x1f1a18][i],
        t * 8 + i * 2,
        0,
        [0x24507f, 0x8c2f39, 0x3d6b4a][i],
      );
  },
  // jang: chavandozlar yuz ma-yuz
  jang(g, W, H, t) {
    osmon(g, W, H, 0x5b6472, 0xe0b98a);
    tepa(g, W, H, H * 0.58, H * 0.05, 0x8a7a66, 1.4);
    tosh(g, 0xa58a5e, 0, H * 0.68, W, H);
    for (let i = 0; i < 12; i++)
      chiziq(g, 0x3a2c20, 2, [W * (0.04 + i * 0.03), H * 0.72], [W * (0.06 + i * 0.03), H * 0.46]);
    shakl(
      g,
      0x2a7a4a,
      [W * 0.12, H * 0.4],
      [W * (0.24 + Math.sin(t * 5) * 0.008), H * 0.44],
      [W * 0.12, H * 0.5],
    );
    chiziq(g, 0x3a2c20, 3, [W * 0.12, H * 0.78], [W * 0.12, H * 0.38]);
    for (let i = 0; i < 5; i++)
      ot(
        g,
        W * (0.12 + i * 0.13 + ((t * 0.06) % 0.3)),
        H * (0.84 + (i % 2) * 0.1),
        H * 0.2,
        [0x2a1c14, 0x6b4428, 0xe8e2d4][i % 3],
        t * 11 + i * 2,
        0,
        i % 2 ? 0x24507f : 0x8c2f39,
      );
    for (let i = 0; i < 10; i++) {
      g.globalAlpha = 0.25;
      doira(g, ((rnd(i) + t * 0.05) % 1) * W, H * (0.9 + rnd(i + 3) * 0.08), H * 0.06, 0xd9c39a);
    }
    g.globalAlpha = 1;
  },
  // eski mahalla ko'chasi
  mahalla(g, W, H, t) {
    osmon(g, W, H, 0x7cc0e6, 0xf6ecd6);
    tepa(g, W, H, H * 0.48, H * 0.05, 0xa9bcc4, 0.4);
    for (let i = 0; i < 6; i++)
      terak(g, W * (0.08 + i * 0.17), H * 0.6, H * 0.42, 0x4f8a48, Math.sin(t * 0.8 + i) * 2);
    for (const [x, w, h, c] of [
      [0, 0.3, 0.3, 0xd9b98a],
      [0.3, 0.2, 0.24, 0xcba776],
      [0.5, 0.26, 0.33, 0xe2c79c],
      [0.76, 0.24, 0.27, 0xd2b080],
    ]) {
      tosh(g, c, W * x, H * (0.78 - h), W * w, H * h);
      tosh(g, 0x8a5f38, W * x, H * (0.765 - h), W * w, H * 0.025);
      tosh(g, 0x6b4327, W * (x + w * 0.36), H * 0.6, W * w * 0.26, H * 0.18);
      for (const q of [0.1, 0.74]) tosh(g, 0x3f6f86, W * (x + w * q), H * 0.6, W * w * 0.14, H * 0.08);
    }
    tosh(g, 0xc2ab84, 0, H * 0.78, W, H);
    tosh(g, 0x6fa8c0, 0, H * 0.81, W, H * 0.025);
  },
  // saroy ichi: teatr uchun
  saroy(g, W, H) {
    tosh(g, 0x6e2230, 0, 0, W, H);
    for (let i = 0; i < 7; i++) {
      const x = W * (0.07 + i * 0.143);
      tosh(g, 0x8f3040, x - W * 0.052, H * 0.22, W * 0.104, H * 0.6);
      doira(g, x, H * 0.24, W * 0.052, 0x8f3040, H * 0.1);
      tosh(g, 0xd9b45a, x + W * 0.064, H * 0.08, W * 0.014, H * 0.78);
      for (let q = 0; q < 5; q++) doira(g, x, H * (0.3 + q * 0.11), W * 0.014, 0xe0bb62);
    }
    tosh(g, 0xd9b45a, 0, H * 0.06, W, H * 0.03);
    tosh(g, 0xd9b45a, 0, H * 0.84, W, H * 0.02);
    tosh(g, 0x4a1620, 0, H * 0.86, W, H);
  },
  // ertak o'rmoni
  ormon(g, W, H, t) {
    osmon(g, W, H, 0x2e5f8a, 0xb7e0c8);
    quyosh(g, W * 0.76, H * 0.2, H * 0.08, 0xfdf6d0);
    for (let i = 0; i < 10; i++)
      terak(g, W * (0.02 + i * 0.11), H * 0.72, H * (0.4 + rnd(i) * 0.2), 0x2f6b56, Math.sin(t + i));
    tepa(g, W, H, H * 0.7, H * 0.03, 0x4f9352, 2);
    daraxt(g, W * 0.16, H * 0.86, H * 0.52, 0x3d8a44, 0xf0c03a);
    daraxt(g, W * 0.86, H * 0.86, H * 0.46, 0x4c9a4e, 0xe0473a);
    tosh(g, 0x6db05a, 0, H * 0.85, W, H);
    for (let i = 0; i < 30; i++)
      doira(g, rnd(i * 3) * W, H * (0.87 + rnd(i) * 0.12), H * 0.011, [0xf7e27a, 0xe86a8a, 0xffffff][i % 3]);
  },
  // birinchi poyezd
  poyezd(g, W, H, t) {
    osmon(g, W, H, 0x86b6cf, 0xf4e3c0);
    tepa(g, W, H, H * 0.5, H * 0.08, 0x9db0b8, 0.9);
    tepa(g, W, H, H * 0.64, H * 0.03, 0xa7b06c, 2);
    for (let i = 0; i < 6; i++) terak(g, W * (0.05 + i * 0.19), H * 0.7, H * 0.3, 0x5d8a4c);
    tosh(g, 0xb59a6c, 0, H * 0.72, W, H);
    parovoz(g, W * (0.66 + Math.sin(t * 0.15) * 0.1), H * 0.84, H * 0.3, t);
    tosh(g, 0x5a4632, 0, H * 0.84, W, H * 0.018);
    for (let i = 0; i < 40; i++) tosh(g, 0x4a3826, (i * W) / 40, H * 0.858, W * 0.012, H * 0.03);
    for (let i = 0; i < 6; i++)
      odamcha(
        g,
        W * (0.06 + i * 0.05),
        H * (0.97 - (i % 2) * 0.03),
        H * 0.16,
        [0x24507f, 0x8c2f39, 0xe8dfc8, 0x3d6b4a][i % 4],
      );
  },
  // 1902 yil zilzilasidan keyin: omon qolgan madrasa
  madrasa(g, W, H) {
    osmon(g, W, H, 0x8a8f98, 0xe6d3b4);
    tepa(g, W, H, H * 0.55, H * 0.04, 0xa79f92, 1.1);
    tosh(g, 0xb98e5c, W * 0.24, H * 0.5, W * 0.52, H * 0.28);
    tosh(g, 0xc99f6a, W * 0.42, H * 0.34, W * 0.16, H * 0.44);
    tosh(g, 0x5a3c24, W * 0.455, H * 0.5, W * 0.09, H * 0.28);
    doira(g, W * 0.5, H * 0.5, W * 0.045, 0x5a3c24, H * 0.07);
    for (let i = 0; i < 8; i++) {
      const x = W * (0.265 + i * 0.061 + (i > 3 ? 0.05 : -0.005));
      tosh(g, 0x6b4a2e, x, H * 0.6, W * 0.03, H * 0.14);
      doira(g, x + W * 0.015, H * 0.6, W * 0.015, 0x6b4a2e, H * 0.03);
    }
    for (const x of [0.25, 0.75]) minora(g, W * x, H * 0.78, H * 0.07, H * 0.42, 0xc39660, 0x2e8fa8);
    tosh(g, 0xa89272, 0, H * 0.78, W, H);
    for (let i = 0; i < 46; i++) {
      const x = rnd(i * 5) * W,
        s = H * (0.02 + rnd(i) * 0.04);
      if (Math.abs(x / W - 0.5) > 0.2)
        shakl(
          g,
          [0x8f7350, 0xb3966a, 0x7c6244][i % 3],
          [x, H * 0.84],
          [x + s, H * 0.84 - s],
          [x + s * 2, H * 0.85],
        );
    }
  },
  // samoviy otlar
  otlar(g, W, H, t) {
    osmon(g, W, H, 0x78b4d8, 0xf0ead0);
    tepa(g, W, H, H * 0.45, H * 0.09, 0xb9c6cf, 2.6);
    tepa(g, W, H, H * 0.6, H * 0.04, 0x8fae68, 0.7);
    tosh(g, 0x83a656, 0, H * 0.68, W, H);
    for (let i = 0; i < 4; i++)
      ot(
        g,
        W * (0.2 + i * 0.2),
        H * (0.86 + (i % 2) * 0.08),
        H * 0.27,
        [0xb5763a, 0x2c1e16, 0xe8e0d0, 0x8a4a24][i],
        t * 7 + i * 1.7,
      );
  },
};

// Rasm ramkada: muzey devori
export function rasm(k) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 300;
  const g = c.getContext('2d');
  MANZARA[k](g, 512, 300, 1.3);
  return c;
}
// Tomosha e'loni
export function afisha(nom, janr, k, kun = 'Bugun') {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 540;
  const g = c.getContext('2d');
  tosh(g, 0x14161d, 0, 0, 384, 540);
  g.save();
  g.beginPath();
  g.rect(18, 90, 348, 300);
  g.clip();
  g.translate(18 - 100, 90);
  MANZARA[k](g, 548, 300, 2.1);
  g.restore();
  g.textAlign = 'center';
  g.fillStyle = '#f3c65a';
  g.font = '800 46px "Sofia Sans Extra Condensed Variable", sans-serif';
  g.fillText(kun, 192, 60);
  g.fillStyle = '#fff';
  g.font = '850 62px "Sofia Sans Extra Condensed Variable", sans-serif';
  g.fillText(nom, 192, 458, 350);
  g.fillStyle = '#b9c2d0';
  g.font = '650 34px "Sofia Sans Extra Condensed Variable", sans-serif';
  g.fillText(janr, 192, 506, 350);
  return c;
}
