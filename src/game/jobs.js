// Ishlar: taksi, kuryer va yuk tashish. Faqat mantiq, ekranga chiqarish index.js va ui.js'da.
import { JOB, GARAGE, CARGO_FROM, CARGO_TO, LAW } from './config.js';
import { oshxona, taom } from './oshxona.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const KIND = { taxi: 'Yandex taksi', courier: 'Kuryer', cargo: 'Yuk tashish' };

export class Jobs {
  constructor({ businesses, nav, state, rng = Math.random }) {
    Object.assign(this, { nav, state, rng, all: businesses, cur: null, on: false, next: 0, last: null });
    // xarita chetidagi joylar olinmaydi: u yerda burilishga joy yo'q
    const [x0, z0, x1, z1] = nav.map.d.bounds;
    this.spots = businesses.filter(
      ({ access: a }) => a.ok && Math.min(a.x - x0, x1 - a.x, a.z - z0, z1 - a.z) > 45,
    );
  }
  ends(b) {
    return (b._curb ??= this.nav.curb(b.access.x, b.access.z, ...b.entrance.p) || 0) || null;
  }
  door(b) {
    return { x: b.interaction.p[0], z: b.interaction.p[1] };
  }
  // (min..max) oraliqdagi tasodifiy joy, yo'l albatta topilishi kerak
  pick(from, min, max, { list = this.spots, spot = (b) => this.ends(b), walk = false, not = [] } = {}) {
    for (let k = 0; k < 60; k++) {
      const b = list[Math.floor(this.rng() * list.length)];
      if (!b || not.includes(b)) continue;
      const d = Math.hypot(b.access.x - from.x, b.access.z - from.z);
      if (d < min || d > max) continue;
      const p = spot(b),
        r = p && this.nav.route(from.x, from.z, p.x, p.z, { walk });
      if (r && r.len < d * 3 + 300) return { b, ...p, len: r.len };
    }
    return null;
  }
  blocked() {
    return this.state.fines >= LAW.block ? 'Jarimalar ko‘payib ketdi. Avval ularni to‘lang' : null;
  }
  taxiBlocked() {
    return GARAGE[this.state.car].taxi
      ? this.blocked()
      : 'Damas Yandex taksiga olinmaydi. Yuk tashing yoki boshqa mashinaga o‘ting';
  }
  set(c) {
    this.cur = { comfort: 100, paid: 0, ...c };
    this.last = null;
    return this.cur;
  }

  // ---------- boshlash ----------
  taxi(from) {
    const a = this.pick(from, 120, 900) || this.pick(from, 0, 2500);
    if (!a) return null;
    const b = this.pick(a, 400, 1700, { not: [a.b] });
    if (!b) return null;
    const time = 75 + a.len / 5.5;
    return this.set({
      kind: 'taxi',
      stage: 'pickup',
      from: a,
      to: b,
      target: { x: a.x, z: a.z, r: 11, n: a.b.name },
      left: time,
      total: time,
      pay: this.price('taxi', b.len) * (0.6 + this.state.stars * 0.08),
    });
  }
  courier(src) {
    const o = this.door(src),
      n = 1 + Math.min(2, Math.floor(this.rng() * 3)),
      drops = [];
    let at = o,
      time = 0,
      pay = 0;
    for (let i = 0; i < n; i++) {
      const p = this.pick(at, 90, 650, {
        list: this.all,
        spot: (b) => this.door(b),
        walk: true,
        not: [src, ...drops.map((q) => q.b)],
      });
      if (!p) break;
      const t = 50 + p.len / 3.6;
      drops.push({ ...p, pay: this.price('courier', p.len), t });
      time += t;
      pay += drops.at(-1).pay;
      at = p;
    }
    if (!drops.length) return null;
    const d = drops[0];
    return this.set({
      kind: 'courier',
      stage: 'deliver',
      src,
      food: taom(src, this.rng),
      drops,
      i: 0,
      target: { x: d.x, z: d.z, r: 3, n: d.b.name },
      left: time,
      total: time,
      pay,
    });
  }
  cargo(src) {
    const o = this.ends(src),
      to =
        o &&
        this.pick(o, 400, 2000, { list: this.spots.filter((b) => CARGO_TO.includes(b.type)), not: [src] });
    if (!to) return null;
    const time = 60 + to.len / 7;
    return this.set({
      kind: 'cargo',
      stage: 'deliver',
      src,
      to,
      target: { x: to.x, z: to.z, r: 12, n: to.b.name },
      left: time,
      total: time,
      pay: this.price('cargo', to.len),
    });
  }
  price(k, len) {
    return (
      Math.round(((JOB[k].base + JOB[k].perM * len) * this.state.bonus * this.state.perk(k)) / 1000) * 1000
    );
  }
  sources(kind) {
    return this.all.filter((b) =>
      kind === 'courier' ? oshxona(b) : CARGO_FROM.includes(b.type) && b.access.ok,
    );
  }
  shift(on) {
    this.on = on;
    this.next = on ? 1.5 : 0;
    if (!on && this.cur?.kind === 'taxi') this.cancel();
  }

