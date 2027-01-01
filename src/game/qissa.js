// Qissa mantig'i: qaysi bob, qaysi qadam, qahramonlar qayerda. Ekranga chiqarmaydi, brauzersiz sinaladi.
import { BOB, GAP, ISH, KIM, YUK } from './qissa-matn.js';
import { tibKind } from '../tibbiyot.js';

export const GAP_R = 2.3, // qahramon bilan shuncha yaqindan gaplashiladi
  QOL_R = 1.7, // yuk olinadigan va qo'yiladigan masofa
  JOY_R = 11; // mashina to'xtaydigan doira
const hyp = Math.hypot;

export class Qissa {
  // odamlar: joyida turgan odamlar [x, z, ...] 5 tadan: qahramon ularning ustida turmasin
  constructor({ map, nav, state, byId, parked = () => null, odamlar = [], gulzor = [], rng = Math.random }) {
    Object.assign(this, { map, nav, state, byId, parked, odamlar, gulzor, rng });
    this.cur = null; // { m, i, q: qadam holati }
    this.gap = null; // ochiq suhbat: { L, i, kim, fn }
    this.J = new Map();
    this.band = []; // qahramonlar turgan joylar: ustma-ust tushmasin
    this.kim = {};
    for (const k in KIM) this.kim[k] = { id: k, ...KIM[k], at: this.joy(KIM[k].joy, k), yashirin: false };
  }

