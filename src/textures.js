// Kodda chiziladigan kichik teksturalar: shovqin, nomlar, davlat raqami
import * as THREE from 'three';

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const canvas = (w, h = w) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })];
};

export function noiseTexture() {
  const N = 256,
    [c, g] = canvas(N),
    im = g.createImageData(N, N),
    v = new Float32Array(N * N);
  for (const [cell, amp] of [
    [64, 0.3],
    [16, 0.25],
    [4, 0.2],
    [1, 0.45],
  ]) {
    const n = N / cell,
      q = Float32Array.from({ length: n * n }, rnd);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const fx = x / cell,
          fy = y / cell,
          ix = fx | 0,
          iy = fy | 0,
          tx = fx - ix,
          ty = fy - iy,
          a = (i, j) => q[(j % n) * n + (i % n)];
        v[y * N + x] +=
          amp *
          ((a(ix, iy) * (1 - tx) + a(ix + 1, iy) * tx) * (1 - ty) +
            (a(ix, iy + 1) * (1 - tx) + a(ix + 1, iy + 1) * tx) * ty);
      }
  }
  for (let i = 0; i < N * N; i++) {
    const k = 150 + (v[i] / 1.2) * 105;
    im.data.set([k, k, k, 255], i * 4);
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

export function signTexture(text, bg = '#0b4c9c') {
  const [c, g] = canvas(1024, 192);
  let s = 104;
  const font = () => `800 ${s}px "Sofia Sans Extra Condensed Variable", sans-serif`;
  g.font = font();
  while (g.measureText(text).width > 900) {
    s -= 4;
    g.font = font();
  }
  const w = g.measureText(text).width + 90,
    x = (1024 - w) / 2;
  g.fillStyle = '#fff';
  g.beginPath();
  g.roundRect(x, 16, w, 160, 26);
  g.fill();
  g.fillStyle = bg;
  g.beginPath();
  g.roundRect(x + 8, 24, w - 16, 144, 20);
  g.fill();
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 512, 102);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export function plateTexture(text = '60 A 001 AD') {
  const [c, g] = canvas(520, 112);
  g.fillStyle = '#111';
  g.beginPath();
  g.roundRect(0, 0, 520, 112, 14);
  g.fill();
  g.fillStyle = '#fafafa';
  g.beginPath();
  g.roundRect(5, 5, 510, 102, 10);
  g.fill();
  g.fillStyle = '#111';
  g.font = '800 80px "Sofia Sans Variable", sans-serif';
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  g.fillText(text.slice(0, 2), 62, 60);
  g.fillRect(114, 5, 5, 102);
  g.fillText(text.slice(3), 288, 60);
  [
    ['#1eb1e7', 26],
    ['#fff', 38],
    ['#1eab4b', 50],
  ].forEach(([f, y]) => {
    g.fillStyle = f;
    g.fillRect(462, y, 42, 12);
  });
  g.fillStyle = '#111';
  g.font = '700 26px sans-serif';
  g.fillText('UZ', 483, 80);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
