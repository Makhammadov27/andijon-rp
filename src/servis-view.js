// Servis va moyka xonasidagi harakat: o'yinchining o'z mashinasi, ko'targich, yuradigan cho'tkalar, usta, suv va uchqun
import * as THREE from 'three';
import { ISH, JOY } from './servis.js';
import { odamYasa } from './odam.js';

const lerp = (a, b, k) => a + (b - a) * k,
  clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  silliq = (k) => ((k = clamp(k)), k * k * (3 - 2 * k)),
  wrap = (a) => ((((a + Math.PI) % 6.28319) + 6.28319) % 6.28319) - Math.PI;
// yumshoq dumaloq nuqta rasmi
const nuqta = () => {
  const N = 32,
    d = new Uint8Array(N * N * 4).fill(255);
  for (let i = 0; i < N * N; i++) {
    const r = Math.hypot((i % N) - 15.5, Math.floor(i / N) - 15.5) / 15;
    d[i * 4 + 3] = 255 * clamp(1 - r);
  }
  const t = new THREE.DataTexture(d, N, N);
  t.needsUpdate = true;
  return t;
};
// Tomchi va uchqunlar: bitta buyruqda chiziladi
class Zarra {
  constructor(par, n, color, size, opacity, add) {
    this.n = n;
    this.i = 0;
    this.p = new Float32Array(n * 3).fill(-50);
    this.v = new Float32Array(n * 3);
    this.t = new Float32Array(n);
    this.g = new THREE.BufferGeometry();
    this.g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    this.m = new THREE.PointsMaterial({
      color,
      size,
      opacity,
      map: nuqta(),
      transparent: true,
      depthWrite: false,
      blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const o = (this.o = new THREE.Points(this.g, this.m));
    o.frustumCulled = false;
    o.renderOrder = 4;
    par.add(o);
  }
  chiqar(x, y, z, vx, vy, vz, t) {
    const i = this.i++ % this.n;
    this.p.set([x, y, z], i * 3);
    this.v.set([vx, vy, vz], i * 3);
    this.t[i] = t;
  }
  step(dt) {
    for (let i = 0; i < this.n; i++) {
      if (this.t[i] <= 0) continue;
      const k = i * 3;
      this.v[k + 1] -= 7 * dt;
      for (let q = 0; q < 3; q++) this.p[k + q] += this.v[k + q] * dt;
      if ((this.t[i] -= dt) <= 0 || this.p[k + 1] < 0.02) {
        this.t[i] = 0;
        this.p[k + 1] = -50;
      }
    }
    this.g.attributes.position.needsUpdate = true;
  }
  close() {
    this.g.dispose();
    this.m.map.dispose();
    this.m.dispose();
  }
}

export class Ustaxona {
  // o: { room, kind, qism: {nomi: Group}, car: o'yinchi mashinasi yoki null, parts: odam turlari, holat: () => state }
  constructor({ room, kind, qism, car, parts, holat }) {
    Object.assign(this, { room, kind, qism, car, holat, T: null, band: null, h: 0, ovoz: {} });
    const [x, z] = JOY[kind];
    this.x = x;
    this.z = z;
    this.suv = new Zarra(room.group, 520, 0xa9d6f7, 0.12, 0.85);
    this.uchqun = new Zarra(room.group, 90, 0xffb347, 0.055, 1, true);
    // usta: bo'sh turganda o'yinchini kutadi, ishda mashina yoniga boradi
    this.uy = kind === 'servis' ? [1.1, -1.9, -0.5] : [0.2, -1.9, -0.1];
    if (parts) {
      const w = (this.usta = odamYasa(room, parts, 'yigit', kind === 'servis' ? 0x1f3f6b : 0x0f6fb0));
      w.reset(...this.uy, 0);
      room.group.add(w.group);
      this.yol = [];
    }
    if (car) {
      const { front, rear } = car.spec;
      this.poza = { h: 0, slope: 0, pitch: 0, roll: 0, steer: 0, spin: 0, braking: false, rev: false };
      Object.assign(this.poza, {
        in: { gas: 0, brake: 0, steer: 0, hand: 1 },
        x: room.x + x,
        y: room.y,
        z: room.z + z - (front - rear) / 2,
      });
      this.yangila();
    }
    this.qoy(0);
  }
  // mashinaning hozirgi ezigi va kiri
  yangila() {
    const s = this.holat?.();
    if (!s || !this.car) return;
    this.car.wear(s.cond, s.nosoz.kuzov);
    this.car.kir?.(s.dirt);
  }
  // k: ish turi, fn: tugagach (xonadan chiqib ketilsa ham) chaqiriladi
  boshla(k, fn) {
    if (!this.car || this.band) return false;
    const { front, W } = this.car.spec,
      yon = this.x - W / 2 - 0.55,
      old = this.poza.z - this.room.z + front + 0.5;
    this.band = { k, t: 0, T: ISH[k].t, fn };
    if (this.usta && this.kind === 'servis')
      this.yol =
        k === 'motor' || k === 'tuning'
          ? [
              [1.25, 0.6],
              [1.5, old],
              [this.x - 0.25, old],
            ]
          : [
              [1.25, 0.6],
              [yon, 2.3],
            ];
    return true;
  }
  tugat() {
    const b = this.band;
    if (!b) return;
    this.band = null;
    this.yangila();
    this.car?.kir?.(this.holat?.().dirt ?? 0);
    if (this.usta) this.yol = this.kind === 'servis' ? [[1.25, 0.6], this.uy] : [this.uy];
    b.fn?.();
  }
  // ko'targich balandligi: mashina tomi to'singa tegmasin
  get tepa() {
    return clamp(2.66 - (this.car?.spec.H || 1.5), 0.6, 1.35);
  }
  qoy(t) {
    const { qism: q, x, z } = this;
    if (q.qol) q.qol.position.set(x, this.h, z);
    if (!q.portal) return;
    const L = (this.car?.spec.L || 4.4) / 2,
      H = this.car?.spec.H || 1.5,
      W = (this.car?.spec.W || 1.7) / 2,
      b = this.band,
      // avval oldinga, keyin orqaga o'tadi
      k = b ? clamp((b.t - 0.6) / (b.T - 1.6)) : 0,
      d = k < 0.55 ? silliq(k / 0.55) : 1 - silliq((k - 0.55) / 0.45),
      o = lerp(-2.95, 2.95, d),
      // mashina uchlarida yon cho'tkalar o'rtaga yaqinlashadi
      uch = clamp((Math.abs(o) - L) / 0.55 + 0.4),
      past = Math.abs(o) > L * 0.55 && H < 1.75;
    this.o = o;
    q.portal.position.set(x, 0, z + o);
    [0, 1].forEach((i) => {
      const s = i ? 1 : -1;
      q['chotka' + i].position.set(x + s * (b ? lerp(W + 0.4, 0.5, silliq(uch)) : 1.4), 0.12, z + o);
      q['chotka' + i].rotation.y = b ? s * t * 7 : 0;
    });
    this.gy = lerp(
      this.gy ?? 2.4,
      b ? (Math.abs(o) > L + 0.1 ? 0.9 : past ? H * 0.68 + 0.3 : H + 0.28) : 2.4,
      0.12,
    );
    q.galtak.position.set(x, this.gy, z + o);
    q.galtak.rotation.x = b ? t * 8 : 0;
  }
  step(t) {
    const dt = Math.min(0.05, this.T === null ? 0 : Math.max(0, t - this.T)),
      b = this.band,
      R = Math.random;
    this.T = t;
    this.ovoz = {};
    if (b) b.t += dt;
    if (this.kind === 'servis') {
      const kerak = b && b.t < b.T - 2.4 ? (b.k === 'kuzov' ? 0.3 : this.tepa) : 0,
        d = clamp(kerak - this.h, -dt * 0.6, dt * 0.6);
      this.h += d;
      if (Math.abs(d) > 1e-4) this.ovoz.motor = 1;
    }
    this.qoy(t);
    if (this.poza) {
      this.poza.y = this.room.y + this.h;
      if (this.car.soya) this.car.soya.visible = this.h < 0.02;
    }
    if (b) {
      const ishda = b.t > 2.6 && b.t < b.T - 2.4,
        { x, z } = this,
        W = (this.car.spec.W || 1.7) / 2;
      if (this.kind === 'moyka') {
        const yur = b.t > 0.6 && b.t < b.T - 1;
        this.ovoz.suv = yur ? 1 : 0;
        if (yur)
          for (let i = 0; i < 9; i++) {
            const s = R() < 0.5 ? -1 : 1;
            if (R() < 0.6)
              this.suv.chiqar(
                x + s * 1.75,
                0.4 + R() * 2.1,
                z + this.o + 0.3,
                -s * (1.5 + R() * 2),
                R(),
                (R() - 0.5) * 1.6,
                0.7,
              );
            else
              this.suv.chiqar(
                x + (R() - 0.5) * 3,
                2.7,
                z + this.o + 0.3,
                (R() - 0.5) * 0.6,
                -1.5,
                R() - 0.5,
                0.9,
              );
          }
        // cho'tka o'tgan joy toza: portal orqadan oldinga yuradi
        const k = (b.t - 0.6) / (b.T - 1.6);
        this.car.kir?.(
          (b.kir ??= this.car.kirK * 100 || 0),
          k < 0.55 ? z + this.o - (this.poza.z - this.room.z) : 99,
        );
        if (k >= 0.55) this.car.kir?.(0);
      } else if (ishda) {
        const urish = Math.sin(t * 9) > 0.93;
        this.ovoz.zarb = b.k === 'kuzov' ? 'bolga' : 'kalit';
        if (b.k !== 'motor' && b.k !== 'tuning' && (urish || R() < 0.25))
          for (let i = 0; i < 3; i++)
            this.uchqun.chiqar(
              x - W - 0.03,
              this.h + 0.55,
              z + 1.5,
              -R() * 1.8,
              0.6 + R() * 1.8,
              (R() - 0.5) * 2.4,
              0.5,
            );
      }
      if (b.t >= b.T) this.tugat();
    }
    this.suv.step(dt);
    this.uchqun.step(dt);
    this.odam(dt, t);
  }
  odam(dt, t) {
    const w = this.usta;
    if (!w) return;
    const y = this.yol[0];
    if (y) {
      const dx = y[0] - w.x,
        dz = y[1] - w.z,
        d = Math.hypot(dx, dz),
        s = Math.min(d, 2.3 * dt);
      if (d < 0.05) {
        this.yol.shift();
        w.fwd = 0;
      } else {
        w.x += (dx / d) * s;
        w.z += (dz / d) * s;
        w.h += wrap(Math.atan2(dx, dz) - w.h) * Math.min(1, dt * 10);
        w.fwd = 2.3;
        w.ph += w.fwd * dt * 3.1;
      }
    } else {
      w.fwd = 0;
      // ishda mashinaga, bo'sh paytda o'yinchi turadigan joyga qaraydi
      const g =
        this.band && this.kind === 'servis'
          ? Math.atan2(
              this.x - w.x,
              (this.band.k === 'motor' || this.band.k === 'tuning' ? this.z : w.z - 0.6) - w.z,
            )
          : this.uy[2];
      w.h += wrap(g - w.h) * Math.min(1, dt * 8);
    }
    w.y = w.vis = 0;
    w.pose(t, true);
    w.tana.rotation.x += w.lean;
    if (this.band && !y && this.kind === 'servis') {
      // qo'li bilan ishlaydi
      w.arm.forEach(([a, c], i) => {
        a.rotation.x = -1.25 + Math.sin(t * 9 + i * 2) * 0.16;
        c.rotation.x = -0.55 + Math.sin(t * 9 + i) * 0.2;
      });
      w.tana.rotation.x += 0.12;
    }
  }
  close() {
    this.tugat();
    this.suv.close();
    this.uchqun.close();
    for (const g of this.usta?.yangi || []) g.dispose();
    if (this.car?.soya) this.car.soya.visible = true;
  }
}
