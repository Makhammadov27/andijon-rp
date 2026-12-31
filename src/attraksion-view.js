// Charxpalak va karuselni chizish, ularda uchish, kamera va kuy. Mantiqi: src/attraksion.js
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { C } from './citygeo.js';
import { sitting, KINDS } from './odamlar.js';
import { som } from './game/config.js';
import { Carousel, Wheel } from './attraksion.js';

const TINT = [0xd8443a, 0xf0b429, 0x3a80c8, 0x3f9d5d].map((c) => new THREE.Color(c)),
  M = new THREE.Matrix4(),
  P = new THREE.Vector3(),
  L = new THREE.Vector3(),
  GAIN = 10, // bir uchish shuncha kuch beradi
  // karusel kuyi: 3/4 o'lchovda, nota va davomiyligi (sakkizdan birlarda)
  TUNE = [
    [659, 2],
    [784, 2],
    [1047, 2],
    [988, 2],
    [880, 2],
    [784, 2],
    [698, 2],
    [880, 2],
    [784, 2],
    [659, 4],
    [0, 2],
    [587, 2],
    [698, 2],
    [880, 2],
    [784, 2],
    [698, 2],
    [659, 2],
    [587, 2],
    [659, 2],
    [587, 2],
    [523, 4],
    [0, 2],
  ];

