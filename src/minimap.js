// Mini-xarita va katta xarita: bitta oldindan chizilgan rasmdan
const K = 0.75; // 1 metr = 0.75 piksel
// Katta xaritadagi tanlov: [kaliti, nomi, turlari yoki sharti]
export const MAPKIND = [
  ['', 'Hammasi'],
  ['ovqat', 'Ovqatlanish', ['kafe', 'restoran', 'fastfud']],
  ['dokon', 'Do‘konlar', ['dokon', 'supermarket', 'bozor', 'savdo-markazi']],
  ['yoqilgi', 'Yoqilg‘i', ['yoqilgi']],
  ['avto', 'Avtoservis va moyka', ['avtoservis', 'avtomoyka', 'ehtiyot-qismlar']],
  ['salon', 'Avtosalon', ['avtosalon']],
  ['tibbiyot', 'Shifoxona va dorixona', ['shifoxona', 'dorixona']],
  ['bank', 'Bank', ['bank']],
  ['yotoq', 'Mehmonxona', ['mehmonxona', 'turar-joy']],
  ['sotuv', 'Sotuvda', (b) => b.ownership.forSale && !b.ownership.owner],
  ['meniki', 'Meniki', (b) => !!b.ownership.owner],
];
export class MiniMap {
  kind = '';
  shown = [];
  constructor(d, rp) {
    this.d = d;
    this.rp = rp;
    const [x0, z0, x1, z1] = d.bounds,
      c = (this.c = document.createElement('canvas'));
    c.width = (x1 - x0) * K;
    c.height = (z1 - z0) * K;
    const g = c.getContext('2d');
    g.fillStyle = '#e9e4d8';
    g.fillRect(0, 0, c.width, c.height);
    g.scale(K, K);
    g.translate(-x0, -z0);
    g.lineCap = g.lineJoin = 'round';
    const path = (p, s = 0) => {
      g.beginPath();
      g.moveTo(p[s], p[s + 1]);
      for (let i = s + 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    };
    for (const a of d.areas) {
      g.fillStyle = ['#c6dba6', '#b4d596', '#9fcf9d', '#8cc4dd', '#ddd6c8', '#c9d1ac', '#dba08c', '#e8dcc4'][
        a.k
      ];
      path(a.p);
      g.fill();
    }
    g.fillStyle = '#cfc7b8';
    for (const b of d.buildings) {
      g.fillStyle = b[0] >= 10 ? '#c08a52' : '#cfc7b8';
      path(b, 3);
      g.fill();
    }
    g.strokeStyle = '#8c8c94';
    g.lineWidth = 2.2;
    for (const p of d.rails) {
      path(p);
      g.stroke();
    }
    const W = [15, 12, 10, 6, 3, 1.5],
      S = ['#f2b544', '#f7cf73', '#ffffff', '#ffffff', '#f8f6f1', '#d5cdbf'];
    for (const r of d.roads)
      if (r.c < 5) {
        g.strokeStyle = '#a79f91';
        g.lineWidth = W[r.c] + 2;
        path(r.p);
        g.stroke();
      }
    for (const r of d.roads) {
      g.strokeStyle = S[r.c];
      g.lineWidth = W[r.c];
      path(r.p);
      g.stroke();
    }
    for (const [w, s] of [
      [18, '#8a6a1d'],
      [13, '#f2b544'],
    ])
      for (const b of d.bridges) {
        g.strokeStyle = s;
        g.lineWidth = w;
        path(b.p);
        g.stroke();
      }
  }
  arrow(g, r) {
    g.fillStyle = '#fff';
    g.strokeStyle = '#0b4c9c';
    g.lineWidth = r * 0.35;
    g.beginPath();
    g.moveTo(0, -r * 1.25);
    g.lineTo(r * 0.85, r);
    g.lineTo(0, r * 0.55);
    g.lineTo(-r * 0.85, r);
    g.closePath();
    g.stroke();
    g.fillStyle = '#d8232a';
    g.fill();
  }
  route(g, X, Z, w) {
    const p = this.nav?.path;
    if (!p) return;
    g.lineCap = g.lineJoin = 'round';
    for (const [c, k] of [
      ['#fff', 1.7],
      ['#0b63d6', 1],
    ]) {
      g.strokeStyle = c;
      g.lineWidth = w * k;
      g.beginPath();
      for (let i = 0; i < p.length; i += 2) g.lineTo(X(p[i]), Z(p[i + 1]));
      g.stroke();
    }
  }
  pin(g, r) {
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.fillStyle = '#f6b52e';
    g.strokeStyle = '#2a1c00';
    g.lineWidth = r * 0.35;
    g.fill();
    g.stroke();
  }
  mini(cv, v) {
    const g = cv.getContext('2d'),
      n = cv.width,
      z = ((1.05 - Math.min(0.45, Math.abs(v.fwd) * 0.014)) / K) * 0.95,
      [x0, z0] = this.d.bounds;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#e9e4d8';
    g.fillRect(0, 0, n, n);
    // mashina yo'nalishi tepaga: shimol (h=pi) burilmaydi
    g.translate(n / 2, n * 0.62);
    g.rotate(v.h - Math.PI);
    g.scale(z, z);
    g.drawImage(this.c, -(v.x - x0) * K, -(v.z - z0) * K);
    // GPS yo'li va manzil; manzil chetda bo'lsa belgi ramkaga yopishadi
    const N = this.nav;
    if (N) {
      this.route(
        g,
        (x) => (x - v.x) * K,
        (y) => (y - v.z) * K,
        7 / z,
      );
      const a = v.h - Math.PI,
        dx = (N.x - v.x) * K * z,
        dy = (N.z - v.z) * K * z,
        X = n / 2 + dx * Math.cos(a) - dy * Math.sin(a),
        Y = n * 0.62 + dx * Math.sin(a) + dy * Math.cos(a);
      g.setTransform(1, 0, 0, 1, Math.max(13, Math.min(n - 13, X)), Math.max(13, Math.min(n - 13, Y)));
      this.pin(g, 8);
    }
    g.setTransform(1, 0, 0, 1, n / 2, n * 0.62);
    this.arrow(g, 9);
    const a = v.h - Math.PI,
      R = n / 2 - 14;
    let ux = Math.sin(a),
      uy = -Math.cos(a);
    const m = Math.max(Math.abs(ux), Math.abs(uy));
    ux /= m;
    uy /= m;
    g.setTransform(1, 0, 0, 1, n / 2 + ux * R, n / 2 + uy * R);
    g.fillStyle = '#0b4c9c';
    g.beginPath();
    g.arc(0, 0, 11, 0, 7);
    g.fill();
    g.fillStyle = '#fff';
    g.font = '700 14px "Sofia Sans Variable", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('Sh', 0, 1);
  }
  big(cv, v) {
    const r = cv.getBoundingClientRect(),
      q = Math.min(2, devicePixelRatio);
    cv.width = r.width * q;
    cv.height = r.height * q;
    const g = cv.getContext('2d'),
      s = Math.min(cv.width / this.c.width, cv.height / this.c.height),
      ox = (cv.width - this.c.width * s) / 2,
      oy = (cv.height - this.c.height * s) / 2,
      [x0, z0] = this.d.bounds;
    this.b = { s: (s * K) / q, ox: ox / q, oy: oy / q };
    g.imageSmoothingQuality = 'high';
    g.drawImage(this.c, ox, oy, this.c.width * s, this.c.height * s);
    const X = (x) => ox + (x - x0) * K * s,
      Z = (z) => oy + (z - z0) * K * s;
    g.font = `750 ${15 * q}px "Sofia Sans Variable", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const kind = MAPKIND.find((k) => k[0] === this.kind)[2];
    this.shown = !kind
      ? []
      : this.rp.businesses.filter((b) => (typeof kind === 'function' ? kind(b) : kind.includes(b.type)));
    for (const b of kind ? [] : this.rp.businesses) {
      const own = !!b.ownership.owner;
      g.fillStyle = own ? '#0f8a4b' : b.color || '#8a5a1c';
      g.beginPath();
      g.arc(X(b.entrance.p[0]), Z(b.entrance.p[1]), (own ? 6 : 2.6) * q, 0, 7);
      g.fill();
    }
    const used = [];
    if (kind) this.marks(g, X, Z, q, v, ox, cv.width - ox);
    for (const p of kind ? [] : this.rp.teleports.map((t) => ({ p: t.p, n: t.n }))) {
      const x = X(p.p[0]),
        y = Z(p.p[1]);
      g.fillStyle = '#d8232a';
      g.beginPath();
      g.arc(x, y, 5 * q, 0, 7);
      g.fill();
      g.lineWidth = 4 * q;
      g.strokeStyle = '#fff';
      const w = g.measureText(p.n).width / 2 + 4;
      let ty = y - 15 * q;
      while (used.some((u) => Math.abs(u[0] - x) < u[2] + w && Math.abs(u[1] - ty) < 16 * q)) ty -= 16 * q;
      used.push([x, ty, w]);
      const tx = Math.max(ox + w, Math.min(cv.width - ox - w, x));
      g.strokeText(p.n, tx, ty);
      g.fillStyle = '#12305a';
      g.fillText(p.n, tx, ty);
    }
    if (this.nav) {
      this.route(g, X, Z, 4 * q);
      g.translate(X(this.nav.x), Z(this.nav.z));
      this.pin(g, 7 * q);
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
    g.translate(X(v.x), Z(v.z));
    g.rotate(Math.PI - v.h);
    this.arrow(g, 11 * q);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  // tanlangan turdagi bizneslar: katta belgi, nomi joy bo'lsagina yoziladi (yaqini birinchi)
  marks(g, X, Z, q, v, left, right) {
    const L = this.shown
        .map((b) => ({ b, x: X(b.entrance.p[0]), y: Z(b.entrance.p[1]) }))
        .sort((a, c) => Math.hypot(a.x - X(v.x), a.y - Z(v.z)) - Math.hypot(c.x - X(v.x), c.y - Z(v.z))),
      used = [];
    for (const { b, x, y } of L) {
      g.beginPath();
      g.arc(x, y, 6.5 * q, 0, 7);
      g.fillStyle = b.ownership.owner ? '#0f8a4b' : '#0b4c9c';
      g.strokeStyle = '#fff';
      g.lineWidth = 2 * q;
      g.fill();
      g.stroke();
      used.push([x, y, 8 * q, 8 * q]);
    }
    g.font = `700 ${13 * q}px "Sofia Sans Variable", sans-serif`;
    for (const { b, x, y } of L) {
      const w = g.measureText(b.name).width / 2 + 3 * q,
        tx = Math.max(left + w, Math.min(right - w, x)),
        ty = y - 15 * q;
      if (used.some((u) => Math.abs(u[0] - tx) < u[2] + w && Math.abs(u[1] - ty) < u[3] + 7 * q)) continue;
      used.push([tx, ty, w, 7 * q]);
      g.lineWidth = 4 * q;
      g.strokeStyle = '#fff';
      g.strokeText(b.name, tx, ty);
      g.fillStyle = '#12305a';
      g.fillText(b.name, tx, ty);
    }
  }
  // bosilgan joydagi belgi
  pick(cv, e) {
    const [x, z] = this.world(cv, e);
    let best = null,
      bd = 14 / this.b.s;
    for (const b of this.shown) {
      const d = Math.hypot(b.entrance.p[0] - x, b.entrance.p[1] - z);
      if (d < bd) {
        bd = d;
        best = b;
      }
    }
    return best;
  }
  world(cv, e) {
    const r = cv.getBoundingClientRect(),
      [x0, z0] = this.d.bounds;
    return [
      (e.clientX - r.left - this.b.ox) / this.b.s + x0,
      (e.clientY - r.top - this.b.oy) / this.b.s + z0,
    ];
  }
}
