// Katta xarita: ro'yxat va qidiruv, yaqinlashtirish, yo'l ko'rsatish
import { TABS, MAPKIND, places, search, dist, minutes } from './joylar.js';

const $ = (s) => document.querySelector(s),
  FONT = '"Sofia Sans Variable", sans-serif',
  C = {
    land: '#14284a',
    area: ['#1c4a3c', '#1f5542', '#23604a', '#1d5f8c', '#1b2f52', '#24473f', '#5a3f3c', '#24385c', '#2c3f63'],
    house: '#223a62',
    mark: '#7a5530',
    rail: '#5d6f8f',
    edge: '#0d1d38',
    road: ['#8fa3c4', '#8094b8', '#6f84aa', '#566b93', '#405580', '#324672'],
    text: '#eaf1fb',
  },
  W = [15, 12, 10, 6.5, 3.6, 1.6]; // yo'l eni, metr

export class BigMap {
  // o: { d, rp, nav, me(), walk(), mm, busy(), go(o), clear(), jump(p), close() }
  constructor(o) {
    Object.assign(this, o, { s: 0.6, cx: 0, cz: 0, sel: null, tab: 'joy', kind: '', shown: [] });
    this.L = places(o.rp, o.d);
    this.cv = $('#big');
    this.build();
    this.events();
  }
  build() {
    const { d } = this,
      line = (P, p, s = 0) => {
        P.moveTo(p[s], p[s + 1]);
        for (let i = s + 2; i < p.length; i += 2) P.lineTo(p[i], p[i + 1]);
      };
    this.area = d.areas.map((a) => {
      const P = new Path2D();
      line(P, a.p);
      return [a.k, P];
    });
    // binolar 400 metrlik kataklarda: faqat ko'ringani chiziladi
    this.cells = new Map();
    for (const b of d.buildings) {
      const k = `${Math.floor(b[3] / 400)},${Math.floor(b[4] / 400)}`;
      let q = this.cells.get(k);
      if (!q) this.cells.set(k, (q = [new Path2D(), new Path2D(), +k.split(',')[0], +k.split(',')[1]]));
      line(q[b[0] >= 10 ? 1 : 0], b, 3);
    }
    this.road = W.map(() => new Path2D());
    this.names = [];
    for (const r of d.roads) {
      line(this.road[r.c], r.p);
      // nom va bir tomonlama yo'l belgisi uchun eng uzun to'g'ri bo'lak
      let best = 0,
        at = null;
      for (let i = 2; i < r.p.length; i += 2) {
        const dx = r.p[i] - r.p[i - 2],
          dz = r.p[i + 1] - r.p[i - 1],
          l = Math.hypot(dx, dz);
        if (l > best) {
          best = l;
          at = [r.p[i - 2] + dx / 2, r.p[i - 1] + dz / 2, Math.atan2(dz, dx)];
        }
      }
      if (at && r.c < 5) this.names.push({ r, len: best, x: at[0], z: at[1], a: at[2] });
    }
    this.names.sort((a, b) => a.r.c - b.r.c || b.len - a.len);
    this.bridge = new Path2D();
    for (const b of d.bridges) line(this.bridge, b.p);
    this.rail = new Path2D();
    for (const p of d.rails) line(this.rail, p);
  }

