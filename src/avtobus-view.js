// Avtobusda yurish: salon, yo'lovchilar, kamera, bekatdagi ro'yxat va yuqoridagi yozuv. Mantiqi: src/avtobus.js
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { C } from './citygeo.js';
import { box } from './street.js';
import { BusLine, FARE, stopNames } from './avtobus.js';
import { sitting, KINDS } from './odamlar.js';
import { PAGES } from './game/ui.js';
import { som } from './game/config.js';

// Salon o'lchami avtobus.glb bilan bir xil: nol nuqta yerda, ikki o'q o'rtasida; oldi +Z, eshiklar -X tomonda
const F1 = 0.36, // oldingi pol
  F2 = 0.72, // orqadagi baland pol
  WIN = [1.27, 2.44],
  RIGHT = [
    [-5.06, -3.8],
    [-3.61, -2.21],
    [-2.04, -1.44],
    [0.24, 1.65],
    [1.77, 3.69],
  ],
  LEFT = [
    [-4.49, -3.8],
    [-3.62, -2.21],
    [-2.05, -1.45],
    [-1.24, 0.06],
    [0.23, 1.63],
    [1.77, 3.67],
    [3.83, 5.16],
  ],
  DOORS = [
    [-1.3, 0.08],
    [3.76, 5.2],
  ];
// o'rindiqlar: [x, z, pol balandligi]
export const SEATS = [
  ...[1.35, 0.6].flatMap((z) => [-0.94, -0.5, 0.5, 0.94].map((x) => [x, z, F1])),
  ...[-2, -2.8, -3.6, -4.4].flatMap((z) => [-0.94, -0.5, 0.5, 0.94].map((x) => [x, z, F2])),
  ...[-0.92, -0.46, 0, 0.46, 0.92].map((x) => [x, -5.3, F2]),
];
const MINE = 0, // o'yinchining joyi: oldinda, o'ng tomondagi oyna yonida
  DRIVER = [0.62, 4.45, 0.45];

