// Bog' attraksionlari: charxpalak va karuselning aylanishi, chiqish va tushish. Chizilishi: src/attraksion-view.js
const TAU = Math.PI * 2,
  wrap = (a) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// O'lchamlar hayot.glb bilan bir xil; oldi (kirish) +Z tomonda
class Ride {
  constructor([x, z, h], map) {
    Object.assign(this, { x, z, h, s: Math.sin(h), c: Math.cos(h), a: 0, st: null, t: 0 });
    if (map) this.solid(map);
  }
  // mahalliy nuqta -> xarita
  at(lx, lz) {
    return [this.x + lx * this.c + lz * this.s, this.z - lx * this.s + lz * this.c];
  }
  wall(map, ax, az, bx, bz, y1) {
    const [x, z] = this.at(ax, az),
      [X, Z] = this.at(bx, bz);
    map.walls.add({ ax: x, az: z, bx: X, bz: Z, y0: -1, y1, solid: false }, x, z, X, Z);
  }
  post(map, lx, lz, r, y1) {
    const [x, z] = this.at(lx, lz);
    map.posts.add({ x, z, r, y1 }, x - r, z - r, x + r, z + r);
  }
  // [x0, z0] dan [x1, z1] gacha, eni w bo'lgan supa yoki zina
  deck(map, lx0, lz0, lx1, lz1, h0, h1, w) {
    const [ax, az] = this.at(lx0, lz0),
      [bx, bz] = this.at(lx1, lz1),
      r = w / 2 + 1;
    map.walk.add(
      { ax, az, bx, bz, h0, h1, w },
      ...[Math.min(ax, bx) - r, Math.min(az, bz) - r, Math.max(ax, bx) + r, Math.max(az, bz) + r],
    );
  }
  // kirish oldida turibdimi
  near(x, z, r = 2.4) {
    const [X, Z] = this.at(0, this.door);
    return Math.hypot(x - X, z - Z) < r;
  }
  get on() {
    return this.st === 'ride';
  }
  call() {
    if (this.st) return;
    this.st = 'wait';
    this.t = 0;
  }
  end() {
    this.st = null;
  }
}

export class Wheel extends Ride {
  static R = 15;
  static H = 18;
  static N = 16;
  door = 3.2;
  price = 15_000;
  name = 'Charxpalak';
  w = TAU / 110; // bir aylanish 110 soniya
  cab = -1; // o'yinchi kabinasi
  solid(map) {
    for (const x of [-7, 7]) for (const z of [-2.4, 2.4]) this.post(map, x, z, 0.75, 4);
    for (const [ax, az, bx, bz] of [
      [-8.4, -3.9, 8.4, -3.9],
      [-8.4, -3.9, -8.4, 3.9],
      [8.4, -3.9, 8.4, 3.9],
      [-8.4, 3.9, -1.4, 3.9],
      [1.4, 3.9, 8.4, 3.9],
    ])
      this.wall(map, ax, az, bx, bz, 1.3);
    // maydonchaga faqat zinadan chiqiladi, oldida kabina o'tadi
    for (const [ax, az, bx, bz] of [
      [-1.5, -2, -1.5, 2],
      [1.5, -2, 1.5, 2],
      [-1.5, 2, 1.5, 2],
      [-1.5, -2, 1.5, -2],
    ])
      this.wall(map, ax, az, bx, bz, 2);
    this.deck(map, -8.4, 0, 8.4, 0, 0.2, 0.2, 8);
    this.deck(map, 0, 2, 0, 2.9, 0.85, 0.2, 1.6);
  }
  // k-kabina ilgagi: g'ildirak tekisligida [o'ngga, balandlik]
  hook(k) {
    const a = this.a + (k * TAU) / Wheel.N;
    return [Math.cos(a) * Wheel.R, Wheel.H + Math.sin(a) * Wheel.R];
  }
  // eng pastki nuqtadan burchagi
  low(k) {
    return wrap(this.a + (k * TAU) / Wheel.N + Math.PI / 2);
  }
  // hodisa: 'on' kabina keldi, 'off' aylanib bo'ldi
  step(dt) {
    const d = this.w * dt;
    this.a = (this.a + d) % TAU;
    if (this.st === 'wait') {
      this.t += dt;
      for (let k = 0; k < Wheel.N; k++) {
        const l = this.low(k);
        if (l < 0 || l > d + 1e-6 || this.t < 0.8) continue;
        Object.assign(this, { cab: k, st: 'ride', t: 0, go: 0 });
        return 'on';
      }
    } else if (this.st === 'ride') {
      this.t += dt;
      if ((this.go += d) >= TAU) {
        this.st = null;
        return 'off';
      }
    }
    return '';
  }
  // qolgan soniya
  get left() {
    return (TAU - this.go) / this.w;
  }
  // o'yinchi o'rni
  get seat() {
    const [x, y] = this.hook(this.cab),
      [X, Z] = this.at(x, 0);
    return { x: X, y: y - 1.95, z: Z, h: this.h, v: this.w * Wheel.R };
  }
}

export class Carousel extends Ride {
  static HORSES = Array.from({ length: 10 }, (_, i) => ({
    r: i < 5 ? 3.5 : 2.3,
    a: (((i % 5) * 72 + (i < 5 ? 0 : 36)) * Math.PI) / 180,
    y: i % 2 ? 1.55 : 1.25,
  }));
  static FREE = [0, 2, 4]; // qolgan otlarda bolalar o'tiradi
  static LONG = 45; // bir marta aylanish vaqti, soniya
  door = 5.9;
  price = 8_000;
  name = 'Karusel';
  top = 0.62; // eng katta tezligi, rad/s
  v = 0;
  run = 20; // yana shuncha aylanadi, manfiy bo'lsa to'xtab turibdi
  horse = -1;
  solid(map) {
    this.post(map, 0, 0, 4.85, 4);
  }
  step(dt) {
    let e = '';
    if (this.st === 'wait') {
      this.t += dt;
      this.run = Math.min(this.run, 0);
      if (this.v < 0.01 && this.t > 0.8) {
        // kirishga eng yaqin bo'sh ot
        const H = Carousel.HORSES;
        this.horse = Carousel.FREE.sort(
          (p, q) => Math.abs(wrap(H[p].a + this.a)) - Math.abs(wrap(H[q].a + this.a)),
        )[0];
        Object.assign(this, { st: 'ride', t: 0, run: Carousel.LONG });
        e = 'on';
      }
    } else if (this.st === 'ride') {
      this.t += dt;
      if (this.run <= 0 && this.v < 0.01) {
        this.st = null;
        e = 'off';
      }
    }
    // o'yinchi bo'lmaganda 14 soniya to'xtab, yana aylanadi
    this.run -= dt;
    if (!this.st && this.run < -14) this.run = Carousel.LONG;
    const v = this.run > 0 ? this.top : 0;
    this.v = clamp(v, this.v - 0.22 * dt, this.v + 0.15 * dt);
    this.a = (this.a + this.v * dt) % TAU;
    return e;
  }
  get left() {
    return Math.max(0, this.run + this.top / 0.22);
  }
  get seat() {
    const q = Carousel.HORSES[this.horse],
      a = q.a + this.a,
      [x, z] = this.at(Math.sin(a) * q.r, Math.cos(a) * q.r);
    return { x, y: q.y, z, h: this.h + a + Math.PI / 2, v: this.v * q.r };
  }
}
