// Piyoda o'yinchi va dron
import * as THREE from 'three';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  turn = (a, b) => ((((b - a + Math.PI) % 6.28319) + 6.28319) % 6.28319) - Math.PI;
export const TYPE = {
  dokon: "Do'kon",
  supermarket: 'Supermarket',
  'savdo-markazi': 'Savdo markazi',
  kafe: 'Kafe',
  kiyim: 'Kiyim-kechak',
  elektronika: 'Elektronika',
  avtosalon: 'Avtosalon',
  'ehtiyot-qismlar': 'Ehtiyot qismlar',
  avtoservis: 'Avtoservis',
  gozallik: "Go'zallik saloni",
  mebel: 'Mebel',
  gullar: 'Gullar',
  zargarlik: 'Zargarlik',
  kassa: 'Chiptalar',
  pochta: 'Pochta',
  xizmat: 'Xizmatlar',
  mehmonxona: 'Mehmonxona',
  muzey: 'Muzey',
  park: "Bog'",
  bank: 'Bank',
  dorixona: 'Dorixona',
  restoran: 'Restoran',
  fastfud: 'Fastfud',
  yoqilgi: "Yoqilg'i quyish shoxobchasi",
  avtomoyka: 'Avtomoyka',
  zaryadlash: 'Elektromobil quvvatlash',
  shifoxona: 'Tibbiyot',
  talim: "Ta'lim",
  madaniyat: 'Madaniyat',
  ibodatxona: 'Ibodatxona',
  idora: 'Idora',
  bozor: 'Bozor',
  avtovokzal: 'Avtovokzal',
  vokzal: "Temiryo'l vokzali",
  yodgorlik: 'Yodgorlik',
  infratuzilma: 'Infratuzilma',
  'turar-joy': 'Turar joy',
};
export const REF = {
  real: 'Suratlar asosida',
  qisman: 'Qisman suratlar asosida',
  taxminiy: 'Taxminiy model',
};

