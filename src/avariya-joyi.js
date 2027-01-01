// Avariya joyidagi buyumlar: haydovchi qo'ygan uchburchak, evakuatorchi qo'ygan konus va to'siq, uzilib tushgan
// qismlar. Mashina tegsa uchib ketadi. Ko'rinishi: src/avariya-joyi-view.js
import { CRASH } from './avariya.js';
import { clamp } from './erkin.js';
import { clear } from './map.js';

export const PROP = {
  max: 40, // bir vaqtdagi buyumlar
  bits: 14, // shundan uzilgan qismlar
  see: 130, // bundan uzoqda qo'yilmaydi, m
  part: 6.5, // zarbasi shundan kuchli bo'lsa bamper va oyna tushadi, m/s
  hood: 11, // kapot ham
  stay: 60, // uzilgan qism kamida shuncha soniya yotadi
  fade: 0.35, // paydo bo'lish va yig'ib olinish vaqti
};
// buyumning yarim eni: mashina tegdimi
const SIZE = { konus: 0.18, uchburchak: 0.24, tosiq: 0.8 };
// urilgan mashina orqasidagi joyi: [turi, orqaga m, yo'l o'rtasiga m]
const SIGN = [['uchburchak', 1.7, 0]],
  WORK = [
    ['tosiq', 3.1, 0],
    ['konus', 1.2, 1.25],
    ['konus', 4.4, 0.9],
    ['konus', 5.6, 0],
  ];

