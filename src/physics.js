// Avtomobil fizikasi: velosiped modeli, shina sirpanishi, avtomat uzatma, to'qnashuv
import { CARS } from './cars.js';
const G = 9.81;
const GEARS = [3.55, 1.95, 1.3, 0.97, 0.78];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const torque = (rpm, k) => {
  const t = rpm / 1000;
  // k: eng katta moment, 153 N·m ga nisbatan
  return (
    k * clamp(105 + 48 * Math.sin(clamp((t - 0.8) / 5.6, 0, 1) * 2.4) - Math.max(0, t - 5.6) * 60, 0, 170)
  );
};
// Mashina o'lchamidan fizika kattaliklari
export function setup(c) {
  const L = c.zf - c.zr,
    r = c.W / 2 - 0.03,
    f = c.front - r,
    b = c.rear - r;
  return {
    M: c.m,
    I: ((c.m * (c.L * c.L + c.W * c.W)) / 12) * 0.87,
    A: L * 0.465,
    B: L * 0.535,
    RW: c.R,
    K: c.nm / 153,
    FINAL: c.final,
    DRAG: c.drag,
    // to'qnashuv doiralari: [oldinga siljish, radius]
    CIRC: [
      [f, r],
      [f - (f + b) / 3, r + 0.03],
      [-b + (f + b) / 3, r + 0.03],
      [-b, r],
    ],
  };
}

