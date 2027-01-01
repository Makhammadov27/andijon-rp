// O'zbekcha yozuvlar: peshtoqlar, ko'cha nomlari, yo'l belgilari va reklamalar ikkita atlasda
import * as THREE from 'three';
const F = '"Sofia Sans Extra Condensed Variable", "Arial Narrow", sans-serif',
  F2 = '"Sofia Sans Variable", sans-serif';
const cv = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
};
const tex = (c) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
const GEN = [
  ['OZIQ-OVQAT', '#1c6e3a'],
  ['ISSIQ NON', '#b5651d'],
  ['SARTAROSHXONA', '#2b4a8b'],
  ["GO'SHT DO'KONI", '#a11d1d'],
  ['KIYIMLAR', '#26262b'],
  ['TELEFONLAR', '#c43a12'],
  ['NOTARIUS', '#1f3a6b'],
  ["XO'JALIK MOLLARI", '#7a4a22'],
  ['DORIXONA', '#12864a'],
  ['SOMSA', '#8a2f12'],
  ["GO'ZALLIK SALONI", '#a03a72'],
  ['OPTIKA', '#1b77b8'],
  ['KANSELYARIYA', '#265f73'],
  ['MEVA-SABZAVOT', '#3b8a2a'],
  ["O'YINCHOQLAR", '#d0601a'],
  ['POYABZAL', '#4a3226'],
  ['MATOLAR', '#6b2a5a'],
  ['OVQATLANISH', '#7a1f1f'],
  ['KIMYOVIY TOZALASH', '#2a6f8f'],
  ['ATIR-UPA', '#8a3a5a'],
  ['KOMPYUTER XIZMATI', '#0b4c9c'],
  ['GILAMLAR', '#7d1f2a'],
  ['LOMBARD', '#8a6a1c'],
  ['AVTO OYNA', '#1d4f91'],
  ['QURILISH MOLLARI', '#a85b12'],
  ['FOTO STUDIYA', '#33363c'],
  ['BOLALAR KIYIMI', '#1f8a8a'],
  ['TIKUVCHI', '#5a4a8a'],
];
export const GENERIC = GEN.length;
const ADS = [
  ['ANDIJON', 'Bobur yurti', '#0b4c9c', '#f6b52e'],
  ['CHOYXONA PALOV', 'Har kuni soat 12:00 da', '#7a2a12', '#ffe2a0'],
  ['SUVNI ASRANG', 'Har tomchisi oltin', '#0f7f9c', '#ffffff'],
  ["YO'LDA HUSHYOR BO'LING", 'Tezlikni oshirmang', '#b3141c', '#ffffff'],
  ['YASHIL MAKON', 'Daraxt eking, shahar yashnasin', '#1c7a3a', '#f4ffd8'],
  ['OCH QIZIL ANOR', 'Yangi hosil bozorda', '#6e0c1c', '#ffd0b0'],
];

