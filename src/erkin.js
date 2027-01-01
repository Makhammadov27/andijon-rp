// Izidan chiqqan mashinani haydash: patrul quvayotganda va avariyadan keyin yo'lga qaytishda
import { clear } from './map.js';
import { pushOut } from './rp.js';

export const wrap = (a) => ((((a + Math.PI) % 6.28319) + 6.28319) % 6.28319) - Math.PI,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Driver {
  constructor(traffic) {
    this.T = traffic;
    this.map = traffic.map;
  }
  // oqimdan chiqib, erkin yuradi
  join(c) {
    for (const q of c.zones) this.T.free(c, q);
    Object.assign(c, { free: true, siren: true, path: null, pt: 0, back: 0, still: 0, jam: 0, vf: c.v });
  }
  drop(c) {
    c.free = false;
    c.dead = true;
    this.T.remove(this.T.cars.indexOf(c)); // band qilgan chorrahasi ham bo'shaydi
  }
  // quvish yoki avariyadan keyin oqimga qaytadi
  calm(dt, env) {
    for (const c of [...this.T.cars]) {
      if (!c.free || c.siren || c.loose || c.hook) continue;
      c.leave = (c.leave || 0) + dt;
      if (c.leave < 3) {
        c.v = Math.max(0, c.v - 4 * dt);
        this.move(c, dt, 0);
        continue;
      }
      const [r, k] = this.lane(c) || [];
      if (r && this.T.rejoin(c, r, k)) {
        c.exit = null;
        continue;
      }
      if (c.leave > 12 && !env.sees(c.x, c.z, 4)) {
        this.drop(c);
        continue;
      }
      // qaysi yo'lga chiqishini bir marta tanlaydi: chorraha ichida aylanib yurmasin
      if (!c.exit || (c.exitT -= dt) < 0 || Math.hypot(c.exit[0] - c.x, c.exit[1] - c.z) < 2.5) {
        c.exit = this.exit(c) || (r && [r.X[Math.min(r.n - 1, k + 9)], r.Z[Math.min(r.n - 1, k + 9)]]);
        c.exitT = 9;
      }
      if (!c.exit || this.shut(c)) continue;
      const busy = this.busy(c);
      c.yield = busy ? (c.yield || 0) + dt : 0;
      if (busy && c.yield < 7) {
        c.v = Math.max(0, c.v - 7 * dt);
        this.move(c, dt, 0);
      } else this.go(c, dt, ...c.exit, busy ? 2.5 : 4.5);
    }
  }
  // oldida mashina bormi yoki yonidan kelyaptimi
  busy(c) {
    const s = Math.sin(c.h),
      k = Math.cos(c.h);
    return this.T.cars.some((o) => {
      if (o === c || o.hook === c || Math.abs(o.y - c.y) > 2) return false;
      // bir soniyadan keyingi joyi ham hisobga olinadi
      for (const t of [0, 1]) {
        const dx = o.x + Math.sin(o.h) * o.v * t - c.x,
          dz = o.z + Math.cos(o.h) * o.v * t - c.z,
          f = dx * s + dz * k;
        if (
          f > 0.5 &&
          f < c.spec.front + o.spec.L / 2 + 2.5 &&
          Math.abs(dx * k - dz * s) < (c.spec.W + o.spec.W) / 2 + 0.7
        )
          return true;
      }
      return false;
    });
  }
  // chorrahadan tashqarida, oldinda va yo'nalishi mos yo'l nuqtasi
  exit(c) {
    const { S } = this.T,
      s = Math.sin(c.h),
      q = Math.cos(c.h);
    let best = null,
      bd = 60;
    S.G.near(c.x, c.z, 0, 30, (r, k, d) => {
      if (!r.on || k < 4 || k > r.n - 16 || Math.abs(r.Y[k] - c.y) > 2) return;
      const dx = r.X[k] - c.x,
        dz = r.Z[k] - c.z,
        turn = Math.abs(wrap(Math.atan2(r.X[k + 2] - r.X[k], r.Z[k + 2] - r.Z[k]) - c.h));
      if (dx * s + dz * q < 5 || turn > 1.8) return;
      const e = d + turn * 6 + Math.abs(dx * q - dz * s) * 0.6;
      if (e >= bd) return;
      if (S.zoneAt(r.X[k], r.Z[k], r.Y[k]) >= 0 || S.zoneAt(r.X[k + 7], r.Z[k + 7], r.Y[k + 7]) >= 0) return;
      bd = e;
      best = [r.X[k], r.Z[k]];
    });
    return best;
  }
  lane(c) {
    let best = null,
      bd = 30;
    this.T.S.G.near(c.x, c.z, 0, 30, (r, k, d) => {
      if (!r.on || k < 3 || k > r.n - 14 || Math.abs(r.Y[k] - c.y) > 2) return;
      const e = d + Math.abs(wrap(Math.atan2(r.X[k + 2] - r.X[k], r.Z[k + 2] - r.Z[k]) - c.h)) * 5;
      if (e < bd) {
        bd = e;
        best = [r, k];
      }
    });
    return best;
  }
  // oldindagi burilishga sig'adigan tezlik
  bend(c, max) {
    let v = max,
      [x, z] = this.ahead(c, 0),
      h = null;
    for (let l = 8; l <= 64; l += 8) {
      const [X, Z] = this.ahead(c, l);
      if (Math.hypot(X - x, Z - z) < 2) break;
      const q = Math.atan2(X - x, Z - z);
      if (h !== null) {
        const k = Math.abs(wrap(q - h)) / 8;
        v = Math.min(v, Math.sqrt(Math.max(25, 6 / (k + 1e-3)) + 2 * 6 * Math.max(0, l - 16)));
      }
      [x, z, h] = [X, Z, q];
    }
    return v;
  }
  // yo'l bo'ylab L metr oldindagi nuqta
  ahead(c, L) {
    const P = c.path;
    let bd = 1e9,
      at = 2,
      ft = 0;
    for (let i = 2; i < Math.min(P.length, 60); i += 2) {
      const dx = P[i] - P[i - 2],
        dz = P[i + 1] - P[i - 1],
        t = clamp(((c.x - P[i - 2]) * dx + (c.z - P[i - 1]) * dz) / (dx * dx + dz * dz || 1), 0, 1),
        d = Math.hypot(c.x - P[i - 2] - dx * t, c.z - P[i - 1] - dz * t);
      if (d < bd - 0.01) {
        bd = d;
        at = i;
        ft = t;
      }
    }
    for (let i = at; i < P.length; i += 2) {
      const dx = P[i] - P[i - 2],
        dz = P[i + 1] - P[i - 1],
        l = Math.hypot(dx, dz),
        left = l * (1 - ft);
      if (left >= L || i === P.length - 2) {
        const t = Math.min(1, ft + L / (l || 1));
        return [P[i - 2] + dx * t, P[i - 1] + dz * t];
      }
      L -= left;
      ft = 0;
    }
    return [P.at(-2), P.at(-1)];
  }
  // oldidagi temiryo'l kesishmasi yopiqmi
  shut(c) {
    return this.T.S.X?.some((q) => {
      const dx = q.x - c.x,
        dz = q.z - c.z,
        d = Math.hypot(dx, dz);
      return q.shut && d > 5 && d < 16 && dx * Math.sin(c.h) + dz * Math.cos(c.h) > 0;
    });
  }
  go(c, dt, tx, tz, top) {
    if (c.back > 0) {
      // tiqilib qolsa orqaga chiqadi
      c.back -= dt;
      c.v += (-3.5 - c.v) * Math.min(1, dt * 4);
      this.move(c, dt, c.away);
      return;
    }
    // oldidagi mashinani aylanib o'tadi
    const s = Math.sin(c.h),
      k = Math.cos(c.h),
      want = top;
    let side = 0;
    for (const o of this.T.cars) {
      if (o === c || o.hook === c || Math.abs(o.y - c.y) > 2) continue;
      const dx = o.x - c.x,
        dz = o.z - c.z,
        f = dx * s + dz * k,
        r = -dx * k + dz * s; // o'ngga musbat
      if (f < 1 || f > 7 + c.v * 0.9 || Math.abs(r) > 2.3) continue;
      const L = r > 0 ? [-1, 1] : [1, -1];
      side =
        L.find((q) =>
          clear(this.map, c.x + s * f - k * (r + q * 2.7), c.z + k * f + s * (r + q * 2.7), c.y, 1),
        ) || 0;
      if (side) side = r + side * 2.7;
      if (!side || f < 5.5) top = Math.min(top, o.v + Math.max(0, f - 5) * 1.2);
      break;
    }
    let a = wrap(Math.atan2(tx - c.x, tz - c.z) - c.h);
    if (side) a = -Math.atan2(side, 7 + c.v * 0.3);
    top = Math.min(top, 3.5 + 24 * Math.max(0, 1 - Math.abs(a) / 0.9));
    c.v += clamp(top - c.v, -8 * dt, 5 * dt);
    c.brake = top < c.v - 0.5;
    c.turn = clamp(a * 2.6, -1, 1);
    this.move(c, dt, c.turn);
    // oldida turgan mashina ham to'siq: u patrulni, patrul uni kutib qolmasin
    c.still = want > 2 && c.real < 0.5 ? c.still + (top > 2 ? dt : dt / 2) : 0;
    c.jam = Math.max(0, c.jam - dt * 0.1);
    if (c.still > 1.2) {
      // yana o'sha joyga tiqilsa uzoqroq chiqadi va rulni boshqa tomonga ham buradi
      c.jam++;
      c.back = 0.9 + Math.min(4, c.jam) * 0.5;
      c.away = (c.jam % 3 > 1.5 ? 1 : -1) * (Math.sign(c.turn) || 1) * 0.8;
      c.still = 0;
      c.path = null;
    }
  }
  move(c, dt, turn) {
    const x = c.x,
      z = c.z;
    c.h += clamp((c.v / 4.2) * turn, -1.5, 1.5) * dt;
    c.steer = turn * 0.45;
    const n = Math.ceil((Math.abs(c.v) * dt) / 0.4) || 1;
    for (let i = 0; i < n; i++) {
      c.x += (Math.sin(c.h) * c.v * dt) / n;
      c.z += (Math.cos(c.h) * c.v * dt) / n;
      // old va orqa doira devordan itariladi
      for (const o of [1.35, -1.35]) {
        const q = { x: c.x + Math.sin(c.h) * o, z: c.z + Math.cos(c.h) * o, y: c.y },
          qx = q.x,
          qz = q.z;
        if (!pushOut(this.map, q, 0.9, 1.3)) continue;
        c.x += q.x - qx;
        c.z += q.z - qz;
        c.h += (((q.x - qx) * Math.cos(c.h) - (q.z - qz) * Math.sin(c.h)) / o) * 0.5;
      }
    }
    c.y = this.map.height(c.x, c.z, c.y);
    const f = this.map.height(c.x + Math.sin(c.h) * 1.3, c.z + Math.cos(c.h) * 1.3, c.y),
      b = this.map.height(c.x - Math.sin(c.h) * 1.3, c.z - Math.cos(c.h) * 1.3, c.y);
    c.pitch = -Math.atan2(f - b, 2.6);
    c.real = Math.hypot(c.x - x, c.z - z) / Math.max(dt, 1e-4);
    if (c.real < Math.abs(c.v) * 0.5) c.v *= 0.8;
    c.spin += (c.v * dt) / c.spec.R;
    c.gap = undefined;
  }
}
