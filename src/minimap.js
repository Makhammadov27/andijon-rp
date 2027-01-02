// Mini-xarita: oldindan chizilgan rasmdan. Katta xarita: src/xarita.js
const K = 0.75; // 1 metr = 0.75 piksel
export class MiniMap {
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
      g.fillStyle = [
        '#c6dba6',
        '#b4d596',
        '#9fcf9d',
        '#8cc4dd',
        '#ddd6c8',
        '#c9d1ac',
        '#dba08c',
        '#e8dcc4',
        '#cfcdc9',
      ][a.k];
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
    // qissa qahramoni kutayotgan joy
    if (this.belgi && !N) {
      const a = v.h - Math.PI,
        dx = (this.belgi.x - v.x) * K * z,
        dy = (this.belgi.z - v.z) * K * z,
        X = n / 2 + dx * Math.cos(a) - dy * Math.sin(a),
        Y = n * 0.62 + dx * Math.sin(a) + dy * Math.cos(a);
      g.setTransform(1, 0, 0, 1, Math.max(15, Math.min(n - 15, X)), Math.max(15, Math.min(n - 15, Y)));
      g.fillStyle = '#f6b52e';
      g.beginPath();
      g.arc(0, 0, 12, 0, 7);
      g.fill();
      g.fillStyle = '#2a1c00';
      g.font = '900 18px "Sofia Sans Variable", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('!', 0, 1);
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
}
