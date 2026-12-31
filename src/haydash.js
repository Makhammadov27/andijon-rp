// Haydovchi paneli mantiqi: burilish chiroqlari, faralar va tezlik cheklovi. Ko'rinishi: src/haydash-view.js
import { LAW } from './game/config.js';

const TAU = Math.PI * 2,
  wrap = (a) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI,
  BLINK = 0.72; // bir yonib-o'chish, soniya

export class Lamps {
  turn = 0; // 1 chap, -1 o'ng (rul bilan bir xil ishora)
  hazard = false;
  dip = null; // yaqin chiroq: null bo'lsa kechasi o'zi yonadi
  high = false;
  t = 0;
  done = 0; // yoqilgandan beri shu tomonga burilgan burchak
  h = null;
  signal(side) {
    this.turn = this.turn === side ? 0 : side;
    this.t = this.done = 0;
  }
  warn() {
    this.hazard = !this.hazard;
    this.t = 0;
  }
  low(night) {
    return this.dip ?? night;
  }
  toggleLow(night) {
    this.dip = !this.low(night);
    if (!this.dip) this.high = false;
  }
  toggleHigh() {
    this.high = !this.high;
    if (this.high) this.dip = true;
  }
  // vaqt almashdi yoki mashinadan tushildi
  auto() {
    this.dip = null;
    this.high = false;
  }
  off() {
    this.turn = 0;
    this.h = null;
  }
  get active() {
    return this.hazard || this.turn !== 0;
  }
  get lit() {
    return this.active && this.t % BLINK < BLINK * 0.55;
  }
  get left() {
    return this.lit && (this.hazard || this.turn > 0);
  }
  get right() {
    return this.lit && (this.hazard || this.turn < 0);
  }
  // qaytaradi: 'on' yoki 'off' rele chiqillagan paytda
  step(dt, v) {
    const was = this.lit;
    if (this.active) this.t += dt;
    if (this.turn && this.h !== null) {
      this.done += wrap(v.h - this.h) * this.turn;
      // burilib bo'lib, rul to'g'rilansa o'zi o'chadi
      if (this.done > 0.7 && Math.abs(v.steer) < 0.05) this.turn = 0;
    }
    this.h = v.h;
    return this.lit === was ? '' : this.lit ? 'on' : 'off';
  }
}

// Ko'cha turiga qarab ruxsat etilgan tezlik: katta ko'cha, mahalla ko'chasi, hovli
const BASE = [LAW.speed, LAW.speed, LAW.speed, 50, 30, 30],
  SIGN = 50, // 50 belgisi (rp.signs, turi 2)
  ZONE = 250; // belgi shuncha metrgacha yoki ko'cha almashguncha amal qiladi
export class Limits {
  constructor(map, signs) {
    this.map = map;
    this.S = [];
    for (let i = 0; i < signs.length; i += 4)
      if (signs[i + 3] === 2)
        this.S.push({ x: signs[i], z: signs[i + 1], s: Math.sin(signs[i + 2]), c: Math.cos(signs[i + 2]) });
    this.kmh = LAW.speed;
    this.left = 0;
    this.name = -1;
  }
  base(x, z, y = 0) {
    const q = this.map.nearestRoad(x, z, 14, 4, y > 2 ? y : null);
    return q ? [BASE[q.q.r.c] ?? LAW.speed, q.q.r.n] : null;
  }
  step(dt, v) {
    const s = Math.sin(v.h),
      c = Math.cos(v.h),
      q = this.base(v.x, v.z, v.y);
    this.left -= Math.abs(v.fwd) * dt;
    if (q && q[1] !== this.name) {
      this.name = q[1];
      this.left = 0;
    }
    if (v.y < 2 && v.fwd > 1)
      for (const e of this.S) {
        const dx = e.x - v.x,
          dz = e.z - v.z;
        // belgi haydovchiga qarab turibdi va yonidan o'tilyapti
        if (
          Math.abs(dx) < 12 &&
          Math.abs(dz) < 12 &&
          Math.abs(dx * s + dz * c) < 5 &&
          e.s * s + e.c * c < -0.7
        )
          this.left = ZONE;
      }
    const b = q ? q[0] : this.kmh;
    this.kmh = this.left > 0 ? Math.min(SIGN, b) : b;
    return this.kmh;
  }
}
