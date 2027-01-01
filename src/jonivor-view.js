// Kaptar, mushuk va kuchuklarni chizish. Xatti-harakati: src/jonivor.js
import * as THREE from 'three';
import { Animals, PETS } from './jonivor.js';
import { ajrat } from './soya.js';

const COLS = {
    mushuk: [0xf2ede2, 0xd99a55, 0x8d8f93, 0x55504c, 0xc9b08a, 0xe8e4dc],
    kuchuk: [0xd9b27c, 0xb98a55, 0xf0ebe0, 0x6a5444, 0x8f8a84, 0xcf9a5f],
  },
  // bo'g'inlar blender/hayot.py dagi bilan bir xil. hip: orqa bo'g'in, sit: o'tirganda [egilish, pasayish]
  RIG = {
    mushuk: {
      bosh: [0, 0.25, 0.2],
      dum: [0, 0.21, -0.19],
      oyoq: [0.055, 0.17, 0.14],
      sit: [0.42, 0.115],
      lie: 0.13,
      near: 28,
      far: 60,
    },
    kuchuk: {
      bosh: [0, 0.48, 0.34],
      dum: [0, 0.42, -0.31],
      oyoq: [0.1, 0.32, 0.24],
      sit: [0.44, 0.2],
      lie: 0.25,
      near: 38,
      far: 88,
    },
  },
  WING = [0.045, 0.155, 0.04],
  B = new THREE.Matrix4(),
  M = new THREE.Matrix4(),
  J = new THREE.Matrix4(),
  R = new THREE.Matrix4(),
  TILT = new THREE.Matrix4(),
  BODY = new THREE.Matrix4(),
  S = new THREE.Vector3(),
  V = new THREE.Vector3(),
  E = new THREE.Euler(0, 0, 0, 'YZX'),
  C = new THREE.Color();

// chap qanot: ko'zgudagi nusxa, uchburchaklar aylanishi ham almashadi
function mirror(g) {
  g = g.index ? g.toNonIndexed() : g.clone();
  for (const n in g.attributes) {
    const a = g.attributes[n],
      s = a.itemSize;
    for (let i = 0; i < a.count; i += 3)
      for (let j = 0; j < s; j++) {
        const p = a.getComponent(i + 1, j);
        a.setComponent(i + 1, j, a.getComponent(i + 2, j));
        a.setComponent(i + 2, j, p);
      }
    if (n === 'position' || n === 'normal') for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i));
  }
  return g;
}

