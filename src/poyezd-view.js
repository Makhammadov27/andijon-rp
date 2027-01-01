// Poyezd va shlagbaumlarni chizish, ovozi va o'yinchi bilan to'qnashuvi. Mantiqi: src/poyezd.js
import * as THREE from 'three';
import { KINDS, Railway } from './poyezd.js';
import { LAW } from './game/config.js';
import { qachon } from './soya.js';

const FAR = 130, // shundan uzoqda oddiy model
  UP = 1.38, // ko'tarilgan tayoq burchagi
  TINT = [0x6b3f2c, 0x3d5a6b, 0x5c6147, 0x7a5a34, 0x54504c].map((c) => new THREE.Color(c)),
  WHITE = new THREE.Color(1, 1, 1),
  M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(0, 0, 0, 'YXZ'),
  P = new THREE.Vector3(),
  S = new THREE.Vector3(),
  A = {},
  B = {};
const place = (x, y, z, h, tilt = 0, sx = 1) =>
  M.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, h, tilt)), S.set(sx, 1, 1));

// ikki qizil chiroq navbat bilan yonadi: modeldagi ikki doira ajratiladi
function half(geo, sign) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(),
    p = g.attributes.position,
    o = new THREE.BufferGeometry();
  for (const [n, a] of Object.entries(g.attributes)) {
    const v = [];
    for (let i = 0; i < p.count; i += 3) {
      if ((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) * sign <= 0) continue;
      for (let j = i; j < i + 3; j++) for (let c = 0; c < a.itemSize; c++) v.push(a.getComponent(j, c));
    }
    o.setAttribute(n, new THREE.Float32BufferAttribute(v, a.itemSize));
  }
  return o;
}

// Yumshoq ovozlar: g'ildirak guvillashi, ikki ohangli signal va kesishma qo'ng'irog'i
class Sounds {
  constructor(snd) {
    this.snd = snd;
    this.ding = 0;
  }
  init(c) {
    const s = c.createBufferSource(),
      f = c.createBiquadFilter();
    s.buffer = this.snd.nb;
    s.loop = true;
    f.type = 'lowpass';
    f.frequency.value = 170;
    this.g = c.createGain();
    this.g.gain.value = 0;
    s.connect(f).connect(this.g).connect(this.snd.bus.city.gate);
    s.start();
  }
  note(f, vol, len, soft = 0.12) {
    const c = this.snd.c;
    if (!c || vol < 0.002) return;
    const o = c.createOscillator(),
      g = c.createGain(),
      t = c.currentTime;
    o.type = 'sine';
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + soft);
    g.gain.setValueAtTime(vol, t + Math.max(soft, len - 0.4));
    g.gain.linearRampToValueAtTime(0, t + len);
    o.connect(g).connect(this.snd.bus.city.gate);
    o.start(t);
    o.stop(t + len + 0.05);
  }
  horn(d) {
    const v = 0.1 * Math.max(0, 1 - d / 420) ** 1.5;
    for (const f of [277, 349, 415]) this.note(f, v, 1.5);
  }
  // d: poyezdgacha, v: tezligi, bell: yopiq kesishmagacha
  update(dt, d, v, bell) {
    const c = this.snd.c;
    if (!c || !this.snd.nb) return;
    if (!this.g) this.init(c);
    this.g.gain.setTargetAtTime(
      0.55 * Math.max(0, 1 - d / 170) ** 2 * Math.min(1, v / 9),
      c.currentTime,
      0.2,
    );
    if ((this.ding -= dt) < 0) {
      this.ding = 0.85;
      this.note(988, 0.05 * Math.max(0, 1 - bell / 70), 0.5, 0.01);
    }
  }
  quiet() {
    this.g?.gain.setTargetAtTime(0, this.snd.c.currentTime, 0.1);
  }
}

