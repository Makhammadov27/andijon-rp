// Kino ekrani, teatr sahnasi va vokzal tablosi. Tomosha paytida o'yinchi kresloda o'tiradi.
// Nima ko'rsatilishi: src/madaniyat.js, rasmlari: src/manzara.js
import * as THREE from 'three';
import { odamYasa } from './odam.js';
import { MANZARA } from './manzara.js';
import { bugun, madaniyatKind, qatnov, temirmi } from './madaniyat.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  silliq = (k) => k * k * (3 - 2 * k),
  lerp = (a, b, k) => a + (b - a) * k,
  wrap = (a) => ((((a + Math.PI) % 6.28319) + 6.28319) % 6.28319) - Math.PI,
  shrift = (n, w = 750) => `${w} ${n}px "Sofia Sans Extra Condensed Variable", sans-serif`;
// kino: sarlavha, kadr va yakun necha soniya; teatr: parda, gap va ta'zim
const KINO = { bosh: 2.6, kadr: 5.6, oxir: 2.6 },
  TEATR = { parda: 2.8, gap: 4.6, tazim: 3.6 };
export const davomi = (kind, q) =>
  kind === 'kino'
    ? KINO.bosh + q.kadr.length * KINO.kadr + KINO.oxir
    : TEATR.parda * 2 + q.gap.length * TEATR.gap + TEATR.tazim;
const KOZ = 1.5; // o'tirgan odamning ko'zi