export function createPark({ scene, world, map, rp, parts, folk, game, man, say, tone, snd, ...o }) {
  const { getAct, getMode, setAct, stand, key } = o,
    R = rp.rides,
    wheel = R && new Wheel(R.charx, map),
    round = R && new Carousel(R.karusel, map),
    rides = R ? [wheel, round] : [],
    bar = document.createElement('div');
  bar.id = 'sayr';
  bar.className = 'yolda';
  bar.hidden = true;
  bar.append(document.createElement('b'), document.createElement('span'));
  document.querySelector('#hud').append(bar);
  let D = null,
    cur = null, // kutilayotgan yoki uchilayotgan attraksion
    view = 0,
    barT = 0,
    note = 0,
    noteT = 0,
    yaw = 0,
    skipping = false;
  const pick = (L) => L[Math.floor(Math.random() * L.length)];
  // o'tirgan tasodifiy odam geometriyasi
  const guest = (kinds, astride) => {
    const have = kinds.filter((k) => folk[k]),
      k = have.length ? pick(have) : 'erkak',
      g = sitting(k === 'erkak' ? parts : folk[k], C(pick(KINDS[k].cloth)), astride);
    return g.scale(KINDS[k].size, KINDS[k].size, KINDS[k].size);
  };
  const build = (G) => {
    const lam = new THREE.MeshLambertMaterial({ vertexColors: true }),
      lit = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
      mesh = (g, to, m = lam) => {
        const q = new THREE.Mesh(g, m);
        q.castShadow = q.receiveShadow = m === lam;
        to.add(q);
        return q;
      },
      root = (r) => {
        const g = new THREE.Group();
        g.position.set(r.x, 0, r.z);
        g.rotation.y = r.h;
        scene.add(g);
        return g;
      };
    D = {
      lam,
      lit,
      wheel: root(wheel),
      round: root(round),
      spin: new THREE.Group(),
      disk: new THREE.Group(),
    };
    // charxpalak
    mesh(G.charx_ustun, D.wheel);
    D.disk.position.y = Wheel.H;
    D.wheel.add(D.disk);
    mesh(G.charx_gildirak, D.disk);
    D.nur = [mesh(G.charx_gildirak_nur, D.disk)];
    D.cabs = new THREE.InstancedMesh(G.charx_kabina, lam, Wheel.N);
    D.cabs.castShadow = true;
    D.cabs.frustumCulled = false;
    for (let k = 0; k < Wheel.N; k++) D.cabs.setColorAt(k, TINT[k % 4]);
    D.wheel.add(D.cabs);
    // kabinalardagi odamlar: uch xil juftlik, har biri uch kabinada
    D.pairs = [0, 1, 2].map((i) => {
      const a = guest(['ayol', 'qiz', 'onaxon', 'yigit']).translate(0.2, -2.05, -0.42),
        b = guest(i ? ['bola'] : ['yigit', 'otaxon'])
          .rotateY(Math.PI)
          .translate(-0.2, -2.05, 0.42),
        m = new THREE.InstancedMesh(mergeGeometries([a, b]), lam, 3);
      m.frustumCulled = false;
      D.wheel.add(m);
      return m;
    });
    // karusel
    mesh(G.karusel_asos, D.round);
    D.round.add(D.spin);
    mesh(G.karusel, D.spin);
    D.nur.push(mesh(G.karusel_nur, D.spin));
    const kids = Carousel.HORSES.filter((_, i) => !Carousel.FREE.includes(i)).map((q) =>
      guest(['bola', 'bola', 'qiz'], true)
        .translate(0, q.y - 0.29, 0)
        .rotateY(q.a + Math.PI / 2)
        .translate(Math.sin(q.a) * q.r, 0, Math.cos(q.a) * q.r),
    );
    D.kids = mesh(mergeGeometries(kids), D.spin);
    // o'yinchi, tashqi kamerada ko'rinadi
    D.me = [false, true].map((q) => {
      const m = mesh(sitting(parts, C(0xf2f2ee), q), scene);
      m.visible = false;
      return m;
    });
    world.wheel.visible = false; // oddiy charxpalak o'rniga
  };

  // ---------- chiqish va tushish ----------
  const ride = () => !!cur?.on;
  const door = (r) => r.at(0, r.door + (r === wheel ? 0.2 : 0.4));
  const off = (r, text) => {
    const [x, z] = door(r);
    cur = null;
    setAct('walk');
    stand(x, z, r.h);
    man.y = man.vis = map.ground(man.x, man.z, 0.5);
    say(text, 2200);
  };
  const quit = () => {
    cur?.end();
    cur = null;
    if (D) for (const m of D.me) m.visible = false;
  };
  const use = () => {
    if (ride()) return say('Aylanib bo‘lgach tushasiz. Probel: darrov tushish', 1800);
    if (cur) {
      quit();
      return say('Fikringizdan qaytdingiz', 1400);
    }
    const r = rides.find((q) => q.near(man.x, man.z));
    if (!r || !D) return;
    if (game.state.money < r.price) return say('Pul yetmaydi', 1500);
    cur = r;
    r.call();
    say(r === wheel ? 'Kabina kelyapti' : 'Karusel to‘xtayapti', 1800);
  };
  const skip = () => {
    if (skipping || !ride()) return;
    skipping = true;
    const r = cur;
    game
      .fade(r.name, async () => {
        r.end();
        off(r, 'Tushdingiz');
      })
      .finally(() => (skipping = false));
  };
  const EV = {
    on(r) {
      if (!game.state.pay(r.price)) return quit();
      setAct('bus');
      yaw = r.seat.h;
      view = 0;
      tone(659, 784, 988);
      say(r === wheel ? 'Shahar tepasiga chiqyapmiz' : 'Mahkam ushlang!', 2000);
    },
    off(r) {
      const s = game.state;
      s.energy = Math.min(100, s.energy + GAIN);
      off(r, 'Zo‘r dam oldingiz, kuchingiz oshdi');
      tone(784, 659);
    },
  };
  const text = () => {
    bar.hidden = !cur || !!world.room;
    if (bar.hidden) return;
    const [a, b] = bar.children;
    a.textContent = cur.name;
    b.textContent = ride()
      ? `yana ${Math.ceil(cur.left)} s   ${key('Space')}: tushish   ${key('KeyC')}: kamera`
      : 'kutib turing';
  };
  // karusel kuyi: yaqinda, yumshoq
  const music = (dt, m) => {
    const c = snd.c,
      d = Math.hypot(m.x - round.x, m.z - round.z),
      vol = 0.05 * Math.max(0, 1 - d / 48) ** 1.5 * Math.min(1, round.v / 0.3);
    if (!c || vol < 0.0015 || (noteT -= dt) > 0) return;
    const [f, n] = TUNE[(note = (note + 1) % TUNE.length)];
    noteT = n * 0.16;
    if (!f) return;
    const t = c.currentTime;
    for (const [k, g] of [
      [1, vol],
      [0.5, vol * 0.5],
    ]) {
      const s = c.createOscillator(),
        q = c.createGain();
      s.type = 'sine';
      s.frequency.value = f * k;
      q.gain.setValueAtTime(0.0001, t);
      q.gain.linearRampToValueAtTime(g, t + 0.02);
      q.gain.exponentialRampToValueAtTime(0.0001, t + n * 0.16 + 0.35);
      s.connect(q).connect(snd.bus.city.gate);
      s.start(t);
      s.stop(t + n * 0.16 + 0.4);
    }
  };
  return {
    wheel,
    round,
    use,
    skip,
    quit,
    get riding() {
      return ride();
    },
    get speed() {
      return ride() ? cur.seat.v : 0;
    },
    tip() {
      if (ride() || !D) return '';
      if (cur) return 'Bekor qilish';
      const r = rides.find((q) => q.near(man.x, man.z));
      return r && man.y < 2 ? `${r.name}, ${som(r.price)}` : '';
    },
    nextView() {
      view = (view + 1) % 2;
      return ['O‘rindiqda', 'Tashqaridan'][view];
    },
    step(dt, m) {
      if (!R) return;
      if (!D) {
        const G = world.A.hayot;
        if (!G?.charx_gildirak || !G.karusel || !G.charx_kabina) return;
        build(G);
      }
      for (const r of rides) {
        const e = r.step(dt);
        if (e && r === cur) EV[e](r);
      }
      // navbatdan ketib qoldi yoki boshqa ishga o'tdi
      if (cur && !ride() && (getAct() !== 'walk' || !cur.near(man.x, man.z, 5))) quit();
      if (ride() && getAct() !== 'bus') quit();
      if (ride()) {
        const { x, y, z, h, v } = cur.seat;
        Object.assign(man, { x, y, z, vis: y, h, vx: 0, vz: 0, vy: 0, fwd: v, air: false });
      }
      music(dt, m);
      if ((barT -= dt) < 0) {
        barT = 0.25;
        text();
      }
    },
    camera(dt, camera, off, cp, fov) {
      const q = cur.seat,
        inside = view === 0 && getMode() === 'play',
        i = cur === wheel ? 0 : 1;
      yaw += Math.atan2(Math.sin(q.h - yaw), Math.cos(q.h - yaw)) * Math.min(1, dt * 6);
      const a = yaw + off,
        s = Math.sin(a) * Math.cos(cp),
        k = Math.cos(a) * Math.cos(cp);
      if (inside) {
        const b = i ? 0.05 : -0.2;
        P.set(q.x + Math.sin(q.h) * b, q.y + (i ? 0.95 : 1.16), q.z + Math.cos(q.h) * b);
        L.set(P.x + s * 9, P.y + Math.sin(cp) * 9, P.z + k * 9);
      } else {
        const d = i ? 7.5 : 13,
          y = q.y + 1;
        P.set(q.x - s * d, Math.max(1, y + 1.2 - Math.sin(cp) * d), q.z - k * d);
        L.set(q.x, y, q.z);
      }
      camera.position.copy(P);
      camera.lookAt(L);
      camera.fov = fov + (inside ? 6 : 0);
      camera.updateProjectionMatrix();
      const me = D.me[i];
      me.visible = !inside;
      if (!me.visible) return;
      const g = i ? 0 : -0.42;
      me.position.set(q.x + Math.sin(q.h) * g, q.y - (i ? 0.29 : 0.1), q.z + Math.cos(q.h) * g);
      me.rotation.y = q.h;
      me.updateMatrixWorld();
    },
    hide() {
      if (D) for (const m of D.me) m.visible = false;
    },
    draw(cam) {
      if (!D) return;
      const near = Math.hypot(cam.x - wheel.x, cam.z - wheel.z) < 1000;
      D.wheel.visible = near;
      D.round.visible = Math.hypot(cam.x - round.x, cam.z - round.z) < 420;
      if (!near) return;
      const night = world.t?.night > 0.4;
      for (const m of D.nur) m.material = night ? D.lit : D.lam;
      D.disk.rotation.z = wheel.a;
      D.spin.rotation.y = round.a;
      const n = [0, 0, 0];
      for (let k = 0; k < Wheel.N; k++) {
        const [x, y] = wheel.hook(k);
        // kabina sal tebranadi
        M.makeRotationZ(Math.sin(wheel.a * 9 + k * 1.7) * 0.025);
        M.setPosition(x, y, 0);
        D.cabs.setMatrixAt(k, M);
        const p = k % 5; // har beshta kabinadan uchtasida odam bor
        if (p < 3 && !(wheel.on && cur === wheel && k === wheel.cab)) D.pairs[p].setMatrixAt(n[p]++, M);
      }
      D.cabs.instanceMatrix.needsUpdate = true;
      D.pairs.forEach((m, i) => {
        m.count = Math.min(3, n[i]);
        m.instanceMatrix.needsUpdate = true;
        m.visible = world.t?.night < 0.95;
      });
    },
  };
}