export function createAnimals({ scene, world, map, rp, man, v, traffic, people, getAct, getMode }) {
  const spots = [
      ...rp.fountains.map((f) => [f[0], f[1]]),
      ...rp.landmarks
        .filter((l) => ['park', 'yodgorlik', 'bozor', 'madaniyat', 'ibodatxona', 'vokzal'].includes(l.t))
        .map((l) => [l.x, l.z]),
    ],
    zoo = new Animals(map, { spots, ponds: rp.fountains }),
    env = { x: 0, z: 0, sees: (x, z, r) => world.view.sees(x, z, r), v };
  let D = null;
  const build = (G) => {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true }),
      inst = (g, n, paint) => {
        const m = new THREE.InstancedMesh(g, mat, n);
        m.frustumCulled = false;
        m.count = 0;
        m.castShadow = true;
        if (paint) m.setColorAt(0, C.set(0xffffff));
        scene.add(m);
        return m;
      };
    D = { all: [] };
    for (const k in PETS) {
      const n = PETS[k].n;
      D[k] = {};
      for (const q of ['tana', 'bosh', 'dum', 'uzoq', 'oyoq'])
        D.all.push((D[k][q] = inst(G[`${k}_${q}`], q === 'oyoq' ? n * 4 : n, true)));
    }
    const N = 14 * 3 + 6;
    D.bird = {
      tana: inst(G.kaptar_tana, N),
      uzoq: inst(G.kaptar_uzoq, N),
      ong: inst(G.kaptar_qanot, N),
      chap: inst(mirror(G.kaptar_qanot), N),
    };
    D.all.push(...Object.values(D.bird));
  };
  const put = (m, X, c) => {
    if (m.count >= m.instanceMatrix.count) return;
    m.setMatrixAt(m.count, X);
    if (c) m.setColorAt(m.count, c);
    m.count++;
  };
  // tanaga ulangan bo'lak: bo'g'in nuqtasi va burilishi
  const part = (m, [x, y, z], rx, ry, rz, c, base = B) => {
    J.makeRotationFromEuler(E.set(rx, ry, rz)).setPosition(x, y, z);
    put(m, M.multiplyMatrices(base, J), c);
  };
  const pet = (p, d, t) => {
    const K = D[p.kind],
      g = RIG[p.kind],
      c = C.set(COLS[p.kind][p.col]);
    B.makeRotationY(p.h).scale(S.setScalar(p.size));
    B.setPosition(p.x, 0, p.z);
    if (d > g.near) return put(K.uzoq, B, c);
    const run = Math.min(1, p.v / 3),
      a = Math.min(0.75, p.v * 0.75) * (1 - 0.15 * run),
      sit = p.pose,
      lie = p.low,
      [ox, oy, oz] = g.oyoq,
      bend = -g.sit[0] * sit,
      drop = g.sit[1] * sit + g.lie * lie,
      bob = p.v > 0.05 ? Math.abs(Math.sin(p.ph)) * 0.02 * (1 + run * 2) : Math.sin(t * 2 + p.ph) * 0.002;
    // tana orqa oyoq bo'g'ini atrofida egiladi
    const T = TILT.makeRotationX(bend)
        .premultiply(R.makeTranslation(0, oy - drop + bob, -oz))
        .multiply(R.makeTranslation(0, -oy, oz)),
      body = BODY.multiplyMatrices(B, T);
    put(K.tana, body, c);
    part(K.bosh, g.bosh, -bend * 0.9 + lie * 0.12 + Math.sin(t * 0.7 + p.ph) * 0.05, p.look, 0, c, body);
    const wag =
      p.st === 'tail'
        ? Math.sin(t * 13) * 0.55
        : Math.sin(t * 1.6 + p.ph) * (p.kind === 'mushuk' ? 0.3 : 0.16);
    part(K.dum, g.dum, -bend + (sit + lie) * -0.75 + (p.st === 'flee' ? -0.5 : 0), wag, 0, c, body);
    for (const s of [1, -1])
      for (const f of [1, -1]) {
        const w = Math.sin(p.ph + (s * f > 0 ? 0 : Math.PI)) * a;
        // old bo'g'in tana bilan ko'tariladi, oyoq esa tik qoladi
        V.set(s * ox, oy, f * oz).applyMatrix4(T);
        const rx = f > 0 ? w - lie * 1.34 : w - sit * 1.22 - lie * 1.34;
        part(K.oyoq, [V.x, V.y, V.z], rx, 0, 0, c);
      }
  };
  const bird = (b, d, t) => {
    const K = D.bird,
      air = b.fly;
    E.set(b.nod * 0.75 - (air ? Math.max(-0.5, Math.min(0.7, (b.up || 0) * 0.09)) * air : 0), b.h, 0);
    B.makeRotationFromEuler(E);
    // cho'qiganda tana oyoq ustida egiladi, ko'tarilganda oyoq yig'iladi
    B.setPosition(b.x, b.y + (b.v ? Math.abs(Math.sin(b.k * 16)) * 0.006 : 0), b.z);
    if (d > 38) put(K.uzoq, B);
    else put(K.tana, B);
    if (d > 38 && air < 0.1) return;
    const flap = Math.sin(b.k * ((b.up || 0) > -0.8 ? 38 : 20)) * 0.95 + 0.15;
    // yig'ilgan qanot tana yoniga yotadi, ochilgani qoqadi
    for (const s of [-1, 1]) {
      const f = 1 - air;
      J.makeRotationFromEuler(E.set(1.05 * f, s * 1.5 * f, s * (flap * air - 0.1 * f)));
      J.scale(S.setScalar(1 - 0.35 * f));
      J.setPosition(s * (WING[0] + 0.012 * f), WING[1] - 0.02 * f, WING[2]);
      put(s < 0 ? K.ong : K.chap, M.multiplyMatrices(B, J));
    }
  };
  return {
    zoo,
    step(dt, m) {
      const act = getAct(),
        play = getMode() === 'play';
      if (!D) {
        const G = world.A.hayot;
        if (!G?.kaptar_tana || !G.mushuk_tana || !G.kuchuk_tana) return;
        build(G);
      }
      Object.assign(env, {
        x: m.x,
        z: m.z,
        man: act === 'walk' && play && !man.air ? man : null,
        drive: act === 'drive' && play,
        cars: traffic.cars,
        people: people.all,
        night: world.t?.night > 0.6,
      });
      zoo.step(dt, env);
    },
    draw(cam, t) {
      if (!D) return;
      for (const m of D.all) m.count = 0;
      const see = (x, y, z, r, far) => {
        const d = Math.hypot(x - cam.x, y - cam.y, z - cam.z);
        return d < far && (d < 12 || world.view.sees(x, z, r)) ? d : -1;
      };
      for (const p of zoo.pets) {
        const d = see(p.x, 0, p.z, 1, RIG[p.kind].far);
        if (d >= 0) pet(p, d, t);
      }
      for (const f of zoo.flocks)
        for (const b of f.L) {
          const d = see(b.x, b.y, b.z, 1, b.y > 1 ? 130 : 75);
          if (d >= 0) bird(b, d, t);
        }
      for (const m of D.all) {
        m.visible = m.count > 0;
        if (!m.visible) continue;
        if (!m.userData.own) {
          m.userData.own = true;
          ajrat(m);
        }
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
    },
  };
}
