// Tez yordam va evakuatorning yozuvi, chirog'i, odamlari, rampasi va arqoni. Mantig'i: src/yordam.js
import * as THREE from 'three';
import { Walker } from './rp.js';
import { EVAK, TEZ } from './katta.js';
import { AID } from './yordam.js';
import { clamp } from './erkin.js';

const RAMP = 1.6, // rampaning uzunligi
  UP = Math.PI / 2, // yig'ilgani: tik turadi
  DOWN = -Math.asin(1 / RAMP),
  PUSH = 1.35; // zambil hamshiradan shuncha oldinda

// _nur modelidagi har bir chiroq qutisi: chap va o'ng yarmi navbat bilan yonadi
function beacons(geo) {
  const g = geo.toNonIndexed(),
    p = g.attributes.position,
    half = [[], []],
    at = [[], []];
  for (let i = 0; i < p.count; i += 36) {
    // quti: 12 ta uchburchak
    const m = [0, 0, 0];
    for (let j = i; j < i + 36; j++) {
      m[0] += p.getX(j) / 36;
      m[1] += p.getY(j) / 36;
      m[2] += p.getZ(j) / 36;
      half[+(p.getX(i) < 0)].push(p.getX(j), p.getY(j), p.getZ(j));
    }
    at[+(p.getX(i) < 0)].push(m);
  }
  return half.map((L, i) => {
    const o = new THREE.BufferGeometry();
    o.setAttribute('position', new THREE.Float32BufferAttribute(L, 3));
    return [o, at[i]];
  });
}

