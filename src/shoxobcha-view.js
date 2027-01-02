// Shoxobchaning ko'chadagi ko'rinishi: kolonka va zaryad ustunlari, ekranidagi raqamlar, shlang va xodim.
// Joylari va quyish hisobi: src/shoxobcha.js
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { C } from './citygeo.js';
import { odamYasa } from './odam.js';
import { bak, burchak, jihozlar, shoxKind, ustunlar, yol } from './shoxobcha.js';

const lerp = (a, b, k) => a + (b - a) * k,
  clamp = (v) => Math.max(0, Math.min(1, v)),
  wrap = (a) => ((((a + Math.PI) % 6.28319) + 6.28319) % 6.28319) - Math.PI,
  KORINISH = 170, // m
  BOLAK = 18, // shlang bo'laklari
  ORTA = 0.18, // kolonka orolchasi balandligi
  // ustunga nisbatan: shlang chiqadigan joy, uch ilgagi (old va orqa tomonda bir xil)
  ILGAK = {
    azs: { bosh: [1.74, 0.3, 0.48], uch: [0.28, 0.72, 0.42] },
    tok: { bosh: [1.3, 0.12, 0.27], uch: [0.16, 0.8, 0.2] },
  },
  EKRAN = { azs: [0.56, 0.3, 1.55, 0.425], tok: [0.34, 0.22, 1.3, 0.215] }; // eni, bo'yi, markazi, old tomoni

const q = (L, w, h, d, x, y, z, col) => {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed().translate(x, y + h / 2, z),
    c = C(col),
    a = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) a.set(c, i);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  L.push(g);
};
// modeli kelmagan jihozning soddasi
const SHAKL = {
  kolonka(L) {
    q(L, 0.98, 1.85, 0.72, 0, 0, 0, 0xf0f0ee);
    q(L, 1, 0.55, 0.8, 0, 1.3, 0, 0x2a2e33);
    for (const s of [-1, 1]) {
      q(L, 0.64, 0.38, 0.03, 0, 1.36, s * 0.405, 0x14171a);
      for (const x of [-0.28, 0, 0.28]) q(L, 0.16, 0.34, 0.05, x, 0.62, s * 0.37, 0x2a2e33);
    }
  },
  tok_ustuni(L) {
    q(L, 0.6, 0.08, 0.4, 0, 0, 0, 0x8b949b);
    q(L, 0.5, 1.6, 0.32, 0, 0.08, 0, 0xf1f3f2);
    q(L, 0.52, 0.12, 0.34, 0, 1.58, 0, 0x1f8a4c);
    q(L, 0.4, 0.28, 0.03, 0, 1.16, 0.165, 0x14171a);
    q(L, 0.06, 0.9, 0.02, -0.2, 0.2, 0.165, 0x1f8a4c);
  },
  pistolet(L) {
    q(L, 0.05, 0.05, 0.3, 0, 0.17, 0, 0x9aa1a6);
    q(L, 0.06, 0.09, 0.14, 0, 0.14, -0.06, 0x1f8a4c);
    q(L, 0.045, 0.16, 0.05, 0, 0, -0.09, 0x1c1e20);
  },
  tok_vilkasi(L) {
    q(L, 0.1, 0.1, 0.1, 0, 0.06, 0.08, 0x1c1e20);
    q(L, 0.05, 0.07, 0.18, 0, 0.05, -0.04, 0x1f8a4c);
  },
  shina_pompasi(L) {
    q(L, 0.5, 0.06, 0.4, 0, 0, 0, 0x8b949b);
    q(L, 0.42, 1.3, 0.3, 0, 0.06, 0, 0x1b4f9a);
    q(L, 0.3, 0.24, 0.02, 0, 0.98, 0.155, 0xf1f3f2);
  },
  ot_ochirgich(L) {
    q(L, 0.5, 1.1, 0.06, 0, 0, -0.12, 0x8b1a1a);
    for (const x of [-0.12, 0.12]) q(L, 0.16, 0.55, 0.16, x, 0.12, 0, 0xd2232e);
  },
};
// modellar bir xil ko'rinishga keltiriladi: indekssiz, rang uchta son
const tekis = (g) => {
  const a = g.index ? g.toNonIndexed() : g.clone(),
    c = a.attributes.color,
    k = new Float32Array(c.count * 3);
  for (let i = 0; i < c.count; i++) k.set([c.getX(i), c.getY(i), c.getZ(i)], i * 3);
  for (const n of Object.keys(a.attributes)) if (!/^(position|normal)$/.test(n)) a.deleteAttribute(n);
  a.setAttribute('color', new THREE.BufferAttribute(k, 3));
  return a;
};

