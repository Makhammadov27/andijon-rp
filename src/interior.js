// Ichki xonalar: do'kon, kafe, avtosalon, bank, uy, shifoxona (src/tibbiyot.js). Xona eshik ostida, yer tagida quriladi (y = Y0),
// shuning uchun o'yinchi xaritada biznes oldida turgan bo'lib qolaveradi va boshqa kodga tegilmaydi.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { C, hash } from './citygeo.js';
import { BIG } from './katta.js';
import { KINDS, kindOf, sitting, standing, dye } from './odamlar.js';
import { SELLER } from './rasta.js';
import { TIB, TIB_SIZE, tibKind } from './tibbiyot.js';
import { IDORALAR, IDORA_SIZE, idoraKind } from './idora.js';
import { MADANIYAT, MAD_SIZE, madaniyatKind } from './madaniyat.js';
import { Tomosha } from './madaniyat-view.js';
import { SHOXOBCHA, SHOX_SIZE, shoxKind } from './shoxobcha.js';
import { afisha, rasm } from './manzara.js';
import { JOY, SERVIS, SERVIS_SIZE, servisKind } from './servis.js';
import { Ustaxona } from './servis-view.js';
import { signTexture } from './textures.js';

const Y0 = -60;
const KIND = {
  dokon:
    'dokon supermarket kiyim elektronika dorixona gullar zargarlik ehtiyot-qismlar gozallik mebel savdo-markazi bozor',
  kafe: 'kafe restoran fastfud',
  avtosalon: 'avtosalon',
  bank: 'bank pochta kassa',
  uy: 'mehmonxona turar-joy',
};
const OF = {};
for (const k in KIND) for (const t of KIND[k].split(' ')) OF[t] = k;
// Biznesning xonasi bormi
export const roomKind = (b) =>
  OF[b?.type] || tibKind(b) || servisKind(b) || idoraKind(b) || madaniyatKind(b) || shoxKind(b);

// yarim kengligi, orqa devor, eshik devori, balandligi (kassa oldi 0, 0)
export const SIZE = {
  dokon: { w: 4.6, b: 3.2, f: 5, h: 3.2 },
  kafe: { w: 5.2, b: 3.4, f: 5.6, h: 3.3 },
  avtosalon: { w: 8.5, b: 5.5, f: 7.5, h: 4.8 },
  bank: { w: 5.4, b: 3.4, f: 5.6, h: 3.6 },
  uy: { w: 3.8, b: 3.4, f: 3.9, h: 2.9 },
  ...TIB_SIZE,
  ...SERVIS_SIZE,
  ...IDORA_SIZE,
  ...MAD_SIZE,
  ...SHOX_SIZE,
};
const FLOOR = {
  dokon: ['tile', '#d9d6ce', '#c7c3b9'],
  kafe: ['wood', '#9a6b40', '#7f5531'],
  avtosalon: ['tile', '#c9cdd0', '#b4b9bd'],
  bank: ['tile', '#d6cdbd', '#c2b7a4'],
  uy: ['wood', '#a87a4c', '#8e6339'],
  klinika: ['tile', '#dfe6e6', '#c3cfd1'],
  tugruq: ['tile', '#ebe4e2', '#d6c9c8'],
  tish: ['tile', '#dde7e5', '#bfd0cd'],
  servis: ['tile', '#a7aaac', '#8f9395'],
  moyka: ['tile', '#b4bdc2', '#98a3a9'],
  iib: ['tile', '#cfd2d3', '#b3b8ba'],
  sud: ['wood', '#8f6138', '#754c29'],
  idora: ['tile', '#d8d3c8', '#c0b9aa'],
  kino: ['tile', '#6a6670', '#57535e'],
  teatr: ['wood', '#8a5a34', '#6f4526'],
  muzey: ['wood', '#b08a5c', '#967248'],
  kutubxona: ['wood', '#a67a4a', '#8a6238'],
  vokzal: ['tile', '#d3d0c8', '#b7b3a8'],
  azs: ['tile', '#e2dfd8', '#cdc9c0'],
  tok: ['tile', '#dfe4e0', '#c6cec8'],
};
const WALL = {
  dokon: 0xeeeae0,
  kafe: 0xe6d3b8,
  avtosalon: 0xe9ecee,
  bank: 0xe8e4da,
  uy: 0xe9dfca,
  klinika: 0xe4eff0,
  tugruq: 0xf3e6e6,
  tish: 0xe2f0ec,
  servis: 0xdfe3e5,
  moyka: 0xdcebf3,
  iib: 0xdde5ea,
  sud: 0xece4d4,
  idora: 0xebe7dc,
  kino: 0x7d5f70,
  teatr: 0xdcc3a0,
  muzey: 0xece7da,
  kutubxona: 0xeadfc8,
  vokzal: 0xe6e6df,
  azs: 0xf0ece2,
  tok: 0xe6eee8,
};
const PROD = {
  dorixona: [0xf4f7f5, 0x2f9d62, 0xdfeee6, 0x3f8fc0, 0xf4f7f5, 0xe0574a],
  elektronika: [0x15181c, 0x23282e, 0x2f363d, 0xd8dbde, 0x15181c],
  zargarlik: [0xe5b84a, 0xf2e3b0, 0xd9d9de, 0x7a2036],
  gullar: [0xd8344f, 0xf0c330, 0xf2f0ea, 0xc9489a, 0x3d8b45, 0x3d8b45],
  'ehtiyot-qismlar': [0x2b2f33, 0x8d959b, 0xc23a2c, 0x20509a, 0xd9b02c],
  gozallik: [0xf3dfe3, 0xd77a92, 0xf7f4f0, 0xb9a1cf],
  kiyim: [0x27405f, 0x8c2f39, 0xe7e2d6, 0x3e5a46, 0x1d1f22, 0xc79a5b, 0x7d8a96],
  mebel: [0x8a5a32, 0xb98a58, 0x5f3d22],
};
// Tanish oshxonalarning rangi: [peshtaxta, stullar, xodim ko'ylagi, devordagi yo'l, taxta]
const BREND = [
  [/^evos$/i, [0x0b7a45, 0x0b7a45, 0x0b7a45, 0x0b8a50, 0x0f3d28]],
  [/^oqtepa lavash$/i, [0xb5121b, 0xe0a010, 0xb5121b, 0xf0b016, 0x2b2c31]],
  [/^bananza$/i, [0xd9481c, 0xd9481c, 0xe8641c, 0xd9261c, 0x2a1a14]],
];
const FOOD = [0xd23b32, 0xf0b429, 0x2c78c4, 0x3a9d5d, 0xf4f1e8, 0xe87a2b, 0x7a4fa3, 0xe9d9a8];