function plate(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return new THREE.MeshLambertMaterial({
    map: t,
    transparent: true,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
}
const text = (g, t, x, y, px, color, mirror) => {
  g.save();
  g.translate(x, y);
  if (mirror) g.scale(-1, 1);
  g.fillStyle = color;
  g.font = `800 ${px}px "Sofia Sans Extra Condensed Variable", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(t, 0, 0);
  g.restore();
};

export class RescueView {
  constructor(scene, map, parts, glow, G = {}, max = 3) {
    this.map = map;
    const side103 = plate(512, 160, (g) => {
        text(g, '103', 90, 84, 130, '#c8161d');
        text(g, 'TEZ YORDAM', 330, 84, 84, '#1c4f9c');
      }),
      // model furgonida oyna ustidagi oq tasma uchun: bir qatorda
      side = plate(720, 128, (g) => {
        text(g, '103', 84, 68, 128, '#c8161d');
        text(g, 'TEZ YORDAM', 450, 68, 120, '#1c4f9c');
      }),
      nose = plate(512, 96, (g) => text(g, 'TEZ YORDAM', 256, 52, 92, '#c8161d', true)),
      tow = plate(512, 96, (g) => text(g, 'EVAKUATOR', 256, 52, 88, '#1d1f22')),
      lamp = new THREE.BoxGeometry(0.5, 0.13, 0.24),
      quad = new THREE.PlaneGeometry(1, 1),
      steel = new THREE.MeshLambertMaterial({ color: 0x84898d }),
      lam = new THREE.MeshLambertMaterial({ vertexColors: true }),
      // rampa: ikki yo'lak, o'qi platforma chetida
      ramp = [0.68, -0.68].map((x) => new THREE.BoxGeometry(0.5, 0.05, RAMP).translate(x, -0.025, -RAMP / 2));
    const put = (o, mat, w, h, x, y, z, ry, rx = 0) => {
      const m = new THREE.Mesh(quad, mat);
      m.scale.set(w, h, 1);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, 0);
      o.add(m);
    };
    const make = (kind) => {
      const s = kind === 'tez' ? { W: 2, H: 2.65, f: 2.75 } : { W: 2.2, H: 2.45, f: 3.3 },
        o = new THREE.Group();
      o.rotation.order = 'YXZ';
      if (kind === 'tez') {
        for (const k of [1, -1])
          if (G.tez_yordam) put(o, side, 2.2, 0.39, k * 0.985, 2.2, -0.95, (k * Math.PI) / 2);
          else put(o, side103, 1.9, 0.58, k * (s.W / 2 + 0.03), 1.42, -0.55, (k * Math.PI) / 2);
        // oldidagi yozuv teskari: oldindagi haydovchi ko'zgusida to'g'ri o'qiydi. Modelda qiya kapot ustida
        if (G.tez_yordam) put(o, nose, 1.3, 0.3, 0, 1.285, 2.2, 0, -1.17);
        else put(o, nose, 1.1, 0.18, 0, 1.06, s.f + 0.04, 0);
      } else
        for (const k of [1, -1])
          put(
            o,
            tow,
            1.05,
            0.2,
            k * (G.evakuator ? 1.045 : s.W / 2 - 0.01),
            1.24,
            s.f - 0.72,
            (k * Math.PI) / 2,
          );
      const nur = G[kind === 'tez' ? 'tez_yordam_nur' : 'evakuator_nur'],
        pair = nur && beacons(nur);
      const lamps = (kind === 'tez' ? [0x2a55ff, pair ? 0x2a55ff : 0xff2222] : [0xff9a1a, 0xff9a1a]).map(
        (c, i) => {
          const m = new THREE.Mesh(pair ? pair[i][0] : lamp, new THREE.MeshBasicMaterial({ color: c })),
            mat = new THREE.SpriteMaterial({
              map: glow,
              color: c,
              transparent: true,
              depthWrite: false,
              blending: THREE.AdditiveBlending,
            }),
            q = new THREE.Group();
          if (!pair) m.position.set(i ? -0.5 : 0.5, s.H + 0.06, s.f - 1.25);
          for (const [x, y, z] of pair ? pair[i][1] : [m.position.toArray()]) {
            const e = new THREE.Sprite(mat);
            e.position.set(x, y + 0.05, z + (z > 0 ? 0.1 : -0.1));
            e.scale.setScalar(z > 0 ? 1.5 : 0.9);
            q.add(e);
          }
          o.add(m, q);
          return { m, q, c: new THREE.Color(c) };
        },
      );
      let gate = null;
      if (kind !== 'tez') {
        gate = new THREE.Group();
        gate.position.set(0, 1, -4.65);
        if (G.evakuator_rampa) gate.add(new THREE.Mesh(G.evakuator_rampa, lam));
        else for (const g of ramp) gate.add(new THREE.Mesh(g, steel));
        o.add(gate);
      }
      const men = (kind === 'tez' ? [0xc8161d, 0xe9ecec] : [0xf08a1c]).map((c) => {
        const w = new Walker(map, parts);
        for (const j of [w.tana, ...w.arm.map((a) => a[0])]) j.children[0].material.color.set(c);
        w.group.visible = false;
        scene.add(w.group);
        return w;
      });
      // birinchi hamshirada sumka (yo'lda qo'lida, keyin yerda), ikkinchisida zambil
      const kit = {};
      if (kind === 'tez' && G.sumka && G.zambil) {
        kit.hand = new THREE.Mesh(G.sumka, lam);
        kit.hand.position.set(0, -0.56, 0.03);
        kit.hand.rotation.y = Math.PI / 2;
        men[0].arm[1][1].add(kit.hand);
        kit.bag = new THREE.Mesh(G.sumka, lam);
        kit.bed = new THREE.Mesh(G.zambil, lam);
        for (const m of [kit.hand, kit.bag, kit.bed]) m.castShadow = true;
        kit.bag.visible = kit.bed.visible = false;
        scene.add(kit.bag, kit.bed);
      }
      o.visible = false;
      scene.add(o);
      return { o, lamps, gate, men, kit, a: UP, c: null };
    };
    this.L = {
      tez: Array.from({ length: max }, () => make('tez')),
      evak: Array.from({ length: max }, () => make('evak')),
    };
    // chig'ir arqoni
    this.rope = Array.from({ length: 2 }, () => {
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.014, 1, 5).rotateX(Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0x26282a }),
      );
      m.visible = false;
      scene.add(m);
      return m;
    });
  }
  // p ning qaysi yoni yo'l o'rtasidan uzoqroq: 1 yoki -1. (ux, uz): bemordan mashinaga
  kerb(p, ux, uz) {
    const n = this.map.nearestRoad(p.x, p.z, 14, 4, p.y || 0);
    return n && (p.x - n.x) * -uz + (p.z - n.z) * ux < 0 ? -1 : 1;
  }
  // odam mashinadan bemor yoniga boradi, oxirida qaytadi. i: nechanchi odam
  walk(w, q, c, i, t, dt, kit) {
    const s = Math.sin(c.h),
      k = Math.cos(c.h),
      tez = q.kind === 'tez',
      p = q.me ? q.at : q.man || q.c,
      // eshigi (o'ng tomonda) va ish joyi
      door = [c.x - k * 1.5 + s * (1.3 - i), c.z + s * 1.5 + k * (1.3 - i)],
      bed = tez && q.man && i && kit.bed; // yotgan odamga zambil ham olib boriladi
    let to;
    if (tez) {
      if (q.c) {
        // urilgan mashinaning yaqin yonida, oldingi eshik oldida
        const S = Math.sin(p.h),
          C = Math.cos(p.h),
          e = ((c.x - p.x) * C - (c.z - p.z) * S >= 0 ? 1 : -1) * (q.c.spec.W / 2 + 0.55),
          f = 0.7 - i * 0.9;
        to = [p.x + S * f + C * e, p.z + C * f - S * e];
      } else {
        const dx = door[0] - p.x,
          dz = door[1] - p.z,
          d = Math.hypot(dx, dz) || 1,
          e = (q.side ||= this.kerb(p, dx / d, dz / d)) * 1.2;
        to = bed
          ? // zambil bemorning yoniga, yo'l chetiga to'xtaydi
            [p.x + (dx / d) * PUSH - (dz / d) * e, p.z + (dz / d) * PUSH + (dx / d) * e]
          : [p.x + (dx / d) * 0.9 - (dz / d) * i * 0.9, p.z + (dz / d) * 0.9 + (dx / d) * i * 0.9];
      }
    } else to = [c.x - k * 1.6 - s * 4.2, c.z + s * 1.6 - k * 4.2];
    const D = Math.hypot(to[0] - door[0], to[1] - door[1]) || 1,
      v = Math.max(2.2, D / 3.5),
      left = tez ? AID.care - q.work : 99, // evakuatorchi ish tugaguncha turadi
      out = Math.min(1, (q.work * v) / D),
      u = Math.min(out, clamp((left * v) / D, 0, 1)),
      home = u < out,
      go = u < 1;
    w.x = door[0] + (to[0] - door[0]) * u;
    w.z = door[1] + (to[1] - door[1]) * u;
    w.y = w.vis = this.map.height(w.x, w.z, c.y);
    w.h = go
      ? Math.atan2(to[0] - door[0], to[1] - door[1]) + (home ? Math.PI : 0)
      : Math.atan2(p.x - w.x, p.z - w.z);
    w.fwd = go ? v : 0;
    w.ph += w.fwd * dt * 3.1;
    w.group.visible = true;
    w.pose(t + i * 0.7, true);
    if (bed) {
      // borishda itaradi, qaytishda tortadi: zambil doim bemor tomonda
      const e = [(to[0] - door[0]) / D, (to[1] - door[1]) / D],
        [x, z] = [w.x + e[0] * PUSH, w.z + e[1] * PUSH];
      bed.position.set(x, this.map.height(x, z, c.y), z);
      bed.rotation.y = Math.atan2(e[0], e[1]);
      bed.visible = true;
      if (go) for (const [a, b] of w.arm) [a.rotation.x, b.rotation.x] = home ? [0.6, -0.1] : [-0.7, -0.45];
    }
    if (tez && !i && kit.bag) {
      kit.hand.visible = go;
      kit.bag.visible = !go;
      const a = w.h - 1.1;
      kit.bag.position.set(w.x + Math.sin(a) * 0.55, w.y, w.z + Math.cos(a) * 0.55);
      kit.bag.rotation.y = w.h;
    }
    // bemorga engashadi
    if (tez && !go && !q.me && !bed) w.tana.rotation.x = 0.55 + Math.sin(t * 2 + i) * 0.06;
  }
  update(cars, jobs, cam, t, dt) {
    const n = { tez: 0, evak: 0 };
    let r = 0;
    for (const L of [...this.L.tez, ...this.L.evak]) {
      L.o.visible = false;
      for (const w of L.men) w.group.visible = false;
      if (L.kit.bag) L.kit.bag.visible = L.kit.bed.visible = false;
    }
    for (const c of cars) {
      if (
        (c.kind !== TEZ && c.kind !== EVAK) ||
        c.fade > 0.4 ||
        c.rise > 0.4 ||
        Math.hypot(c.x - cam.x, c.z - cam.z) > 260
      )
        continue;
      const kind = c.kind === TEZ ? 'tez' : 'evak',
        V = this.L[kind][n[kind]++];
      if (!V) continue;
      const q = jobs.find((j) => j.car === c),
        work = q?.st === 'work';
      if (V.c !== c) Object.assign(V, { c, a: UP });
      V.o.visible = true;
      V.o.position.set(c.x, c.y, c.z);
      V.o.rotation.set(c.pitch, c.h, 0);
      V.lamps.forEach(({ m, q: g, c: color }, j) => {
        const on = c.siren && Math.floor(t * (kind === 'tez' ? 6 : 3)) % 2 === j;
        m.material.color.copy(color).multiplyScalar(on ? 1.6 : 0.4);
        g.visible = on;
      });
      if (V.gate) {
        const to = work && !q.me ? DOWN : UP;
        V.a += clamp(to - V.a, -dt * 2, dt * 2);
        V.gate.rotation.x = V.a;
      }
      if (work) V.men.forEach((w, i) => this.walk(w, q, c, i, t, dt, V.kit));
      if (work && q.pull && q.work > AID.open && this.rope[r]) {
        const w = q.c,
          e = q.pull.turn ? -w.spec.rear : w.spec.front,
          A = new THREE.Vector3(c.x + Math.sin(c.h) * 1.4, c.y + 1.15, c.z + Math.cos(c.h) * 1.4),
          B = new THREE.Vector3(
            w.x + Math.sin(w.h) * e,
            w.y + 0.4 - Math.sin(w.pitch) * e,
            w.z + Math.cos(w.h) * e,
          ),
          m = this.rope[r++];
        m.position.copy(A).add(B).multiplyScalar(0.5);
        m.scale.z = A.distanceTo(B);
        m.lookAt(B);
        m.visible = true;
      }
    }
    for (; r < this.rope.length; r++) this.rope[r].visible = false;
  }
}
