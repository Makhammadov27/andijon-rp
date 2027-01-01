// Aqlli haydovchi: patrul, tez yordam va evakuator. Yo'lni oldindan ko'radi, to'siqni aylanib o'tadi, tiqilsa orqaga
// chiqib boshqa yo'l topadi, ishi tugagach yo'lni band qilmay ketadi. Oqim unga yo'l beradi: src/traffic.js (give)
import { Driver, clamp, wrap } from './erkin.js';
import { clear } from './map.js';

export const AWAY = {
  v: 17, // ketish tezligi, m/s
  stuck: 3, // shuncha soniya siljiy olmasa yo'qoladi
  far: 85, // o'yinchidan shuncha uzoqlashsa ham, m
  max: 9, // ko'rinib tursa ham eng ko'pi bilan shuncha
  fade: 0.8, // so'nib yo'qolish vaqti
};

export class Smart extends Driver {
  // ---------- yo'l ----------
  // (x, z) ga borib, undan stop metr narida to'xtaydi. Qaytaradi: masofa
  reach(c, dt, x, z, y, stop, max) {
    const d = Math.hypot(x - c.x, z - c.z);
    let tx = x,
      tz = z,
      top = max;
    if (d < 26 && Math.abs((y || 0) - c.y) < 2.5 && !this.nav.blocked(c.x, c.z, x, z, c.y)) c.path = null;
    else {
      // yo'l bir marta tuziladi: burilish o'rtasida qayta hisoblansa, qayrilishni o'tkazib yuboradi
      c.pt -= dt;
      if (c.path && this.along(c) > 9 && c.pt < 0) c.path = null;
      // nishon siljisa yo'l darrov yangilanadi
      if (c.path && Math.hypot(c.to[0] - x, c.to[1] - z) > 5 && c.pt < 1.1) {
        c.path = null;
        c.pt = -1;
      }
      // bir joyda aylanib qolgan bo'lsa, yo'nalishiga qaramay qayta tuziladi
      const lost = Math.abs(c.spun || 0) > 5;
      if (lost) {
        c.path = null;
        c.pt = -1;
        c.spun = 0;
      }
      if (!c.path && c.pt < 0) {
        c.pt = 1.5;
        c.path =
          this.nav.route(c.x, c.z, x, z, { h: lost ? null : c.h, y: c.y, by: y || 0 })?.p.slice() || null;
        c.to = [x, z];
      }
      if (c.path) {
        // burilishda ajratgich ustidan kesib o'tmaydi: nuqta devor ortida bo'lsa yaqinrog'i olinadi
        for (let l = 8 + c.v * 0.55; ; l -= 2.5) {
          [tx, tz] = this.keep(c, l);
          if (l < 4 || !this.nav.blocked(c.x, c.z, tx, tz, c.y)) break;
        }
        top = Math.min(top, this.bend(c, max));
      } else top = 0;
    }
    top = Math.min(top, Math.sqrt(2 * 7 * Math.max(0, d - stop)));
    if (this.shut(c)) top = 0;
    if (top < 0.4) {
      c.v = Math.max(0, c.v - 7 * dt);
      c.brake = true;
      this.move(c, dt, 0);
    } else this.steer(c, dt, tx, tz, top);
    return d;
  }
  // ---------- to'siqlarni aylanib o'tish ----------
  // atrofdagi mashinalar: kuzov markazi, yo'nalishi, yarim o'lchamlari, tezligi
  round(c) {
    const out = [],
      R = 40 + Math.max(0, c.v - 20) * 4.5;
    for (const o of this.env.v ? [...this.T.cars, this.env.v] : this.T.cars) {
      if (o === c || o.hook || Math.abs(o.x - c.x) > R || Math.abs(o.z - c.z) > R) continue;
      if (Math.abs((o.y || 0) - c.y) > 2) continue;
      const s = Math.sin(o.h),
        k = Math.cos(o.h),
        m = (o.spec.front - o.spec.rear) / 2,
        v = o.v ?? o.fwd ?? 0;
      out.push({ x: o.x + s * m, z: o.z + k * m, s, k, a: o.spec.L / 2, b: o.spec.W / 2, v });
    }
    // piyodalar: yo'ldagilari va yiqilganlari
    const man = (p) => out.push({ x: p.x, z: p.z, s: 0, k: 1, a: 0.5, b: 0.5, v: 0 });
    if (this.env.man) man(this.env.man);
    for (const p of this.env.folk || [])
      if ((p.road || p.st === 'lie') && Math.abs(p.x - c.x) < 30 && Math.abs(p.z - c.z) < 30) man(p);
    return out;
  }
  // (x, z, h) da t soniyadan keyin kuzov biror narsaga tegadimi
  hits(c, x, z, h, t, near) {
    const s = Math.sin(h),
      k = Math.cos(h),
      { front, rear, W } = c.spec,
      R = W / 2;
    for (let f = R - rear; ; f = Math.min(front - R, f + W * 0.7)) {
      const X = x + s * f,
        Z = z + k * f;
      for (const o of near) {
        const dx = X - o.x - o.s * o.v * t,
          dz = Z - o.z - o.k * o.v * t,
          a = Math.max(0, Math.abs(dx * o.s + dz * o.k) - o.a),
          b = Math.max(0, Math.abs(dx * o.k - dz * o.s) - o.b);
        if (a * a + b * b < (R + 0.25) ** 2) return true;
      }
      if (f >= front - R) return false;
    }
  }
  // nuqtaga o yon siljish bilan yursa necha metr yo'l bo'sh
  roll(c, tx, tz, o, look, near) {
    const v = Math.max(3, Math.abs(c.v)),
      d = Math.hypot(tx - c.x, tz - c.z) || 1,
      // siljigan nuqta: to'siq yonidan to'g'ri o'tishi uchun uzoqroqqa olinadi
      e = o ? Math.max(1, (look + 4) / d) : 1,
      gx = c.x + (tx - c.x) * e - ((tz - c.z) / d) * o,
      gz = c.z + (tz - c.z) * e + ((tx - c.x) / d) * o,
      bow = Math.min(d, 7), // shu masofada yon siljib oladi
      st = Math.max(0.8, v * 0.045); // tez yurganda qadam yirikroq
    let { x, z, h } = c,
      first = 0;
    for (let l = 0; l < look; l += st) {
      const u = Math.min(1, (l + bow) / (Math.hypot(gx - c.x, gz - c.z) || 1)),
        px = o ? c.x + (tx - c.x) * e * u - ((tz - c.z) / d) * o : gx,
        pz = o ? c.z + (tz - c.z) * e * u + ((tx - c.x) / d) * o : gz,
        turn = clamp(wrap(Math.atan2(px - x, pz - z) - h) * 2.6, -1, 1);
      if (!l) first = turn;
      h += (clamp((v / 4.2) * turn, -1.5, 1.5) * st) / v;
      x += Math.sin(h) * st;
      z += Math.cos(h) * st;
      const wall = [1.5, -1.5].some(
        (f) => !clear(this.map, x + Math.sin(h) * f, z + Math.cos(h) * f, c.y, 0.9),
      );
      if (wall || this.hits(c, x, z, h, l / v, near)) return [l, first];
      if (Math.hypot(gx - x, gz - z) < 1.5) break;
    }
    return [look, first];
  }
  // turn bilan orqaga necha metr yursa bo'ladi
  space(c, turn, max, near) {
    let { x, z, h } = c;
    for (let l = 0.6; l < max; l += 0.6) {
      h -= (0.6 / 4.2) * turn;
      x -= Math.sin(h) * 0.6;
      z -= Math.cos(h) * 0.6;
      const wall = [1.5, -1.5].some(
        (f) => !clear(this.map, x + Math.sin(h) * f, z + Math.cos(h) * f, c.y, 0.9),
      );
      if (wall || this.hits(c, x, z, h, l / 4, near)) return l - 0.6;
    }
    return max;
  }
  // Tiqilib qolganda: qaysi tomonga va necha metr orqaga chiqsa, oldi eng ko'p ochiladi
  plan(c, tx, tz, near) {
    const now = Math.max(...[0, 2.8, -2.8].map((o) => this.roll({ ...c, v: 3 }, tx, tz, o, 14, near)[0]));
    let best = null,
      top = now + 2.5;
    for (const turn of [0, 0.9, -0.9]) {
      let { x, z, h } = c;
      for (let l = 0.6; l < 11; l += 0.6) {
        h -= (0.6 / 4.2) * turn;
        x -= Math.sin(h) * 0.6;
        z -= Math.cos(h) * 0.6;
        const wall = [1.5, -1.5].some(
          (f) => !clear(this.map, x + Math.sin(h) * f, z + Math.cos(h) * f, c.y, 0.9),
        );
        if (l > 0.7 && (wall || this.hits(c, x, z, h, l / 4, near))) break;
        const n = Math.round(l / 0.6);
        if (n !== 4 && n !== 9 && n !== 16) continue;
        for (const o of [0, 2.8, -2.8]) {
          const f = this.roll({ x, z, h, v: 3, y: c.y, spec: c.spec }, tx, tz, o, 14, near)[0] - l * 0.4;
          if (f > top) {
            top = f;
            best = { left: l, turn, off: o };
          }
        }
      }
    }
    return best;
  }
  // (tx, tz) nuqtaga top tezlikda: yetti xil yo'ldan eng ochig'ini tanlaydi, yo'q bo'lsa orqaga chiqadi
  steer(c, dt, tx, tz, top) {
    const near = this.round(c);
    if (c.rev) {
      c.rev.left -= Math.max(0, -c.v) * dt;
      c.rev.t = (c.rev.t || 0) + dt;
      c.v += clamp(-5 - c.v, -9 * dt, 9 * dt);
      const s = Math.sin(c.h) * 0.8,
        k = Math.cos(c.h) * 0.8,
        shut = this.hits(c, c.x - s, c.z - k, c.h, 0, near) && !this.hits(c, c.x + s, c.z + k, c.h, 0, near);
      if (shut || c.rev.left <= 0 || c.rev.t > 4) {
        c.off = c.rev.off;
        c.rev = null;
        c.v = 0;
        c.think = 0;
        c.path = null;
        c.pt = 0;
      }
      this.move(c, dt, c.rev ? c.rev.turn : 0);
      return;
    }
    c.think = (c.think || 0) - dt;
    if (c.think <= 0) {
      c.think = 0.1;
      const look = clamp(9 + c.v * 1.3, 12, 40) + Math.max(0, c.v - 20) * 4;
      let cost = 1e9;
      const was = c.off || 0;
      for (const o of [0, 1.4, -1.4, 2.8, -2.8, 4.2, -4.2]) {
        const [f, turn] = this.roll(c, tx, tz, o, look, near),
          q = (look - f) * 2 + Math.abs(o) * 0.6 + Math.abs(o - was) * 0.5;
        if (q >= cost) continue;
        cost = q;
        Object.assign(c, { off: o, room: f, turn });
      }
      // nishon orqada qolgan: aylanib yurmay, orqaga chiqib buriladi
      const a = wrap(Math.atan2(tx - c.x, tz - c.z) - c.h);
      if (Math.abs(a) > 1.9 && c.v < 7 && !(c.rested > 0)) {
        const n = this.space(c, -Math.sign(a), 6, near);
        c.rested = 1.2;
        if (n > 2.5) c.rev = { left: n, turn: -Math.sign(a), off: 0 };
      }
    } else c.room -= c.v * dt;
    c.rested = Math.max(0, (c.rested || 0) - dt);
    const want = top,
      h0 = c.h;
    top = Math.min(
      top,
      3.5 + 26 * Math.max(0, 1 - Math.abs(c.turn) / 2.3),
      Math.sqrt(2 * 8 * Math.max(0, c.room - 0.4)),
    );
    c.v += clamp(top - c.v, -10 * dt, 7 * dt);
    c.brake = top < c.v - 0.5;
    this.move(c, dt, c.turn);
    c.spun = ((c.spun || 0) + c.h - h0) * Math.exp(-dt * 0.12);
    c.still = want > 1 && c.real < 0.4 ? c.still + dt : Math.max(0, c.still - dt * 3);
    if (c.still > 0.7) {
      // orqaga chiqib bo'shroq yo'l topadi. Hozircha yo'l bo'lmasa, oqim chetlashishini kutadi
      c.still = 0.2;
      c.rev = this.plan(c, tx, tz, near);
    }
  }
  // bosib o'tilgan qismi yo'ldan olib tashlanadi. Qaytaradi: yo'ldan chetlashgani, m
  along(c) {
    const P = c.path;
    let bd = 1e9,
      at = 2,
      len = 0;
    for (let i = 2; i < P.length && len < 60; i += 2) {
      const dx = P[i] - P[i - 2],
        dz = P[i + 1] - P[i - 1],
        L = dx * dx + dz * dz || 1,
        t = clamp(((c.x - P[i - 2]) * dx + (c.z - P[i - 1]) * dz) / L, 0, 1),
        d = Math.hypot(c.x - P[i - 2] - dx * t, c.z - P[i - 1] - dz * t);
      if (d < bd - 0.3) {
        bd = d;
        at = i;
      }
      len += Math.sqrt(L);
    }
    if (at > 2) P.splice(0, at - 2);
    return bd;
  }
  // L metr oldindagi nuqta: ikki tomonlama ko'chada o'ng yo'lakda
  keep(c, L) {
    const [x, z] = this.ahead(c, L),
      [X, Z] = this.ahead(c, L + 3),
      l = Math.hypot(X - x, Z - z),
      q = l > 0.5 && this.map.nearestRoad(x, z, 5, 4, c.y),
      o = q && !q.q.r.o ? Math.min(2.4, q.q.r.w / 4) : 0;
    return o ? [x - ((Z - z) / l) * o, z + ((X - x) / l) * o] : [x, z];
  }
  // o'yinchiga ko'rinmaydimi: kadrdan tashqarida yoki bino ortida
  hidden(env, x, z, r = 5, y = 0) {
    if (!env.sees(x, z, r)) return true;
    const d = Math.hypot(x - env.x, z - env.z);
    if (d > 230) return true;
    // ko'prik ustida pastdagi binolar to'smaydi
    if (d < 30 || y > 3 || env.y > 3) return false;
    for (let i = 8; i < d - 4; i += 4)
      if (this.map.inside(env.x + ((x - env.x) * i) / d, env.z + ((z - env.z) * i) / d)) return true;
    return false;
  }
  // yo'lni bosib o'tish vaqti, s: egri tor ko'cha qisqa bo'lsa ham sekin. v0: boshlanish tezligi
  eta(P, max, v0 = 0) {
    const Q = [],
      D = 8;
    let left = 0;
    for (let i = 2; i < P.length; i += 2) {
      const dx = P[i] - P[i - 2],
        dz = P[i + 1] - P[i - 1],
        L = Math.hypot(dx, dz);
      for (; left < L; left += D) Q.push([P[i - 2] + (dx * left) / L, P[i - 1] + (dz * left) / L]);
      left -= L;
    }
    const V = Q.map((q, i) => {
      if (!i || i > Q.length - 2) return max;
      const [a, b] = [Q[i - 1], Q[i + 1]],
        k = Math.abs(wrap(Math.atan2(b[0] - q[0], b[1] - q[1]) - Math.atan2(q[0] - a[0], q[1] - a[1]))) / D;
      return Math.min(max, Math.sqrt(Math.max(25, 6 / (k + 1e-3)))); // erkin.js dagi bend bilan bir xil
    });
    if (V.length) V[V.length - 1] = 3;
    for (let i = V.length - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * 6 * D));
    let t = 0,
      v = Math.max(2, v0);
    for (const q of V) {
      const u = Math.min(q, Math.sqrt(v * v + 2 * 6 * D));
      t += D / Math.max(2, (u + v) / 2);
      v = u;
    }
    return t;
  }
  // yo'ldagi mashinalar soni: tirband yo'ldan yurmaslik uchun
  crowd(P, me) {
    let n = 0;
    for (const o of this.T.cars) {
      if (o === me || o.hook || o.v > 6) continue;
      for (let i = 2; i < P.length; i += 2) {
        const dx = P[i] - P[i - 2],
          dz = P[i + 1] - P[i - 1],
          t = clamp(((o.x - P[i - 2]) * dx + (o.z - P[i - 1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
        if (Math.hypot(o.x - P[i - 2] - dx * t, o.z - P[i - 1] - dz * t) > 3) continue;
        n++;
        break;
      }
    }
    return n;
  }
  // (x, z) atrofida, R metrgacha, o'yinchi ko'rmaydigan bo'sh yo'l nuqtasi: [x, z, yo'nalish, balandlik] yoki null
  // open: ko'rinib tursa ham mayli
  nook(x, z, r0, r1, env, far = 40, open = false) {
    const { T } = this,
      a = T.rng() * 6.283,
      R = r0 + T.rng() * (r1 - r0);
    let best = null,
      bd = 25;
    T.S.G.near(x + Math.sin(a) * R, z + Math.cos(a) * R, 0, 25, (r, k, d) => {
      if (!r.on || k < 5 || k > r.n - 6 || d + r.c * 4 >= bd) return;
      bd = d + r.c * 4;
      best = [r, k];
    });
    if (!best) return null;
    const [r, k] = best,
      X = r.X[k],
      Z = r.Z[k];
    if (Math.hypot(X - env.x, Z - env.z) < far || !(open || this.hidden(env, X, Z, 8, r.Y[k]))) return null;
    if (T.cars.some((o) => Math.hypot(o.x - X, o.z - Z) < 8 + o.spec.L / 2)) return null;
    if (T.S.X?.some((q) => Math.hypot(q.x - X, q.z - Z) < 18)) return null;
    return [X, Z, Math.atan2(r.X[k + 1] - r.X[k - 1], r.Z[k + 1] - r.Z[k - 1]), r.Y[k]];
  }
  // ---------- ketish ----------
  // ishi tugadi: eng bo'sh yo'ldan ketadi, ko'zdan yo'qolgan zahoti olinadi
  depart(c) {
    if (!c.free) this.join(c);
    Object.assign(c, {
      siren: true,
      quit: { t: 0, hid: 0, by: this, best: null, n: 0 },
      path: null,
      pt: 0,
      rev: null,
      off: 0,
    });
    c.aid = null;
  }
  leaving(dt, env) {
    for (const c of [...this.T.cars]) {
      const q = c.quit;
      if (!q || q.by !== this) continue;
      q.t += dt;
      q.hid = this.hidden(env, c.x, c.z, c.spec.big ? 7 : 4, c.y) ? q.hid + dt : 0;
      if (q.hid > 0.4 || c.fade >= 1) {
        for (const w of this.T.cars.filter((w) => w.hook === c)) this.T.remove(this.T.cars.indexOf(w));
        this.drop(c);
        continue;
      }
      // tirbandlikda ko'z oldida qolib ketsa ham yo'lni band qilib turmaydi
      if (
        q.t > AWAY.max ||
        c.fade ||
        Math.hypot(c.x - env.x, c.z - env.z) > AWAY.far ||
        q.slow > AWAY.stuck
      ) {
        c.fade = Math.min(1, (c.fade || 0) + dt / AWAY.fade);
        for (const w of this.T.cars) if (w.hook === c) w.fade = c.fade;
      }
      if (c.loose) continue;
      q.slow = c.v > 2 ? 0 : (q.slow || 0) + dt;
      if (q.n < 14) {
        // bir necha yo'l ko'rib chiqiladi: qisqarog'i emas, bo'shrog'i tanlanadi
        q.n++;
        // ko'rinmaydigan joy topilmasa, shunchaki uzoqqa ketadi
        const p = this.nook(c.x, c.z, 60, 170, q.n > 6 ? { ...env, sees: () => false } : env, 40),
          way = p && this.nav.route(c.x, c.z, p[0], p[1], { h: c.h, y: c.y, by: p[3] });
        if (way && way.len > 30 && way.len < 320) {
          const e = way.len / 16 + this.crowd(way.p, c) * 1.5;
          if (!q.best || e < q.best.e) q.best = { e, x: p[0], z: p[1] };
        }
      }
      if (q.best) this.reach(c, dt, q.best.x, q.best.z, 0, 4, AWAY.v);
      else {
        c.v = Math.max(0, c.v - 5 * dt);
        this.move(c, dt, 0);
        if (q.n >= 14 && q.t < 3) q.n = 7;
      }
    }
  }
}