export class Tomosha {
  // o: { room, k: Kit, qism: {nomi: Group}, parts: odam turlari, holat: () => state, say, nur: (k) => yorug'lik }
  constructor({ room, k, qism, parts, holat, say, nur }) {
    Object.assign(this, { room, qism, parts, holat, say, nur, band: null, T: null, ovoz: {}, xira: 1 });
    this.kind = madaniyatKind(room.b);
    this.ekran = k.ekran;
    this.joy = k.joy;
    const { w, h, x, y, z } = k.ekran,
      c = (this.c = document.createElement('canvas')),
      W = (c.width = this.kind === 'teatr' ? 1024 : 768);
    c.height = Math.round((W * h) / w);
    this.g = c.getContext('2d');
    this.t = new THREE.CanvasTexture(c);
    this.t.colorSpace = THREE.SRGBColorSpace;
    this.t.anisotropy = 4;
    this.m = new THREE.MeshBasicMaterial({ map: this.t });
    this.p = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(x, y + h / 2, z), this.m);
    room.group.add(this.p);
    this.q = this.kind === 'vokzal' ? null : bugun(room.b, holat?.()?.today || 0)[0];
    this.ochiq = 0; // parda
    if (this.kind === 'teatr') {
      // sahna chirog'i: zal qorayganda ham aktyorlar yorug' turadi
      const s = (this.chiroq = new THREE.SpotLight(0xffe9c4, 0, 0, 0.95, 0.5, 0));
      s.position.set(0, 4.5, z + 5);
      s.target.position.set(0, 1.4, z + 1);
      room.group.add(s, s.target);
      this.fon(this.q.fon);
      this.parda();
    } else this.bosh();
  }
  get tomoshada() {
    return !!this.band;
  }
  chiz(f) {
    f(this.g, this.c.width, this.c.height);
    this.t.needsUpdate = true;
  }
  fon(n) {
    this.chiz((g, W, H) => MANZARA[n](g, W, H, 1.3));
  }
  yoz(s, x, y, n, c = '#fff', w, al = 'center') {
    const { g } = this;
    g.font = shrift(n, w);
    g.textAlign = al;
    g.textBaseline = 'middle';
    g.fillStyle = c;
    g.fillText(s, x, y);
  }
  // bo'sh turgandagi ko'rinishi: kinoda e'lon, vokzalda qatnov jadvali
  bosh() {
    if (this.kind === 'vokzal') return this.jadval();
    this.chiz((g, W, H) => {
      MANZARA[this.q.kadr[0][0]](g, W, H, 2);
      g.fillStyle = 'rgba(6,9,18,.62)';
      g.fillRect(0, 0, W, H);
      this.yoz('Keyingi seans', W / 2, H * 0.3, 40, '#f3c65a');
      this.yoz(`“${this.q.n}”`, W / 2, H * 0.53, 88, '#fff', 850);
      this.yoz('Chiptani kassadan oling', W / 2, H * 0.76, 36, '#cfd6e2');
    });
  }
  jadval() {
    const s = Math.floor(this.holat?.()?.clock ?? 540);
    this.soat = s;
    const vaqt = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`,
      temir = temirmi(this.room.b);
    this.chiz((g, W, H) => {
      g.fillStyle = '#0c2146';
      g.fillRect(0, 0, W, H);
      this.yoz(
        temir ? 'Poyezdlar jo‘nashi' : 'Avtobuslar jo‘nashi',
        30,
        H * 0.09,
        40,
        '#f3c65a',
        800,
        'left',
      );
      this.yoz(vaqt(s), W - 30, H * 0.09, 44, '#fff', 800, 'right');
      qatnov(this.room.b, s).forEach(([m, n, y], i) => {
        const Y = H * (0.265 + i * 0.165),
          q = (m - s + 1440) % 1440;
        g.fillStyle = i % 2 ? '#0f2a58' : '#143468';
        g.fillRect(14, Y - H * 0.074, W - 28, H * 0.148);
        this.yoz(vaqt(m), 32, Y, 38, '#ffe7a6', 750, 'left');
        this.yoz(n, 150, Y, 40, '#fff', 750, 'left');
        this.yoz(temir ? `${y}-yo‘l` : `${y}-joy`, 430, Y, 34, '#b9c9e6', 650, 'left');
        this.yoz(
          q < 30 ? 'Chiqish ochiq' : q > 900 ? 'Ertaga' : 'Kutilmoqda',
          W - 32,
          Y,
          34,
          q < 30 ? '#7ee29a' : '#b9c9e6',
          650,
          'right',
        );
      });
    });
  }
  // q: tomosha, fn: tugagach (xonadan chiqib ketilsa ham) chaqiriladi
  boshla(q, fn) {
    if (this.band || !this.joy) return false;
    this.band = { q, fn, t: 0, T: davomi(this.kind, q), i: -1 };
    this.kadrT = -1;
    if (this.kind === 'teatr') {
      this.fon(q.fon);
      this.tarkib(q);
      this.say?.(`“${q.n}”, ${q.j}`, 2600);
    }
    return true;
  }
  otkaz() {
    if (this.band) this.band.t = this.band.T;
  }
  tugat() {
    const b = this.band;
    if (!b) return;
    this.band = null;
    this.ovoz = {};
    this.ket();
    this.ochiq = 0;
    if (this.kind === 'teatr') this.parda();
    else this.bosh();
    b.fn?.();
  }
  // sahnadagilar: aktyorlar yoki qo'g'irchoqlar
  tarkib(q) {
    const z = this.ekran.z + 1.05,
      n = q.kim.length;
    this.aktyor = q.kim.map(([tur, rang], i) => {
      const x = (i - (n - 1) / 2) * 1.75,
        A = { x, z: z + (i === 1 ? -0.15 : 0.1), k: 0 };
      if (!tur) A.g = this.qism['qogirchoq' + i];
      else if (this.parts) {
        A.w = odamYasa(this.room, this.parts, tur, rang);
        A.w.reset(x, A.z, 0, 0.7);
        this.room.group.add(A.w.group);
      }
      return A;
    });
  }
  ket() {
    for (const { w } of this.aktyor || []) {
      if (!w) continue;
      this.room.group.remove(w.group);
      for (const g of w.yangi) g.dispose();
    }
    this.aktyor = null;
    for (let i = 0; i < 3; i++) if (this.qism['qogirchoq' + i]) this.qism['qogirchoq' + i].visible = false;
  }
  // parda ikki tomonga yig'iladi
  parda() {
    const k = silliq(this.ochiq),
      w = this.ekran.w / 8,
      z = this.ekran.z + 2.1;
    for (let i = 0; i < 8; i++) {
      const p = this.qism['parda' + i];
      if (!p) continue;
      const s = i < 4 ? -1 : 1,
        j = i < 4 ? i : 7 - i, // chetdan nechanchi
        e = lerp(w, 0.42, k);
      p.position.set(s * (this.ekran.w / 2 - (j + 0.5) * e), 0.7, z);
      p.scale.x = (e / 1.5) * 1.03;
    }
    if (!this.band) this.ket();
  }
  kinoda(b) {
    const { q, t } = b;
    // sekundiga 15 kadr yetadi
    if (t - this.kadrT < 0.066 && this.kadrT >= 0) return;
    this.kadrT = t;
    const u = t - KINO.bosh,
      i = Math.floor(u / KINO.kadr);
    this.chiz((g, W, H) => {
      const qora = (a) => {
        g.fillStyle = `rgba(4,5,9,${clamp(a)})`;
        g.fillRect(0, 0, W, H);
      };
      if (u < 0) {
        g.fillStyle = '#05060a';
        g.fillRect(0, 0, W, H);
        g.globalAlpha = clamp(t / 0.7) * clamp(-u / 0.5);
        this.yoz(`“${q.n}”`, W / 2, H * 0.47, 96, '#fff', 850);
        this.yoz(q.j, W / 2, H * 0.68, 40, '#f3c65a');
        g.globalAlpha = 1;
      } else if (i < q.kadr.length) {
        const [n, matn] = q.kadr[i],
          e = u - i * KINO.kadr,
          z = 1.03 + (i % 2 ? e : KINO.kadr - e) * 0.012; // kamera sekin yaqinlashadi yoki uzoqlashadi
        g.save();
        // rasm pastdagi yozuv ustida tugaydi
        g.translate(W / 2, H * 0.46);
        g.scale(z, z);
        g.translate(-W / 2, -H * 0.39);
        MANZARA[n](g, W, H * 0.78, t);
        g.restore();
        g.fillStyle = '#05060a';
        g.fillRect(0, 0, W, H * 0.07);
        g.fillRect(0, H * 0.85, W, H * 0.15);
        this.yoz(matn, W / 2, H * 0.925, 36, '#fff', 650);
        qora(1 - Math.min(e, KINO.kadr - e) / 0.45);
      } else {
        g.fillStyle = '#05060a';
        g.fillRect(0, 0, W, H);
        g.globalAlpha = clamp((u - q.kadr.length * KINO.kadr) / 0.6);
        this.yoz('Tamom', W / 2, H * 0.5, 90, '#fff', 850);
        g.globalAlpha = 1;
      }
    });
  }
  sahnada(b, dt, t) {
    const { q } = b,
      P = TEATR.parda,
      e = b.t - P,
      i = Math.floor(e / TEATR.gap),
      tazim = e > q.gap.length * TEATR.gap,
      yopil = b.t > b.T - P;
    this.ochiq = yopil ? 1 - (b.t - b.T + P) / P : clamp(b.t / P);
    this.ochiq = clamp(this.ochiq * 1.15);
    this.parda();
    if (e > 0 && i !== b.i && !tazim) {
      b.i = i;
      const [kim, matn] = q.gap[i];
      this.say?.(`${q.kim[kim][2]}: ${matn}`, (TEATR.gap - 0.4) * 1000);
    }
    this.ovoz.qarsak = tazim ? 1 : 0;
    const gapir = e > 0 && !tazim ? q.gap[i][0] : -1;
    (this.aktyor || []).forEach((A, j) => {
      const s = j === gapir ? 1 : 0;
      A.k += clamp(s - A.k, -dt * 2.2, dt * 2.2);
      const k = silliq(A.k),
        boq = gapir < 0 || s ? 0 : Math.sign(this.aktyor[gapir].x - A.x) * 0.95, // gapirayotganga qaraydi
        z = A.z + k * 0.45;
      A.h = (A.h || 0) + wrap(boq - (A.h || 0)) * Math.min(1, dt * 5);
      if (A.g) {
        A.g.visible = true;
        A.g.scale.setScalar(1.9);
        A.g.position.set(
          A.x + Math.sin(t * 2.3 + j) * 0.03,
          0.74 + Math.abs(Math.sin(t * (s ? 7 : 1.6) + j)) * (s ? 0.13 : 0.02),
          z,
        );
        A.g.rotation.set(
          tazim ? 0.35 * Math.abs(Math.sin(b.t * 2)) : 0,
          A.h * 0.8,
          Math.sin(t * (s ? 6 : 1.4) + j) * (s ? 0.12 : 0.03),
        );
        return;
      }
      const w = A.w;
      if (!w) return;
      const o = w.z;
      w.x = A.x;
      w.z = z;
      w.y = w.vis = 0.7;
      w.h = A.h;
      w.fwd = Math.abs(w.z - o) / Math.max(dt, 1e-3);
      w.ph += w.fwd * dt * 3.1;
      w.pose(t, true);
      w.tana.rotation.x += w.lean;
      if (s) {
        // qo'li bilan tushuntiradi
        w.arm.forEach(([a, c], n) => {
          a.rotation.x = -0.75 * k + Math.sin(t * 2.6 + n * 1.9) * 0.3 * k;
          a.rotation.z = (n ? -1 : 1) * (0.12 + 0.2 * k);
          c.rotation.x = -0.75 * k + Math.sin(t * 3.4 + n) * 0.25 * k;
        });
        w.bosh.rotation.x = Math.sin(t * 4.2) * 0.06;
      }
      if (tazim) w.tana.rotation.x += 0.75 * Math.max(0, Math.sin((e - q.gap.length * TEATR.gap) * 1.7));
    });
  }
  step(t) {
    const dt = Math.min(0.05, this.T === null ? 0 : Math.max(0, t - this.T)),
      b = this.band;
    this.T = t;
    if (this.kind === 'vokzal') {
      if (Math.floor(this.holat?.()?.clock ?? 540) !== this.soat) this.jadval();
      return;
    }
    if (b) {
      b.t += dt;
      this.ovoz.musiqa = this.kind === 'kino' || b.t < TEATR.parda ? 1 : 0;
      if (b.t >= b.T) this.tugat();
      else if (this.kind === 'kino') this.kinoda(b);
      else this.sahnada(b, dt, t);
    }
    // zal sekin qorayadi va yoritiladi
    const x = this.band ? (this.kind === 'kino' ? 0.24 : 0.4) : 1;
    if (Math.abs(x - this.xira) > 0.002) {
      this.xira += clamp(x - this.xira, -dt * 0.5, dt * 0.9);
      this.nur?.(this.xira);
      if (this.chiroq) this.chiroq.intensity = 2.1 * (1 - this.xira);
      if (this.kind === 'teatr') this.m.color.setScalar(0.72 + 0.28 * this.xira);
    }
  }
  // o'tirgan joydan ko'rinish: sichqoncha bilan biroz atrofga qarasa bo'ladi
  kamera(cam, cy, cp, look) {
    const {
        room: R,
        joy: [x, z],
        ekran: E,
      } = this,
      teatr = this.kind === 'teatr',
      d = z - E.z - (teatr ? 1 : 0),
      y = teatr ? 1.95 : E.y + E.h / 2 - 0.08,
      h = Math.atan2(E.x - x, -d) + clamp(wrap(cy - Math.PI), -0.8, 0.8),
      p = Math.atan2(y - KOZ, d) + clamp(cp, -0.5, 0.5);
    cam.position.set(R.x + x, R.y + KOZ, R.z + z);
    look.set(
      cam.position.x + Math.sin(h) * Math.cos(p) * 9,
      cam.position.y + Math.sin(p) * 9,
      cam.position.z + Math.cos(h) * Math.cos(p) * 9,
    );
    cam.lookAt(look);
    // ekran yoki sahna eni kadrga sig'sin
    const yarim = Math.atan(((teatr ? 7.4 : E.w) * 0.56) / d / Math.max(1, cam.aspect));
    cam.fov += (clamp((yarim * 360) / Math.PI, 30, 72) - cam.fov) * 0.2;
    cam.updateProjectionMatrix();
  }
  close() {
    this.tugat();
    this.p.geometry.dispose();
    this.m.dispose();
    this.t.dispose();
    this.chiroq?.dispose();
  }
}