// Tokchadagi mollar (xona.glb dagi mol_...), takrorlangani ko'proq uchraydi
const GOODS = {
  dorixona: ['dori'],
  elektronika: ['elektronika'],
  zargarlik: ['zargarlik'],
  gullar: ['gul'],
  'ehtiyot-qismlar': ['ehtiyot'],
  gozallik: ['gozallik'],
  kiyim: ['kiyim'],
  'savdo-markazi': ['kiyim', 'gozallik', 'elektronika', 'ovqat'],
};
const DISH = (b) =>
  /lavash|evos|bananza/i.test(b.name) || b.type === 'fastfud'
    ? ['taom_lavash', 'taom_burger']
    : b.type === 'restoran'
      ? ['taom_osh', 'choy']
      : ['choy', 'taom_osh'];

const cache = {};
function floorTexture(kind) {
  if (cache[kind]) return cache[kind];
  const [t, a, b] = FLOOR[kind],
    c = document.createElement('canvas'),
    N = 512,
    g = c.getContext('2d');
  c.width = c.height = N;
  const mix = (k) => {
    const A = new THREE.Color(a).lerp(new THREE.Color(b), k);
    return '#' + A.getHexString();
  };
  if (t === 'tile')
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        g.fillStyle = mix(hash(i * 7 + j) * 0.35);
        g.fillRect(i * 128, j * 128, 128, 128);
        g.strokeStyle = b;
        g.lineWidth = 3;
        g.strokeRect(i * 128, j * 128, 128, 128);
      }
  else
    for (let i = 0; i < 8; i++)
      for (let j = -1; j < 3; j++) {
        const y = ((j + (i % 3) / 3) * N) / 2;
        g.fillStyle = mix(hash(i * 5 + ((j + 2) % 2) * 3));
        g.fillRect(i * 64, y, 64, N / 2);
        g.strokeStyle = 'rgba(40,22,8,.35)';
        g.lineWidth = 2;
        g.strokeRect(i * 64, y, 64, N / 2);
        g.globalAlpha = 0.12;
        for (let k = 0; k < 6; k++) {
          g.beginPath();
          g.moveTo(i * 64 + 6 + k * 9, y);
          g.lineTo(i * 64 + 6 + k * 9 + hash(k + i) * 8, y + N / 2);
          g.stroke();
        }
        g.globalAlpha = 1;
      }
  const x = new THREE.CanvasTexture(c);
  x.wrapS = x.wrapT = THREE.RepeatWrapping;
  x.colorSpace = THREE.SRGBColorSpace;
  x.anisotropy = 4;
  return (cache[kind] = x);
}