export class ShoxobchaView {
  constructor({ scene, world, map, rp, v, parts }) {
    Object.assign(this, { scene, world, map, v, kutish: 0, geo: {}, odam: {}, T: 0 });
    this.lam = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.L = rp.businesses.filter(shoxKind).map((b) => ({ b, tur: shoxKind(b), U: ustunlar(b), m: null }));
    this.parts = parts;
    // kechasi ayvon chiroqlari: yerga tushgan nur, kolonkalar ham yorishadi
    this.nur = new THREE.MeshBasicMaterial({
      map: world.glowMat.map,
      color: 0xfff2d8,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    // shlang
    this.shlang = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.02, 0.02, 1, 6).rotateX(Math.PI / 2),
      new THREE.MeshLambertMaterial({ color: 0x17181a }),
      BOLAK,
    );
    this.shlang.frustumCulled = false;
    this.shlang.visible = false;
    this.uch = new THREE.Mesh(undefined, this.lam);
    this.uch.visible = false;
    // ekran: old va orqa tomonda bir xil
    const c = (this.c = document.createElement('canvas'));
    c.width = 256;
    c.height = 138;
    this.rasm = new THREE.CanvasTexture(c);
    this.rasm.colorSpace = THREE.SRGBColorSpace;
    this.ekran = new THREE.Group();
    const e = new THREE.MeshBasicMaterial({ map: this.rasm, toneMapped: false });
    for (const s of [0, 1]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), e);
      p.rotation.y = s * Math.PI;
      this.ekran.add(p);
    }
    this.ekran.visible = false;
    scene.add(this.shlang, this.uch, this.ekran);
    this.O = new THREE.Object3D();
    this.A = new THREE.Vector3();
    this.B = new THREE.Vector3();
  }
  // nomi bo'yicha geometriya: modeli bo'lsa o'sha
  shakl(n) {
    const own = this.world.A.yoqilgi?.[n],
      k = own ? n : n + '_';
    return (this.geo[k] ||= own
      ? tekis(own)
      : (() => {
          const L = [];
          SHAKL[n](L);
          return mergeGeometries(L);
        })());
  }
  // shoxobchaning qimirlamaydigan jihozlari bitta bo'lak
  yasa(s) {
    const L = [],
      qoy = (n, x, y, z, h) => L.push(this.shakl(n).clone().rotateY(h).translate(x, y, z));
    for (const u of s.U) {
      const azs = s.tur === 'azs',
        y = azs ? ORTA : 0,
        [a, b, o] = ILGAK[s.tur].uch,
        S = Math.sin(u.h),
        K = Math.cos(u.h);
      qoy(azs ? 'kolonka' : 'tok_ustuni', u.x, y, u.z, u.h);
      for (const t of azs ? [-1, 1] : [1])
        for (const e of azs ? [-1, 0, 1] : [1])
          qoy(
            azs ? 'pistolet' : 'tok_vilkasi',
            u.x + K * a * e + S * o * t,
            y + b,
            u.z - S * a * e + K * o * t,
            u.h + (t < 0 ? 0 : Math.PI),
          );
    }
    for (const [n, x, z, h, y] of jihozlar(s.b)) qoy(n, x, y, z, h);
    const m = (s.m = new THREE.Mesh(mergeGeometries(L), this.lam));
    for (const g of L) g.dispose();
    m.castShadow = m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    s.model = !!this.world.A.yoqilgi;
    if (s.tur === 'azs') {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(26, 17).rotateX(-Math.PI / 2), this.nur),
        [a, b] = s.U.slice(1, 3);
      p.position.set((a.x + b.x) / 2, 0.06, (a.z + b.z) / 2);
      p.rotation.y = a.h;
      p.renderOrder = 3;
      m.add(p);
      m.nur = p;
    }
    this.scene.add(m);
  }
  // shu nuqtaga eng yaqin ustun
  yaqin(x, z, r) {
    let best = null;
    for (const s of this.L)
      for (const u of s.U) {
        const d = Math.hypot(u.x - x, u.z - z);
        if (d < r) {
          r = d;
          best = u;
        }
      }
    return best;
  }
  xodim(tur) {
    if (!this.odam[tur]) {
      const w = (this.odam[tur] = odamYasa(
        this.map,
        this.parts,
        'yigit',
        tur === 'azs' ? 0xb3202a : 0x1f8a4c,
      ));
      w.group.visible = false;
      this.scene.add(w.group);
    }
    return this.odam[tur];
  }
  // y: Quyish yoki null
  draw(dt, T, cam, y) {
    if ((this.kutish -= dt) < 0) {
      this.kutish = 0.4;
      const tun = this.world.t.night;
      this.nur.opacity = tun * 0.6;
      this.lam.color.setRGB(1 + tun * 2.6, 1 + tun * 2.3, 1 + tun * 1.7);
      for (const s of this.L) {
        s.d = Math.hypot(s.U[0].x - cam.x, s.U[0].z - cam.z);
        const k = s.d < KORINISH && !this.world.room;
        // modeli keyin yuklanib bo'lsa, qayta yasaladi
        if (k && s.m && s.model !== !!this.world.A.yoqilgi) {
          this.scene.remove(s.m);
          s.m.geometry.dispose();
          s.m = null;
        }
        if (k && !s.m) this.yasa(s);
        if (s.m) s.m.visible = k;
        if (s.m?.nur) s.m.nur.visible = tun > 0.05;
      }
    }
    for (const tur of ['azs', 'tok']) this.odamlar(dt, T, tur, y?.tur === tur ? y : null);
    this.quyish(y);
  }
  odamlar(dt, T, tur, y) {
    let s = null;
    for (const q of this.L) if (q.tur === tur && q.d < 90 && (!s || q.d < s.d)) s = q;
    if (y) s = this.L.find((q) => q.U[0].b === y.u.b);
    const w = this.odam[tur];
    if (!s || this.world.room) {
      if (w) w.group.visible = false;
      return;
    }
    const o = this.xodim(tur),
      k = y ? y.k : 0;
    // yo'l ish boshida bir marta hisoblanadi: mashina qo'zg'alsa ham xodim sakramaydi
    if (y && o.ish !== y) {
      o.ish = y;
      o.yol = yol(y.u, this.v);
      o.uz = o.yol.slice(1).map((p, i) => Math.hypot(p[0] - o.yol[i][0], p[1] - o.yol[i][1]));
      o.jami = o.uz.reduce((a, b) => a + b, 0);
      // shlang ustun oldida olinadi: undan keyingi yo'l mashina yoniga
      o.olish = tur === 'azs' ? 2 : 1;
      o.burchak = burchak(this.v, y.u);
    }
    if (!y) {
      o.ish = null;
      o.yol = yol(s.U[0], null);
    }
    let [x, z] = o.yol[0],
      h = s.U[0].h + (tur === 'azs' ? 0 : 0.5);
    if (y) {
      // oxirgi o'ndan birida turib shlangni kiritadi
      let d = clamp(k / 0.9) * o.jami,
        i = 0;
      while (i < o.uz.length - 1 && d > o.uz[i]) d -= o.uz[i++];
      const a = o.yol[i],
        b = o.yol[i + 1],
        t = o.uz[i] ? clamp(d / o.uz[i]) : 1;
      x = lerp(a[0], b[0], t);
      z = lerp(a[1], b[1], t);
      h = Math.atan2(b[0] - a[0], b[1] - a[1]);
      if (y.faza === 'uz') h += Math.PI;
      if (k >= 0.9) {
        const n = bak(this.v, y.u);
        h = Math.atan2(-n.nx, -n.nz);
      }
    }
    const yurdi = Math.hypot(x - o.x, z - o.z);
    if (!o.group.visible || yurdi > 4) o.reset(x, z, h);
    o.group.visible = true;
    o.fwd = dt > 0 && yurdi > 0.002 ? Math.min(4, yurdi / dt) : 0;
    o.ph += Math.min(yurdi, 0.3) * 3.1;
    o.x = x;
    o.z = z;
    o.h += wrap(h - o.h) * Math.min(1, dt * 9);
    o.y = o.vis = s.m ? this.map.ground(x, z, 1) : 0;
    o.pose(T, true);
    // qo'lida shlang
    if (y && k > 0.45) o.arm[0][0].rotation.x = -0.6;
    if (y && k > 0.45) o.arm[0][1].rotation.x = -0.5;
  }
  quyish(y) {
    const on = !!y && !this.world.room,
      n = on && bak(this.v, y.u);
    this.ekran.visible = on;
    // shlang xodim ustun oldiga yetganda ilgakdan olinadi
    const o = on && this.odam[y.tur],
      ustun = o?.uz ? (o.uz.slice(0, o.olish).reduce((a, b) => a + b, 0) / o.jami) * 0.9 : 1,
      qolda = on && y.k > ustun;
    this.shlang.visible = this.uch.visible = qolda;
    if (!on) return;
    const { u, tur } = y,
      [W, H, my, mo] = EKRAN[tur],
      yer = tur === 'azs' ? ORTA : 0;
    this.ekran.position.set(u.x, yer + my, u.z);
    this.ekran.rotation.y = u.h;
    this.ekran.children.forEach((p, i) => {
      p.visible = tur === 'azs' || !i;
      p.position.z = i ? -mo : mo;
      p.scale.set(W, H, 1);
    });
    this.yoz(y);
    if (!qolda) return;
    // uch: qo'lda yoki mashinada
    const e = clamp((y.k - 0.88) / 0.12),
      by = this.v.y + Math.min(0.86, this.v.spec.H * 0.56),
      hx = o.x + Math.sin(o.h) * 0.34 + Math.cos(o.h) * 0.2,
      hz = o.z + Math.cos(o.h) * 0.34 - Math.sin(o.h) * 0.2,
      P = this.uch.position.set(
        lerp(hx, n.x + n.nx * 0.1, e),
        lerp(o.y + 0.98, by, e) - 0.17,
        lerp(hz, n.z + n.nz * 0.1, e),
      );
    this.uch.geometry = this.shakl(tur === 'azs' ? 'pistolet' : 'tok_vilkasi');
    this.uch.rotation.y = e > 0.3 ? Math.atan2(-n.nx, -n.nz) : o.h;
    // shlang: ustundan uchgacha osilgan egri chiziq
    const old =
        (this.v.x - u.x) * Math.sin(u.h) + (this.v.z - u.z) * Math.cos(u.h) < 0 && tur === 'azs' ? -1 : 1,
      [b, d, e0] = ILGAK[tur].bosh,
      // ekranni to'smasligi uchun mashina baki tomondagi yonidan chiqadi
      yon = (n.x - u.x) * Math.cos(u.h) - (n.z - u.z) * Math.sin(u.h) < 0 ? -e0 : e0,
      a = [
        u.x + Math.sin(u.h) * d * old + Math.cos(u.h) * yon,
        yer + b,
        u.z + Math.cos(u.h) * d * old - Math.sin(u.h) * yon,
      ],
      oxir = [P.x + (e > 0.3 ? n.nx * 0.1 : 0), P.y + 0.03, P.z + (e > 0.3 ? n.nz * 0.1 : 0)],
      past = Math.max(0.05, Math.min(a[1], oxir[1]) - 0.75),
      // mashina burchagini aylanib o'tadi, qo'lda ketayotganda sekin egiladi
      m = [0, 2].map((i) => {
        const o1 = (a[i] + oxir[i]) / 2;
        return o.burchak ? lerp(o1, o.burchak[i / 2] * 2 - o1, e) : o1;
      }),
      nuqta = (V, t) =>
        V.set(
          (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * m[0] + t * t * oxir[0],
          (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * (past * 2 - (a[1] + oxir[1]) / 2) + t * t * oxir[1],
          (1 - t) ** 2 * a[2] + 2 * t * (1 - t) * m[1] + t * t * oxir[2],
        );
    for (let i = 0; i < BOLAK; i++) {
      nuqta(this.A, i / BOLAK);
      nuqta(this.B, (i + 1) / BOLAK);
      this.A.y = Math.max(0.03, this.A.y);
      this.B.y = Math.max(0.03, this.B.y);
      this.O.position.copy(this.A).lerp(this.B, 0.5);
      this.O.lookAt(this.B);
      this.O.scale.set(1, 1, this.A.distanceTo(this.B) * 1.08);
      this.O.updateMatrix();
      this.shlang.setMatrixAt(i, this.O.matrix);
    }
    this.shlang.instanceMatrix.needsUpdate = true;
  }
  yoz(y) {
    const t = [y.yozuv, y.summa.toLocaleString('ru-RU') + ' so‘m'];
    if (this.matn === t.join()) return;
    this.matn = t.join();
    const g = this.c.getContext('2d');
    g.fillStyle = '#0d1512';
    g.fillRect(0, 0, 256, 138);
    g.textAlign = 'center';
    g.fillStyle = '#7dff8a';
    g.font = '800 46px "Sofia Sans Variable", sans-serif';
    g.fillText(t[0], 128, 58, 240);
    g.fillStyle = '#ffe08a';
    g.font = '700 34px "Sofia Sans Variable", sans-serif';
    g.fillText(t[1], 128, 110, 240);
    this.rasm.needsUpdate = true;
  }
}