  // ---------- oyna ----------
  events() {
    const { cv } = this;
    let from = null;
    cv.onpointerdown = (e) => {
      from = { x: e.clientX, y: e.clientY, cx: this.cx, cz: this.cz, far: false };
      cv.setPointerCapture(e.pointerId);
    };
    cv.onpointermove = (e) => {
      if (!from) return;
      const dx = e.clientX - from.x,
        dy = e.clientY - from.y;
      if (Math.hypot(dx, dy) > 5) from.far = true;
      if (!from.far) return;
      this.cx = from.cx - dx / this.s;
      this.cz = from.cz - dy / this.s;
      this.paint();
    };
    cv.onpointerup = (e) => {
      if (from && !from.far) this.click(e);
      from = null;
    };
    cv.onpointercancel = () => (from = null);
    cv.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const r = cv.getBoundingClientRect();
        this.zoom(
          e.deltaY < 0 ? 1.22 : 1 / 1.22,
          e.clientX - r.left - r.width / 2,
          e.clientY - r.top - r.height / 2,
        );
      },
      { passive: false },
    );
    $('#mapin').onclick = () => this.zoom(1.5);
    $('#mapout').onclick = () => this.zoom(1 / 1.5);
    $('#mapme').onclick = () => {
      const m = this.me();
      Object.assign(this, { cx: m.x, cz: m.z });
      this.paint();
    };
    $('#mapx').onclick = () => this.close();
    $('#mapq').oninput = () => this.list();
    $('#mapq').onkeydown = (e) => {
      if (e.key === 'Enter' && this.found?.[0]) this.pick(this.found[0], true);
    };
    $('#mapgo').onclick = () => this.sel && this.go(this.sel);
    $('#mapjump').onclick = () => this.sel && this.jump(this.sel.p);
    $('#mapoff').onclick = () => {
      this.clear();
      this.mm.nav = null;
      this.sel = null;
      this.foot();
      this.paint();
    };
    addEventListener('resize', () => !$('#map').hidden && this.paint());
  }
  open() {
    const m = this.me(),
      n = this.mm.nav;
    this.sel = null;
    this.plan = null;
    Object.assign(this, { cx: m.x, cz: m.z, s: 0.75 });
    $('#mapq').value = '';
    this.list();
    this.foot();
    if (n?.path) this.fit(n.path);
    else this.paint();
  }
  zoom(k, x = 0, y = 0) {
    const s = Math.max(this.min, Math.min(5, this.s * k));
    // kursor ostidagi nuqta joyida qoladi
    this.cx += x / this.s - x / s;
    this.cz += y / this.s - y / s;
    this.s = s;
    this.paint();
  }
  get min() {
    const r = this.cv.getBoundingClientRect(),
      [x0, z0, x1, z1] = this.d.bounds;
    return Math.min(r.width / (x1 - x0), r.height / (z1 - z0)) || 0.2;
  }
  fit(p) {
    const r = this.cv.getBoundingClientRect(),
      X = p.filter((_, i) => !(i % 2)),
      Z = p.filter((_, i) => i % 2),
      a = [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)];
    this.cx = (a[0] + a[1]) / 2;
    this.cz = (a[2] + a[3]) / 2;
    this.s = Math.max(
      this.min,
      Math.min(1.6, (r.width - 120) / (a[1] - a[0] + 1), (r.height - 150) / (a[3] - a[2] + 1)),
    );
    this.paint();
  }
  list() {
    const q = $('#mapq').value,
      buttons = (box, items, cur, fn) =>
        box.replaceChildren(
          ...items.map(([k, n]) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.textContent = n;
            b.setAttribute('aria-pressed', k === cur);
            b.onclick = () => fn(k);
            return b;
          }),
        );
    buttons($('#maptabs'), TABS, q ? null : this.tab, (k) => {
      this.tab = k;
      $('#mapq').value = '';
      this.list();
      this.paint();
    });
    $('#mapkinds').hidden = !!q || this.tab !== 'bino';
    buttons($('#mapkinds'), MAPKIND, this.kind, (k) => {
      this.kind = k;
      this.list();
      this.paint();
    });
    const m = this.me();
    this.found = search(this.L, q, this.tab, this.kind, m);
    this.shown = q || this.tab === 'taom' || (this.tab === 'bino' && this.kind) ? this.found : [];
    const box = $('#maplist');
    box.replaceChildren(
      ...this.found.slice(0, 80).map((o) => {
        const b = document.createElement('button'),
          n = document.createElement('b'),
          t = document.createElement('small');
        b.type = 'button';
        n.textContent = o.n;
        t.textContent = `${o.t}${o.t ? ', ' : ''}${dist(Math.hypot(o.p[0] - m.x, o.p[1] - m.z))} narida`;
        b.append(n, t);
        b.onclick = () => this.pick(o, true);
        o.el = b;
        return b;
      }),
    );
    if (!this.found.length) {
      const e = document.createElement('p');
      e.textContent = q
        ? 'Bunday joy topilmadi. Boshqa nom yozib ko‘ring.'
        : 'Bu bo‘limda hozircha joy yo‘q.';
      box.append(e);
    }
    box.scrollTop = 0;
    if (q) this.paint();
  }
  // o tanlandi: yo'li chiziladi. move: xarita yo'lga moslanadi
  pick(o, move) {
    this.sel = o;
    const m = this.me(),
      r = this.nav.route(m.x, m.z, o.p[0], o.p[1], { walk: this.walk(), h: this.walk() ? null : m.h });
    this.plan = r;
    for (const e of $('#maplist').children) e.classList.remove('on');
    o.el?.classList.add('on');
    this.foot();
    if (move && r) this.fit([...r.p, ...o.p]);
    else if (move) {
      [this.cx, this.cz] = o.p;
      this.paint();
    } else this.paint();
  }
  foot() {
    const o = this.sel,
      busy = this.busy(),
      { plan } = this,
      walk = this.walk();
    $('#mapname').textContent = o ? o.n : this.mm.nav ? 'Yo‘l belgilangan' : 'Joy tanlang';
    $('#mapnote').textContent = !o
      ? 'Ro‘yxatdan yoki xaritadan istalgan joyni bosing'
      : busy
        ? 'Avval buyurtmani tugating'
        : plan
          ? o.t
          : 'Bu joyga yo‘l topilmadi';
    $('#mapgo').disabled = !o || busy || !plan;
    $('#mapjump').disabled = !o;
    $('#mapoff').hidden = busy || !this.mm.nav || !!o;
    const P = $('#mapway');
    P.hidden = !o || !plan;
    if (plan) P.textContent = `${dist(plan.len)}, ${minutes(plan.len, walk)} daqiqa${walk ? ' piyoda' : ''}`;
  }
  click(e) {
    const r = this.cv.getBoundingClientRect(),
      x = (e.clientX - r.left - r.width / 2) / this.s + this.cx,
      z = (e.clientY - r.top - r.height / 2) / this.s + this.cz;
    let best = null,
      bd = 15 / this.s;
    for (const o of this.dots || []) {
      const q = Math.hypot(o.p[0] - x, o.p[1] - z);
      if (q < bd) {
        bd = q;
        best = o;
      }
    }
    if (best) return this.pick(best);
    const [x0, z0, x1, z1] = this.d.bounds;
    if (x < x0 || x > x1 || z < z0 || z > z1) return;
    const q = this.nav.map.nearestRoad(x, z, 200, 4),
      n = q ? this.d.names[q.q.r.n] : '';
    this.pick({
      n: n || 'Belgilangan joy',
      t: q && q.d > 3 ? `yo‘lgacha ${dist(q.d)}` : n ? 'Ko‘chadagi nuqta' : 'Nomsiz ko‘cha',
      p: [x, z],
    });
  }

  // ---------- chizish ----------
  paint() {
    const { cv, s, d } = this,
      r = cv.getBoundingClientRect(),
      q = Math.min(2, devicePixelRatio),
      g = cv.getContext('2d'),
      w = r.width,
      h = r.height;
    if (!w) return;
    const [x0, z0, x1, z1] = d.bounds;
    this.cx = Math.max(x0, Math.min(x1, this.cx));
    this.cz = Math.max(z0, Math.min(z1, this.cz));
    if (cv.width !== Math.round(w * q) || cv.height !== Math.round(h * q)) {
      cv.width = Math.round(w * q);
      cv.height = Math.round(h * q);
    }
    const X = (x) => (x - this.cx) * s + w / 2,
      Y = (z) => (z - this.cz) * s + h / 2,
      in_ = (x, z, m = 0) => X(x) > -m && X(x) < w + m && Y(z) > -m && Y(z) < h + m;
    g.setTransform(q, 0, 0, q, 0, 0);
    g.fillStyle = C.edge;
    g.fillRect(0, 0, w, h);
    g.fillStyle = C.land;
    g.fillRect(X(x0), Y(z0), (x1 - x0) * s, (z1 - z0) * s);
    g.save();
    g.beginPath();
    g.rect(X(x0), Y(z0), (x1 - x0) * s, (z1 - z0) * s);
    g.clip();
    g.translate(w / 2 - this.cx * s, h / 2 - this.cz * s);
    g.scale(s, s);
    g.lineCap = g.lineJoin = 'round';
    for (const [k, P] of this.area) {
      g.fillStyle = C.area[k];
      g.fill(P);
    }
    if (s > 0.42)
      for (const [P, P2, i, j] of this.cells.values()) {
        if (X(i * 400 - 60) > w || X(i * 400 + 460) < 0 || Y(j * 400 - 60) > h || Y(j * 400 + 460) < 0)
          continue;
        g.fillStyle = C.house;
        g.fill(P);
        g.fillStyle = C.mark;
        g.fill(P2);
      }
    g.strokeStyle = C.rail;
    g.lineWidth = Math.max(2, 1.4 / s);
    g.setLineDash([7, 4]);
    g.stroke(this.rail);
    g.setLineDash([]);
    for (const k of [5, 4, 3, 2, 1, 0]) {
      if (k > 3 && s < 0.4) continue;
      g.strokeStyle = C.road[k];
      g.lineWidth = Math.max(W[k], (k < 3 ? 2.6 : 1.1) / s);
      g.stroke(this.road[k]);
    }
    g.strokeStyle = C.road[0];
    g.lineWidth = 13;
    g.stroke(this.bridge);
    g.restore();

    const used = [],
      place = (x, y, hw, hh) => {
        if (used.some((u) => Math.abs(u[0] - x) < u[2] + hw && Math.abs(u[1] - y) < u[3] + hh)) return false;
        used.push([x, y, hw, hh]);
        return true;
      },
      text = (t, x, y, c) => {
        g.lineWidth = 4;
        g.strokeStyle = C.edge;
        g.strokeText(t, x, y);
        g.fillStyle = c;
        g.fillText(t, x, y);
      };
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    this.line(g, X, Y);
    const m = this.me();
    used.push([X(m.x), Y(m.z), 16, 16]);
    if (this.sel) used.push([X(this.sel.p[0]), Y(this.sel.p[1]), 14, 14]);

    // radar turgan chorrahalar
    this.radar(g, X, Y, in_, used);
    // joylar va bizneslar
    this.dots = [];
    const dot = (o, R, c) => {
      const x = X(o.p[0]),
        y = Y(o.p[1]);
      this.dots.push(o);
      g.beginPath();
      g.arc(x, y, R, 0, 7);
      g.fillStyle = c;
      g.fill();
      return [x, y];
    };
    const mark = (L, R, c, names, size) => {
      const V = L.filter((o) => in_(...o.p, 10)),
        at = V.map((o) => dot(o, R, o.b?.ownership.owner ? '#35d07f' : c));
      if (!names) return;
      g.font = `700 ${size}px ${FONT}`;
      V.forEach((o, i) => {
        const [x, y] = at[i],
          k = g.measureText(o.n).width / 2 + 3;
        if (place(x, y - 14, k, size / 2 + 1)) text(o.n, x, y - 14, c);
      });
    };
    const joy = this.L.filter((o) => o.k === 'joy');
    if (this.shown.length)
      mark(this.shown.filter((o) => o.k !== 'kocha').slice(0, 150), 5, '#ffc861', true, 13.5);
    else {
      mark(
        joy.filter((o) => o.top || s > 0.55),
        4,
        '#ffc861',
        true,
        13.5,
      );
      if (s > 0.9)
        mark(
          this.L.filter((o) => o.b),
          3,
          '#9fc4f5',
          s > 1.7,
          12.5,
        );
    }
    // ko'cha nomlari ko'cha bo'ylab
    const last = new Map();
    for (const { r: o, x, z, a, len } of this.names) {
      if (!in_(x, z) || x < x0 || x > x1 || z < z0 || z > z1) continue;
      if (o.o && o.c < 4 && s > 0.7 && len * s > 34) this.one(g, X(x), Y(z), a);
      const t = d.names[o.n];
      if (!t || (o.c > 2 && s < 0.6) || (o.c > 3 && s < 1)) continue;
      const P = last.get(t) || [];
      if (P.some((p) => Math.hypot(p[0] - x, p[1] - z) * s < 330)) continue;
      g.font = `600 ${o.c < 3 ? 13 : 12}px ${FONT}`;
      const k = g.measureText(t).width / 2 + 4;
      let e = a;
      if (Math.cos(e) < 0) e += Math.PI;
      const hw = Math.abs(Math.cos(e)) * k + 6,
        hh = Math.abs(Math.sin(e)) * k + 7;
      if (k * 2 > Math.max(len * s * 1.6, 90) || !place(X(x), Y(z), hw, hh)) continue;
      last.set(t, [...P, [x, z]]);
      g.save();
      g.translate(X(x), Y(z));
      g.rotate(e);
      text(t, 0, 0, C.text);
      g.restore();
    }
    this.ends(g, X, Y);
  }
  // bir tomonlama yo'l
  one(g, x, y, a) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.strokeStyle = '#fff';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-8, 0);
    g.lineTo(7, 0);
    g.moveTo(3, -4);
    g.lineTo(7, 0);
    g.lineTo(3, 4);
    g.stroke();
    g.restore();
  }
  radar(g, X, Y, in_, used) {
    for (const [x, z] of this.rp.junctions) {
      if (!in_(x, z, 14)) continue;
      const a = X(x),
        b = Y(z);
      used.push([a, b, 13, 12]);
      g.fillStyle = '#0d1d38';
      g.strokeStyle = '#7db4ff';
      g.lineWidth = 2;
      g.beginPath();
      g.roundRect(a - 12, b - 10, 24, 20, 5);
      g.fill();
      g.stroke();
      g.fillStyle = '#cfe3ff';
      g.save();
      g.translate(a, b);
      g.rotate(0.25);
      g.fillRect(-7, -4, 11, 6);
      g.fillRect(4.5, -2.5, 3, 3);
      g.restore();
      g.fillRect(a - 6, b + 3, 2, 4);
    }
  }
  // tanlangan yoki belgilangan yo'l, ustida yo'nalish belgilari
  line(g, X, Y) {
    const p = this.sel ? this.plan?.p : this.mm.nav?.path;
    if (!p) return;
    g.lineCap = 'round';
    for (const [c, k] of [
      ['#0a1a33', 10],
      ['#2fa8ff', 6.5],
    ]) {
      g.strokeStyle = c;
      g.lineWidth = k;
      g.beginPath();
      for (let i = 0; i < p.length; i += 2) g.lineTo(X(p[i]), Y(p[i + 1]));
      g.stroke();
    }
    let acc = 45;
    g.strokeStyle = '#fff';
    g.lineWidth = 2;
    for (let i = 2; i < p.length; i += 2) {
      const ax = X(p[i - 2]),
        ay = Y(p[i - 1]),
        dx = X(p[i]) - ax,
        dy = Y(p[i + 1]) - ay,
        l = Math.hypot(dx, dy);
      for (; acc < l; acc += 80) {
        g.save();
        g.translate(ax + (dx * acc) / l, ay + (dy * acc) / l);
        g.rotate(Math.atan2(dy, dx));
        g.beginPath();
        g.moveTo(-2.5, -3.5);
        g.lineTo(2, 0);
        g.lineTo(-2.5, 3.5);
        g.stroke();
        g.restore();
      }
      acc -= l;
    }
  }
  ends(g, X, Y) {
    const o = this.sel ? { x: this.sel.p[0], z: this.sel.p[1] } : this.mm.nav,
      m = this.me();
    if (o) {
      g.save();
      g.translate(X(o.x), Y(o.z));
      this.mm.pin(g, 8);
      g.restore();
    }
    g.save();
    g.translate(X(m.x), Y(m.z));
    g.rotate(Math.PI - m.h);
    this.mm.arrow(g, 11);
    g.restore();
  }
}