// Xona yig'uvchi: qutilar bitta to'rga birlashadi, to'siqlar yurish uchun yig'iladi
// xona.glb kelgan bo'lsa jihozlar o'sha modeldan olinadi, yo'g'i qutilardan yasaladi
class Kit {
  constructor(models = {}) {
    this.has = models;
    this.sets = new Map(); // model va rangi -> joylari
    this.g = [];
    this.lit = [];
    this.solid = [];
    this.shisha = []; // shaffof oynalar
    this.rasmlar = []; // devordagi rasm va afishalar
    this.qismlar = {}; // harakatlanadigan qismlar: nomi -> alohida yig'uvchi
  }
  // tik turgan shaffof oyna: eni, balandligi, markazi, pasti
  oyna(w, h, x, y, z) {
    this.shisha.push(new THREE.PlaneGeometry(w, h).translate(x, y + h / 2, z));
  }
  sub() {
    return new Kit(this.has);
  }
  geo(g, col, lit) {
    g = g.index ? g.toNonIndexed() : g;
    g.deleteAttribute('uv');
    const n = g.attributes.position.count,
      c = new Float32Array(n * 3),
      k = C(col);
    for (let i = 0; i < n; i++) c.set(k, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    (lit ? this.lit : this.g).push(g);
    return g;
  }
  // Tayyor model qo'yadi. Modeli yo'q bo'lsa false: o'rniga quti yasaladi. col: bo'yaladigan joyining rangi
  put(n, x, z, { ry = 0, y = 0, col = null, s = 1, wide = 1 } = {}) {
    if (!this.has[n]) return false;
    const key = n + '|' + col,
      q = this.sets.get(key) || { n, col, at: [] };
    this.sets.set(key, q);
    q.at.push(
      new THREE.Matrix4()
        .makeRotationY(ry)
        .setPosition(x, y, z)
        .scale(new THREE.Vector3(s * wide, s, s)),
    );
    return true;
  }
  // len uzunlikni bo'laklar bilan to'ldiradi (one: bitta bo'lak eni), f(o'rtadan siljish, tartibi, cho'zilishi)
  span(len, one, f) {
    const n = Math.max(1, Math.round(len / one)),
      w = len / n;
    for (let i = 0; i < n; i++) f((i + 0.5) * w - len / 2, i, w / one);
  }
  // w, h, d: o'lcham; x, z: markazi; y: tagi
  box(w, h, d, x, y, z, col, ry = 0, lit) {
    return this.geo(new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y + h / 2, z), col, lit);
  }
  cyl(r, h, x, y, z, col, n = 14, r2 = r) {
    return this.geo(new THREE.CylinderGeometry(r2, r, h, n).translate(x, y + h / 2, z), col);
  }
  block(w, d, x, z, h = 1) {
    this.solid.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2, h]);
  }
  shelf(x, z, len, ry, pal, seed, hi = 2, goods = ['ovqat', 'ovqat', 'ichimlik']) {
    const s = Math.sin(ry),
      c = Math.cos(ry),
      at = (l, o) => [x + c * l + s * o, z - s * l + c * o];
    const model = hi > 2 ? 'javon_baland' : 'javon_past',
      made = !!this.has[model];
    if (made) this.span(len, 0.9, (l, i, wide) => this.put(model, ...at(l, 0), { ry, wide }));
    else this.box(len, hi, 0.05, ...[at(0, -0.2)[0], 0, at(0, -0.2)[1]], 0xb9b3a6, ry);
    for (let y = 0.12, r = 0; y < hi - 0.2; y += 0.42, r++) {
      const [a, b] = at(0, 0);
      if (!made) this.box(len, 0.035, 0.42, a, y, b, 0xf2efe8, ry);
      if (this.has['mol_' + goods[0]]) {
        this.span(len, 0.9, (l, i, wide) => {
          const g = goods[Math.floor(hash(seed * 7 + r * 13 + i * 3.1) * goods.length)];
          this.put('mol_' + (this.has['mol_' + g] ? g : goods[0]), ...at(l, 0.02), {
            ry,
            y: y + 0.035,
            wide,
          });
        });
        continue;
      }
      for (let l = -len / 2 + 0.1, i = 0; l < len / 2 - 0.1; i++) {
        const q = hash(seed + y * 91 + i * 3.7),
          w = 0.1 + q * 0.13,
          h = 0.13 + hash(seed + i + y * 17) * 0.2;
        const [u, v] = at(l + w / 2, 0.06);
        this.box(
          w * 0.92,
          h,
          0.26,
          u,
          y + 0.035,
          v,
          pal[Math.floor(hash(seed * 3 + i + y * 7) * pal.length)],
          ry,
        );
        l += w;
      }
    }
    const along = Math.abs(c) > 0.7;
    this.block(along ? len : 0.46, along ? 0.46 : len, x, z, hi);
  }
  counter(w, z, col, x = 0) {
    this.block(w, 0.7, x, z, 1.1);
    if (this.has.peshtaxta)
      return this.span(w, 1, (l, i, wide) => this.put('peshtaxta', x + l, z, { col, wide }));
    this.box(w, 0.98, 0.62, x, 0, z, col);
    this.box(w + 0.12, 0.06, 0.74, x, 0.98, z, 0xf1eee6);
    this.box(w, 0.12, 0.64, x, 0, z, 0x2b2d30);
  }
  till(x, z) {
    if (this.put('kassa', x, z, { y: 1.04 })) return;
    this.box(0.34, 0.1, 0.3, x, 1.04, z, 0x26292d);
    this.box(0.36, 0.26, 0.03, x, 1.16, z + 0.02, 0x15181c, 0.25);
    this.box(0.3, 0.2, 0.01, x - 0.012, 1.19, z - 0.004, 0x8fd0ff, 0.25, true);
  }
  chair(x, z, ry, col, model = 'stul') {
    if (this.put(model, x, z, { ry, col })) return;
    const s = Math.sin(ry),
      c = Math.cos(ry);
    this.box(0.42, 0.06, 0.42, x, 0.43, z, col, ry);
    this.box(0.42, 0.5, 0.05, x - s * 0.2, 0.49, z - c * 0.2, col, ry);
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        this.box(
          0.035,
          0.43,
          0.035,
          x + c * a * 0.17 + s * b * 0.17,
          0,
          z - s * a * 0.17 + c * b * 0.17,
          0x2b2622,
          ry,
        );
  }
  plant(x, z, k = 1) {
    this.block(0.4 * k, 0.4 * k, x, z);
    if (this.put('osimlik', x, z, { s: k / 1.2, ry: x * 3 + z })) return;
    this.cyl(0.17 * k, 0.36 * k, x, 0, z, 0xd8d2c6, 12, 0.22 * k);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        t = 0.35 + hash(i) * 0.4;
      this.geo(
        new THREE.ConeGeometry(0.075 * k, 0.95 * k, 4)
          .translate(0, 0.45 * k, 0)
          .rotateX(t)
          .rotateY(a)
          .translate(x, 0.32 * k, z),
        i % 2 ? 0x2f6f3a : 0x458a47,
      );
    }
  }
  // y: qalpoq balandligi, shift undan 0,8 m tepada
  lamp(x, y, z) {
    if (this.put('lampa', x, z, { y: y + 0.8 })) return;
    this.cyl(0.012, 0.8, x, y, z, 0x222222, 5);
    this.cyl(0.2, 0.2, x, y - 0.2, z, 0x3a2a1e, 14, 0.07);
    this.box(0.2, 0.02, 0.2, x, y - 0.21, z, 0xffe2ae, 0, true);
  }
}

// Mebel do'koni: javonlar o'rniga jihozlarning o'zi turadi
function showroom(k, S, seed) {
  const P = Math.PI / 2,
    DIVAN = [0x3b5a44, 0x8c2f39, 0x4a5a70, 0xb08a5a, 0x5f4a6e],
    // [model, x, z, burilishi, eni (X), chuqurligi (Z), balandligi]
    L = [
      ['shkaf', -3.2, -S.b + 0.34, 0, 1.55, 0.65, 2.2],
      ['sandiq', 3.2, -S.b + 0.34, 0, 1.15, 0.65, 1.3],
      ['divan', -S.w + 0.5, 0.2, P, 0.9, 1.95, 0.85],
      ['divan', -S.w + 0.5, 2.7, P, 0.9, 1.95, 0.85],
      ['shkaf', S.w - 0.34, -0.6, -P, 0.65, 1.55, 2.2],
      ['divan', S.w - 0.5, 1.7, -P, 0.9, 1.95, 0.85],
      ['televizor', S.w - 0.28, 3.9, -P, 0.5, 1.85, 1.4],
    ];
  L.forEach(([n, x, z, ry, w, d, h], i) => {
    const col = n === 'divan' ? DIVAN[(seed + i) % DIVAN.length] : null;
    if (k.put(n, x, z, { ry, col })) k.block(w, d, x, z, h);
  });
  k.put('gilam', 0, 2.6, { ry: P });
  for (const x of [-2.2, 2.2]) {
    k.put('stol_kafe', x, 2.2);
    for (const s of [-1, 1]) k.chair(x, 2.2 + s * 0.68, s < 0 ? 0 : Math.PI, 0x7a4a2a);
    k.block(0.9, 1.7, x, 2.2);
  }
  if (k.people[1]) k.people[1] = [-1.3, 0.6, -1.4, 0x7a2f33];
}

