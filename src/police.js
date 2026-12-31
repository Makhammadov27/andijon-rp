// Patrul: oddiy paytda oqimda yuradi, jarima ko'paysa o'yinchini quvib to'xtatadi va undiradi.
import * as THREE from 'three';
import { pushOut } from './rp.js';
import { clear } from './traffic.js';
import { LAW } from './game/config.js';

const wrap = (a) => ((((a + Math.PI) % 6.28319) + 6.28319) % 6.28319) - Math.PI,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const PATROL = {
  max: 27, // eng katta tezlik, m/s
  sight: 125, // shu masofagacha ko'radi
  spot: 75, // tinch yurganda payqash masofasi
  call: 40, // shuncha soniyada payqamasa, patrulga xabar beriladi
  lose: 60, // shuncha soniya ko'rinmasa quvish tugaydi
  near: 10,
  hold: 2, // to'xtab turish kerak bo'lgan vaqt
  rest: 60, // quvish tugagandan keyingi tanaffus
  join: 320, // shu masofadagi patrul quvishga qo'shiladi
  loop: 500, // yo'li bundan uzun bo'lsa boshqasi yuboriladi
  radio: 25, // ko'zdan yo'qolgach shuncha soniya izi ma'lum: patrul boradi, uzoqdagisi ham chaqiriladi
};