  // ---------- joylar ----------
  // yozuvdan nuqta: { x, z, h, n }. Bir xil yozuv doim bir xil nuqta beradi
  joy(p, kim = '') {
    const key = kim + '|' + p.b + p.t + (p.r || '');
    let q = this.J.get(key);
    if (!q) this.J.set(key, (q = this.izla(p, !!kim)));
    return q;
  }
  izla({ b: id, t, r = [3.8, 16] }, odam) {
    const b = this.byId.get(id),
      [ex, ez] = b.interaction.p,
      n = b.name,
      D = this.odamlar,
      yon = [];
    if (t === 'yol') {
      const c = this.nav.curb(b.access.x, b.access.z, ...b.entrance.p) || { x: b.access.x, z: b.access.z };
      return { ...c, h: Math.atan2(ex - c.x, ez - c.z), n };
    }
    for (let i = 0; i < D.length; i += 5)
      if (hyp(D[i] - ex, D[i + 1] - ez) < r[1] + 30) yon.push([D[i], D[i + 1]]);
    // eshikdan boshlab kengayib boradigan halqa: ochiq, yo'l ustida emas, eshikdan to'siqsiz ko'rinadi
    for (const qattiq of [1, 0])
      for (let R = r[0]; R <= r[1] + (qattiq ? 0 : 25); R += 1)
        for (let i = 0; i < 24; i++) {
          // avval ko'cha tomon tekshiriladi
          const a = b.entrance.h + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 12),
            x = ex + Math.sin(a) * R,
            z = ez + Math.cos(a) * R;
          if (!this.bosh(x, z, odam ? 0.8 : 0.9)) continue;
          if (this.band.some((q) => hyp(q.x - x, q.z - z) < (odam ? 2.6 : 2))) continue;
          if (yon.some((q) => hyp(q[0] - x, q[1] - z) < (qattiq ? 2 : 1.2))) continue;
          if (qattiq && this.map.sight(ex, ez, x, z, 1) < 1) continue;
          const q = { x, z, h: Math.atan2(ex - x, ez - z) + Math.PI, n };
          this.band.push(q);
          return q;
        }
    const [x, z] = this.map.free(ex, ez, 0.6);
    return { x, z, h: b.entrance.h, n };
  }
  bosh(x, z, r) {
    const { map } = this;
    if (!map.open(x, z, r) || map.inside(x, z) || Math.abs(map.ground(x, z, 0.5)) > 0.06) return false;
    // gullar orasida buyum ko'rinmaydi, odam ham turmaydi
    const G = this.gulzor;
    for (let i = 0; i < G.length; i += 6) {
      const a = x - G[i],
        b = z - G[i + 1],
        c = Math.cos(G[i + 2]),
        s = Math.sin(G[i + 2]);
      if (Math.abs(a) + Math.abs(b) > 60) continue;
      if (Math.abs(a * c - b * s) < G[i + 3] / 2 + r && Math.abs(a * s + b * c) < G[i + 4] / 2 + r)
        return false;
    }
    const q = map.nearestRoad(x, z, 12, 4, 0);
    return !q || q.d > 1.1;
  }
  // bemorga eng yaqin shifoxona (tez yordam stansiyasining o'zi emas)
  shifoxona(p) {
    let best = null,
      bd = 1e9;
    for (const b of this.byId.values()) {
      if (tibKind(b) !== 'klinika' || !b.access.ok || /Tez yordam/.test(b.name)) continue;
      const d = hyp(b.access.x - p.x, b.access.z - p.z);
      if (d < bd && d > 150 && this.nav.route(p.x, p.z, b.access.x, b.access.z)) {
        bd = d;
        best = b;
      }
    }
    return best && this.joy({ b: best.id, t: 'yol' });
  }
  // takroriy ish uchun tasodifiy joy
  tasodif(p, min, max, turi) {
    const L = [...this.byId.values()].filter((b) => {
      const d = b.access.ok ? hyp(b.access.x - p.x, b.access.z - p.z) : 0;
      return d > min && d < max && (!turi || turi.includes(b.type));
    });
    for (let k = 0; k < 40 && L.length; k++) {
      const b = L[Math.floor(this.rng() * L.length)],
        q = this.joy({ b: b.id, t: 'yol' }),
        r = this.nav.route(p.x, p.z, q.x, q.z),
        y = this.map.nearestRoad(q.x, q.z, 20, 4, 0);
      // tor ko'chada furgon bilan burilib bo'lmaydi
      if (r && y?.q.r.w >= 5.5 && r.len < max * 2.2) return { b: b.id, t: 'yol' };
    }
    return null;
  }

  // ---------- holat ----------
  get i() {
    return this.state.qissa;
  }
  get bob() {
    return BOB[this.i] || null;
  }
  get tugadi() {
    return this.i >= BOB.length;
  }
  // o'yinchining qo'lida yuk bormi
  get qol() {
    return this.cur?.q.t === 'yuk' && this.cur.q.qolda ? this.cur.q.nima : null;
  }
  // mashinani almashtirib bo'lmaydigan payt
  get mashinada() {
    const c = this.cur;
    return !!c && (c.tez || c.yolda || c.ortilgan > 0);
  }
  // takroriy ish ochilganmi
  ishi(k) {
    const w = ISH[k];
    return w && this.i > BOB.findIndex((b) => b.id === w.keyin) ? w : null;
  }
  // hozir kim kutyapti: [qahramon id, yozuv]
  get kutyapti() {
    const c = this.cur;
    if (c) return c.q.t === 'gap' ? c.q.kim : null;
    return this.bob?.kim || null;
  }

  // ---------- suhbat ----------
  // yaqin turgan qahramon. Kutayotgani yonida bo'lsa, boshqasi yaqinroq tursa ham o'sha
  yaqin(p) {
    const w = this.kim[this.kutyapti];
    if (w && !w.yashirin && hyp(w.at.x - p.x, w.at.z - p.z) < GAP_R) return w;
    let best = null,
      bd = GAP_R;
    for (const k of Object.values(this.kim)) {
      const d = hyp(k.at.x - p.x, k.at.z - p.z);
      if (!k.yashirin && d < bd) {
        bd = d;
        best = k;
      }
    }
    return best;
  }
  // E bosilganda nima bo'lishi. null: qissaga aloqasi yo'q
  tip(p) {
    if (this.gap) return this.gap.i < this.gap.L.length - 1 ? 'Davom etish' : this.gap.oxir || 'Tushunarli';
    const c = this.cur,
      q = c?.q;
    if (q?.t === 'yuk') {
      if (q.qolda) {
        if (this.yetdi(p, q.ga)) return q.ga.mashina ? 'Mashinaga ortish' : 'Yukni qo‘yish';
        return null;
      }
      if (this.yetdi(p, q.dan) && q.qoldi) return q.dan.mashina ? 'Mashinadan olish' : 'Ko‘tarish';
    }
    if (q?.t === 'top' && hyp(q.x - p.x, q.z - p.z) < 1.9) return 'Olish';
    const k = this.yaqin(p);
    return k && !this.qol ? `${k.n} bilan gaplashish` : null;
  }
  yetdi(p, o) {
    const at = this.nuqta(o);
    if (o.mashina && at && hyp(at.cx - p.x, at.cz - p.z) < 3) return true;
    return !!at && hyp(at.x - p.x, at.z - p.z) < QOL_R + (o.mashina ? 0.5 : o.kim ? 0.5 : 0);
  }
  // o'yinchi E bosdi. Qaytaradi: hodisalar
  use(p) {
    const g = this.gap;
    if (g) {
      if (++g.i < g.L.length) return [{ t: 'gapir', g }];
      this.gap = null;
      return [{ t: 'gaptamom' }, ...(g.fn?.() || [])];
    }
    const q = this.cur?.q;
    if (q?.t === 'yuk') {
      if (q.qolda && this.yetdi(p, q.ga)) {
        q.qolda = false;
        q.qoyildi++;
        if (q.ga.mashina) this.cur.ortilgan = q.qoyildi;
        const e = [{ t: 'qoydi', q }];
        return q.qoyildi >= q.n ? [...e, ...this.keyingi(p)] : e;
      }
      if (!q.qolda && q.qoldi && this.yetdi(p, q.dan)) {
        q.qolda = true;
        q.qoldi--;
        if (q.dan.mashina) this.cur.ortilgan = q.qoldi;
        return [{ t: 'kotardi', q }];
      }
      if (q.qolda) return [];
    }
    if (q?.t === 'top' && hyp(q.x - p.x, q.z - p.z) < 1.9) return [{ t: 'topdi', q }, ...this.keyingi(p)];
    const k = this.yaqin(p);
    if (!k) return null;
    return this.gapir(k, p);
  }
  och(kim, L, fn, oxir) {
    this.gap = { kim, L, i: 0, fn, oxir };
    return [{ t: 'gapir', g: this.gap }];
  }
  gapir(k, p) {
    const c = this.cur;
    if (c) {
      if (c.q.t === 'gap' && c.q.kim === k.id) return this.och(k.id, c.q.L, () => this.keyingi(p));
      return this.och(k.id, [
        [k.id, c.m.kim === k.id ? 'Ishni tugating, keyin gaplashamiz.' : this.oddiy(k.id)],
      ]);
    }
    const no = this.toxtat?.();
    if (this.bob?.kim === k.id)
      return no
        ? this.och(k.id, [[k.id, no]])
        : this.och(k.id, this.bob.L, () => this.boshla(this.bob, p), 'Roziman');
    const w = this.ishi(k.id);
    if (w)
      return no
        ? this.och(k.id, [[k.id, no]])
        : this.och(
            k.id,
            [[k.id, this.oddiy(k.id)], ...w.L],
            () => this.boshla(this.takror(k.id), p),
            'Roziman',
          );
    return this.och(k.id, [[k.id, this.oddiy(k.id)]]);
  }
  oddiy(k) {
    return GAP[k][this.tugadi ? 2 : this.i < 5 ? 0 : 1];
  }
  // uzoqlashsa suhbat yopiladi, ish boshlanmaydi
  uzoq(p) {
    const k = this.gap && this.kim[this.gap.kim];
    if (k && hyp(k.at.x - p.x, k.at.z - p.z) > 5) {
      this.gap = null;
      return true;
    }
    return false;
  }

  // ---------- bob ----------
  takror(k) {
    const w = ISH[k],
      at = this.kim[k].at;
    let p = at,
      len = 0;
    const yur = (min, max, turi) => {
      const j = this.tasodif(p, min, max, turi);
      if (!j) return null;
      const q = this.joy(j);
      len += this.nav.route(p.x, p.z, q.x, q.z)?.len || 0;
      p = q;
      return j;
    };
    let oxirgi = null;
    const TUR = ['erkak', 'ayol', 'otaxon', 'onaxon', 'yigit'],
      Q = w.Q.map((o) => {
        const q = { ...o };
        if (q.mehmon) q.mehmon = [TUR[Math.floor(this.rng() * TUR.length)], q.mehmon[1]];
        if (q.J) q.J = q.J.map(() => yur(350, 1100)).filter(Boolean);
        if (q.joy === '?') q.joy = oxirgi = yur(500, 1700, q.t === 'bor' ? ['kafe', 'restoran'] : null);
        if (q.ga === '?yon') q.ga = { b: oxirgi?.b, t: 'yon', r: [3.8, 16] };
        return q;
      });
    if (Q.some((q) => q.joy === null || (q.J && q.J.length < 3))) return null;
    return {
      id: 'ish-' + k,
      n: w.n,
      kim: k,
      takror: true,
      pay: Math.round((w.pay[0] + w.pay[1] * len) / 1e4) * 1e4,
      Q,
    };
  }
  boshla(m, p) {
    if (!m) return [{ t: 'ishyoq' }];
    this.cur = { m, i: -1, q: {}, but: 100, ortilgan: 0, tez: false, yolda: null };
    return [{ t: 'bob', m }, ...this.keyingi(p)];
  }
  // keyingi qadamga o'tadi
  keyingi(p = this.last || { x: 0, z: 0 }) {
    const c = this.cur;
    if (!c) return [];
    if (c.q.t === 'bor') {
      const o = c.yolda;
      c.yolda = null;
      if (o?.kim) this.kim[o.kim].yashirin = false;
    }
    const s = c.m.Q[++c.i];
    if (!s) return this.tamom();
    const q = (c.q = { ...s });
    this.last = null;
    for (const k in s.joyda || {}) this.kim[k].at = this.joy(s.joyda[k], k);
    if (q.t === 'yuk') {
      q.dan = this.manzil(q.dan);
      q.ga = this.manzil(q.ga);
      Object.assign(q, { qoldi: q.n, qoyildi: 0, qolda: false });
    } else if (q.t === 'poyga') {
      q.J = q.J.map((j) => this.joy(j));
      q.k = 0;
      let len = 0,
        a = p;
      for (const j of q.J) {
        len += this.nav.route(a.x, a.z, j.x, j.z)?.len ?? hyp(a.x - j.x, a.z - j.z) * 1.5;
        a = j;
      }
      q.jami = q.left = (30 + len / 8.2) * q.sek;
    } else if (q.t === 'top') {
      const o = this.joy(q.joy),
        n = { x: o.x, z: o.z };
      // doira markazi sal suriladi: buyum doim o'rtada yotmasin
      const a = this.rng() * 6.28,
        d = this.rng() * q.R * 0.7;
      Object.assign(q, n, { cx: o.x + Math.cos(a) * d, cz: o.z + Math.sin(a) * d, n: o.n });
    } else if (q.t === 'ol' || q.t === 'bor') {
      q.at = q.joy === 'shifoxona' ? this.shifoxona(p) : this.joy(q.joy);
      if (q.t === 'ol' && q.kim) {
        // qahramon yo'l chetiga chiqib turadi
        this.kim[q.kim].at = q.at;
        this.kim[q.kim].yashirin = false;
      }
      if (q.t === 'bor') c.but = 100;
      if (q.sek) {
        const r = this.nav.route(p.x, p.z, q.at.x, q.at.z),
          len = r?.len ?? hyp(p.x - q.at.x, p.z - q.at.z) * 1.5;
        q.jami = q.left = (40 + len / (c.tez ? 9.2 : 8.6)) * q.sek;
      }
    }
    return [{ t: 'qadam', q, m: c.m }];
  }
  manzil(o) {
    return o === 'mashina' ? { mashina: true } : o.kim ? o : { ...this.joy(o) };
  }
  // yuk nuqtasi hozir qayerda
  nuqta(o) {
    if (o.mashina) return this.parked();
    if (o.kim) {
      // qahramonning yonida, oyog'i tagida emas
      const a = this.kim[o.kim].at;
      return { x: a.x + Math.cos(a.h) * 1.1, z: a.z - Math.sin(a.h) * 1.1, n: this.kim[o.kim].n };
    }
    return o;
  }
  tamom() {
    const { m } = this.cur;
    this.cur = null;
    this.joyiga();
    if (!m.takror) this.state.qissa++;
    this.state.gift(m.pay, m.takror ? 20 : 60);
    this.state.count(m.takror ? 'qissaish' : 'qissa');
    return [{ t: 'bobtamom', m, pay: m.pay, oxiri: !m.takror && this.tugadi, next: this.bob }];
  }
  joyiga() {
    for (const k in this.kim) Object.assign(this.kim[k], { at: this.joy(KIM[k].joy, k), yashirin: false });
  }
  // bekor bo'ldi: bob boshidan takrorlanadi
  yiqil(why) {
    const c = this.cur;
    this.gap = null;
    if (!c) return [];
    this.cur = null;
    this.last = null;
    this.joyiga();
    return [{ t: 'yiqildi', why, m: c.m, tez: c.tez }];
  }
  zarba(p) {
    const q = this.cur?.q;
    if (!q?.avayla || p < 1.5) return [];
    this.cur.but = Math.max(0, this.cur.but - (p - 1) * 8 * (q.mort || 1));
    return this.cur.but ? [] : this.yiqil('Juda qattiq zarba bo‘ldi');
  }

  // ---------- jarayon ----------
  // s: { act, x, z, speed }
  step(dt, s) {
    const c = this.cur;
    if (this.gap && (s.act !== 'walk' || this.uzoq(s))) {
      this.gap = null;
      return [{ t: 'gaptamom' }];
    }
    if (!c) return [];
    const q = c.q;
    if (s.act !== 'drone') {
      // ko'chib o'tish: faqat vaqtli, yo'lovchili yoki yukli qadamda mumkin emas
      if (
        this.last &&
        hyp(this.last.x - s.x, this.last.z - s.z) > 60 &&
        (q.left !== undefined || this.mashinada || this.qol)
      )
        return this.yiqil('Ko‘chib o‘tdingiz');
      this.last = { x: s.x, z: s.z };
    }
    if (q.left !== undefined && (q.left -= dt) < 0) return this.yiqil('Vaqt tugadi');
    if (s.act !== 'drive') return [];
    const tox = Math.abs(s.speed) < 0.6;
    if (q.t === 'poyga') {
      const j = q.J[q.k];
      if (hyp(j.x - s.x, j.z - s.z) > JOY_R + 1) return [];
      if (++q.k < q.J.length) return [{ t: 'nuqta', q }];
      return this.keyingi(s);
    }
    if ((q.t === 'ol' || q.t === 'bor') && tox && hyp(q.at.x - s.x, q.at.z - s.z) < JOY_R) {
      if (q.t === 'bor') return [{ t: 'yetdi', q, yolda: c.yolda }, ...this.keyingi(s)];
      c.yolda = { kim: q.kim, mehmon: q.mehmon };
      if (q.kim) this.kim[q.kim].yashirin = true;
      return [{ t: 'oldi', q, yolda: c.yolda }, ...this.keyingi(s)];
    }
    return [];
  }
  // tez yordam mashinasiga o'tildi yoki topshirildi
  almashdi(on, p) {
    if (this.cur) this.cur.tez = on;
    this.kim.dilnoza.yashirin = on; // mashinada, bemor yonida
    return this.keyingi(p);
  }

  // ---------- ekran uchun ----------
  // navigator va nur ko'rsatadigan nuqta
  get target() {
    const q = this.cur?.q;
    if (!q) return null;
    if (q.t === 'gap') {
      const k = this.kim[q.kim];
      return { x: k.at.x, z: k.at.z, r: 1.3, n: k.n };
    }
    if (q.t === 'yuk') {
      const p = this.nuqta(q.qolda ? q.ga : q.dan);
      return p && { x: p.x, z: p.z, r: 0.9, n: p.n || 'Mashinangiz' };
    }
    if (q.t === 'top') return { x: q.cx, z: q.cz, r: q.R, n: q.n };
    if (q.t === 'poyga') return { ...q.J[q.k], r: JOY_R };
    return q.at ? { x: q.at.x, z: q.at.z, r: JOY_R, n: q.at.n } : null;
  }
  // topshiriq kartasi: { b, n, s, late }
  karta(masofa = '') {
    const c = this.cur;
    if (!c) return null;
    const q = c.q,
      T = this.target,
      vaqt =
        q.left === undefined
          ? ''
          : `${Math.floor(q.left / 60)}:${String(Math.floor(q.left % 60)).padStart(2, '0')}`,
      n =
        q.t === 'gap'
          ? `${this.kim[q.kim].n} bilan gaplashing`
          : q.t === 'yuk'
            ? q.qolda
              ? q.ga.mashina
                ? 'Mashinaga orting'
                : `Olib boring: ${T?.n || ''}`
              : `${YUK[q.nima][0].toUpperCase() + YUK[q.nima].slice(1)}ni ${q.dan.mashina ? 'mashinadan oling' : 'ko‘taring'}`
            : q.t === 'top'
              ? 'Doira ichidan qidiring'
              : q.t === 'poyga'
                ? `Nuqta ${q.k + 1} / ${q.J.length}: ${T.n}`
                : q.t === 'ol'
                  ? `${q.kim ? this.kim[q.kim].n : q.mehmon[1]}ni oling: ${T?.n}`
                  : q.t === 'bor'
                    ? `Yetib boring: ${T?.n}`
                    : 'Kuting',
      s = [
        masofa,
        vaqt,
        q.t === 'yuk' && q.n > 1 ? `${q.qoyildi} / ${q.n}` : '',
        q.avayla ? `${q.avayla} ${Math.round(c.but)}%` : '',
      ].filter(Boolean);
    return { b: c.m.n, n, s: s.join('   '), late: q.left !== undefined && q.left < 15 };
  }
}