export function createRail({ scene, world, map, streets, rp, game, v, man, say, snd, getAct, getMode }) {
  const rail = new Railway(map, streets, { station: rp.teleports.find((t) => t.id === 'vokzal')?.p }),
    ear = new Sounds(snd);
  let D = null, // meshlar, model yuklangach
    horned = null,
    hitT = 0,
    warnT = 0,
    T = 0;
  const build = (G) => {
    const lam = new THREE.MeshLambertMaterial({ vertexColors: true }),
      lit = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
      inst = (g, m, n, shadow) => {
        const o = new THREE.InstancedMesh(g, m, n);
        qachon(o, () => o.count > 0);
        o.matrixAutoUpdate = false;
        o.count = 0;
        o.castShadow = !!shadow;
        o.receiveShadow = !!shadow;
        scene.add(o);
        return o;
      },
      n = rail.bars.length;
    D = { cars: {}, post: inst(G.shlagbaum, lam, n, true), arm: inst(G.shlagbaum_tayoq, lam, n, true) };
    for (const k in KINDS)
      D.cars[k] = {
        near: inst(G[k], lam, 14, true),
        far: inst(G[k + '_uzoq'], lam, 14),
        nur: G[k + '_nur'] && inst(G[k + '_nur'], lit, 14),
      };
    D.red = [1, -1].map((s) => inst(half(G.shlagbaum_nur, s), lit, n));
    rail.bars.forEach((b, i) => {
      b.h = Math.atan2(-b.ux, -b.uz); // chirog'i kelayotgan haydovchiga qaraydi
      D.post.setMatrixAt(i, place(b.x, 0, b.z, b.h));
    });
    D.post.count = n;
    D.post.computeBoundingSphere();
    // old chirog'ining yog'dusi va yerdagi dog'i
    D.beam = new THREE.Group();
    const gm = new THREE.MeshBasicMaterial({
      color: 0xffe9c0,
      map: world.glowMat.map,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    for (const [x, y] of [
      [-0.95, 1.6],
      [0.95, 1.6],
      [0, 3.85],
    ])
      D.beam.add(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5).translate(x, y, 8.4), gm));
    D.beam.add(
      new THREE.Mesh(new THREE.PlaneGeometry(6, 16).rotateX(-Math.PI / 2).translate(0, 0.07, 16), gm),
    );
    scene.add(D.beam);
  };
  // o'yinchi, turgan mashinasi va odamlar bilan to'qnashuv
  const clash = (dt, people, cars) => {
    const act = getAct(),
      play = getMode() === 'play',
      hit = rail.bump(v, dt, act === 'drive' && play);
    if (hit && T > hitT) {
      hitT = T + 1.5;
      v.onHit(Math.min(16, hit));
      if (act === 'drive') say('Poyezd urib yubordi', 2200);
    }
    if (act === 'walk' && play && man.y < 3 && rail.shove(man, 0.4) && T > hitT) {
      hitT = T + 1.5;
      const s = game.state;
      s.hp = Math.max(0, s.hp - 45);
      say('Poyezd urib yubordi', 2200);
    }
    for (const p of people) if (p.y < 2) rail.shove(p, 0.4);
    for (const c of cars) if (c.free && c.y < 2) rail.shove(c, 1.6);
    if (act === 'drive' && play && rail.jump(v)) game.fine('Yopiq shlagbaumdan o‘tdingiz', LAW.red);
  };
  const sounds = (dt, m) => {
    const t = rail.train,
      d = rail.far(m.x, m.z);
    let bell = 1e9;
    for (const c of rail.X) if (c.shut) bell = Math.min(bell, Math.hypot(c.x - m.x, c.z - m.z));
    ear.update(dt, d, t?.v || 0, bell);
    if (!t) return;
    const nose = rail.track.at(t.s, A),
      e = Math.hypot(nose.x - m.x, nose.z - m.z);
    if (t.horn) {
      t.horn = false;
      ear.horn(e);
    }
    // kesishmaga 190 m qolganda bir marta
    for (const c of rail.X) {
      const g = rail.gap(c.s);
      if (g > 150 && g < 190 && horned !== c) {
        horned = c;
        ear.horn(e);
      }
    }
    // relsda turgan o'yinchi
    const q = m.y < 3 && T > warnT && getAct() !== 'drone' && rail.track.near(m.x, m.z, 2.6);
    if (!q) return;
    const g = rail.gap(q.s);
    if (g > 0 && g < t.v * 11 + 10 && t.v > 1) {
      warnT = T + 3.5;
      ear.horn(e);
      say('Poyezd kelyapti, relsdan chiqing!', 2400);
    }
  };
  return {
    rail,
    // model yuklanmaguncha poyezd yo'q
    get on() {
      return !!D;
    },
    step(dt, t, m, people, cars) {
      T = t;
      if (!D) {
        const G = world.A.transport;
        if (!G?.lokomotiv || !G.shlagbaum_tayoq || !G.vagon_yuk) return;
        build(G);
      }
      const act = getAct();
      rail.step(dt, [v, act === 'walk' ? man : null]);
      clash(dt, people, cars);
      sounds(dt, m);
    },
    quiet: () => ear.quiet(),
    draw(cam) {
      if (!D) return;
      const night = world.t?.night > 0.4,
        t = rail.train,
        N = {};
      D.beam.visible = false;
      for (const k in KINDS) N[k] = [0, 0, 0];
      for (const c of t ? t.cars : []) {
        // ikki aravachasi relsda turadi
        const s = t.s - c.off * t.dir,
          b = KINDS[c.k].b * t.dir;
        rail.track.at(s + b, A);
        rail.track.at(s - b, B);
        const x = (A.x + B.x) / 2,
          z = (A.z + B.z) / 2,
          d = Math.hypot(x - cam.x, z - cam.z),
          h = Math.atan2(A.x - B.x, A.z - B.z),
          { near, far, nur } = D.cars[c.k],
          n = N[c.k],
          l = d < FAR ? 0 : 1,
          o = l ? far : near;
        if (d > 1100 || (d > 110 && !world.view.sees(x, z, 12))) continue;
        place(x, 0.02, z, h);
        o.setMatrixAt(n[l], M);
        o.setColorAt(n[l]++, c.k === 'vagon_yuk' ? TINT[c.tint] : WHITE);
        if (nur && (night || c.k === 'lokomotiv')) nur.setMatrixAt(n[2]++, M);
        if (c.k === 'lokomotiv' && night) {
          D.beam.visible = true;
          D.beam.position.set(x, 0, z);
          D.beam.rotation.y = h;
        }
      }
      for (const k in KINDS)
        [D.cars[k].near, D.cars[k].far, D.cars[k].nur].forEach((o, i) => {
          if (!o) return;
          o.count = N[k][i];
          if (!o.count) return;
          o.instanceMatrix.needsUpdate = true;
          if (o.instanceColor) o.instanceColor.needsUpdate = true;
        });
      // shlagbaumlar
      const bars = rail.bars.some(
        (b) => Math.hypot(b.x - cam.x, b.z - cam.z) < 420 && world.view.sees(b.x, b.z, 8),
      );
      for (const o of [D.post, D.arm, ...D.red]) o.visible = bars;
      if (!bars) return;
      const R = [0, 0],
        on = Math.floor(T / 0.5) % 2;
      rail.bars.forEach((b, i) => {
        const s = Math.sin(b.h),
          k = Math.cos(b.h),
          // tayoq modeli +X ga qaragan: o'ngdagi ustunda yo'l tomonga aylantiriladi
          turn = b.side > 0 ? Math.PI : 0;
        D.arm.setMatrixAt(
          i,
          place(b.x + s * 0.29, 1, b.z + k * 0.29, b.h + turn, UP * (1 - b.c.a), b.len / 5),
        );
        if (b.c.shut) D.red[on].setMatrixAt(R[on]++, place(b.x, 0, b.z, b.h));
      });
      D.arm.count = rail.bars.length;
      D.arm.instanceMatrix.needsUpdate = true;
      D.red.forEach((o, i) => {
        o.count = R[i];
        o.instanceMatrix.needsUpdate = true;
      });
    },
  };
}