const MAKE = {
  dokon(k, S, b, seed) {
    const pal = PROD[b.type] || FOOD,
      goods = GOODS[b.type],
      acc = b.color || 0x1c6e3a;
    k.people = [[-0.3, -1.85, 0, 0x2f4f7a], ...(hash(seed) < 0.6 ? [[-3.4, 1.1, -1.4, 0x7a2f33]] : [])];
    k.counter(2.6, -1.25, acc);
    k.till(0.55, -1.25);
    if (b.type === 'mebel' && k.has.divan && k.has.shkaf) return showroom(k, S, seed);
    for (const x of [-3, 0, 3]) k.shelf(x, -S.b + 0.3, 2.7, 0, pal, seed + x, 2.3, goods);
    if (b.type === 'kiyim')
      for (const x of [-3.9, 3.9, -2.1, 2.1])
        for (const z of Math.abs(x) > 3 ? [-0.4, 2.2] : [1.2, 3.1]) {
          k.block(0.5, 1.6, x, z);
          if (k.put('kiyim_ilgich', x, z, { ry: x < 0 ? Math.PI / 2 : -Math.PI / 2 })) continue;
          k.box(0.05, 0.05, 1.5, x, 1.5, z, 0x8f969c);
          for (const q of [-0.72, 0.72]) k.box(0.05, 1.5, 0.05, x, 0, z + q, 0x8f969c);
          for (let i = 0; i < 12; i++)
            k.box(
              0.42,
              0.72 + hash(i + z) * 0.2,
              0.05,
              x,
              0.6,
              z - 0.62 + i * 0.112,
              pal[Math.floor(hash(seed + i * 3 + x * 5 + z) * pal.length)],
            );
        }
    else {
      for (const s of [-1, 1]) {
        k.shelf(s * (S.w - 0.3), 1.2, 4.6, (-s * Math.PI) / 2, pal, seed + 5 * s, 2.1, goods);
        k.shelf(s * 2.35, 1.9, 2.4, (-s * Math.PI) / 2, pal, seed + 9 * s, 1.4, goods);
        k.shelf(s * 2.75, 1.9, 2.4, (s * Math.PI) / 2, pal, seed + 13 * s, 1.4, goods);
        // oziq-ovqat do'konida eshik yonida ichimlik muzlatgichi
        if (!goods && k.put('muzlatgich', s * (S.w - 0.36), 4.05, { ry: (-s * Math.PI) / 2 }))
          k.block(0.68, 0.78, s * (S.w - 0.36), 4.05, 2);
      }
    }
  },
  kafe(k, S, b, seed) {
    const [cc, ch, cs, cw, cb] = BREND.find((q) => q[0].test(b.name))?.[1] || [
      0x6b4327, 0x7a4a2a, 0x3b5a44, 0, 0x1f2a24,
    ];
    if (cw) k.box(S.w * 2 - 0.1, 0.16, 0.03, 0, 1.72, -S.b + 0.04, cw);
    k.counter(4, -1.35, cc);
    k.till(1.3, -1.35);
    if (!k.put('qahva_mashina', -1.3, -1.4, { y: 1.04, ry: Math.PI })) {
      k.box(0.6, 0.46, 0.42, -1.3, 1.04, -1.4, 0xb9bec2);
      k.box(0.5, 0.1, 0.44, -1.3, 1.1, -1.38, 0x1b1d20);
    }
    if (!k.put('vitrina', 0, -1.42, { y: 1.04 })) {
      k.box(1.1, 0.34, 0.4, 0, 1.04, -1.42, 0xdfe9ec);
      for (let i = 0; i < 6; i++)
        k.cyl(0.06, 0.07, -0.42 + i * 0.17, 1.38, -1.42, i % 2 ? 0xc98b45 : 0xe8c58a, 8);
    }
    // menyu taxtasi va javonlar
    for (const x of [-1.5, 0, 1.5]) {
      k.box(1.35, 0.8, 0.05, x, 2.05, -S.b + 0.06, cb);
      for (let i = 0; i < 5; i++)
        k.box(0.5 + hash(i + x) * 0.5, 0.035, 0.02, x - 0.05, 2.66 - i * 0.12, -S.b + 0.1, 0xe9e4d4, 0, true);
    }
    k.box(4.6, 0.95, 0.5, 0, 0, -S.b + 0.28, 0x55351f);
    for (let i = 0; i < 16; i++)
      k.cyl(0.05, 0.13, -2 + i * 0.26, 0.95, -S.b + 0.28, [0xf4f1e8, 0x9ab7a0, 0xc96f4a][i % 3], 8);
    const T = [
      [-3.5, 0.2],
      [3.5, 0.2],
      [-3.5, 2.5],
      [3.5, 2.5],
      [-2, 4.3],
      [2.2, 4.3],
    ];
    T.forEach(([x, z], i) => {
      if (!k.put('stol_kafe', x, z)) {
        k.cyl(0.44, 0.04, x, 0.72, z, 0xa87646, 20);
        k.cyl(0.04, 0.72, x, 0, z, 0x26221e, 8);
        k.cyl(0.24, 0.03, x, 0, z, 0x26221e, 14);
      }
      k.chair(x - 0.68, z, Math.PI / 2, ch);
      k.chair(x + 0.68, z, -Math.PI / 2, ch);
      const dish = DISH(b),
        at = (n, o) => k.put(dish[n], x + o, z + o * 0.3, { y: 0.76, ry: hash(seed + i + n) * 6.28 });
      // ayrim stollar bo'sh turadi
      if (!k.has[dish[0]]) {
        k.cyl(0.04, 0.08, x + 0.12, 0.76, z + 0.1, 0xf6f3ea, 8);
        k.cyl(0.1, 0.015, x - 0.14, 0.76, z - 0.05, 0xf6f3ea, 12);
      } else if (hash(seed + i * 5) < 0.75) {
        at(0, -0.2);
        at(1, 0.2);
      }
      k.lamp(x, S.h - 0.8, z);
      k.block(1.7, 0.75, x, z);
    });
    k.plant(-S.w + 0.4, -1.4, 1.3);
    k.plant(S.w - 0.4, -1.4, 1.3);
    k.people = [
      [0.4, -1.95, 0, cs],
      [-3.5, 1.35, 0.4, 0x7a2f33],
      ...(hash(seed) < 0.6 ? [[4.4, 1.35, -2.4, 0x8a8f96]] : []),
    ];
  },
  avtosalon(k, S, b, seed) {
    k.counter(2, -1.3, 0x20262c);
    k.till(0.5, -1.3);
    k.cars = [
      [-5, -1.6, 0.6],
      [5, -1.6, -0.6],
      [-5, 4, 0.5],
      [5, 4, -0.5],
    ];
    for (const [x, z] of k.cars) {
      k.cyl(2.75, 0.12, x, 0, z, 0xf2f3f4, 40);
      k.block(3.6, 4.4, x, z, 1.5);
    }
    for (const x of [-2.2, 2.2]) k.plant(x, -S.b + 0.6, 1.5);
    k.box(6, 1.5, 0.08, 0, 2.3, -S.b + 0.06, 0x20262c);
    k.people = [
      [0.1, -1.95, 0, 0xf2f2ee],
      [-1.9, 2.6, -1.2, 0x5a7fa8],
    ];
    k.seed = seed;
  },
  bank(k, S, b) {
    k.counter(7.6, -1.35, 0x3c4a5a);
    for (const x of [-2.6, 0, 2.6]) {
      k.till(x + 0.5, -1.4);
      k.box(1.7, 0.36, 0.04, x, 2.35, -1.3, b.color || 0x0b4c9c);
    }
    for (const x of [-3.8, -1.3, 1.3, 3.8]) k.box(0.05, 1.4, 0.5, x, 1.04, -1.35, 0x9fb8c4);
    for (const x of [-3.6, 3.6]) {
      for (let i = 0; i < 4; i++)
        k.chair(
          x < 0 ? -S.w + 0.45 : S.w - 0.45,
          0.6 + i * 0.62,
          x < 0 ? Math.PI / 2 : -Math.PI / 2,
          0x2c4a72,
          'kutish',
        );
      k.block(0.6, 2.6, x < 0 ? -S.w + 0.45 : S.w - 0.45, 1.5);
    }
    // navbat ustunlari
    for (const x of [-1.2, 1.2]) {
      k.block(0.1, 1.6, x, 1.55);
      if (k.put('navbat', x, 1.55, { ry: Math.PI / 2 })) continue;
      for (const z of [0.8, 2.3]) {
        k.cyl(0.03, 0.95, x, 0, z, 0xc9a24a, 8);
        k.cyl(0.14, 0.03, x, 0, z, 0xc9a24a, 14);
      }
      k.box(0.02, 0.05, 1.5, x, 0.86, 1.55, 0x8c1f2c);
    }
    // bankomat
    if (!k.put('bankomat', S.w - 0.4, 4.3, { ry: -Math.PI / 2 })) {
      k.box(0.75, 1.75, 0.6, S.w - 0.5, 0, 4.3, b.color || 0x0b4c9c);
      k.box(0.02, 0.4, 0.42, S.w - 0.88, 1.15, 4.3, 0x9fdcff, 0, true);
    }
    k.block(0.8, 0.7, S.w - 0.5, 4.3, 1.8);
    k.plant(-S.w + 0.45, 4.6, 1.4);
    k.people = [
      [-2.6, -1.95, 0, 0xf2f2ee],
      [0, -1.95, 0, 0xf2f2ee],
      [2.6, -1.95, 0, 0xf2f2ee],
      [-2.6, -0.5, Math.PI, 0x3b5a44],
    ];
  },
  uy(k, S, b) {
    // karavot
    if (!k.put('karavot', -2.6, -2.25)) {
      k.box(1.7, 0.34, 2.1, -2.6, 0, -2.1, 0x6b4327);
      k.box(1.62, 0.2, 2, -2.6, 0.34, -2.1, 0xf3efe6);
      k.box(1.64, 0.07, 1.35, -2.6, 0.52, -1.75, 0x9c2f3a);
      k.box(1.7, 0.95, 0.08, -2.6, 0, -S.b + 0.12, 0x55351f);
      for (const x of [-3, -2.2]) k.box(0.6, 0.13, 0.36, x, 0.54, -2.85, 0xffffff);
    }
    k.block(1.75, 2.2, -2.6, -2.1);
    // javon, televizor
    if (!k.put('televizor', 1.6, -S.b + 0.26)) {
      k.box(1.8, 0.45, 0.42, 1.6, 0, -S.b + 0.26, 0x7a4f2c);
      k.box(1.35, 0.78, 0.05, 1.6, 0.6, -S.b + 0.2, 0x111316);
      k.box(1.27, 0.7, 0.01, 1.6, 0.64, -S.b + 0.235, 0x3f6f9a, 0, true);
    }
    k.block(1.8, 0.5, 1.6, -S.b + 0.26);
    if (!k.put('shkaf', S.w - 0.32, -1.5, { ry: -Math.PI / 2 })) {
      k.box(0.6, 2.2, 1.5, S.w - 0.32, 0, -1.5, 0x8a5a32);
      for (const z of [-1.58, -1.42]) k.box(0.02, 0.2, 0.02, S.w - 0.63, 1.05, z, 0xd9c48a);
    }
    k.block(0.65, 1.5, S.w - 0.32, -1.5, 2.2);
    // gilam, xontaxta, ko'rpacha
    if (!k.put('gilam', 0.9, 0.9)) {
      k.box(3.2, 0.015, 2.4, 0.9, 0, 0.9, 0x8f2230);
      k.box(2.9, 0.02, 2.1, 0.9, 0, 0.9, 0xc8a15a);
      k.box(2.6, 0.025, 1.8, 0.9, 0, 0.9, 0x7a1c2a);
      for (let i = 0; i < 5; i++)
        k.box(0.28, 0.03, 0.28, -0.1 + i * 0.5, 0, 0.9, i % 2 ? 0xe2c98f : 0x23415f, Math.PI / 4);
    }
    if (!k.put('xontaxta', 1.9, 2.2)) {
      k.box(1.1, 0.05, 0.75, 1.9, 0.32, 2.2, 0x8a5a32);
      for (const x of [-0.45, 0.45])
        for (const z of [-0.28, 0.28]) k.box(0.06, 0.32, 0.06, 1.9 + x, 0, 2.2 + z, 0x5f3d22);
      k.cyl(0.09, 0.14, 1.75, 0.37, 2.2, 0x2f5f9a, 10, 0.06);
      for (const x of [2.05, 2.25]) k.cyl(0.05, 0.05, x, 0.37, 2.15, 0xf4f4f0, 8);
    }
    k.block(1.1, 0.75, 1.9, 2.2);
    if (!k.put('korpacha', S.w - 0.42, 1.9, { ry: -Math.PI / 2 })) {
      k.box(0.75, 0.12, 2.6, S.w - 0.42, 0, 1.9, 0x23608a);
      k.box(0.16, 0.45, 2.6, S.w - 0.12, 0.1, 1.9, 0xb8453a);
    }
    if (k.put('sandiq', -S.w + 0.36, 0.7, { ry: Math.PI / 2 })) k.block(0.65, 1.15, -S.w + 0.36, 0.7, 1.3);
    k.block(0.7, 2.6, S.w - 0.4, 1.9, 0.5);
    k.plant(-S.w + 0.4, 2.9, 1.2);
    k.lamp(0.9, S.h - 0.8, 0.9);
    k.people = b.type === 'mehmonxona' ? [[-1.2, -2.3, 0.3, 0x64406e]] : [];
  },
  klinika: (k, S) => TIB.klinika(k, S),
  tugruq: TIB.tugruq,
  tish: TIB.tish,
  ...SERVIS,
  ...IDORALAR,
  ...MADANIYAT,
  ...SHOXOBCHA,
};

