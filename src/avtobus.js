// Shahar avtobusida yurish: bekatda manzil tanlanadi, oqimdagi avtobus kelib to'xtaydi, yo'lovchini olib boradi.
// Bu faylda faqat mantiq (tools/test-avtobus.mjs). Ekran va kamera: src/avtobus-view.js
import { BUS } from './katta.js';

export const FARE = 3_000;
const wrap = (a) => ((((a + Math.PI) % 6.28319) + 6.28319) % 6.28319) - Math.PI;
const HOLD = 40, // yo'lovchi chiqishini shuncha soniya kutadi
  FAR = 45; // bekatdan shuncha uzoqlashsa, kutish bekor bo'ladi

export class BusLine {
  // traffic: Traffic, rp: rp.json, name(x, z, r): bekat nomi
  constructor(traffic, rp, name = () => 'Bekat') {
    this.T = traffic;
    const S = (this.S = traffic.S);
    this.trip = null;
    this.D = new Map();
    // bekatlar: x, z — odam kutadigan joy; r, k — avtobus to'xtaydigan yo'l va uning metri
    this.stops = S.big.flatMap((r) =>
      (r.halts || []).map((k, i) => {
        const [x, z, h] = r.sheds[i];
        return { r, k, x, z, h };
      }),
    );
    this.stops.forEach((q, i) => {
      q.i = i;
      q.n = name(q.x, q.z, q.r);
    });
    this.sheds = [];
    for (let i = 0; i < rp.bus.length; i += 3) this.sheds.push([rp.bus[i], rp.bus[i + 1]]);
    this.back = new Map(S.big.map((r) => [r, []]));
    for (const a of S.big) for (const b of a.wide) this.back.get(b).push([a, this.turn(a, b)]);
  }
  // chapga burilish uzoqroq hisoblanadi: avtobus chetki polosada yuradi
  turn(a, b) {
    const e = wrap(b.h0 - a.h1);
    return e > 0.5 ? 120 : e < -0.5 ? 15 : 5;
  }
  // yaqindagi bekat; served: avtobus to'xtaydiganlari orasidan
  near(x, z, R, served = true) {
    let best = null,
      bd = R;
    for (const q of served ? this.stops : this.sheds) {
      const d = Math.hypot((served ? q.x : q[0]) - x, (served ? q.z : q[1]) - z);
      if (d < bd) {
        bd = d;
        best = q;
      }
    }
    return best;
  }
  // har yo'l boshidan bekatgacha: [metr, keyingi yo'l]
  to(stop) {
    let D = this.D.get(stop);
    if (D) return D;
    D = new Map([[stop.r, [stop.k, null]]]);
    const Q = [[stop.k, stop.r]],
      done = new Set();
    while (Q.length) {
      let m = 0;
      for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[m][0]) m = i;
      const [d, r] = Q.splice(m, 1)[0];
      if (done.has(r)) continue;
      done.add(r);
      for (const [a, w] of this.back.get(r)) {
        const e = d + a.n + w;
        if (done.has(a) || e >= (D.get(a)?.[0] ?? 1e9)) continue;
        D.set(a, [e, r]);
        Q.push([e, a]);
      }
    }
    this.D.set(stop, D);
    return D;
  }
  // r yo'lning k metridan bekatgacha: { len, runs } (runs: r dan keyingi yo'llar)
  path(r, k, stop) {
    if (r === stop.r && stop.k > k) return { len: stop.k - k, runs: [] };
    const D = this.to(stop);
    let best = null,
      len = 1e9;
    for (const q of r.wide || []) {
      const e = r.n - k + this.turn(r, q) + (D.get(q)?.[0] ?? 1e9);
      if (e < len) {
        len = e;
        best = q;
      }
    }
    if (!best) return null;
    const runs = [];
    for (let q = best; q; q = D.get(q)[1]) runs.push(q);
    return { len, runs };
  }
  // ikki bekat orasi, m
  length(a, b) {
    return this.path(a.r, a.k, b)?.len ?? 1e9;
  }
  // joyga eng qulay bekat: yaqin, lekin yo'lning narigi betidagisi uchun shaharni aylanmaydi
  best(from, x, z) {
    let q = null,
      bd = 1e9;
    const lim = Math.min(...this.stops.map((b) => Math.hypot(b.x - x, b.z - z))) + 80;
    for (const b of this.stops) {
      const w = Math.hypot(b.x - x, b.z - z);
      if (b === from || w > lim) continue;
      const e = this.length(from, b) + w * 4;
      if (e < bd) {
        bd = e;
        q = b;
      }
    }
    return q;
  }
  // rejadagi yo'lda bekat oldinda bo'lsa, uning s si
  ahead(c, stop) {
    for (const p of c.plan) if (p.r === stop.r && p.s + stop.k > c.s + c.spec.front - 1) return p.s + stop.k;
    return null;
  }
  mark(c, stop) {
    return c.stops.find((p) => p.stay !== undefined && p.r === stop.r && p.at === stop.k);
  }
  // avtobusni bekatga yo'naltiradi, yo'l uzunligini qaytaradi
  aim(c, stop) {
    const s = this.ahead(c, stop);
    if (s !== null && this.mark(c, stop)) {
      c.route = [];
      return s - c.s;
    }
    if (!c.next?.wide) return 1e9;
    const p = c.next === stop.r ? { len: stop.k, runs: [] } : this.path(c.next, 0, stop);
    if (!p) return 1e9;
    c.route = [...p.runs];
    return c.rail.end - c.s + p.len;
  }
  // bekatgacha qolgan yo'l
  left(c, stop) {
    const s = this.ahead(c, stop);
    if (s !== null) return Math.max(0, s - c.s - c.spec.front);
    let l = c.rail.end - c.s;
    for (const r of [c.next, ...(c.route || [])]) {
      if (!r) break;
      if (r === stop.r) return l + stop.k;
      l += r.n;
    }
    return l;
  }
  // yo'ldagi navbatdagi bekat
  coming(c) {
    for (const p of c.stops) if (p.stay > 0) return this.stops.find((q) => q.r === p.r && q.k === p.at);
    for (const r of [c.next, ...(c.route || [])])
      if (r?.halts?.length) {
        const k = Math.min(...r.halts);
        return this.stops.find((q) => q.r === r && q.k === k);
      }
    return null;
  }
  // hozir qaysi bekatda turibdi
  at(c) {
    if (c.v > 0.3) return null;
    const p = c.stops.find((q) => q.stay > 0);
    return p && p.s - c.s - c.spec.front < 1.6 ? p : null;
  }
  // ---------- safar ----------
  call(from, to) {
    this.end();
    return (this.trip = { from, to, bus: null, st: 'wait', t: 0, try: 0, ask: false });
  }
  end() {
    const c = this.trip?.bus;
    if (c) {
      c.keep = false;
      c.route = null;
      const p = this.at(c);
      if (p) p.stay = Math.min(p.stay, 2);
    }
    this.trip = null;
  }
  // bekatga eng tez yetib keladigan avtobus: yo'ldagisi yoki ko'rinmaydigan joydan yangisi
  find(env, me) {
    const q = this.trip,
      { T } = this,
      on = this.path(q.from.r, q.from.k, q.to); // bekatdan manzilgacha
    if (!on) return null;
    let best = null,
      bd = 450;
    for (const c of T.cars) {
      if (c.kind !== BUS || c.free || c.dead || c.stuck > 5 || c.hold > 0) continue;
      const s = this.ahead(c, q.from),
        here = s !== null && this.mark(c, q.from)?.stay > 0,
        l = here ? s - c.s : this.reach(c, q.from);
      // bekatdan keyingi yo'lini boshqa tomonga tanlab bo'lgan bo'lsa, bu avtobus to'g'ri kelmaydi
      if (here && this.ahead(c, q.to) === null && this.reach(c, q.to) - l > on.len + 300) continue;
      if (l < bd) {
        bd = l;
        best = c;
      }
    }
    if (best) {
      this.aim(best, q.from);
      if (this.ahead(best, q.from) === null) best.route.push(...on.runs);
      else this.aim(best, q.to);
      return best;
    }
    const L = [];
    for (const r of this.S.big)
      for (let k = 12; k < r.n - 12; k += 12) {
        const d = Math.hypot(r.X[k] - me.x, r.Z[k] - me.z);
        if (d < 110 || d > 255 || (d < T.R.view && env.sees(r.X[k], r.Z[k], 9))) continue;
        const p = this.path(r, k, q.from);
        if (p && p.len > 130 && p.len < 1100) L.push([p.len, r, k, p.runs]);
      }
    L.sort((a, b) => a[0] - b[0]);
    for (const [, r, k, runs] of L.slice(0, 25)) {
      const c = T.spawn(r, k, BUS, [...runs, ...on.runs]);
      if (!c) continue;
      c.paint = 0xf4f4f0;
      return c;
    }
    return null;
  }
  reach(c, stop) {
    if (!c.next?.wide) return 1e9;
    return c.rail.end - c.s + (c.next === stop.r ? stop.k : (this.path(c.next, 0, stop)?.len ?? 1e9));
  }
  // avtobusga chiqish mumkinmi
  open(me) {
    const q = this.trip,
      c = q?.st === 'here' && q.bus;
    return !!c && Math.hypot(c.x - me.x, c.z - me.z) < 10.5;
  }
  board() {
    const q = this.trip,
      p = this.at(q.bus);
    if (p) p.stay = 1.5;
    q.st = 'ride';
    q.t = 0;
    q.len = this.aim(q.bus, q.to);
    return q;
  }
  // yo'lda boshqa bekatni tanlash
  retarget(to) {
    const q = this.trip;
    q.to = to;
    q.ask = false;
    q.len = this.aim(q.bus, to);
  }
  // me: { x, z }. Qaytaradi: hodisa nomi yoki ''
  step(dt, env, me) {
    const q = this.trip;
    if (!q) return '';
    q.t += dt;
    if (q.bus && !this.T.cars.includes(q.bus)) {
      q.bus = null;
      if (q.st !== 'wait') return (this.end(), 'lost');
    }
    const c = q.bus;
    if (q.st === 'ride') {
      const p = this.at(c);
      if (!p) return '';
      const end = p.r === q.to.r && p.at === q.to.k;
      if (!end && !q.ask) {
        // oraliq bekatda qisqa to'xtaydi
        if (!p.short) {
          p.short = true;
          p.stay = Math.min(p.stay, 3.5);
          return 'stop';
        }
        return '';
      }
      q.last = this.stops.find((s) => s.r === p.r && s.k === p.at);
      return end ? 'end' : 'off';
    }
    if (Math.hypot(me.x - q.from.x, me.z - q.from.z) > FAR) return (this.end(), 'far');
    if (q.st === 'wait') {
      if (c && c.stuck > 75) {
        c.keep = false;
        c.dead = true;
        q.bus = null;
      }
      if (!q.bus) {
        if ((q.try -= dt) > 0) return '';
        q.try = 0.7;
        const b = this.find(env, me);
        if (b) {
          q.bus = b;
          b.keep = true;
        }
        return '';
      }
      const p = this.at(c);
      if (p && p.r === q.from.r && p.at === q.from.k) {
        p.stay = HOLD;
        q.st = 'here';
        q.t = 0;
        return 'here';
      }
      return '';
    }
    // eshigi ochiq, kutyapti
    if (q.t > HOLD - 2) return (this.end(), 'gone');
    return '';
  }
}

// Bekat nomi: yaqinidagi taniqli joy, biznes yoki ko'cha
export function stopNames(rp, d, map) {
  const used = new Map(),
    far = (q, x, z) => Math.hypot(q[0] - x, q[1] - z);
  return (x, z) => {
    let n = '',
      bd = 1e9;
    for (const t of rp.teleports) {
      const e = far(t.p, x, z);
      if (e < 110 && e < bd) {
        bd = e;
        n = t.n;
      }
    }
    if (!n)
      for (const b of rp.businesses) {
        const e = far(b.interaction.p, x, z) + (/[A-Z‘'"]/.test(b.name.slice(1)) ? 0 : 25);
        if (e < 90 && e < bd && b.name.length < 26 && b.type !== 'infratuzilma') {
          bd = e;
          n = b.name;
        }
      }
    if (!n) {
      const q = map.nearestRoad(x, z, 40, 3);
      n = (q && d.names[q.q.r.n]) || 'Bekat';
    }
    const k = (used.get(n) || 0) + 1;
    used.set(n, k);
    return k > 1 ? `${n} ${k}` : n;
  };
}