export class Vehicle {
  constructor(map, spec = CARS.asaka) {
    this.map = map;
    this.setCar(spec);
    this.reset(0, 0, 0);
    this.in = { gas: 0, brake: 0, steer: 0, hand: 0 };
    this.onHit = () => {};
  }
  setCar(spec) {
    this.spec = spec;
    this.p = setup(spec);
  }
  reset(x, z, h, y = 0) {
    Object.assign(this, {
      x,
      z,
      h,
      y,
      vx: 0,
      vz: 0,
      r: 0,
      steer: 0,
      gear: 1,
      rpm: 850,
      shift: 0,
      slip: 0,
      fwd: 0,
      lat: 0,
      ax: 0,
      ay: 0,
      pitch: 0,
      roll: 0,
      slope: 0,
      rev: false,
      vy: 0,
      dist: this.dist || 0,
      spin: 0,
    });
  }
  step(dt) {
    const n = Math.max(1, Math.ceil(dt / (1 / 120)));
    for (let i = 0; i < n; i++) this.sub(dt / n);
  }
  sub(dt) {
    const { M, I, A, B, RW, K, FINAL, DRAG } = this.p,
      q = this.in,
      s = Math.sin(this.h),
      c = Math.cos(this.h);
    let f = this.vx * s + this.vz * c,
      l = this.vx * c - this.vz * s; // l: chapga musbat
    const sp = Math.abs(f);
    // rul: tezlik oshgani sari burchak kichrayadi
    const max = 0.6 / (1 + (sp / 13) ** 1.6) + 0.035,
      target = q.steer * max,
      rate = (Math.abs(target) < Math.abs(this.steer) ? 3.4 : 1.9) * dt * (0.35 + 0.65 * (max / 0.6) + 0.25);
    this.steer += clamp(target - this.steer, -rate, rate);
    // oldinga / orqaga
    let gas = q.gas,
      brake = q.brake;
    if (this.rev) {
      if (gas > 0 && f < -0.6) {
        brake = gas;
        gas = 0;
      } else if (gas > 0) this.rev = false;
      else {
        gas = -brake;
        brake = 0;
      }
    } else if (brake > 0 && f < 0.5) {
      this.rev = true;
      gas = -brake;
      brake = 0;
    }
    this.braking = brake > 0.05;
    // dvigatel
    const ratio = this.rev ? 3.3 : GEARS[this.gear - 1],
      wr = (sp / RW) * ratio * FINAL * 9.55;
    this.rpm +=
      (clamp(Math.max(wr, 850 + (sp < 4 ? Math.abs(gas) * 1700 : 0)), 800, 6500) - this.rpm) *
      Math.min(1, dt * 14);
    this.shift = Math.max(0, this.shift - dt);
    if (!this.rev && !this.shift) {
      const up = 3000 + 2700 * Math.abs(gas);
      if (wr > up && this.gear < 5) {
        this.gear++;
        this.shift = 0.22;
      } else if (this.gear > 1 && (sp / RW) * GEARS[this.gear - 2] * FINAL * 9.55 < up * 0.62) {
        this.gear--;
        this.shift = 0.12;
      }
    }
    let drive = this.shift && gas > 0 ? 0 : (gas * torque(this.rpm, K) * ratio * FINAL * 0.9) / RW;
    if (wr > 6400) drive = 0;
    if (this.rev && sp > 9) drive = 0;
    const road = this.surface ?? 1,
      mu = 1.02 * road * (1 - 0.22 * (this.wet || 0)), // ho'l yo'l sirpanchiq
      Nf = (M * G * B) / (A + B),
      Nr = (M * G * A) / (A + B);
    const capF = mu * Nf,
      spinning = Math.abs(drive) > capF * 0.92;
    drive = clamp(drive, -capF * 0.92, capF * 0.92);
    let Fx = drive;
    const brk = brake * mu * M * G * 0.92 + q.hand * mu * Nr * 0.62;
    const dir = Math.abs(f) < 0.05 ? 0 : Math.sign(f);
    const drag = DRAG * f * sp + (gas ? 0.013 : 0.03) * M * G * dir * (road < 1 ? 2.6 : 1);
    Fx -= drag;
    Fx -= M * G * Math.sin(this.slope);
    // shinalar
    let Fyf = 0,
      Fyr = 0;
    const v = Math.max(sp, 0.5),
      sg = f >= 0 ? 1 : -1;
    const af = this.steer * sg - Math.atan2(l + A * this.r, v),
      ar = -Math.atan2(l - B * this.r, v);
    const curve = (a, N, k) => N * k * Math.sin(1.45 * Math.atan(9.5 * a));
    const load = Math.min(1, brk / (mu * M * G));
    Fyf = curve(af, Nf, mu * Math.sqrt(1 - 0.55 * load * load));
    Fyr = curve(ar, Nr, mu * 1.07 * (1 - 0.62 * q.hand) * Math.sqrt(1 - 0.4 * load * load));
    const lo = clamp((sp - 1.2) / 3, 0, 1); // past tezlikda sof kinematika
    const cs = Math.cos(this.steer),
      ss = Math.sin(this.steer);
    let axL = (Fx - Fyf * ss * sg * lo) / M;
    const ayL = ((Fyf * cs + Fyr) * lo) / M;
    this.r += (((A * Fyf * cs - B * Fyr) * lo) / I) * dt;
    const f0 = f;
    f += axL * dt;
    l += ayL * dt;
    if (brk) {
      const d = (brk / M) * dt;
      f = Math.abs(f) <= d ? 0 : f - Math.sign(f) * d;
    }
    if (!gas && !brk && Math.abs(f) < 0.12 && Math.abs(this.slope) < 0.02) f = 0;
    if (lo < 1) {
      const k = 1 - lo,
        rk = (f * Math.tan(this.steer)) / (A + B);
      this.r += (rk - this.r) * Math.min(1, k * dt * 18);
      l += (rk * B * 0.5 - l) * Math.min(1, k * dt * 18);
    }
    this.h += this.r * dt;
    const s2 = Math.sin(this.h),
      c2 = Math.cos(this.h);
    // yangi yo'nalishga moslab dunyo tezligi (inersiya saqlanadi)
    this.vx = f * s + l * c;
    this.vz = f * c - l * s;
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    this.fwd = f;
    this.lat = l;
    this.dist += Math.abs(f) * dt;
    this.spin += (f / RW) * dt;
    this.ax += ((f - f0) / dt - this.ax) * Math.min(1, dt * 8);
    this.ay += (ayL - this.ay) * Math.min(1, dt * 8);
    this.slip = clamp(
      Math.max(Math.abs(ar) - 0.13, Math.abs(af) - 0.2, 0) * 4 * (sp > 3 ? 1 : 0) +
        (spinning && sp < 9 ? 0.35 : 0) +
        (brk > mu * M * G * 0.8 && sp > 4 ? 0.5 : 0),
      0,
      1,
    );
    this.collide(s2, c2);
    // balandlik
    const y = this.map.height(this.x, this.z, this.y),
      hf = this.map.height(this.x + s2 * 1.3, this.z + c2 * 1.3, this.y),
      hr = this.map.height(this.x - s2 * 1.3, this.z - c2 * 1.3, this.y);
    if (y < this.y - 0.05) {
      this.vy -= G * dt;
      this.y = Math.max(y, this.y + this.vy * dt);
    } else {
      this.y = y;
      this.vy = 0;
    }
    this.slope += (Math.atan2(hf - hr, 2.6) - this.slope) * Math.min(1, dt * 12);
    this.pitch += (clamp(-this.ax * 0.0055, -0.05, 0.05) - this.pitch) * Math.min(1, dt * 7);
    this.roll += (clamp(this.ay * 0.0085, -0.09, 0.09) - this.roll) * Math.min(1, dt * 7);
  }
  collide(s, c) {
    for (const [o, R] of this.p.CIRC) {
      const cx = this.x + s * o,
        cz = this.z + c * o;
      let hit = null,
        car = -1,
        best = R;
      this.map.walls.each(cx, cz, R, (w) => {
        if (this.y > w.y1 - 0.2 || this.y + 1.2 < w.y0) return;
        const dx = w.bx - w.ax,
          dz = w.bz - w.az,
          L = dx * dx + dz * dz || 1,
          t = clamp(((cx - w.ax) * dx + (cz - w.az) * dz) / L, 0, 1),
          nx = cx - w.ax - dx * t,
          nz = cz - w.az - dz * t,
          d = Math.hypot(nx, nz);
        if (d < best && d > 1e-4) {
          best = d;
          hit = [nx / d, nz / d, d];
          car = w.car ?? -1;
        }
      });
      this.map.posts.each(cx, cz, R + 1, (p) => {
        if (this.y > 3) return;
        const nx = cx - p.x,
          nz = cz - p.z,
          d = Math.hypot(nx, nz),
          e = d - p.r;
        if (e < best && d > 1e-4) {
          best = e;
          hit = [nx / d, nz / d, e];
          car = -1;
        }
      });
      // turgan mashinaga qattiq urildi: u ham joyidan qo'zg'aladi (src/avariya.js)
      if (car >= 0 && -(this.vx * hit[0] + this.vz * hit[1]) > 1.5 && this.wake?.(car)) continue;
      if (hit) this.push(hit[0], hit[1], R - hit[2], s * o - hit[0] * hit[2], c * o - hit[1] * hit[2]);
    }
    const [x0, z0, x1, z1] = this.map.d.bounds;
    if (this.x < x0) this.edge(1, 0, x0 - this.x);
    if (this.x > x1) this.edge(-1, 0, this.x - x1);
    if (this.z < z0) this.edge(0, 1, z0 - this.z);
    if (this.z > z1) this.edge(0, -1, this.z - z1);
  }
  edge(nx, nz, d) {
    this.push(nx, nz, d, 0, 0);
    this.atEdge = 2;
  }
  push(nx, nz, d, rx, rz) {
    const { M, I } = this.p;
    this.x += nx * d;
    this.z += nz * d;
    // aylanish: h oshsa (sin,cos) chapga buriladi, nuqta tezligi = v + r*(rz, -rx)
    const vx = this.vx + this.r * rz,
      vz = this.vz - this.r * rx,
      vn = vx * nx + vz * nz;
    if (vn >= 0) return;
    const k = rz * nx - rx * nz,
      j = (-(1 + (vn < -3 ? 0.18 : 0)) * vn) / (1 / M + (k * k) / I),
      tx = -nz,
      tz = nx,
      vt = vx * tx + vz * tz,
      kt = rz * tx - rx * tz,
      jt = clamp(-vt / (1 / M + (kt * kt) / I), -0.28 * j, 0.28 * j);
    this.vx += (nx * j + tx * jt) / M;
    this.vz += (nz * j + tz * jt) / M;
    this.r = clamp(this.r + (k * j + kt * jt) / I, -5, 5);
    this.onHit(-vn);
  }
}