// Harakatlanuvchi doira: devor va ustunlardan itarib chiqarish
export function pushOut(map, p, R, H) {
  let hit = false;
  for (let k = 0; k < 3; k++) {
    let b = 0,
      nx = 0,
      nz = 0;
    map.walls.each(p.x, p.z, R, (w) => {
      if (p.y > w.y1 - 0.3 || p.y + H < w.y0) return;
      const dx = w.bx - w.ax,
        dz = w.bz - w.az,
        L = dx * dx + dz * dz || 1,
        t = clamp(((p.x - w.ax) * dx + (p.z - w.az) * dz) / L, 0, 1),
        ex = p.x - w.ax - dx * t,
        ez = p.z - w.az - dz * t,
        d = Math.hypot(ex, ez);
      if (R - d > b && d > 1e-5) {
        b = R - d;
        nx = ex / d;
        nz = ez / d;
      }
    });
    map.posts.each(p.x, p.z, R + 3, (q) => {
      if (p.y > (q.y1 ?? 5) - 0.2) return;
      const ex = p.x - q.x,
        ez = p.z - q.z,
        d = Math.hypot(ex, ez),
        o = R + q.r - d;
      if (o > b && d > 1e-5) {
        b = o;
        nx = ex / d;
        nz = ez / d;
      }
    });
    if (!b) break;
    p.x += nx * b;
    p.z += nz * b;
    hit = true;
  }
  const [x0, z0, x1, z1] = map.d.bounds;
  p.x = clamp(p.x, x0 + 1, x1 - 1);
  p.z = clamp(p.z, z0 + 1, z1 - 1);
  return hit;
}
export class Walker {
  constructor(map, parts) {
    this.map = map;
    Object.assign(this, { x: 0, y: 0, z: 0, h: 0, vx: 0, vz: 0, vy: 0, fwd: 0, ph: 0, air: false, vis: 0 });
    const g = (this.group = new THREE.Group()),
      body = (this.body = new THREE.Group());
    g.add(body);
    g.rotation.order = 'YXZ';
    const m = new THREE.MeshLambertMaterial({ vertexColors: true }),
      sh = new THREE.MeshLambertMaterial({ vertexColors: true, color: 0xeef0ee }),
      P = (n, par, x, y, z) => {
        const j = new THREE.Group();
        j.position.set(x, y, z);
        const o = new THREE.Mesh(parts[n], n === 'tana' || n === 'yelka' ? sh : m);
        o.castShadow = true;
        j.add(o);
        par.add(j);
        return j;
      };
    this.tana = P('tana', body, 0, 0.97, 0);
    this.bosh = P('bosh', this.tana, 0, 0.59, 0.01);
    P('doppi', this.bosh, 0, 0, 0);
    this.arm = [1, -1].map((s) => {
      const a = P('yelka', this.tana, s * 0.205, 0.45, 0);
      return [a, P('bilak', a, 0, -0.28, 0)];
    });
    this.leg = [1, -1].map((s) => {
      const a = P('son', body, s * 0.095, 0.93, 0);
      return [a, P('boldir', a, 0, -0.43, 0)];
    });
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const q = c.getContext('2d'),
      r = q.createRadialGradient(16, 16, 2, 16, 16, 16);
    r.addColorStop(0, '#6a6a6a');
    r.addColorStop(1, '#fff');
    q.fillStyle = r;
    q.fillRect(0, 0, 32, 32);
    const s = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(c),
        blending: THREE.MultiplyBlending,
        premultipliedAlpha: true,
        transparent: true,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    );
    s.position.y = 0.035;
    s.renderOrder = 2;
    g.add(s);
  }
  reset(x, z, h = 0, y = 0) {
    Object.assign(this, { x, y, z, h, vx: 0, vz: 0, vy: 0, fwd: 0, air: false, vis: y });
  }
  step(dt, i, yaw) {
    const l = Math.hypot(i.f, i.s),
      sp = l ? (i.run ? 7 : 2.6) : 0,
      sy = Math.sin(yaw),
      cy = Math.cos(yaw),
      tx = l ? ((sy * i.f - cy * i.s) / l) * sp : 0,
      tz = l ? ((cy * i.f + sy * i.s) / l) * sp : 0,
      a = Math.min(1, dt * (this.air ? 2 : 11));
    this.vx += (tx - this.vx) * a;
    this.vz += (tz - this.vz) * a;
    const n = Math.ceil((Math.hypot(this.vx, this.vz) * dt) / 0.2) || 1,
      ox = this.x,
      oz = this.z;
    for (let k = 0; k < n; k++) {
      this.x += (this.vx * dt) / n;
      this.z += (this.vz * dt) / n;
      pushOut(this.map, this, 0.32, 1.75);
    }
    const g = this.map.ground(this.x, this.z, this.y);
    if (i.jump && !this.air) {
      this.vy = 4.6;
      this.air = true;
    }
    if (this.air || g < this.y - 0.5) {
      this.air = true;
      this.vy -= 12 * dt;
      this.y += this.vy * dt;
      if (this.y <= g && this.vy <= 0) {
        this.y = g;
        this.vy = 0;
        this.air = false;
      }
    } else this.y = g;
    this.fwd = Math.hypot(this.x - ox, this.z - oz) / Math.max(dt, 1e-4);
    if (l) this.h += turn(this.h, Math.atan2(tx, tz)) * Math.min(1, dt * 11);
    this.ph += this.fwd * dt * (this.fwd > 4 ? 2.15 : 3.1);
    this.vis += (this.y - this.vis) * Math.min(1, dt * 14);
  }
  pose(t, seen = true) {
    const g = this.group;
    g.visible = seen;
    g.position.set(this.x, this.air ? this.y : this.vis, this.z);
    g.rotation.y = this.h;
    const k = clamp(this.fwd / 2.6, 0, 1),
      r = clamp((this.fwd - 3) / 4, 0, 1),
      A = k * (0.5 + r * 0.45),
      s = Math.sin(this.ph),
      c = Math.cos(this.ph);
    this.leg.forEach(([a, b], i) => {
      const q = i ? -s : s,
        d = i ? -c : c;
      a.rotation.x = this.air ? -0.5 + i * 0.7 : -q * A;
      b.rotation.x = this.air ? 0.8 : Math.max(0, d) * k * (0.7 + r * 0.9) + r * 0.25;
    });
    this.arm.forEach(([a, b], i) => {
      const q = i ? s : -s;
      a.rotation.x = -q * A * 0.8 + (1 - k) * 0.03 * Math.sin(t * 1.6);
      a.rotation.z = (i ? -1 : 1) * 0.07;
      b.rotation.x = -0.15 - k * 0.2 - r * 1.1;
    });
    this.tana.rotation.set(0.03 + r * 0.16, s * k * 0.08, 0);
    this.bosh.rotation.x = -r * 0.1;
    this.body.position.y = -0.03 * k + Math.abs(c) * 0.045 * k * (1 + r);
  }
}
export class Drone {
  // dron: inersiyali va to'qnashuvli; erkin kamera: to'siqsiz va tez
  constructor(map) {
    this.map = map;
    Object.assign(this, {
      x: 0,
      y: 30,
      z: 0,
      h: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      free: false,
      fwd: 0,
      tilt: 0,
      roll: 0,
    });
  }
  reset(x, y, z) {
    Object.assign(this, { x, y, z, vx: 0, vy: 0, vz: 0 });
  }
  step(dt, i, yaw, pitch) {
    const sp = (this.free ? 26 : 13) * (i.run ? 3 : 1),
      sy = Math.sin(yaw),
      cy = Math.cos(yaw),
      up = this.free ? Math.sin(pitch) * i.f : 0,
      k = this.free ? Math.cos(pitch) : 1,
      a = Math.min(1, dt * (this.free ? 9 : 2.4));
    this.vx += ((sy * i.f * k - cy * i.s) * sp - this.vx) * a;
    this.vz += ((cy * i.f * k + sy * i.s) * sp - this.vz) * a;
    this.vy += (((i.up || 0) * 0.7 + up) * sp - this.vy) * a;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.z += this.vz * dt;
    if (!this.free && pushOut(this.map, this, 0.7, 0.4)) {
      this.vx *= 0.6;
      this.vz *= 0.6;
    }
    const [x0, z0, x1, z1] = this.map.d.bounds;
    this.x = clamp(this.x, x0, x1);
    this.z = clamp(this.z, z0, z1);
    this.y = clamp(this.y, 0.7, this.free ? 420 : 160);
    this.fwd = Math.hypot(this.vx, this.vz);
    this.h = yaw;
    this.roll += ((this.free ? 0 : i.s * 0.05) - this.roll) * Math.min(1, dt * 4);
  }
}