// transport.glb bo'lmasa ishlatiladigan oddiy salon
function plain() {
  const white = C(0xe9ebea),
    wall = C(0xcfd3d4),
    dark = C(0x16191c),
    floor = C(0x5a6066),
    blue = C(0x24507e),
    blue2 = C(0x1b3d62),
    rail = C(0xe0a91f),
    L = [],
    B = (x0, x1, y0, y1, z0, z1, c) =>
      L.push(box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, c));
  for (const [s, W] of [
    [-1, [...RIGHT.map((q) => [...q, ...WIN]), ...DOORS.map((q) => [...q, F1, 2.36])]],
    [1, LEFT.map((q) => [...q, ...WIN])],
  ]) {
    const x0 = s < 0 ? -1.25 : 1.17,
      x1 = x0 + 0.08;
    let z = -5.83;
    for (const [a, b, y0, y1] of W.sort((p, q) => p[0] - q[0])) {
      if (a > z) B(x0, x1, 0.25, 2.7, z, a, wall);
      B(x0, x1, 0.25, y0, a, b, wall);
      B(x0, x1, y1, 2.7, a, b, white);
      z = b;
    }
    B(x0, x1, 0.25, 2.7, z, 5.73, wall);
    B(s * 0.62 - 0.02, s * 0.62 + 0.02, 2.08, 2.12, -5.5, 3.6, rail);
    for (const w of [2.92, -2.92])
      B(s < 0 ? -1.17 : 0.72, s < 0 ? -0.72 : 1.17, F1, 1, w - 0.55, w + 0.55, wall);
  }
  B(-1.25, 1.25, 2.6, 2.8, -5.83, 5.73, white);
  B(-1.25, 1.25, 0.25, F1, -1.45, 5.73, floor);
  B(-1.25, 1.25, 0.25, F2, -5.83, -1.75, floor);
  B(-0.27, 0.27, F1, 0.54, -1.75, -1.45, floor);
  B(-1.17, -0.27, F1, F2, -1.75, -1.4, wall);
  B(0.27, 1.17, F1, F2, -1.75, -1.4, wall);
  // old va orqa devor: oynasi ochiq
  for (const [a, b, w, y0, y1] of [
    [5.65, 5.73, 1.05, 1.15, 2.45],
    [-5.83, -5.75, 0.85, 1.45, 2.35],
  ]) {
    B(-1.17, 1.17, 0.25, y0, a, b, dark);
    B(-1.17, 1.17, y1, 2.7, a, b, dark);
    B(-1.17, -w, y0, y1, a, b, dark);
    B(w, 1.17, y0, y1, a, b, dark);
  }
  for (const [x, z, y] of SEATS) {
    B(x - 0.21, x + 0.21, y + 0.36, y + 0.45, z - 0.2, z + 0.24, blue);
    B(x - 0.21, x + 0.21, y + 0.4, y + 1.05, z - 0.28, z - 0.2, blue2);
    B(x - 0.04, x + 0.04, y, y + 0.36, z - 0.05, z + 0.05, dark);
  }
  // haydovchi joyi
  B(0.38, 0.86, 0.78, 0.9, 4.22, 4.7, dark);
  B(0.38, 0.86, 0.9, 1.6, 4.12, 4.22, dark);
  B(0.2, 1.17, F1, 1.12, 5.15, 5.65, dark);
  B(0.2, 1.17, F1, 1.3, 3.71, 3.77, wall);
  L.push(
    (() => {
      const g = box(0.44, 0.03, 0.44, 0, 0, 0, dark);
      return g.rotateX(0.5).translate(0.62, 1.2, 5.05);
    })(),
  );
  // tutqichlar
  for (const [x, z, y] of [
    [-0.27, 0.95, F1],
    [0.27, 0.95, F1],
    [-0.62, 0.2, F1],
    [-0.62, -1.4, F1],
    [-0.62, 3.6, F1],
    [0.62, -1.3, F1],
    [-0.27, -2.4, F2],
    [0.27, -2.4, F2],
    [-0.27, -4, F2],
    [0.27, -4, F2],
  ])
    B(x - 0.02, x + 0.02, y, 2.6, z - 0.02, z + 0.02, rail);
  for (let z = -5; z < 3.4; z += 0.7)
    for (const x of [-0.62, 0.62]) B(x - 0.015, x + 0.015, 1.86, 2.09, z - 0.05, z + 0.05, dark);
  return mergeGeometries(L);
}
const plainLit = () => {
  const lamp = C(0xfff4dc);
  return mergeGeometries([
    box(0.16, 0.03, 8.6, -0.4, 2.585, -0.9, lamp),
    box(0.16, 0.03, 8.6, 0.4, 2.585, -0.9, lamp),
    box(1.3, 0.16, 0.03, 0, 2.52, 5.63, C(0xffa21a)),
  ]);
};