export class Police {
  // on: { start, caught, lost }
  constructor(traffic, nav, on = {}) {
    Object.assign(this, { T: traffic, nav, map: traffic.map, on, chase: null, rest: 0, wait: 0 });
  }
  get cars() {
    return this.T.cars.filter((c) => c.police);
  }
  // orada bino yo'qmi
  sees(c, p, R) {
    const d = Math.hypot(p.x - c.x, p.z - c.z);
    if (d > R) return false;
    if (c.y > 4 && p.y > 4) return true; // ikkalasi ko'prik ustida: pastdagi binolar to'smaydi
    for (let i = 5; i < d - 3; i += 5)
      if (this.map.inside(c.x + ((p.x - c.x) * i) / d, c.z + ((p.z - c.z) * i) / d)) return false;
    return true;
  }
  // p: o'yinchi { x, z, speed, walk, hidden }, fines: jarima
  step(dt, p, fines, env) {
    this.rest = Math.max(0, this.rest - dt);
    if (!this.chase) {
      if (fines < LAW.block || this.rest || p.hidden) {
        this.wait = 0;
        return;
      }
      this.wait += dt;
      let c = this.cars.find((c) => c.y < 2 && this.sees(c, p, PATROL.spot));
      if (!c && this.wait > PATROL.call) {
        // xabar tushdi: yo'li eng yaqin patrul boradi
        this.wait -= 1;
        c = this.cars
          .map((c) => [this.way(c, p), c])
          .sort((a, b) => a[0] - b[0])
          .find(([l]) => l < PATROL.loop)?.[1];
        if (!c) this.radio(p, env);
      }
      if (!c) return;
      this.chase = { t: 0, lost: 0, hold: 0, radio: 3, x: p.x, z: p.z, y: p.y || 0 };
      this.join(c);
      this.on.start?.(c);
      return;
    }
    const C = this.chase;
    C.t += dt;
    if ((C.radio -= dt) < 0) {
      C.radio = 1;
      if (C.lost < PATROL.radio && !p.hidden) this.radio(p, env);
    }
    const L = this.cars
      .filter((c) => c.free)
      .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
    let seen = false,
      stop = false;
    for (const c of L) {
      if (p.hidden) continue;
      if (this.sees(c, p, PATROL.sight)) seen = true;
      if (Math.hypot(c.x - p.x, c.z - p.z) < PATROL.near && Math.abs(c.y - (p.y || 0)) < 2.5) stop = true;
    }
    if (seen) {
      C.lost = 0;
      C.x = p.x;
      C.z = p.z;
      C.y = p.y || 0;
    } else C.lost += dt;
    C.hold = stop && p.speed < (p.walk ? 3 : 1.2) ? C.hold + dt : Math.max(0, C.hold - dt * 2);
    if (C.hold > PATROL.hold) return this.end('caught');
    if (fines <= 0) return this.end('paid');
    if (C.lost > PATROL.lose) return this.end('lost');
    // burilib ko'zdan yo'qolgan zahoti qayerga ketgani hali ma'lum
    const hot = seen || (C.lost < PATROL.radio && !p.hidden),
      q = hot ? p : { x: C.x, z: C.z, y: C.y, speed: 0, vx: 0, vz: 0 };
    if (hot) Object.assign(C, { x: p.x, z: p.z, y: p.y || 0 });
    L.forEach((c, i) => this.drive(c, dt, q, hot, i));
  }
  // o'yinchigacha yo'l uzunligi
  way(c, p) {
    return this.nav.route(c.x, c.z, p.x, p.z, { h: c.h, y: c.y, by: p.y })?.len ?? 1e9;
  }
  // Yo'li yaqin patrul quvishga qo'shiladi. Uzoq aylanib kelishi kerak bo'lgani esa ko'zdan uzoqda
  // oqimdan olinadi: o'rniga boshqa joydan yangisi chiqadi.
  radio(p, env) {
    for (const c of this.cars) {
      const d = Math.hypot(c.x - p.x, c.z - p.z);
      if (c.free && d < 70) continue;
      const len = this.way(c, p);
      if (len < PATROL.loop && d < PATROL.join) {
        if (this.chase && !c.free && (c.y < 2 || Math.abs(c.y - p.y) < 2.5)) this.join(c);
      } else if (d > 90 && env && !env.sees(c.x, c.z, 4)) this.drop(c);
    }
  }
  join(c) {
    for (const q of c.zones) this.T.free(c, q);
    Object.assign(c, { free: true, siren: true, path: null, pt: 0, back: 0, still: 0, jam: 0, vf: c.v });
  }
  drop(c) {
    c.free = false;
    c.dead = true;
    this.T.remove(this.T.cars.indexOf(c)); // band qilgan chorrahasi ham bo'shaydi
  }
  end(how) {
    this.chase = null;
    this.wait = 0;
    this.rest = how === 'lost' ? 25 : PATROL.rest;
    for (const c of this.cars) if (c.free) Object.assign(c, { siren: false, leave: 0 });
    this.on[how]?.();
  }
  // quvish tugagach oqimga qaytadi
  calm(dt, env) {
    for (const c of this.cars) {
      if (!c.free || c.siren) continue;
      c.leave = (c.leave || 0) + dt;
      if (c.leave < 3) {
        c.v = Math.max(0, c.v - 4 * dt);
        this.move(c, dt, 0);
        continue;
      }
      const [r, k] = this.lane(c) || [];
      if (r && this.T.rejoin(c, r, k)) continue;
      if (c.leave > 12 && !env.sees(c.x, c.z, 4)) {
        this.drop(c);
      } else if (r) this.go(c, dt, r.X[Math.min(r.n - 1, k + 9)], r.Z[Math.min(r.n - 1, k + 9)], 6);
    }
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
  // n: o'yinchiga yaqinligi bo'yicha navbati, keyingisi orqaroqda turadi
  drive(c, dt, p, seen, n = 0) {
    const d = Math.hypot(p.x - c.x, p.z - c.z),
      ps = p.speed || 0;
    let tx = p.x,
      tz = p.z,
      top = PATROL.max;
    const open = d < 32 && Math.abs((p.y || 0) - c.y) < 2.5 && !this.nav.blocked(c.x, c.z, p.x, p.z);
    if (open) {
      c.path = null;
    } else {
      c.pt -= dt;
      if (!c.path || c.pt < 0) {
        c.pt = 1.2;
        c.path = this.nav.route(c.x, c.z, p.x, p.z, { h: c.h, y: c.y, by: p.y })?.p || null;
      }
      if (c.path) {
        [tx, tz] = this.ahead(c, 7 + c.v * 0.55);
        top = Math.min(top, this.bend(c));
      }
      if (!seen && d < 12) top = 0;
    }
    // yetib borganda urmaydi: tormoz yo'li hisobga olinadi
    if (seen) top = Math.min(top, Math.sqrt(2 * 5 * Math.max(0, d - 7 - n * 7)) + ps * 0.95);
    this.go(c, dt, tx, tz, top);
  }
  // oldindagi burilishga sig'adigan tezlik
  bend(c) {
    let v = PATROL.max,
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
      if (o === c || Math.abs(o.y - c.y) > 2) continue;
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

// Patrul belgisi: yon yozuv, ko'k chiziq va miltillovchi chiroq
export class PoliceView {
  constructor(scene, max = 4) {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 64;
    const g = cv.getContext('2d');
    g.fillStyle = '#1746a2';
    g.fillRect(0, 0, 256, 64);
    g.fillStyle = '#2f9e4f';
    g.fillRect(0, 54, 256, 10);
    g.fillStyle = '#fff';
    g.font = '800 44px "Sofia Sans Extra Condensed Variable", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('PATRUL', 128, 28);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshLambertMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -2 }),
      side = new THREE.PlaneGeometry(1.5, 0.3),
      box = new THREE.BoxGeometry(0.42, 0.1, 0.2),
      glow = new THREE.PlaneGeometry(2.6, 2.6);
    this.L = Array.from({ length: max }, () => {
      const o = new THREE.Group();
      o.rotation.order = 'YXZ';
      const lamps = [0x2a55ff, 0xff2222].map((c, i) => {
        const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: c }));
        m.position.x = i ? -0.24 : 0.24;
        const q = new THREE.Sprite(
          new THREE.SpriteMaterial({
            color: c,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          }),
        );
        q.scale.setScalar(1.5);
        q.position.copy(m.position);
        m.userData = { c: new THREE.Color(c), q };
        o.add(m, q);
        return m;
      });
      const S = [1, -1].map((s) => {
        const m = new THREE.Mesh(side, mat);
        m.rotation.y = (s * Math.PI) / 2;
        o.add(m);
        return m;
      });
      o.visible = false;
      scene.add(o);
      return { o, lamps, S };
    });
    glow.dispose();
  }
  setGlow(map) {
    for (const { lamps } of this.L) for (const m of lamps) m.userData.q.material.map = map;
  }
  update(cars, cam, t) {
    let i = 0;
    for (const c of cars) {
      if (!c.police || i >= this.L.length || Math.hypot(c.x - cam.x, c.z - cam.z) > 260) continue;
      const { o, lamps, S } = this.L[i++],
        s = c.spec;
      o.visible = true;
      o.position.set(c.x, c.y, c.z);
      o.rotation.set(c.pitch, c.h, 0);
      lamps.forEach((m, j) => {
        const on = c.siren && Math.floor(t * 7) % 2 === j;
        m.position.y = s.H + 0.05;
        m.position.z = -0.1;
        m.material.color.copy(m.userData.c).multiplyScalar(on ? 1.6 : 0.35);
        m.userData.q.visible = on;
        m.userData.q.position.y = s.H + 0.1;
        m.userData.q.position.z = -0.1;
      });
      S.forEach((m, j) => m.position.set((j ? -1 : 1) * (s.W / 2 + 0.02), 0.66, 0));
    }
    for (; i < this.L.length; i++) this.L[i].o.visible = false;
  }
}

// Sirena: past va yumshoq ikki ohang. Balandligi umumiy ovoz sozlamasiga bo'ysunadi
export class Siren {
  constructor(snd) {
    this.snd = snd;
  }
  update(on, dist, t) {
    const c = this.snd.c,
      vol = on ? 0.09 * clamp(1 - dist / 130, 0, 1) : 0;
    if (!c || (!this.o && !vol)) return;
    if (!this.o) {
      this.o = c.createOscillator();
      this.g = c.createGain();
      this.g.gain.value = 0;
      this.o.type = 'sine';
      this.o.connect(this.g).connect(this.snd.bus.fx.gate);
      this.o.start();
    }
    this.g.gain.setTargetAtTime(vol, c.currentTime, 0.12);
    this.o.frequency.setTargetAtTime(Math.floor(t * 1.6) % 2 ? 560 : 430, c.currentTime, 0.06);
  }
}
