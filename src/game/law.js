// Yo'l qoidalari: qizil chiroqdan o'tish va chorrahadagi radar
import { LAW } from './config.js';

export class Law {
  constructor(map, rp, signals) {
    this.map = map;
    this.junctions = rp.junctions;
    this.bad = { lane: 0, oneway: 0, path: 0 };
    this.tick = 0;
    this.wrong = false; // hozir qarama-qarshi yo'lakdami
    this.signals = signals;
    this.S = [];
    for (let i = 0; i < rp.signals.length; i += 4) {
      const [x, z, h, j] = rp.signals.slice(i, i + 4),
        fx = Math.sin(h),
        fz = Math.cos(h),
        // ustun yo'lning o'ng chetida, yo'l chap tomonida
        q = map.nearestRoad(x + fx * 3 - fz * 3, z + fz * 3 + fx * 3, 20, 2),
        w = q?.q.r.w || 8;
      this.S.push({ x, z, fx, fz, j, w: q?.q.r.o ? w + 2 : w / 2 + 1.8, a: null });
    }
    this.wait = { red: 0, radar: 0, lane: 0, oneway: 0, path: 0 };
  }
  // oldinda, haydovchi yo'nalishida chorraha bormi
  near(v, R) {
    const s = Math.sin(v.h),
      c = Math.cos(v.h);
    return this.junctions.some(([x, z]) => {
      const f = (x - v.x) * s + (z - v.z) * c,
        r = Math.abs((x - v.x) * c - (z - v.z) * s);
      return f > 20 && f < R && r < 25;
    });
  }
  // radar qo'yilgan chorrahada ruxsat etilgan tezlik: 50 belgisi yoki kichik ko'cha bo'lsa 50
  max(v) {
    return Math.max(50, v.limit ?? LAW.speed);
  }
  reset() {
    for (const s of this.S) s.a = null;
    this.bad.lane = this.bad.oneway = this.bad.path = 0;
    this.wrong = false;
  }
  // Yo'lakda to'g'ri ketyaptimi. Quvib o'tish uchun bir necha soniya beriladi
  lane(dt, v) {
    const B = this.bad,
      s = Math.sin(v.h),
      c = Math.cos(v.h),
      q = v.y < 2 && this.map.nearestRoad(v.x, v.z, 14, 3),
      cross = this.junctions.some(([x, z]) => Math.hypot(v.x - x, v.z - z) < 24);
    let k = null;
    if (q && v.fwd > 4) {
      const a = q.ux * s + q.uz * c,
        r = -(v.x - q.x) * c + (v.z - q.z) * s; // yo'l o'qidan o'ngga
      if (q.q.r.o && a < -0.8 && q.d < 0.5) k = 'oneway';
      else if (!q.q.r.o && Math.abs(a) > 0.9 && q.q.r.w > 6.5 && r < -1.3 && q.d < 0.5) k = 'lane';
      else if (q.d > 1.9 && q.d < 6 && Math.abs(a) > 0.85 && v.fwd > 8) k = 'path';
    }
    this.wrong = k === 'lane' || k === 'oneway';
    if (cross) k = null;
    for (const n in B) B[n] = n === k ? B[n] + dt : Math.max(0, B[n] - dt * 2);
    const T = { lane: 4, oneway: 2.5, path: 1.8 };
    if (!k || B[k] < T[k] || this.wait[k]) return null;
    B[k] = 0;
    this.wait[k] = 20;
    return { t: k, n: LAW[k] };
  }
  // patrul yonida tezlikni oshirish. see: patrul ko'rib turibdimi
  speeding(v, see) {
    const kmh = Math.abs(v.fwd) * 3.6,
      max = v.limit ?? LAW.speed;
    if (this.wait.radar || kmh < max + LAW.over || !see()) return null;
    this.wait.radar = 25;
    return { t: 'patrol', n: LAW.radar, kmh: Math.round(kmh), max };
  }
  // t: svetofor vaqti. v: { x, z, h, fwd, y }. Qaytaradi: jarima yoki null
  step(dt, t, v) {
    for (const k in this.wait) this.wait[k] = Math.max(0, this.wait[k] - dt);
    let fine = null;
    const vx = Math.sin(v.h),
      vz = Math.cos(v.h);
    for (const s of this.S) {
      const dx = v.x - s.x,
        dz = v.z - s.z;
      if (Math.abs(dx) > 40 || Math.abs(dz) > 40) {
        s.a = null;
        continue;
      }
      const a = dx * s.fx + dz * s.fz, // chiziqqacha masofa, musbat: hali o'tmagan
        l = -dx * s.fz + dz * s.fx, // chapga
        was = s.a;
      s.a = a;
      if (was === null || was <= 0 || a > 0 || was - a > 6) continue;
      if (v.y > 2 || v.fwd < 2 || vx * s.fx + vz * s.fz > -0.82 || l < 0 || l > s.w) continue;
      if (this.signals.phase(s.j, t) === 0 && !this.wait.red) {
        this.wait.red = 8;
        fine = { t: 'red', n: LAW.red };
      }
    }
    const kmh = Math.abs(v.fwd) * 3.6,
      max = this.max(v);
    if (!fine && !this.wait.radar && kmh > max && v.y < 2)
      for (const [x, z] of this.junctions)
        if (Math.hypot(v.x - x, v.z - z) < 38) {
          this.wait.radar = 25;
          fine = { t: 'radar', n: LAW.radar, kmh: Math.round(kmh), max };
          break;
        }
    if ((this.tick += dt) > 0.15) {
      const f = this.lane(this.tick, v);
      this.tick = 0;
      fine ||= f;
    }
    return fine;
  }
}