  // ---------- jarayon ----------
  cancel() {
    const c = this.cur;
    this.cur = null;
    if (c && c.stage !== 'pickup') this.state.stars = Math.max(1, this.state.stars - 0.25);
    return c;
  }
  hit(p) {
    if (this.cur) this.cur.comfort = Math.max(0, this.cur.comfort - (p - 1) * 7);
  }
  // s: { act, x, z, speed }. Qaytaradi: hodisalar
  step(dt, s) {
    const ev = [],
      c = this.cur;
    if (!c) {
      if (this.on && s.act === 'drive' && (this.next -= dt) <= 0) {
        this.next = 6;
        const e = this.taxiBlocked();
        if (e) {
          this.on = false;
          return [{ t: 'blocked', why: e }];
        }
        if (this.taxi(s)) ev.push({ t: 'order' });
      }
      return ev;
    }
    // teleport yoki dron bilan sakrab o'tish: buyurtma bekor bo'ladi
    if (s.act !== 'drone') {
      if (this.last && dist(this.last, s) > 60) return [{ t: 'jump', c: this.cancel() }];
      this.last = { x: s.x, z: s.z };
    }
    c.left -= dt;
    if (c.left < (c.stage === 'pickup' ? 0 : -c.total)) return [{ t: 'late', c: this.cancel() }];
    const car = c.kind !== 'courier';
    if (s.act !== (car ? 'drive' : 'walk')) return ev;
    if (dist(s, c.target) > c.target.r || (car && Math.abs(s.speed) > 0.6)) return ev;
    if (c.stage === 'pickup') {
      const t = 45 + c.to.len / 7.5;
      Object.assign(c, {
        stage: 'ride',
        left: t,
        total: t,
        comfort: 100,
        target: { x: c.to.x, z: c.to.z, r: 12, n: c.to.b.name },
      });
      return [{ t: 'board', c }];
    }
    if (c.kind === 'courier') {
      const d = c.drops[c.i];
      if (++c.i < c.drops.length) {
        const n = c.drops[c.i];
        c.target = { x: n.x, z: n.z, r: 3, n: n.b.name };
        c.paid += d.pay;
        this.state.earn(d.pay);
        return [{ t: 'drop', c, n: d.pay }];
      }
    }
    return [this.done(c)];
  }
  done(c) {
    const time = Math.max(0, Math.min(1, c.left / c.total + 0.7)),
      dirt = c.kind === 'taxi' ? this.state.dirt / 100 : 0,
      q = Math.max(0, time * (c.kind === 'courier' ? 1 : 0.4 + (0.6 * c.comfort) / 100) - dirt * 0.25),
      stars = Math.max(1, Math.min(5, Math.round(1 + q * 4))),
      base = c.pay - c.paid,
      tip = Math.round((stars >= 4 ? c.pay * JOB.tip * (q - 0.5) * 2 : 0) / 1000) * 1000,
      // yuk shikastlansa haqi kamayadi
      cut = c.kind === 'cargo' ? Math.round((base * (1 - c.comfort / 100) * 0.6) / 1000) * 1000 : 0,
      pay = Math.round((base + Math.max(0, tip) - cut) / 1000) * 1000,
      up = this.state.finish(pay, JOB[c.kind].xp, stars);
    this.cur = null;
    this.next = 4;
    return { t: 'done', c, pay, tip: Math.max(0, tip), cut, stars, up };
  }
}
