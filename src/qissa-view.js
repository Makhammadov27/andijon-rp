// Qissaning ko'rinishi: qahramonlar, yuklar, yo'qolgan buyum, suhbat oynasi. Mantiqi: src/game/qissa.js
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { KINDS, dye } from './odamlar.js';
import { Walker } from './rp.js';

const SEE = 110,
  NOM = 16, // ismi shuncha yaqindan ko'rinadi
  BOR = ['tana', 'bosh', 'doppi', 'yelka', 'bilak', 'son', 'boldir'],
  wrap = (a) => ((((a + Math.PI) % 6.28319) + 6.28319) % 6.28319) - Math.PI;

function yozuv(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({
    map: t,
    transparent: true,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
}
const nomi = (n) =>
  yozuv(320, 64, (g) => {
    g.font = '700 34px "Sofia Sans Variable", sans-serif';
    const w = g.measureText(n).width + 40;
    g.fillStyle = 'rgba(5,26,54,.82)';
    g.beginPath();
    g.roundRect(160 - w / 2, 6, w, 52, 14);
    g.fill();
    g.fillStyle = '#fff';
    g.fillText(n, 160, 34);
  });

export class QissaView {
  constructor({ scene, map, world, man, v, parts, folk, qissa, key }) {
    Object.assign(this, { scene, map, world, man, v, q: qissa, key, T: 0 });
    this.parts = { erkak: parts, ...folk };
    this.lam = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.odam = {};
    this.mehmon = null;
    // kutayotgan qahramon tepasidagi belgi
    this.belgi = new THREE.Sprite(
      yozuv(64, 64, (g) => {
        g.fillStyle = '#f6b52e';
        g.beginPath();
        g.arc(32, 32, 28, 0, 7);
        g.fill();
        g.fillStyle = '#2a1c00';
        g.font = '900 46px "Sofia Sans Variable", sans-serif';
        g.fillText('!', 32, 34);
      }),
    );
    this.belgi.visible = false;
    scene.add(this.belgi);
    // yuklar: yerda turganlari va qo'ldagisi
    this.yuk = Array.from({ length: 8 }, () => this.mesh());
    this.qolda = this.mesh();
    scene.remove(this.qolda);
    man.tana.add(this.qolda);
    this.nishon = this.mesh();
    this.nur = this.mesh(
      new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 }),
    );
    this.nur.castShadow = false;
    this.uzuk = new THREE.Group();
    this.uzuk.add(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.1, 0.16).translate(0, 0.05, 0),
        new THREE.MeshLambertMaterial({ color: 0x8a1420 }),
      ),
      new THREE.Mesh(
        new THREE.TorusGeometry(0.045, 0.012, 6, 16).translate(0, 0.14, 0),
        new THREE.MeshBasicMaterial({ color: 0xffd34d }),
      ),
    );
    this.yaltir = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: world.glowMat.map,
        color: 0xffd34d,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.yaltir.position.y = 0.2;
    this.uzuk.add(this.yaltir);
    this.uzuk.visible = false;
    scene.add(this.uzuk);
    // suhbat oynasi
    const E = (this.box = document.createElement('div'));
    E.id = 'suhbat';
    E.hidden = true;
    E.setAttribute('role', 'status');
    E.innerHTML = '<b></b><i></i><p></p><small><kbd></kbd><span></span></small>';
    document.querySelector('#hud').append(E);
  }
  mesh(mat = this.lam) {
    const m = new THREE.Mesh(undefined, mat);
    m.visible = false;
    m.castShadow = true;
    this.scene.add(m);
    return m;
  }
  geo(n) {
    return (
      this.world.A.hayot?.[n] ||
      (this.quti ||= (() => {
        const g = new THREE.BoxGeometry(0.42, 0.3, 0.32).translate(0, 0.15, 0),
          c = new Float32Array(g.attributes.position.count * 3);
        for (let i = 0; i < c.length; i += 3) c.set([0.55, 0.36, 0.18], i);
        g.setAttribute('color', new THREE.BufferAttribute(c, 3));
        return g;
      })())
    );
  }
  // tur va kiyim rangi bo'yicha odam
  yasa(tur, rang) {
    if (!this.parts[tur]) tur = 'erkak';
    const kit = this.parts[tur],
      k = new THREE.Color(rang).toArray(),
      P = {};
    for (const n of BOR) {
      let g = kit[n] || (n === 'doppi' ? new THREE.BufferGeometry() : this.parts.erkak[n]);
      if (n === 'tana' && kit.etak) g = mergeGeometries([g, kit.etak]);
      P[n] = n === 'tana' || n === 'yelka' ? dye(g.clone(), k) : g;
    }
    const w = new Walker(this.map, P);
    w.group.scale.setScalar(KINDS[tur].size);
    w.group.visible = false;
    w.lean = KINDS[tur].lean || 0;
    this.scene.add(w.group);
    return w;
  }
  qahramon(k) {
    if (!this.odam[k.id]) {
      const w = (this.odam[k.id] = this.yasa(k.tur, k.rang));
      w.nom = new THREE.Sprite(nomi(k.n));
      w.nom.scale.set(1.5, 0.3, 1);
      w.nom.visible = false;
      this.scene.add(w.nom);
      w.at = null;
    }
    return this.odam[k.id];
  }
  // ---------- hodisalar ----------
  on(e) {
    const { v, q } = this;
    if (e.t === 'gapir') this.gapir(e.g);
    if (e.t === 'gaptamom') this.box.hidden = true;
    if (e.t === 'yiqildi' || e.t === 'bobtamom') {
      this.box.hidden = true;
      if (this.mehmon && !this.mehmon.yur) this.mehmon.group.visible = false;
    }
    if (e.t === 'qadam' && e.q.t === 'ol' && e.q.mehmon) {
      if (this.mehmon) this.scene.remove(this.mehmon.group);
      const w = (this.mehmon = this.yasa(e.q.mehmon[0], 0x5a7fa8));
      w.reset(e.q.at.x, e.q.at.z, e.q.at.h + Math.PI);
      w.kutadi = true;
    }
    if (e.t === 'oldi') {
      const w = e.q.kim ? this.qahramon(q.kim[e.q.kim]) : this.mehmon;
      if (w) Object.assign(w, { kutadi: false, yur: { mashina: true, t: 7 } });
    }
    if (e.t === 'yetdi' && e.yolda) {
      const w = e.yolda.kim ? this.qahramon(q.kim[e.yolda.kim]) : this.mehmon;
      if (!w) return;
      const c = Math.cos(v.h),
        s = Math.sin(v.h),
        r = v.spec.W / 2 + 0.7;
      w.reset(v.x - c * r, v.z + s * r, v.h);
      const a = e.yolda.kim ? q.kim[e.yolda.kim].at : e.q.at;
      w.yur = {
        x: a.x + (e.yolda.kim ? 0 : Math.sin(a.h) * 6),
        z: a.z + (e.yolda.kim ? 0 : Math.cos(a.h) * 6),
        t: 9,
      };
      if (e.yolda.kim) w.at = a;
    }
  }
  gapir({ L, i, kim }) {
    const [k, t] = L[i],
      o = this.q.kim[k],
      [b, r, p, s] = this.box.children;
    b.textContent = o ? o.n : 'Siz';
    r.textContent = o ? o.ish : '';
    p.textContent = t;
    s.firstChild.textContent = this.key('KeyE');
    s.lastChild.textContent = this.q.tip(this.man);
    this.box.classList.toggle('men', !o);
    this.box.hidden = false;
    this.kim = o ? k : kim;
  }
  // ---------- har kadr ----------
  qadam(w, dt) {
    const y = w.yur;
    if (!y) return;
    const p = y.mashina ? this.v : y,
      dx = p.x - w.x,
      dz = p.z - w.z,
      d = Math.hypot(dx, dz);
    y.t -= dt;
    if (d < (y.mashina ? 1.6 : 0.4) || y.t < 0) {
      w.yur = null;
      w.fwd = 0;
      if (w === this.mehmon || y.mashina) w.group.visible = false;
      return;
    }
    const s = Math.min(d, 2.9 * dt);
    w.x += (dx / d) * s;
    w.z += (dz / d) * s;
    w.h = Math.atan2(dx, dz);
    w.fwd = 2.6;
    w.ph += w.fwd * dt * 3.1;
  }
  chiz(w, t, gapirmoqda) {
    w.vis = w.y = 0;
    w.pose(t, true);
    w.tana.rotation.x += w.lean;
    if (gapirmoqda) {
      w.arm[1][0].rotation.x = -0.55 + Math.sin(t * 2.6) * 0.16;
      w.arm[1][1].rotation.x = -0.9 + Math.sin(t * 3.4) * 0.2;
      w.bosh.rotation.x = Math.sin(t * 3.1) * 0.05;
    }
  }
  draw(dt, t, cam, act) {
    const { q, man } = this,
      room = !!this.world.room,
      kut = q.kutyapti;
    this.belgi.visible = false;
    for (const k of Object.values(q.kim)) {
      const near = Math.hypot(k.at.x - cam.x, k.at.z - cam.z) < SEE,
        w = this.odam[k.id] || (near && !room ? this.qahramon(k) : null);
      if (!w) continue;
      if (w.yur) this.qadam(w, dt);
      const kor = !room && (w.yur || (near && !k.yashirin));
      w.nom.visible = false;
      if (!kor) {
        w.group.visible = false;
        continue;
      }
      if (!w.yur) {
        if (w.at !== k.at) {
          w.at = k.at;
          w.reset(k.at.x, k.at.z, k.at.h);
        }
        w.x = k.at.x;
        w.z = k.at.z;
        const d = Math.hypot(man.x - w.x, man.z - w.z),
          // yaqin kelganga qarab turadi
          to = act === 'walk' && d < 6 ? Math.atan2(man.x - w.x, man.z - w.z) : k.at.h;
        w.h += wrap(to - w.h) * Math.min(1, dt * 5);
        w.fwd = 0;
      }
      this.chiz(w, t + k.at.x, q.gap && this.kim === k.id);
      const H = 1.95 * w.group.scale.y,
        D = Math.hypot(w.x - cam.x, w.z - cam.z);
      if (D < NOM) {
        w.nom.visible = true;
        w.nom.position.set(w.x, H + 0.12, w.z);
      }
      if (kut === k.id && !q.gap && !w.yur) {
        const s = Math.max(0.42, D * 0.022);
        this.belgi.visible = true;
        this.belgi.scale.set(s, s, 1);
        this.belgi.position.set(w.x, H + 0.35 + s / 2 + Math.sin(t * 3) * 0.06, w.z);
      }
    }
    const g = this.mehmon;
    if (g) {
      if (g.yur) this.qadam(g, dt);
      if (!room && (g.yur || g.kutadi)) this.chiz(g, t);
      else g.group.visible = false;
    }
    this.yuklar(t, room, act);
  }
  yuklar(t, room, act) {
    const { q } = this,
      s = q.cur?.q,
      Y = s?.t === 'yuk' && !room ? s : null,
      geo = Y && this.geo('yuk_' + Y.nima);
    let n = 0;
    const put = (o, k) => {
      const p = !o.mashina && q.nuqta(o);
      for (let i = 0; p && i < k; i++) {
        const m = this.yuk[n++];
        if (!m) return;
        m.geometry = geo;
        m.visible = true;
        m.position.set(p.x + ((i % 2) - 0.5) * 0.56, 0, p.z + ((i >> 1) - 0.5) * 0.44);
        m.rotation.y = i * 0.13;
      }
    };
    if (Y) {
      put(Y.dan, Y.qoldi);
      put(Y.ga, Y.qoyildi);
    }
    for (; n < this.yuk.length; n++) this.yuk[n].visible = false;
    // qo'lda: qo'llar oldinga cho'ziladi
    const qol = Y?.qolda && act === 'walk';
    this.qolda.visible = !!qol;
    if (qol) {
      this.qolda.geometry = geo;
      geo.boundingBox || geo.computeBoundingBox();
      const b = geo.boundingBox;
      this.qolda.position.set(0, Math.min(0.1, 0.34 - b.max.y * 0.6), 0.2 - b.min.z);
      for (const [a, c] of this.man.arm) {
        a.rotation.set(-0.75, 0, 0);
        c.rotation.x = -0.62;
      }
    }
    const A = this.world.A.hayot,
      p = Y?.qolda && !Y.ga.mashina && A?.yuk_nishon && q.nuqta(Y.ga);
    this.nishon.visible = this.nur.visible = !!p;
    if (p) {
      this.nishon.geometry = A.yuk_nishon;
      this.nur.geometry = A.yuk_nishon_nur;
      this.nishon.position.set(p.x, 0.01, p.z);
      this.nur.position.set(p.x, 0.01, p.z);
      this.nur.rotation.y = t * 0.6;
    }
    const top = s?.t === 'top' && !room;
    this.uzuk.visible = top;
    if (top) {
      this.uzuk.position.set(s.x, 0.01, s.z);
      this.uzuk.rotation.y = t;
      const k = Math.max(0, Math.sin(t * 2.4)) ** 6;
      this.yaltir.scale.setScalar(0.25 + k * 1.1);
    }
  }
}