export class Props {
  constructor(map, rng = Math.random) {
    Object.assign(this, { map, rng, all: [] });
  }
  put(o) {
    if (this.all.length >= PROP.max) return null;
    const p = {
      t: 0,
      up: 0,
      pitch: 0,
      w: 0,
      vx: 0,
      vz: 0,
      vy: 0,
      safe: 0,
      down: false,
      gone: false,
      owner: null,
      ...o,
    };
    this.all.push(p);
    return p;
  }
  // mashinaning orqasi: qatnov kelayotgan tomon. Qaytaradi: [orqaga x, z, yo'l o'rtasiga x, z]
  behind(c) {
    const n = this.map.nearestRoad(c.x, c.z, 14, 4, c.y || 0);
    if (!n) return null;
    // o'ng qo'l harakati: yo'lning o'ng yarmida bo'lsa yo'nalish bo'yicha yuradi
    const right = (c.x - n.x) * -n.uz + (c.z - n.z) * n.ux,
      e = n.q.r.o || right >= 0 ? 1 : -1,
      side = n.q.r.o && right < 0 ? -1 : 1;
    return [-n.ux * e, -n.uz * e, n.uz * e * side, -n.ux * e * side];
  }
  // urilgan mashina orqasiga belgilar qo'yiladi
  sign(c, list, cars) {
    const q = this.behind(c);
    if (!q) return;
    const [bx, bz, sx, sz] = q,
      // mashina yo'lga ko'ndalang turgan bo'lishi mumkin
      half =
        Math.abs(bx * Math.sin(c.h) + bz * Math.cos(c.h)) * (c.spec.L / 2) +
        Math.abs(bx * Math.cos(c.h) - bz * Math.sin(c.h)) * (c.spec.W / 2),
      m = (c.spec.front - c.spec.rear) / 2,
      X = c.x + Math.sin(c.h) * m,
      Z = c.z + Math.cos(c.h) * m;
    for (const [kind, b, s] of list) {
      const x = X + bx * (half + b) + sx * s,
        z = Z + bz * (half + b) + sz * s,
        y = c.y || 0;
      if (!clear(this.map, x, z, y, SIZE[kind])) continue;
      if (cars.some((o) => !o.hook && this.touch(o, x, z, y, SIZE[kind] + 0.15))) continue;
      this.put({ kind, x, z, y: this.map.height(x, z, y), h: Math.atan2(bx, bz), owner: c });
    }
  }
  touch(c, x, z, y, r) {
    if (Math.abs((c.y || 0) - y) > 1.5) return false;
    const s = Math.sin(c.h),
      k = Math.cos(c.h),
      dx = x - c.x,
      dz = z - c.z,
      f = dx * s + dz * k,
      l = dx * k - dz * s,
      a = f - clamp(f, -c.spec.rear, c.spec.front),
      b = l - clamp(l, -c.spec.W / 2, c.spec.W / 2);
    return a * a + b * b < r * r;
  }
  // to'qnashuvda uziladigan qismlar. hit: zarba m/s, paint: mashina rangi
  drop(x, y, z, hit, paint) {
    if (hit < PROP.part) return;
    const r = this.rng;
    for (const kind of ['siniq_bamper', 'siniq_oyna', ...(hit > PROP.hood ? ['siniq_kapot'] : [])]) {
      const old = this.all.filter((p) => p.bit && !p.gone);
      if (old.length >= PROP.bits) old[0].gone = true;
      const a = r() * 6.283,
        v = kind === 'siniq_oyna' ? 1.2 : 2 + r() * Math.min(3, hit * 0.25);
      this.put({
        kind,
        bit: true,
        paint: kind === 'siniq_oyna' ? 0xffffff : paint,
        x: x + Math.sin(a) * 0.8,
        z: z + Math.cos(a) * 0.8,
        y: y + 0.35,
        h: r() * 6.283,
        vx: Math.sin(a) * v,
        vz: Math.cos(a) * v,
        vy: kind === 'siniq_oyna' ? 0 : 1.6 + r(),
        w: (r() - 0.5) * 5,
      });
    }
  }
  // side: mashinaning qaysi yoniga chetlaydi, 1 yoki -1
  kick(p, vx, vz, side) {
    const v = Math.hypot(vx, vz),
      r = this.rng,
      k = p.kind === 'tosiq' ? 0.7 : 1,
      out = v * (0.25 + r() * 0.35);
    Object.assign(p, {
      vx: vx * k + (vz / v) * side * out,
      vz: vz * k - (vx / v) * side * out,
      safe: 1.5, // bitta mashina qayta-qayta tepib ketavermasin
      vy: Math.min(4, v * 0.35) * k,
      w: (r() - 0.5) * Math.min(12, v * 1.5),
    });
    if (v > 1.2) p.down = true;
  }
  // env: { x, z, v: o'yinchi mashinasi, sees }. jobs: yordam chaqiruvlari
  step(dt, cars, jobs, env) {
    for (const c of cars) {
      if (!c.loose) c.signed = false;
      if (!c.loose || c.parked || !(c.rest > 2.5) || !(c.dmg >= CRASH.wreck)) continue;
      if (c.signed || Math.hypot(c.x - env.x, c.z - env.z) > PROP.see) continue;
      c.signed = true;
      this.sign(c, SIGN, cars);
    }
    for (const q of jobs) {
      // tez yordam hali yo'lda bo'lsa kutiladi: konuslarni urib o'tmasin
      if (q.kind !== 'evak' || q.st !== 'work' || q.me || !q.c || q.cones) continue;
      if (jobs.some((o) => o.kind === 'tez' && o.c === q.c && o.st !== 'work')) continue;
      q.cones = true;
      this.sign(q.c, WORK, cars);
    }
    for (const p of this.all) {
      p.t += dt;
      const c = p.owner,
        far = Math.hypot(p.x - env.x, p.z - env.z);
      // mashina olib ketildi yoki o'zi yo'lga qaytdi: belgilar yig'ib olinadi
      if (c && (!cars.includes(c) || (c.hook ? !c.tow : !c.loose))) p.gone = true;
      if (p.bit && p.t > PROP.stay && (far > 45 || p.t > PROP.stay * 3) && !env.sees?.(p.x, p.z, 1))
        p.gone = true;
      if (far > 260) p.gone = true;
      p.up = clamp(p.up + (p.gone ? -dt : dt) / PROP.fade, 0, 1);
      p.safe -= dt;
      if (!p.bit && far < 160 && !(p.safe > 0)) {
        for (const o of env.v ? [...cars, env.v] : cars) {
          const free = o === env.v || o.loose, // sirg'alayotgani va o'yinchiniki
            vx = free ? o.vx || 0 : Math.sin(o.h) * o.v,
            vz = free ? o.vz || 0 : Math.cos(o.h) * o.v;
          if (vx * vx + vz * vz < 0.1 || o.hook || !this.touch(o, p.x, p.z, p.y, SIZE[p.kind])) continue;
          this.kick(p, vx, vz, (p.x - o.x) * vz - (p.z - o.z) * vx < 0 ? -1 : 1);
          break;
        }
      }
      if (!p.vx && !p.vz && !p.vy && (!p.down || p.pitch >= Math.PI / 2)) continue;
      const g = this.map.height(p.x, p.z, p.y);
      p.vy -= 9.8 * dt;
      p.y += p.vy * dt;
      if (p.y <= g) {
        p.y = g;
        p.vy = p.vy < -1.6 ? p.vy * -0.3 : 0;
        const k = Math.exp(-dt * 3.2);
        p.vx *= k;
        p.vz *= k;
        p.w *= k;
        if (Math.hypot(p.vx, p.vz) < 0.08) p.vx = p.vz = p.w = 0;
      }
      const nx = p.x + p.vx * dt,
        nz = p.z + p.vz * dt;
      if (clear(this.map, nx, nz, g, 0.2)) {
        p.x = nx;
        p.z = nz;
      } else p.vx = p.vz = 0;
      p.h += p.w * dt;
      if (p.down) p.pitch = Math.min(Math.PI / 2, p.pitch + dt * 6);
    }
    this.all = this.all.filter((p) => !(p.gone && p.up <= 0));
  }
}