class Atlas {
  constructor(W, H) {
    [this.c, this.g] = cv(W, H);
    this.W = W;
    this.H = H;
    this.m = new Map();
    this.x = this.y = this.row = 0;
  }
  cell(key, w, h, draw) {
    let q = this.m.get(key);
    if (q) return q;
    if (this.x + w > this.W) {
      this.x = 0;
      this.y += this.row;
      this.row = 0;
    }
    if (this.y + h > this.H) return null;
    const x = this.x,
      y = this.y;
    this.x += w;
    this.row = Math.max(this.row, h);
    this.g.save();
    this.g.translate(x, y);
    this.g.beginPath();
    this.g.rect(0, 0, w, h);
    this.g.clip();
    draw(this.g, w, h);
    this.g.restore();
    q = [(x + 0.7) / this.W, 1 - (y + h - 0.7) / this.H, (x + w - 0.7) / this.W, 1 - (y + 0.7) / this.H];
    this.m.set(key, q);
    return q;
  }
}
const fit = (g, t, s, w, f, wt = 800) => {
  do {
    g.font = `${wt} ${s}px ${f}`;
    s -= 1;
  } while (s > 8 && g.measureText(t).width > w);
};
export class Signs {
  constructor(d, rp) {
    this.d = d;
    this.rp = rp;
    // atlas bo'yi yozuvlar soniga qarab: 12 tadan peshtoq, 7 tadan ko'cha nomi bir qatorda
    const qator = (n, k, h) => Math.ceil(n / k) * h,
      A = (this.A = new Atlas(4096, qator(GEN.length + rp.businesses.length, 12, 50))),
      B = (this.B = new Atlas(
        2048,
        Math.max(1024, 128 + qator(new Set(rp.plates.filter((v, i) => i % 4 === 3)).size, 7, 44) + 170),
      ));
    const board = (t, bg) =>
      A.cell(t + bg, 341, 50, (g, w, h) => {
        g.fillStyle = bg;
        g.fillRect(0, 0, w, h);
        const q = g.createLinearGradient(0, 0, 0, h);
        q.addColorStop(0, 'rgba(255,255,255,.18)');
        q.addColorStop(0.5, 'rgba(255,255,255,0)');
        q.addColorStop(1, 'rgba(0,0,0,.2)');
        g.fillStyle = q;
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#fff';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        fit(g, t, 43, w - 22, F);
        g.fillText(t, w / 2, h / 2 + 2);
      });
    this.gen = GEN.map(([t, c]) => board(t, c));
    this.biz = rp.businesses.map((b) =>
      b.sign ? board(b.name.toUpperCase().slice(0, 34), b.color || '#34506b') : null,
    );
    const ic = (k, f) =>
      B.cell('i' + k, 128, 128, (g) => {
        g.translate(64, 64);
        f(g);
      });
    const tri = (g, r) => {
        g.beginPath();
        for (let i = 0; i < 3; i++) g.lineTo(Math.sin(i * 2.0944) * r, -Math.cos(i * 2.0944) * r + 12);
        g.closePath();
      },
      disc = (g, r, c) => {
        g.fillStyle = c;
        g.beginPath();
        g.arc(0, 0, r, 0, 7);
        g.fill();
      },
      man = (g) => {
        g.fillStyle = g.strokeStyle = '#111';
        g.lineWidth = 7;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(4, -24, 7, 0, 7);
        g.fill();
        g.beginPath();
        g.moveTo(2, -14);
        g.lineTo(0, 6);
        g.lineTo(-12, 28);
        g.moveTo(0, 6);
        g.lineTo(13, 27);
        g.moveTo(2, -10);
        g.lineTo(-13, 2);
        g.moveTo(2, -10);
        g.lineTo(15, 0);
        g.stroke();
      };
    this.ico = [
      ic(0, (g) => {
        g.fillStyle = '#0b4c9c';
        g.fillRect(-60, -60, 120, 120);
        g.fillStyle = '#fff';
        tri(g, 58);
        g.fill();
        g.translate(0, 14);
        man(g);
      }),
      ic(1, (g) => {
        g.rotate(Math.PI);
        g.fillStyle = '#c8141c';
        tri(g, 66);
        g.fill();
        g.fillStyle = '#fff';
        tri(g, 44);
        g.fill();
      }),
      ic(2, (g) => {
        disc(g, 60, '#c8141c');
        disc(g, 46, '#fff');
        g.fillStyle = '#111';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = `800 58px ${F2}`;
        g.fillText('50', 0, 3);
      }),
      ic(3, (g) => {
        g.fillStyle = '#0b4c9c';
        g.fillRect(-46, -62, 92, 124);
        g.fillStyle = '#fff';
        g.fillRect(-34, -40, 68, 66);
        g.fillStyle = '#111';
        g.fillRect(-26, -26, 52, 24);
        g.fillRect(-24, 6, 12, 12);
        g.fillRect(12, 6, 12, 12);
      }),
      ic(4, (g) => {
        g.fillStyle = '#0b4c9c';
        g.fillRect(-60, -60, 120, 120);
        g.fillStyle = '#fff';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = `800 96px ${F2}`;
        g.fillText('P', 0, 6);
      }),
      ic(5, (g) => {
        disc(g, 60, '#c8141c');
        g.fillStyle = '#fff';
        g.fillRect(-42, -11, 84, 22);
      }),
      ic(6, (g) => {
        g.rotate(Math.PI / 4);
        g.fillStyle = '#fff';
        g.fillRect(-43, -43, 86, 86);
        g.fillStyle = '#111';
        g.fillRect(-38, -38, 76, 76);
        g.fillStyle = '#fff';
        g.fillRect(-35, -35, 70, 70);
        g.fillStyle = '#f0b429';
        g.fillRect(-25, -25, 50, 50);
      }),
      ic(7, (g) => {
        disc(g, 60, '#c8141c');
        disc(g, 47, '#0b4c9c');
        g.rotate(Math.PI / 4);
        g.fillStyle = '#c8141c';
        g.fillRect(-50, -7, 100, 14);
      }),
    ];
    this.back = B.cell('back', 32, 128, (g) => {
      g.fillStyle = '#8d9498';
      g.fillRect(0, 0, 32, 128);
    });
    this.dark = B.cell('dark', 32, 128, (g) => {
      g.fillStyle = '#2a2d30';
      g.fillRect(0, 0, 32, 128);
    });
    B.x = 0;
    B.y = 128;
    B.row = 0;
    this.plate = d.names.map(
      (n) => () =>
        B.cell('n' + n, 292, 44, (g, w, h) => {
          g.fillStyle = '#fff';
          g.fillRect(0, 0, w, h);
          g.fillStyle = '#0b4c9c';
          g.fillRect(3, 3, w - 6, h - 6);
          g.fillStyle = '#fff';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          fit(g, n.toUpperCase(), 33, w - 20, F);
          g.fillText(n.toUpperCase(), w / 2, h / 2 + 2);
        }),
    );
    for (let i = 3; i < rp.plates.length; i += 4) this.plate[rp.plates[i]]();
    B.x = 0;
    B.y += B.row;
    B.row = 0;
    this.ads = ADS.map(([t, s, bg, fg], i) =>
      B.cell('r' + i, 341, 170, (g, w, h) => {
        const q = g.createLinearGradient(0, 0, w, h);
        q.addColorStop(0, bg);
        q.addColorStop(1, '#101418');
        g.fillStyle = q;
        g.fillRect(0, 0, w, h);
        g.globalAlpha = 0.16;
        g.fillStyle = fg;
        g.beginPath();
        g.arc(w * 0.86, h * 0.8, 90, 0, 7);
        g.arc(w * 0.1, h * 0.05, 50, 0, 7);
        g.fill();
        g.globalAlpha = 1;
        g.fillStyle = fg;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        fit(g, t, 66, w - 30, F, 850);
        g.fillText(t, w / 2, h * 0.42);
        fit(g, s, 25, w - 40, F2, 600);
        g.fillText(s, w / 2, h * 0.72);
      }),
    );
    const mk = (c, e) => {
      const m = new THREE.MeshLambertMaterial({
        map: tex(c),
        emissive: 0xffffff,
        emissiveMap: null,
        emissiveIntensity: 0,
      });
      m.emissiveMap = m.map;
      m.userData.e = e;
      return m;
    };
    this.mA = mk(A.c, 0.85);
    this.mB = mk(B.c, 0.3);
  }
  night(n) {
    for (const m of [this.mA, this.mB]) m.emissiveIntensity = m.userData.e * n;
  }
}
class Quads {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.i = [];
  }
  quad(P, n, uv) {
    const k = this.p.length / 3;
    for (const q of P) this.p.push(...q);
    for (let i = 0; i < 4; i++) this.n.push(...n);
    this.u.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]);
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  // taxta: markaz (x,z), normal n, eni w, y0..y1, qalinligi t
  board(x, z, n, w, y0, y1, t, uv, back) {
    const u = [n[1], -n[0]],
      q = (s, y, o) => [x + u[0] * s + n[0] * o, y, z + u[1] * s + n[1] * o],
      h = w / 2,
      e = back || [uv[0], uv[1], uv[0] + 0.0004, uv[1] + 0.0004];
    this.quad([q(-h, y0, t), q(h, y0, t), q(h, y1, t), q(-h, y1, t)], [n[0], 0, n[1]], uv);
    if (t > 0.03) {
      this.quad([q(-h, y1, t), q(h, y1, t), q(h, y1, 0), q(-h, y1, 0)], [0, 1, 0], e);
      this.quad([q(h, y0, t), q(h, y0, 0), q(h, y1, 0), q(h, y1, t)], [u[0], 0, u[1]], e);
      this.quad([q(-h, y0, 0), q(-h, y0, t), q(-h, y1, t), q(-h, y1, 0)], [-u[0], 0, -u[1]], e);
    }
    if (back) this.quad([q(h, y0, 0), q(-h, y0, 0), q(-h, y1, 0), q(h, y1, 0)], [-n[0], 0, -n[1]], back);
  }
  mesh(m) {
    if (!this.i.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.i);
    const o = new THREE.Mesh(g, m);
    o.matrixAutoUpdate = false;
    return o;
  }
}
// Bitta chunk uchun barcha yozuvlar
export function tileSigns(S, t, styleOf) {
  const a = new Quads(),
    b = new Quads(),
    { rp, d } = S,
    busy = [];
  for (const i of t.biz) {
    const [ax, az, cx, cz, u, w, , off = 0.1] = rp.businesses[i].sign,
      l = Math.hypot(cx - ax, cz - az),
      n = [(cz - az) / l, -(cx - ax) / l],
      x = ax + (cx - ax) * u,
      z = az + (cz - az) * u;
    if (!S.biz[i]) continue;
    const W = Math.min(w, 6.4);
    a.board(x + n[0] * off, z + n[1] * off, n, W, 2.72, 2.72 + W * 0.1466, 0.16, S.biz[i]);
    busy.push([x, z, W / 2]);
  }
  for (const i of t.b) {
    // do'kon qatorlaridagi umumiy peshtoqlar
    const q = d.buildings[i],
      st = styleOf(d, i);
    if (q[0] !== 2 || q[2] > 6 || st < 5 || st > 7) continue;
    const n = (q.length - 3) / 2;
    for (let e = 0; e < n; e++) {
      const A = [q[3 + e * 2], q[4 + e * 2]],
        j = (e + 1) % n,
        B = [q[3 + j * 2], q[4 + j * 2]],
        l = Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (l < 5) continue;
      const nb = Math.max(1, Math.round(l / (st === 5 ? 3.3 : st === 6 ? 3.4 : 3.6))),
        bw = l / nb,
        N = [(B[1] - A[1]) / l, -(B[0] - A[0]) / l];
      for (let c = 0; c < nb; c += 2) {
        const m = Math.min(2, nb - c),
          s = (c + m / 2) * bw,
          x = A[0] + ((B[0] - A[0]) * s) / l,
          z = A[1] + ((B[1] - A[1]) * s) / l,
          W = m * bw - 0.12;
        if (busy.some((k) => Math.hypot(k[0] - x, k[1] - z) < k[2] + W / 2)) continue;
        const h = Math.abs(Math.sin(i * 12.9 + e * 78.2 + c * 3.7) * 43758.5) % 1;
        a.board(x, z, N, W, 2.68, 3.42, 0.11, S.gen[Math.floor(h * GENERIC)]);
      }
    }
  }
  for (const i of t.sgn) {
    const [x, z, h, k] = rp.signs.slice(i, i + 4),
      n = [Math.sin(h), Math.cos(h)];
    b.board(x + n[0] * 0.05, z + n[1] * 0.05, n, 0.72, 2.1, 2.82, 0.02, S.ico[k], S.back);
  }
  for (const i of t.plate) {
    const [x, z, h, k] = rp.plates.slice(i, i + 4),
      n = [Math.cos(h), -Math.sin(h)],
      uv = S.plate[k]();
    if (uv) {
      b.board(x + n[0] * 0.04, z + n[1] * 0.04, n, 1.75, 2.75, 3.02, 0.02, uv);
      b.board(x - n[0] * 0.04, z - n[1] * 0.04, [-n[0], -n[1]], 1.75, 2.75, 3.02, 0.02, uv);
    }
  }
  for (const i of t.bill) {
    const [x, z, h, k] = rp.billboards.slice(i, i + 4),
      n = [Math.sin(h), Math.cos(h)];
    for (const s of [1, -1])
      b.board(
        x + n[0] * s * 0.13,
        z + n[1] * s * 0.13,
        [n[0] * s, n[1] * s],
        6,
        3.6,
        6.6,
        0.02,
        S.ads[(k + (s < 0 ? 3 : 0)) % ADS.length],
      );
  }
  return [a.mesh(S.mA), b.mesh(S.mB)].filter(Boolean);
}
