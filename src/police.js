// Patrul: oddiy paytda oqimda yuradi, jarima ko'paysa o'yinchini quvib to'xtatadi va undiradi.
import * as THREE from 'three';
import { clamp } from './erkin.js';
import { Smart } from './aqlli.js';
import { LAW } from './game/config.js';

export const PATROL = {
  max: 27, // eng katta tezlik, m/s
  fast: 42, // o'yinchi tez qochsa, shungacha tezlashadi
  cut: 9, // ortda qolgani shuncha soniyada bir marta yaqinroq ko'chadan chiqadi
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

export class Police extends Smart {
  // on: { start, caught, lost }
  constructor(traffic, nav, on = {}) {
    super(traffic);
    Object.assign(this, { nav, on, chase: null, rest: 0, wait: 0 });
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
    this.env = env;
    this.rest = Math.max(0, this.rest - dt);
    if (env) this.leaving(dt, env);
    if (!this.chase) {
      if (fines < LAW.block || this.rest || p.hidden) {
        this.wait = 0;
        return;
      }
      this.wait += dt;
      let c = this.cars.find(
        (c) =>
          (c.y < 2 || Math.abs(c.y - (p.y || 0)) < 2.5) && !c.aid && !c.quit && this.sees(c, p, PATROL.spot),
      );
      if (!c && this.wait > PATROL.call) {
        // xabar tushdi: yo'li eng yaqin patrul boradi
        this.wait -= 1;
        c = this.cars
          .filter((c) => !c.aid && !c.quit)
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
      .filter((c) => c.free && !c.aid && !c.quit)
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
    if (hot && (C.cut = (C.cut ?? 3) - dt) < 0 && L[0]) this.cut(L[0], p, env);
    L.forEach((c, i) => c.loose || this.drive(c, dt, q, hot, i));
  }
  // Ortda qolgan patrul ko'zdan yashirin turib, o'yinchiga yaqinroq ko'chadan chiqadi
  cut(c, p, env) {
    if (c.loose || Math.hypot(c.x - p.x, c.z - p.z) < 75 || !this.hidden(env, c.x, c.z, 8, c.y)) return;
    for (let i = 0; i < 2; i++) {
      const n = this.nook(p.x, p.z, 45, 85, env),
        way = n && this.nav.route(n[0], n[1], p.x, p.z, { h: n[2], y: n[3], by: p.y || 0 });
      if (!way || way.len > 130) continue;
      const [x, z, h, y] = n;
      Object.assign(c, { x, z, h, y, v: 15, path: null, pt: 0, rev: null, old: null, off: 0, spun: 0 });
      this.chase.cut = PATROL.cut;
      return;
    }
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
      if (c.aid || c.quit || (c.free && d < 70)) continue; // avariyada band
      const len = this.way(c, p);
      if (len < PATROL.loop && d < PATROL.join) {
        if (this.chase && !c.free && (c.y < 2 || Math.abs(c.y - p.y) < 2.5)) this.join(c);
      } else if (d > 90 && env && !env.sees(c.x, c.z, 4)) this.drop(c);
    }
  }
  end(how) {
    this.chase = null;
    this.wait = 0;
    this.rest = how === 'lost' ? 25 : PATROL.rest;
    // ishi tugadi: yo'lni band qilmay ketadi va ko'zdan yo'qoladi
    for (const c of this.cars) if (c.free && !c.aid && !c.quit) this.depart(c);
    this.on[how]?.();
  }
  // n: o'yinchiga yaqinligi bo'yicha navbati, keyingisi orqaroqda turadi
  drive(c, dt, p, seen, n = 0) {
    const d = Math.hypot(p.x - c.x, p.z - c.z),
      ps = p.speed || 0,
      max = clamp(ps * 1.2 + 4, PATROL.max, PATROL.fast);
    let tx = p.x,
      tz = p.z,
      top = max;
    const open = d < 32 && Math.abs((p.y || 0) - c.y) < 2.5 && !this.nav.blocked(c.x, c.z, p.x, p.z, c.y);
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
        top = Math.min(top, this.bend(c, max));
      }
      if (!seen && d < 12) top = 0;
    }
    // yetib borganda urmaydi: tormoz yo'li hisobga olinadi
    if (seen) top = Math.min(top, Math.sqrt(2 * 5 * Math.max(0, d - 7 - n * 7)) + ps * 0.95);
    this.steer(c, dt, tx, tz, top);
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
      if (
        !c.police ||
        c.fade > 0.4 ||
        c.rise > 0.4 ||
        i >= this.L.length ||
        Math.hypot(c.x - cam.x, c.z - cam.z) > 260
      )
        continue;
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
  constructor(snd, o) {
    Object.assign(this, { snd, lo: 430, hi: 560, rate: 1.6, vol: 0.09, ...o });
  }
  update(on, dist, t) {
    const c = this.snd.c,
      vol = on ? this.vol * clamp(1 - dist / 130, 0, 1) : 0;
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
    this.o.frequency.setTargetAtTime(Math.floor(t * this.rate) % 2 ? this.hi : this.lo, c.currentTime, 0.06);
  }
}