export function createBus({
  scene,
  world,
  rp,
  map,
  d,
  traffic,
  game,
  man,
  parts,
  folk,
  say,
  setAct,
  getAct,
  getMode,
  stand,
  teleport,
  tone,
  key,
}) {
  const line = new BusLine(traffic, rp, stopNames(rp, d, map)),
    group = new THREE.Group(),
    lam = new THREE.MeshLambertMaterial({ vertexColors: true }),
    glow = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x8f8a80 }), // tunda salon yoritilgan
    lit = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    bar = document.createElement('div');
  group.rotation.order = 'YXZ';
  group.visible = false;
  scene.add(group);
  bar.id = 'avtobus';
  bar.className = 'yolda';
  bar.hidden = true;
  bar.append(document.createElement('b'), document.createElement('span'));
  document.querySelector('#hud').append(bar);
  let hull = null,
    crowd = [],
    view = 0, // 0 ichkarida, 1 orqada, 2 uzoqda
    yaw = 0,
    pull = 1,
    barT = 0,
    spot = null, // ro'yxat ochilgan bekat
    skipping = false;
  const cam = new THREE.Vector3(),
    look = new THREE.Vector3();

  const build = () => {
    if (hull) return;
    const K = world.A.transport || {};
    hull = new THREE.Mesh(K.salon || plain(), lam);
    group.add(hull, new THREE.Mesh(K.salon_nur || plainLit(), lit));
    if (K.salon_eshik)
      for (const [a, b] of DOORS)
        for (const s of [-1, 1]) {
          const m = new THREE.Mesh(K.salon_eshik, lam);
          m.position.set(-1.21, F1, (a + b) / 2 + s * 0.35);
          m.userData.door = [(a + b) / 2, s];
          group.add(m);
        }
  };
  // yo'lovchilar: har safar boshqacha, bekatlarda bir qismi almashadi
  const people = () => {
    for (const m of crowd) {
      group.remove(m);
      m.geometry.dispose();
    }
    const have = ['erkak', ...Object.keys(folk)].filter((k) => k !== 'bola'),
      seat = ([x, z, y], k, scale) => {
        const kit = k === 'erkak' ? parts : folk[k],
          col = KINDS[k].cloth,
          m = new THREE.Mesh(sitting(kit, C(col[Math.floor(Math.random() * col.length)])), hull.material);
        m.position.set(x, y, z);
        m.scale.setScalar(scale);
        group.add(m);
        return m;
      };
    crowd = SEATS.filter((_, i) => i !== MINE && i !== MINE + 1)
      .filter(() => Math.random() < 0.42)
      .map((q) => {
        const k = have[Math.floor(Math.random() * have.length)];
        return seat(q, k, KINDS[k].size);
      });
    crowd.push(seat(DRIVER, 'erkak', 1));
    crowd.at(-1).userData.fix = true;
    shuffle();
  };
  const shuffle = () => {
    for (const m of crowd) if (!m.userData.fix) m.visible = Math.random() < 0.75;
  };

  // ---------- bekatdagi ro'yxat ----------
  const km = (n) =>
    n >= 950 ? (n / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(n / 50) * 50 + ' m';
  const places = (from) => {
    const L = [],
      wp = game.g.wp;
    for (const t of [...(wp ? [{ n: wp.name, p: wp.interaction.p, wp }] : []), ...rp.teleports]) {
      if (Math.hypot(t.p[0] - from.x, t.p[1] - from.z) < 220) continue;
      const to = line.best(from, ...t.p),
        walk = Math.hypot(to.x - t.p[0], to.z - t.p[1]);
      if (walk > (t.wp ? 400 : 210) || Math.hypot(to.x - from.x, to.z - from.z) < 150) continue;
      L.push({
        to,
        n: t.wp ? `Belgilangan joy: ${t.n}` : t.n,
        p: t.p,
        walk,
        len: line.length(from, to),
        wp: t.wp,
      });
    }
    return L.sort((a, b) => !!b.wp - !!a.wp || a.len - b.len);
  };
  PAGES.bus = (g) => {
    const trip = line.trip;
    return {
      title: spot.n,
      rows: [
        ['Yo‘l haqi', som(FARE)],
        [trip ? `Kutilmoqda: ${trip.place.n}` : 'Qayerga borasiz?', ''],
      ],
      items: [
        ...(trip ? [{ n: 'Kutishni bekor qilish', p: '', run: () => (line.end(), g.close()) }] : []),
        ...places(spot).map((q) => ({
          n: q.n,
          p: km(q.len),
          no: FARE > g.state.money ? 'Pul yetmaydi' : trip?.place.n === q.n ? 'shu avtobus kelyapti' : '',
          run() {
            line.call(spot, q.to).place = q;
            g.close();
            say(`Avtobus yo‘lda. Bekatda kutib turing`, 2600);
          },
        })),
      ],
    };
  };

  // ---------- chiqish va tushish ----------
  const ride = () => line.trip?.st === 'ride';
  const board = () => {
    if (!game.state.pay(FARE)) return say('Pul yetmaydi', 1500);
    build();
    const q = line.board();
    people();
    yaw = q.bus.h;
    pull = 1;
    setAct('bus');
    follow();
    say(`${q.place.n} tomon ketyapmiz`, 2400);
  };
  // stop: shu bekatda tushadi; bo'lmasa avtobus yonida
  const leave = (stop) => {
    const { bus: c, place } = line.trip,
      s = Math.sin(c.h),
      k = Math.cos(c.h),
      near = stop && Math.hypot(stop.x - c.x, stop.z - c.z) < 16,
      [x, z] = near ? [stop.x, stop.z] : [c.x + s * 4.4 - k * 2.6, c.z + k * 4.4 + s * 2.6];
    setAct('walk'); // quit() ni chaqiradi
    stand(x, z, near ? Math.atan2(c.x - x, c.z - z) + Math.PI : c.h);
    man.y = man.vis = map.ground(man.x, man.z, c.y + 0.5);
    return place;
  };
  const arrive = (q, stop) => {
    leave(stop);
    tone(784, 659);
    say(`Yetib keldingiz: ${q.place.n}`, 2600);
    if (!q.place.wp && q.place.walk > 45 && !game.g.wp && !game.jobs.cur)
      game.g.waypoint({ id: '', name: q.place.n, interaction: { p: q.place.p } });
  };
  // boshqa holatga o'tilganda (ko'chish, hushdan ketish) safar tugaydi
  const quit = () => {
    if (line.trip?.bus) line.trip.bus.inside = false;
    line.end();
    group.visible = false;
  };
  const skip = () => {
    if (skipping || !ride()) return;
    if (game.jobs.cur) return say('Buyurtma bor paytda yo‘lni o‘tkazib bo‘lmaydi', 2000);
    skipping = true;
    const q = line.trip;
    game
      .fade(`${q.place.n} tomon`, async () => {
        await teleport(q.to.x, q.to.z, q.to.h, { car: false });
      })
      .then(() => {
        say(`Yetib keldingiz: ${q.place.n}`, 2600);
        if (!q.place.wp && q.place.walk > 45 && !game.g.wp)
          game.g.waypoint({ id: '', name: q.place.n, interaction: { p: q.place.p } });
      })
      .finally(() => (skipping = false));
  };
  // E bosilganda
  const use = () => {
    if (ride()) {
      const q = line.trip;
      if (q.bus.v < 0.4) return (leave(line.at(q.bus) && q.last), say('Avtobusdan tushdingiz', 1500));
      q.ask = !q.ask;
      tone(q.ask ? 880 : 660);
      return say(q.ask ? 'Keyingi bekatda tushasiz' : 'Yo‘lda davom etasiz', 1500);
    }
    if (line.open(man)) return board();
    const s = line.near(man.x, man.z, 5);
    if (s) {
      spot = s;
      return game.g.open('bus');
    }
    const q = line.near(man.x, man.z, 1500);
    if (!q) return;
    say(`Bu bekatda avtobus to‘xtamaydi. Eng yaqini: ${q.n}`, 3000);
    game.g.waypoint({ id: '', name: `Bekat: ${q.n}`, interaction: { p: [q.x, q.z] } });
  };
  // piyodaga chiqadigan yozuv
  const tip = () => {
    if (ride()) {
      const q = line.trip;
      return q.bus.v < 0.4 ? 'Tushish' : q.ask ? 'Tushmayman' : 'Keyingi bekatda tushaman';
    }
    if (line.open(man)) return `Avtobusga chiqish, ${som(FARE)}`;
    if (line.near(man.x, man.z, 5)) return line.trip ? 'Boshqa manzil tanlash' : 'Avtobus kutish';
    return line.near(man.x, man.z, 4, false) ? 'Bekat' : '';
  };
  const follow = () => {
    const c = line.trip.bus;
    Object.assign(man, {
      x: c.x,
      z: c.z,
      y: c.y,
      vis: c.y,
      h: c.h,
      vx: 0,
      vz: 0,
      vy: 0,
      fwd: c.v,
      air: false,
    });
  };

  const text = () => {
    const q = line.trip;
    bar.hidden = !q || !!world.room;
    if (bar.hidden) return;
    const [a, b] = bar.children;
    if (q.st === 'ride') {
      const n = line.coming(q.bus);
      a.textContent = q.ask ? `Tushasiz: ${n?.n || ''}` : `Keyingi bekat: ${n?.n || q.to.n}`;
      b.textContent = `${q.place.n}gacha ${km(line.left(q.bus, q.to))}   ${key('Space')}: tez yetib borish   ${key('KeyC')}: kamera`;
    } else {
      a.textContent = q.st === 'here' ? 'Avtobus keldi, chiqing' : `Avtobus kutilmoqda: ${q.place.n}`;
      b.textContent =
        q.st === 'here'
          ? `yana ${Math.max(0, Math.ceil(38 - q.t))} s kutadi`
          : q.bus
            ? `${km(line.left(q.bus, q.from))} qoldi`
            : 'yo‘lga chiqmoqda';
    }
  };
  const SAY = {
    here: () => (tone(784, 988), say('Avtobus keldi', 1600)),
    gone: () => say('Avtobus ketib qoldi', 2200),
    far: () => say('Bekatdan uzoqlashdingiz, kutish bekor bo‘ldi', 2400),
    stop: shuffle,
  };
  return {
    line,
    use,
    skip,
    quit,
    tip,
    get riding() {
      return ride();
    },
    get speed() {
      return line.trip?.bus?.v || 0;
    },
    // piyoda kamerasi yonidagi avtobus yoki yuk mashinasi ichiga kirib qolmasin: (x, z) dan (tx, tz) gacha ochiq qismi
    sight(x, z, tx, tz) {
      let e = 1;
      for (const c of traffic.cars) {
        if (!c.spec.big || Math.hypot(c.x - x, c.z - z) > 18) continue;
        const s = Math.sin(c.h),
          k = Math.cos(c.h),
          W = c.spec.W / 2 + 0.25;
        for (let i = 1; i <= 16 && (i - 1) / 16 < e; i++) {
          const dx = x + ((tx - x) * i) / 16 - c.x,
            dz = z + ((tz - z) * i) / 16 - c.z,
            f = dx * s + dz * k;
          if (Math.abs(dx * k - dz * s) < W && f < c.spec.front + 0.3 && f > -c.spec.rear - 0.3)
            e = (i - 1) / 16;
        }
      }
      return e;
    },
    nextView() {
      view = (view + 1) % 3;
      pull = 1;
      return ['Salonda', 'Orqa kamera', 'Uzoq kamera'][view];
    },
    step(dt, env) {
      const q = line.trip,
        e = line.step(dt, env, man);
      if (e === 'end') arrive(q, q.last);
      else if (e === 'off') {
        leave(q.last);
        say(`${q.last.n} bekatida tushdingiz`, 2200);
      } else if (e === 'lost' && getAct() === 'bus') setAct('walk');
      else SAY[e]?.();
      if (ride()) follow();
      if ((barT -= dt) < 0) {
        barT = 0.25;
        text();
        if (game.g.page === 'bus' && (getAct() !== 'walk' || Math.hypot(man.x - spot.x, man.z - spot.z) > 7))
          game.g.close();
      }
    },
    // kamera va salon joylashuvi
    camera(dt, camera, off, cp, fov) {
      const c = line.trip.bus,
        s = Math.sin(c.h),
        k = Math.cos(c.h),
        inside = view === 0 && getMode() === 'play';
      c.inside = inside;
      group.visible = inside;
      yaw += Math.atan2(Math.sin(c.h - yaw), Math.cos(c.h - yaw)) * Math.min(1, dt * 3);
      if (inside) {
        const night = world.t?.night > 0.4,
          m = night ? glow : lam;
        if (hull.material !== m) group.traverse((o) => o.isMesh && o.material !== lit && (o.material = m));
        group.position.set(c.x, c.y, c.z);
        group.rotation.set(c.pitch, c.h, 0);
        const open = line.at(c) ? 1 : 0;
        for (const o of group.children)
          if (o.userData.door) {
            const [z, q] = o.userData.door,
              to = z + q * (0.35 + open * 0.62);
            o.position.z += (to - o.position.z) * Math.min(1, dt * 4);
            o.position.x = -1.21 - Math.min(0.09, Math.abs(o.position.z - z) - 0.35);
          }
        group.updateMatrixWorld();
        const [x, z, y] = SEATS[MINE];
        camera.position.copy(group.localToWorld(cam.set(x + 0.08, y + 1.24, z + 0.08)));
        const a = c.h + off;
        look.set(
          camera.position.x + Math.sin(a) * Math.cos(cp) * 9,
          camera.position.y + Math.sin(cp) * 9,
          camera.position.z + Math.cos(a) * Math.cos(cp) * 9,
        );
      } else {
        const far = view === 2,
          D = far ? 19 : 12.5,
          H = far ? 8.5 : 4.6,
          sx = Math.sin(yaw + off),
          sz = Math.cos(yaw + off),
          w = map.sight(c.x, c.z, c.x - sx * D, c.z - sz * D, c.y + H);
        pull += (Math.max(0.45, w < 1 ? w * 0.92 : 1) - pull) * Math.min(1, dt * (w < pull ? 12 : 2.5));
        camera.position.set(c.x - sx * D * pull, c.y + H + (1 - pull) * 2, c.z - sz * D * pull);
        look.set(c.x + s * 1.5, c.y + 1.7, c.z + k * 1.5);
      }
      camera.lookAt(look);
      camera.fov = fov + (inside ? 6 : 0);
      camera.updateProjectionMatrix();
    },
    hide() {
      group.visible = false;
      if (line.trip?.bus) line.trip.bus.inside = false;
    },
  };
}