export class Room {
  // o: { b, man: [oq qismi, qolgani], lods, night, xona: jihoz modellari, folk: odam turlari }
  constructor(scene, o) {
    const { b } = o,
      kind = (this.kind = roomKind(b)),
      S = (this.S = SIZE[kind]),
      seed = [...b.id].reduce((s, q) => (s * 31 + q.charCodeAt(0)) % 9973, 7),
      k = new Kit(o.xona);
    this.scene = scene;
    this.b = b;
    this.y = Y0;
    [this.x, this.z] = b.interaction.p;
    MAKE[kind](k, S, b, seed, o.holat?.()?.today || 0);
    this.solid = k.solid;
    // kassadan boshqa joylar: shifokor stoli. Har biri o'z amallari bilan alohida "biznes" bo'lib ko'rinadi
    this.spots = (k.spots || []).map((q) => ({
      x: this.x + q.x,
      z: this.z + q.z,
      r: q.r,
      b: { ...b, id: b.id + '/' + q.joy, bosh: b.id, joy: q.joy, joyi: q.n, izoh: q.izoh },
    }));
    this.yotoq = k.yotoq && [this.x + k.yotoq[0], this.z + k.yotoq[1]];
    const G = (this.group = new THREE.Group());
    G.position.set(this.x, Y0, this.z);
    this.own = []; // yopilganda bo'shatiladi
    const mesh = (g, m, sh) => {
      const q = new THREE.Mesh(g, m);
      q.castShadow = !!sh;
      q.receiveShadow = true;
      G.add(q);
      this.own.push(g);
      return q;
    };
    const lam = new THREE.MeshLambertMaterial({ vertexColors: true }),
      lit = new THREE.MeshBasicMaterial({ vertexColors: true });
    const pole = new THREE.MeshLambertMaterial({ color: 0x8f989d });
    this.own.push(lam, lit, pole);
    // harakatlanadigan qismlar o'z guruhida
    const qism = {};
    for (const n in k.qismlar) {
      const q = k.qismlar[n],
        p = (qism[n] = new THREE.Group());
      if (q.g.length) p.add(mesh(mergeGeometries(q.g), lam, true));
      q.g.forEach((g) => g.dispose());
      for (const { n: m, at } of q.sets.values()) {
        const o = new THREE.Mesh(k.has[m], lam);
        o.applyMatrix4(at[0]);
        o.castShadow = o.receiveShadow = true;
        p.add(o);
      }
      G.add(p);
    }
    if (k.shisha.length) {
      const m = new THREE.MeshBasicMaterial({
        color: 0xcfe6ee,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      this.own.push(m);
      mesh(mergeGeometries(k.shisha), m);
      k.shisha.forEach((g) => g.dispose());
    }
    if (k.g.length) mesh(mergeGeometries(k.g), lam, true);
    k.g.forEach((g) => g.dispose());
    // tayyor jihozlar: bir xillari bitta buyruqda chiziladi. Asl modeli keyingi xonaga ham kerak, bo'shatilmaydi
    for (const { n, col, at } of k.sets.values())
      for (const [name, m] of [
        [n, lam],
        [n + '_nur', lit],
      ]) {
        const src = k.has[name];
        if (!src) continue;
        const g = col === null || m === lit ? src : dye(src.clone(), C(col)),
          q = new THREE.InstancedMesh(g, m, at.length);
        if (g !== src) this.own.push(g);
        at.forEach((M, i) => q.setMatrixAt(i, M));
        q.frustumCulled = false;
        q.castShadow = m === lam && n !== 'gilam';
        q.receiveShadow = m === lam;
        G.add(q);
        this.own.push(q);
      }

    // devor, pol, shift: burchak va jihoz tagi qoraroq
    const plane = (w, h, nx, ny, place, col, shade) => {
      const g = new THREE.PlaneGeometry(w, h, nx, ny),
        c = [],
        q = C(col),
        P = g.attributes.position;
      for (let i = 0; i < P.count; i++) {
        const a = shade(P.getX(i), P.getY(i));
        c.push(q[0] * a, q[1] * a, q[2] * a);
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      place(g);
      return g;
    };
    const L = S.b + S.f,
      mz = (S.f - S.b) / 2,
      soft = (d) => 1 - 0.42 * Math.exp(-Math.max(0, d) * 2.6),
      wallAo = (w) => (x, y) =>
        soft(S.h / 2 + y) * soft(w / 2 - Math.abs(x)) * (0.9 + 0.1 * soft(S.h / 2 - y)),
      wall = (w, ry, x, z) =>
        plane(w, S.h, 14, 8, (g) => g.rotateY(ry).translate(x, S.h / 2, z), WALL[kind], wallAo(w)),
      walls = [
        wall(S.w * 2, 0, 0, -S.b),
        wall(L, Math.PI / 2, -S.w, mz),
        wall(L, -Math.PI / 2, S.w, mz),
        wall(S.w * 2, Math.PI, 0, S.f),
        plane(
          S.w * 2,
          L,
          8,
          8,
          (g) => g.rotateX(Math.PI / 2).translate(0, S.h, mz),
          0xf4f2ec,
          (x, y) => soft(S.w - Math.abs(x)) * soft(L / 2 - Math.abs(y)),
        ),
      ].map((g) => {
        g.deleteAttribute('uv');
        return g;
      });
    mesh(mergeGeometries(walls), lam);
    const fl = plane(
        S.w * 2,
        L,
        36,
        36,
        (g) => g.rotateX(-Math.PI / 2).translate(0, 0, mz),
        0xffffff,
        (x, y) => {
          let d = Math.min(S.w - Math.abs(x), L / 2 - Math.abs(y));
          const z = mz - y;
          for (const [x0, z0, x1, z1] of k.solid)
            d = Math.min(d, Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)) * 1.3);
          return soft(d);
        },
      ),
      uv = fl.attributes.uv,
      fp = fl.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, fp.getX(i) / 2.4, fp.getZ(i) / 2.4);
    const fm = new THREE.MeshLambertMaterial({ vertexColors: true, map: floorTexture(kind) });
    this.own.push(fm);
    mesh(fl, fm);

    // shift chiroqlari, vitrina va eshik
    const n = Math.round(S.w / 2.2);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 2; j++)
        k.box(
          1.1,
          0.02,
          0.3,
          ((i + 0.5) / n - 0.5) * S.w * 1.7,
          S.h - 0.025,
          -S.b * 0.45 + j * L * 0.48,
          0xfff6e2,
          0,
          true,
        );
    const glass = (w, h, x, y) => {
      const g = new THREE.PlaneGeometry(w, h, 1, 6)
          .rotateY(Math.PI)
          .translate(x, y + h / 2, S.f - 0.02)
          .toNonIndexed(),
        c = [],
        day = [C(0x8d9288), C(0xdfeaf2)],
        nt = [C(0x14161c), C(0x1b2438)],
        [lo, hi] = o.night > 0.9 ? nt : day,
        P = g.attributes.position;
      g.deleteAttribute('uv');
      for (let i = 0; i < P.count; i++) {
        const t = Math.max(0, Math.min(1, (P.getY(i) - 0.9) / 1.2)),
          m = o.night > 0 && o.night < 0.9 ? 0.6 : 1;
        for (let q = 0; q < 3; q++) c.push((lo[q] + (hi[q] - lo[q]) * t) * m);
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      k.lit.push(g);
    };
    const home = kind === 'uy';
    if (home) glass(1.5, 1.3, -2.2, 0.95);
    else for (const s of k.darvoza ? [-1] : [-1, 1]) glass(S.w - 1.4, S.h - 1.05, s * (S.w / 2 + 0.55), 0.45);
    if (!home) glass(1.5, 2.1, 0, 0.05);
    const F = new Kit(),
      fc = home ? 0x6b4327 : 0x3b4046,
      z = S.f - 0.05;
    for (const x of [-0.85, 0.85]) F.box(0.1, 2.3, 0.12, x, 0, z, fc);
    F.box(1.8, 0.1, 0.12, 0, 2.25, z, fc);
    if (home) {
      F.box(1.6, 2.25, 0.06, 0, 0, z, 0x8a5a32);
      for (const y of [0.25, 1.25]) F.box(1.1, 0.8, 0.02, 0, y, z - 0.04, 0x77492a);
      F.box(1.7, 0.08, 0.1, -2.2, 0.87, z, 0xf4f1e8);
      F.box(0.06, 1.35, 0.06, -2.2, 0.95, z, 0xf4f1e8);
    } else F.box(0.05, 2.25, 0.08, 0, 0, z, fc);
    F.box(0.04, 0.5, 0.07, 0.12, 0.85, z - 0.07, 0xd2d5d8);
    F.box(1.5, 0.02, 0.8, 0, 0, S.f - 0.6, 0x3a3633);
    mesh(mergeGeometries(F.g), lam, true);
    F.g.forEach((g) => g.dispose());
    mesh(mergeGeometries(k.lit), lit);

    // nomi
    if (!home) {
      const t = signTexture(b.name, b.color || '#0b4c9c'),
        m = new THREE.MeshBasicMaterial({ map: t, transparent: true }),
        katta = S.h > 4.2,
        w = katta ? 5.4 : 3.4;
      this.own.push(t, m);
      const s = mesh(new THREE.PlaneGeometry(w, w * 0.1875), m);
      s.position.set(
        0,
        katta ? 3.05 : S.h - 0.42 + (kind === 'kafe' ? 0.12 : 0),
        -S.b + (kind === 'dokon' ? 0.3 : 0.12),
      );
      if (kind === 'bank') s.position.set(0, S.h - 0.4, -1.3);
      if (k.nom) {
        s.position.set(...k.nom);
        s.scale.setScalar(k.nom[3] / w);
      }
    }
    // devordagi rasmlar
    for (const q of k.rasmlar) {
      const t = new THREE.CanvasTexture(q.rasm ? rasm(q.rasm) : afisha(...q.afisha)),
        m = new THREE.MeshLambertMaterial({ map: t }),
        s = mesh(new THREE.PlaneGeometry(q.w, q.h), m);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      this.own.push(t, m);
      s.position.set(q.x, q.y + q.h / 2, q.z);
      s.rotation.y = q.ry;
    }
    // xona yozuvlari: shiftdan osilgan
    for (const [n, x, zz] of k.signs || []) {
      const t = signTexture(n, '#1b6f8f'),
        m = new THREE.MeshBasicMaterial({ map: t, transparent: true }),
        s = mesh(new THREE.PlaneGeometry(2.1, 2.1 * 0.1875), m);
      this.own.push(t, m);
      s.position.set(x, S.h - 0.62, zz);
      for (const e of [-0.5, 0.5])
        mesh(new THREE.BoxGeometry(0.015, 0.5, 0.015).translate(x + e, S.h - 0.25, zz - 0.02), pole);
    }
    // odamlar
    const have = ['erkak', ...Object.keys(o.folk || {})],
      staff = have.filter((n) => ['erkak', 'yigit', 'ayol', 'qiz'].includes(n)),
      // o'tirgan holati faqat odamlar.glb dagilarda bor
      utir = (q) => (q.xodim ? staff : have).filter((n) => n !== 'erkak');
    for (const [i, [x, zz, h, col, q0 = {}]] of (k.people || []).entries()) {
      const p = new THREE.Group(),
        who = kindOf(SELLER + seed * 5 + i, q0.otir ? utir(q0) : q0.xodim || zz < -1.5 ? staff : have); // peshtaxta ortida keksalar turmaydi
      if (!who) continue;
      if (who !== 'erkak') {
        const g = (q0.otir ? sitting : standing)(o.folk[who], C(col)),
          q = new THREE.Mesh(g, lam);
        q.castShadow = true;
        p.scale.setScalar(KINDS[who].size);
        this.own.push(g);
        p.add(q);
      } else
        o.man.forEach((g, i) => {
          const m = new THREE.MeshLambertMaterial({ vertexColors: true, color: i ? 0xffffff : col }),
            q = new THREE.Mesh(g, m);
          q.castShadow = true;
          this.own.push(m);
          p.add(q);
        });
      p.position.set(x, q0.y || 0, zz);
      p.rotation.y = h;
      G.add(p);
      if (q0.otir) continue; // o'rindiqning o'zi to'sadi
      this.solid.push([x - 0.2, zz - 0.2, x + 0.2, zz + 0.2, 1.7]);
      (this.folk ||= []).push(p);
    }
    // sotuvdagi mashinalar
    if (k.cars) {
      const ids = Object.keys(o.lods).filter((k) => !BIG.includes(k)),
        CC = [0xe9e9e4, 0x6e0c14, 0x123c70, 0x23262a, 0x9aa1a6];
      const body = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.25,
        metalness: 0.2,
        side: THREE.DoubleSide,
      });
      this.own.push(body);
      k.cars.forEach(([x, zz, h], i) => {
        const [paint, rest] = o.lods[ids[(seed + i) % ids.length]][0],
          pm = body.clone();
        pm.color.set(CC[(seed + i * 2) % CC.length]);
        this.own.push(pm);
        for (const [g, m] of [
          [paint, pm],
          [rest, body],
        ]) {
          const q = new THREE.Mesh(g, m);
          q.position.set(x, 0.12, zz);
          q.rotation.y = h;
          q.castShadow = q.receiveShadow = true;
          G.add(q);
        }
      });
    }
    // servis va moyka: o'yinchining o'z mashinasi ichkarida turadi
    if (servisKind(b)) {
      if (o.car) {
        const { W, L } = o.car.spec,
          [x, z] = JOY[kind];
        this.solid.push([x - W / 2, z - L / 2, x + W / 2, z + L / 2, 1.5]);
      }
      this.usta = new Ustaxona({ room: this, kind, qism, car: o.car, parts: o.parts, holat: o.holat });
    }
    // kino, teatr va vokzal: ekran, sahna, qatnov tablosi
    if (k.ekran)
      this.usta = new Tomosha({
        room: this,
        k,
        qism,
        parts: o.parts,
        holat: o.holat,
        say: o.say,
        nur: (v) => {
          lit.color.setScalar(v);
          o.nur?.(v);
        },
      });
    scene.add(G);

    // yurish: xarita o'rniga shu xona (Walker.map)
    const W = (this.W = []);
    const rect = (x0, z0, x1, z1, y1) => {
      const P = [
        [x0, z0],
        [x1, z0],
        [x1, z1],
        [x0, z1],
      ];
      P.forEach(([ax, az], i) => {
        const [bx, bz] = P[(i + 1) % 4];
        W.push({ ax: this.x + ax, az: this.z + az, bx: this.x + bx, bz: this.z + bz, y0: Y0, y1: Y0 + y1 });
      });
    };
    rect(-S.w, -S.b, S.w, S.f, 9);
    for (const q of this.solid) rect(...q);
    this.walls = { each: (x, zz, R, f) => W.forEach(f) };
    this.posts = { each() {} };
    this.d = { bounds: [this.x - S.w - 1, this.z - S.b - 1, this.x + S.w + 1, this.z + S.f + 1] };
    this.door = [this.x, this.z + S.f - 0.9];
    this.start = [this.x, this.z + S.f - 2.9];
  }
  ground() {
    return Y0;
  }
  // devorgacha bo'lgan ulush (kamera devordan o'tmasin)
  sight(ax, az, bx, bz) {
    const S = this.S,
      m = 0.25;
    let k = 1;
    const cut = (a, b, lo, hi) => {
      if (b < lo) k = Math.min(k, (a - lo) / (a - b));
      if (b > hi) k = Math.min(k, (hi - a) / (b - a));
    };
    cut(ax - this.x, bx - this.x, -S.w + m, S.w - m);
    cut(az - this.z, bz - this.z, -S.b + m, S.f - m);
    return Math.max(0, k);
  }
  // shu joyda turgan o'yinchiga ochiladigan amallar (shifokor stoli va hokazo)
  spot(x, z) {
    return this.spots.find((q) => Math.hypot(x - q.x, z - q.z) < q.r)?.b || null;
  }
  atDoor(x, z) {
    return Math.hypot(x - this.door[0], z - this.door[1]) < 1.25;
  }
  update(t, camera) {
    this.usta?.step(t);
    const p = camera.position,
      S = this.S,
      c = (v, a, b) => Math.max(a, Math.min(b, v));
    p.set(
      c(p.x, this.x - S.w + 0.2, this.x + S.w - 0.2),
      c(p.y, Y0 + 0.2, Y0 + S.h - 0.2),
      c(p.z, this.z - S.b + 0.2, this.z + S.f - 0.2),
    );
    (this.folk || []).forEach((f, i) => {
      f.position.y = Math.sin(t * 1.5 + i) * 0.004;
    });
  }
  close() {
    this.usta?.close();
    this.scene.remove(this.group);
    for (const q of this.own) q.dispose();
  }
}
