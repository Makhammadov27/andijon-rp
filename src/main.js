import '@fontsource-variable/sofia-sans/wght.css';
import '@fontsource-variable/sofia-sans-extra-condensed/wght.css';
import './style.css';
import * as THREE from 'three';
import { World, TIMES } from './world.js';
import { soyaSaqla } from './soya.js';
import { WEATHER } from './weather.js'; // qism-shahar
import { CityMap } from './map.js';
import { Vehicle } from './physics.js';
import { Car, COLORS } from './car.js';
import { CARS } from './cars.js';
import { S, SettingsUi, saveSettings, firstRun } from './settings.js'; // qism-interfeys (5 satr)
import { Input } from './input.js';
import { Ambient } from './ambient.js';
import { Tutorial } from './tutorial.js';
import { Sound } from './audio.js';
import { MiniMap } from './minimap.js';
import { BigMap } from './xarita.js';
import { createDash } from './haydash-view.js';
import { createDiktor, Voice } from './diktor-ovoz.js';
import { loadAssets, loadCar } from './assets.js';
import { Walker, Drone, TYPE, REF } from './rp.js';
import { RASTA, placeStalls, asShop } from './rasta.js';
import { cityApi } from './city-api.js';
import { createGame, savedCar } from './game/index.js';
import { servisKind } from './servis.js';
import { shoxKind } from './shoxobcha.js';
import { ShoxobchaView } from './shoxobcha-view.js';
import { createLife } from './life.js'; // qism-harakat
import { QissaView } from './qissa-view.js';
import { Furgon } from './maxsus.js';

const $ = (s) => document.querySelector(s);
const store = {
  get(k, d) {
    try {
      return localStorage.getItem('ad-' + k) ?? d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('ad-' + k, v);
    } catch {}
  },
};
const GFX = {
    past: { label: 'Past', far: 420, px: 0.8, sh: 0 },
    orta: { label: 'O‘rta', far: 620, px: 0.9, sh: 1536 },
    yuqori: { label: 'Yuqori', far: 950, px: 1.5, sh: 1536 },
  },
  ACTS = { walk: 'Piyoda', drive: 'Mashinada', drone: 'Dron' };
let gfx = store.get('gfx', 'orta'),
  time = store.get('time', 'day'),
  colorI = +store.get('color', 0),
  carId = savedCar(),
  spawnI = +store.get('spawn2', 0),
  startAct = store.get('act', 'walk'),
  camI = 0,
  mode = 'load',
  act = 'walk',
  scale = 1;
if (!GFX[gfx]) gfx = 'orta';
if (!TIMES[time]) time = 'day';
if (!COLORS[colorI]) colorI = 0;
if (!CARS[carId]) carId = 'asaka';
if (!ACTS[startAct]) startAct = 'walk';

const progress = (t, p) => {
  $('#load p').textContent = t;
  $('#load i').style.transform = `scaleX(${p})`;
  return new Promise((r) => setTimeout(r, 20));
};
const fail = (t) => {
  $('#load p').textContent = t;
  $('.bar').hidden = true;
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  wrap = (a) => ((((a + Math.PI) % 6.28319) + 6.28319) % 6.28319) - Math.PI;

async function boot() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: $('#gl'),
      antialias: gfx !== 'past',
      stencil: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return fail('Brauzer 3D grafikani ocholmadi. Chrome’ni yangilab, qayta kiring.');
  }
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  await progress('Xarita yuklanmoqda', 0.1);
  let d;
  try {
    const r = await fetch(import.meta.env.BASE_URL + 'andijon.json');
    if (!r.ok) throw 0;
    d = await r.json();
  } catch {
    return fail('Xarita yuklanmadi. Internetni tekshirib, sahifani yangilang.');
  }
  await document.fonts.load('800 40px "Sofia Sans Extra Condensed Variable"').catch(() => {});
  await document.fonts.load('800 40px "Sofia Sans Variable"').catch(() => {});
  await progress('Model va teksturalar yuklanmoqda', 0.18);
  let A,
    st = 0.18;
  try {
    A = await loadAssets(gfx === 'past', () => progress('Model va teksturalar yuklanmoqda', (st += 0.06)));
  } catch (e) {
    console.error(e);
    return fail('Modellar yuklanmadi. Sahifani yangilang.');
  }
  const rp = A.rp,
    TP = rp.teleports,
    SP = TP.slice(0, 5);
  if (!SP[spawnI]) spawnI = 0;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(62, 1, 0.2, 2400),
    map = new CityMap(d, rp, A.manifest),
    stalls = (A.rasta = placeStalls(map, rp, d)),
    shops = stalls.filter((o) => RASTA[o.k].seller).map(asShop),
    world = new World(scene, d, A, rp, A.manifest);
  soyaSaqla(renderer, world.sun);
  for (const o of stalls) map.addBox(o.x, o.z, o.h, RASTA[o.k].w, RASTA[o.k].d, RASTA[o.k].y1);
  for (const [t, p] of world.build()) await progress(t, p);
  const garage = {}; // bir marta yuklangan mashinalar
  const getCar = async (id) =>
    (garage[id] ||= new Car(await loadCar(id), CARS[id], A.lods[id][0], COLORS[colorI][1]));
  let car;
  try {
    car = await getCar(carId);
  } catch {
    car = await getCar((carId = 'asaka'));
  }
  scene.add(car.group);
  const v = new Vehicle(map, CARS[carId]),
    snd = new Sound(),
    mm = new MiniMap(d, rp),
    man = new Walker(map, A.man),
    dr = new Drone(map);
  scene.add(man.group);

  // ---------- sozlamalar ----------
  const pm = new THREE.PMREMGenerator(renderer),
    envS = new THREE.Scene();
  let env;
  {
    const bm = new THREE.MeshBasicMaterial({ color: 0x4a463f });
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * 6.283,
        h = 0.5 + ((i * 7) % 5) * 0.42,
        b = new THREE.Mesh(new THREE.BoxGeometry(1.5 + (i % 3) * 0.4, h, 0.4), bm);
      b.position.set(Math.sin(a) * 8, h / 2 - 0.35, Math.cos(a) * 8);
      b.lookAt(0, h / 2 - 0.35, 0);
      envS.add(b);
    }
    envS.userData.m = bm;
  }
  const setTime = (k) => {
    time = k;
    store.set('time', k);
    game.timeSet(k);
    world.setTime(k);
    dash.lamps.auto();
    dash.lights();
    renderer.toneMappingExposure = TIMES[k].expo;
    setEnv();
  };
  // qism-shahar: osmon aksi (vaqt yoki ob-havo o'zgarganda)
  const setEnv = () => {
    const k = time,
      o = env;
    envS.add(world.sky);
    envS.userData.m.color.set(k === 'night' ? 0x0d1018 : k === 'dusk' ? 0x33292a : 0x4a463f);
    env = pm.fromScene(envS, 0.012, 0.1, 20);
    scene.add(world.sky);
    scene.environment = env.texture;
    scene.environmentIntensity = k === 'night' ? 0.8 : 0.9;
    o?.dispose();
  };
  world.onSky = setEnv;
  world.havo.set(store.get('havo', 'auto'), true); // qism-shahar
  let carBusy = '';
  const setCar = async (id) => {
    if (!CARS[id] || id === carBusy || (id === carId && !carBusy)) return;
    carBusy = id;
    ui();
    let c;
    try {
      c = await getCar(id);
    } catch {
      if (carBusy === id) carBusy = '';
      say('Mashina yuklanmadi. Internetni tekshiring.', 3000);
      return ui();
    }
    if (carBusy !== id) return; // shu orada boshqasi tanlandi
    carBusy = '';
    scene.remove(car.group);
    car = c;
    car.paint.color.set(COLORS[colorI][1]);
    dash.lights();
    scene.add(car.group);
    carId = id;
    game.carSet(id);
    v.setCar(CARS[id]);
    if (v.fwd > 0) v.gear = 1;
    ui();
  };
  // xizmat mashinasi (tez yordam): o'z mashinasi vaqtincha chetda turadi
  let furgon = null,
    ozi = null;
  const rent = (on) => {
    scene.remove(car.group);
    if (on) {
      ozi ||= car;
      car = furgon ||= new Furgon(A.xizmat?.tez_yordam);
    } else if (ozi) {
      car = ozi;
      ozi = null;
    }
    scene.add(car.group);
    v.setCar(car.spec);
    dash.lights();
  };
  const resize = () => {
    const w = innerWidth,
      h = innerHeight;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, GFX[gfx].px) * (GFX[gfx].px < 1 ? GFX[gfx].px : 1) * scale,
    );
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const setGfx = (k) => {
    gfx = k;
    store.set('gfx', k);
    scale = 1;
    const q = GFX[k],
      sh = world.sun.shadow;
    renderer.shadowMap.enabled = q.sh > 0;
    world.sun.castShadow = q.sh > 0;
    if (q.sh) {
      sh.mapSize.set(q.sh, q.sh);
      sh.map?.dispose();
      sh.map = null;
    }
    world.setFar(q.far, k === 'past');
    scene.traverse((o) => {
      if (o.material) for (const m of [o.material].flat()) m.needsUpdate = true;
    });
    resize();
  };
  const me = () => (act === 'drive' ? v : act === 'drone' ? dr : man);
  addEventListener('resize', () => {
    resize();
  });

  // ---------- joylashtirish ----------
  const cam = new THREE.Vector3(),
    look = new THREE.Vector3();
  let yaw = 0,
    shake = 0,
    pull = 1,
    orbit = 0,
    cy = 0,
    cp = -0.12,
    zoom = 4.2,
    first = false,
    off = 0,
    offT = 0;
  const toRoad = (x, z, r = 120, maxC = 4, side = 0) => {
    const q = map.nearestRoad(x, z, r, maxC, v.y > 1 ? v.y : null) || map.nearestRoad(x, z, 400, 3);
    if (!q) return false;
    let { ux, uz } = q;
    if (!q.q.r.o && ux * Math.sin(v.h) + uz * Math.cos(v.h) < 0) {
      ux = -ux;
      uz = -uz;
    }
    const w = q.q.r.w,
      o = side ? w / 2 - 1.15 : q.q.r.o ? 0 : w / 4;
    v.reset(q.x - uz * o, q.z + ux * o, Math.atan2(ux, uz), q.y);
    yaw = v.h;
    cam.set(v.x - ux * 6, v.y + 2.4, v.z - uz * 6);
    return true;
  };
  const stand = (x, z, h) => {
    const [X, Z] = map.free(x, z);
    man.reset(X, Z, h);
    cy = h;
    cp = -0.1;
    pull = 1;
  };
  // qism-shahar: ichki xona
  const ustalar = rp.businesses.filter((b) => servisKind(b) && b.access.ok);
  const enter = (b) => {
    const r = world.enter(b, man.group, {
      car: servisKind(b) && !game.rent && game.g.carNear(b) ? car : null,
      holat: () => game.state,
      say: (t, ms) => say(t, ms),
    });
    if (!r) return false;
    man.map = r;
    man.reset(...r.start, Math.PI, r.y);
    cy = Math.PI;
    cp = -0.12;
    pull = 0.6;
    say(b.name, 1500);
    return true;
  };
  // kino yoki teatr zalida o'tiribdi
  const zalda = () => act === 'walk' && !!world.room?.usta?.tomoshada;
  let rulda = false; // servisga mashinada kirgan: eshikdan chiqsa yana rulda bo'ladi
  const leave = (eshik) => {
    const b = world.room?.b;
    if (!b) return;
    const q = eshik && rulda;
    rulda = false;
    world.leave();
    dash.lights();
    man.map = map;
    stand(...b.interaction.p, b.entrance.h);
    man.y = man.vis = map.ground(man.x, man.z, 1.9); // eshik oldi supa bo'lsa, ustida tursin
    if (q) setAct('drive');
  };
  const teleport = async (x, z, h = 0, o = {}) => {
    leave();
    if (act === 'bus') setAct('walk');
    // joyga ko'chish: yaqin binolar tayyor bo'lguncha kutiladi
    const near = world.lm.prime(x, z);
    await Promise.race([near, new Promise((r) => setTimeout(r, 6000))]);
    if (act === 'drive') {
      v.y = 0;
      v.h = h;
      toRoad(x, z, 160, 3);
    } else if (act === 'walk') {
      stand(x, z, h);
      if (o.car !== false) {
        const y = yaw;
        v.y = 0;
        toRoad(x, z, 160, 3, 1);
        yaw = y;
      }
    } else {
      dr.reset(x - Math.sin(h) * 25, 22, z - Math.cos(h) * 25);
      cy = h;
      cp = -0.35;
    }
    world.prime(...focus());
    api2.emit('teleport', { x, z });
  };
  // servisda mashina xona ichidagi joyida turadi
  const carStep = () => {
    const u = world.room?.usta;
    if (!u?.car) return car.update(v);
    u.car = car;
    car.update(u.poza);
    car.beam.visible = false;
  };
  const focus = () => {
    const m = me();
    return [m.x, m.z, m.y];
  };

  // ---------- kamera ----------
  const cameraStep = (dt, t) => {
    if (mode === 'menu') {
      orbit += dt * 0.09;
      const m = act === 'drive' ? v : man,
        a = m.h + (act === 'drive' ? 2.55 : 0.35) + Math.sin(orbit) * 0.5,
        D = act === 'drive' ? 7.4 : 5.2;
      camera.position.set(m.x - Math.sin(a) * D, m.y + 1.9, m.z - Math.cos(a) * D);
      look.set(m.x, m.y + (act === 'drive' ? 0.95 : 2.1), m.z);
      camera.lookAt(look);
      camera.fov = 50;
      camera.updateProjectionMatrix();
      return;
    }
    if (act === 'bus') return life.ride.camera(dt, camera, off, cp, S.fov);
    if (zalda()) return world.room.usta.kamera(camera, cy, cp, look);
    if (act === 'walk') {
      const ex = man.x,
        ez = man.z,
        ey = man.vis + 1.62,
        sx = Math.sin(cy) * Math.cos(cp),
        sy = Math.sin(cp),
        sz = Math.cos(cy) * Math.cos(cp);
      if (first) {
        camera.position.set(ex + Math.sin(man.h) * 0.08, ey, ez + Math.cos(man.h) * 0.08);
        look.set(ex + sx * 9, ey + sy * 9, ez + sz * 9);
      } else {
        const rx = -Math.cos(cy) * 0.42,
          rz = Math.sin(cy) * 0.42,
          tx = ex + rx - sx * zoom,
          tz = ez + rz - sz * zoom,
          k = Math.min(
            (world.room || map).sight(ex, ez, tx - sx * 0.3, tz - sz * 0.3, ey),
            world.room ? 1 : life.sight(ex, ez, tx, tz),
          );
        pull += (clamp(k < 1 ? k * 0.88 : 1, 0.12, 1) - pull) * Math.min(1, dt * (k < pull ? 20 : 4));
        const e = zoom * pull;
        camera.position.set(
          ex + rx * pull - sx * e,
          Math.max(man.vis + 0.25, ey + 0.1 - sy * e),
          ez + rz * pull - sz * e,
        );
        look.set(ex + rx * pull + sx * 6, ey + 0.1 + sy * 6, ez + rz * pull + sz * 6);
      }
      camera.lookAt(look);
      camera.fov += (S.fov + clamp(man.fwd - 3, 0, 4) * 1.4 - camera.fov) * Math.min(1, dt * 5);
      camera.updateProjectionMatrix();
      return;
    }
    if (act === 'drone') {
      camera.position.set(dr.x, dr.y, dr.z);
      look.set(
        dr.x + Math.sin(cy) * Math.cos(cp) * 9,
        dr.y + Math.sin(cp) * 9,
        dr.z + Math.cos(cy) * Math.cos(cp) * 9,
      );
      camera.lookAt(look);
      camera.rotateZ(-dr.roll);
      camera.fov += (S.fov + 2 - camera.fov) * Math.min(1, dt * 5);
      camera.updateProjectionMatrix();
      return;
    }
    const f = new THREE.Vector3(Math.sin(v.h), 0, Math.cos(v.h)),
      sp = Math.abs(v.fwd),
      rev = v.rev && v.fwd < -1.5;
    yaw += wrap(v.h + (rev ? Math.PI : 0) - yaw) * Math.min(1, dt * (camI === 0 ? 3.6 : 9));
    offT -= dt;
    if (offT < 0) off *= Math.exp(-dt * 3);
    if (camI === 2) {
      camera.position.copy(car.group.localToWorld(new THREE.Vector3(0, ...car.spec.eye)));
      look.copy(
        car.group.localToWorld(
          new THREE.Vector3(Math.sin(off) * 14, car.spec.eye[0] - 0.21 - v.pitch * 3, Math.cos(off) * 14),
        ),
      );
    } else {
      const D = camI ? 12 : 3.4 + car.spec.rear + sp * 0.035,
        H = camI ? 6.5 : 1.4 + car.spec.H * 0.46 + sp * 0.006,
        sx = Math.sin(yaw + off),
        sz = Math.cos(yaw + off),
        tx = v.x - sx * D,
        tz = v.z - sz * D,
        k = map.sight(v.x, v.z, tx - sx * 0.6, tz - sz * 0.6, v.y + H);
      pull += (Math.max(0.3, k < 1 ? k * 0.92 : 1) - pull) * Math.min(1, dt * (k < pull ? 14 : 2.5));
      const e = pull;
      cam.set(
        v.x - sx * D * e,
        cam.y + (v.y + H + (1 - e) * 1.6 - cam.y) * Math.min(1, dt * 8),
        v.z - sz * D * e,
      );
      camera.position.copy(cam);
      look.set(v.x + f.x * Math.cos(off) * 1.6, v.y + 1.05, v.z + f.z * Math.cos(off) * 1.6);
    }
    if (shake > 0.01) {
      shake *= Math.exp(-dt * 7);
      camera.position.x += Math.sin(t * 71) * shake * 0.12;
      camera.position.y += Math.sin(t * 93) * shake * 0.09;
    }
    camera.lookAt(look);
    const fov = S.fov + (camI === 2 ? 6 : -2) + Math.min(14, sp * 0.3);
    camera.fov += (fov - camera.fov) * Math.min(1, dt * 4);
    camera.updateProjectionMatrix();
  };

  // ---------- boshqaruv ----------
  const keys = new Set(),
    input = new Input({ mode: () => mode, act: () => act }); // qism-interfeys
  let msgT;
  const say = (t, ms = 2200) => {
    const m = $('#msg');
    m.textContent = t;
    m.classList.add('on');
    clearTimeout(msgT);
    msgT = setTimeout(() => m.classList.remove('on'), ms);
  };
  const HINT = {
    park: 'Space darrov tushish|KeyC kamera|KeyP telefon|KeyM xarita',
    bus: 'KeyE keyingi bekatda tushish|Space tez yetib borish|KeyC kamera|KeyP telefon|KeyM xarita',
    walk: 'WASD yurish|ShiftLeft yugurish|KeyE harakat|KeyP telefon|KeyJ taksi|KeyT joylar|KeyM xarita',
    drive: 'WASD haydash|Space qo‘l tormozi|KeyC kamera|KeyJ taksi|KeyE tushish',
    drone: 'WASD uchish|Space tepaga|KeyQ pastga|ShiftLeft tez|KeyG erkin kamera|KeyE shu yerga tushish',
  };
  const wasd = () =>
    input.pad ? 'Chap stik' : ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map((k) => input.keyName(k)).join(' ');
  // yozuvlar tugma almashsa yoki geympad ulansa ham to'g'ri tursin
  const hints = () => {
    $('#hint').hidden = !S.hint;
    $('#hint').textContent = HINT[act === 'bus' ? life.ride.hint : act]
      .split('|')
      .map((q) => q.replace(/^\S+/, (k) => (k === 'WASD' ? wasd() : input.label(k))))
      .join('   ');
    $('#prompt kbd').textContent = input.label('KeyE');
    dash.labels();
    $('#keylist').replaceChildren(
      ...[
        [wasd(), 'yurish'],
        [input.pad ? 'O‘ng stik' : 'Sichqon', 'qarash'],
        ...['KeyE harakat', 'KeyP telefon', 'KeyJ taksi ishi', 'KeyB radio', 'KeyT joylar', 'KeyM xarita'],
        ...['KeyX mashina chaqirish', 'KeyG dron', 'KeyN kun / tun'],
        [input.pad ? 'Start' : 'Esc', 'menyu'],
      ].map((q) => {
        const [k, t] =
            typeof q === 'string'
              ? [input.label(q.split(' ')[0], /radio/.test(q) ? 'drive' : 'walk'), q.replace(/^\S+ /, '')]
              : q,
          r = document.createElement('div'),
          a = document.createElement('dt'),
          b = document.createElement('dd');
        a.textContent = k;
        b.textContent = t;
        r.append(a, b);
        return r;
      }),
    );
  };
  input.onSwitch = hints;
  const dash = createDash({ input, map, rp, snd, v, getCar: () => car, night: () => TIMES[time].night });
  const voice = new Voice(snd);
  const setAct = (a) => {
    if (a !== 'walk') leave();
    if (act === 'bus' && a !== 'bus') life.ride.quit();
    if (a === 'bus') {
      off = 0;
      cp = -0.06;
    }
    act = a;
    first = first && a === 'walk';
    $('#speed').hidden = a === 'walk';
    $('#speed span').textContent = a === 'drone' ? 'metr' : 'km/soat';
    $('#gear').hidden = a !== 'drive';
    $('#hud').dataset.act = a;
    if (a !== 'drive') dash.lamps.off();
    hints();
    snd.scene(mode === 'play', a);
    snd.horn(false);
    api2?.emit('mode', a);
  };
  const lock = (on) => {
    if (on)
      $('#gl')
        .requestPointerLock?.()
        ?.catch?.(() => {});
    else if (document.pointerLockElement) document.exitPointerLock();
  };
  const show = (m) => {
    mode = m;
    $('#menu').hidden = m !== 'menu';
    $('#hud').hidden = m !== 'play';
    $('#map').hidden = m !== 'map';
    $('#tele').hidden = m !== 'tele';
    keys.clear();
    snd.horn(false);
    snd.scene(m === 'play', act);
    if (m !== 'play') {
      voice.stop();
      lock(false);
      $('#panel').hidden = true;
    }
    if (m === 'map') big.open();
    if (m === 'tele') teleUi('');
    if (m === 'menu') ui();
    if (m === 'menu') $('#start').textContent = driven ? 'Davom etish' : 'Boshlash';
  };
  let tryT = 0;
  let driven = false,
    pending = false,
    target = null,
    back = 'walk';
  const go = async () => {
    snd.start();
    if (!driven || pending) {
      setAct(startAct);
      const s = SP[spawnI];
      $('#start').textContent = 'Yuklanmoqda';
      await teleport(...s.p, s.h);
    }
    const f = !driven;
    driven = true;
    pending = false;
    show('play');
    setAct(act);
    document.activeElement?.blur();
    lock(true);
    if (f) say(act === 'walk' ? 'Andijonga xush kelibsiz' : `${wasd()}: haydash`, 3500);
  };
  const panel = (b) => {
    const o = b.ownership,
      E = $('#panel');
    E.hidden = false;
    E.dataset.id = b.id;
    E.replaceChildren();
    const add = (t, x, c) => {
      const e = document.createElement(t);
      e.textContent = x;
      if (c) e.className = c;
      E.append(e);
      return e;
    };
    add('h2', b.name);
    add('p', b.joyi || (b.rasta ? 'Ko‘cha savdosi' : TYPE[b.type] || b.type), 'type');
    const dl = document.createElement('dl');
    for (const [k, x] of b.rasta || b.joy
      ? []
      : [
          ['Raqami', b.id],
          ['Egasi', o.owner || (o.forSale ? 'Sotuvda' : 'Davlat')],
          ...(o.forSale ? [['Narxi', (o.price / 1e6).toLocaleString('ru-RU') + ' mln so‘m']] : []),
          ['Parkovka', b.parking.length ? b.parking.length + ' joy' : 'yo‘q'],
          ['Model', REF[b.ref]],
        ]) {
      const r = document.createElement('div'),
        a = document.createElement('dt'),
        c = document.createElement('dd');
      a.textContent = k;
      c.textContent = x;
      r.append(a, c);
      dl.append(r);
    }
    E.append(dl);
    add('small', `${input.label('KeyE')} yopish`);
    api2.emit('interact', b);
  };
  const tushish = () => {
    const s = Math.sin(v.h),
      c = Math.cos(v.h);
    $('#panel').hidden = true;
    v.vx = v.vz = v.r = 0;
    v.in = { gas: 0, brake: 0, steer: 0, hand: 1 };
    const y = v.y;
    setAct('walk');
    stand(v.x + c * 1.5, v.z - s * 1.5, v.h);
    man.y = man.vis = y;
  };
  // kolonka yonida: oyna mashinadan tushmay ochiladi
  const kolonkada = (u) =>
    (u.joyi ||= {
      ...u.b,
      id: u.b.id + '-kolonka',
      bosh: u.b.id,
      joy: 'kolonka',
      joyi: shoxKind(u.b) === 'tok' ? 'Zaryad ustuni' : 'Kolonka',
    });
  const interact = () => {
    if (target?.quyish) return game.g.toxtat();
    if (!$('#panel').hidden) return ($('#panel').hidden = true);
    if (zalda()) return world.room.usta.otkaz();
    if (target?.qissa) return game.qissaUse();
    if (act === 'bus' || target?.bus) return life.ride.use();
    if (act === 'drone') {
      const x = dr.x,
        z = dr.z;
      setAct('walk');
      stand(x, z, cy);
      return say('Yerga tushdingiz', 1200);
    }
    if (act === 'drive') {
      if (Math.abs(v.fwd) > 2.5) return say('Avval to‘xtang', 1200);
      if (target?.ichkari) {
        const b = target.ichkari;
        v.vx = v.vz = v.r = 0;
        v.in = { gas: 0, brake: 0, steer: 0, hand: 1 };
        target = null;
        setAct('walk');
        rulda = enter(b);
        return;
      }
      if (target?.joy) {
        v.vx = v.vz = v.r = 0;
        return panel(target);
      }
      return tushish();
    }
    if (!target) return;
    if (target.car) {
      setAct('drive');
      yaw = cy;
      off = 0;
      pull = 1;
      return;
    }
    if (target.exit) return leave(true);
    if (!world.room && !target.joy && enter(target)) return;
    panel(target);
  };
  addEventListener('keydown', (e) => {
    if (mode === 'load' || e.ctrlKey || e.metaKey) return;
    const k = e.code;
    if ((mode === 'tele' || e.target.tagName === 'INPUT') && k !== 'Escape') return;
    if (k === 'Escape') {
      e.preventDefault();
      if (mode === 'play' && !$('#panel').hidden) return ($('#panel').hidden = true);
      show(mode === 'play' ? 'menu' : driven ? 'play' : 'menu');
      return;
    }
    if (k === 'KeyM' && !e.repeat && driven && mode !== 'menu') return show(mode === 'map' ? 'play' : 'map');
    if (mode !== 'play') return;
    if (/Arrow|Space/.test(k)) e.preventDefault();
    keys.add(k);
    if (e.repeat) return;
    if (k === 'KeyE') interact();
    if (zalda() && /^Key[GXV]$/.test(k)) return;
    if (k === 'KeyT') {
      e.preventDefault();
      return show('tele');
    }
    if (act === 'bus') {
      if (k === 'Space') life.ride.skip();
      if (k === 'KeyC') say(life.ride.nextView(), 1100);
      if (k === 'KeyG') return say('Dron bu yerda ishlamaydi', 1500);
    }
    if (k === 'F2') $('#fps').hidden = !$('#fps').hidden;
    if (act === 'drive' && dash.key(k)) return;
    if (k === 'KeyO' && act === 'drive') {
      S.speak = !S.speak;
      saveSettings();
      if (S.speak) voice.say('Diktor yoqildi', true);
      else voice.stop();
      say(S.speak ? 'Diktor yoqildi' : 'Diktor o‘chdi', 1100);
    }
    if (k === 'KeyG') {
      if (act !== 'drone') {
        back = act;
        if (act === 'drive') {
          v.in = { gas: 0, brake: 1, steer: 0, hand: 1 };
          v.vx = v.vz = 0;
        }
        dr.reset(camera.position.x, camera.position.y + 3, camera.position.z);
        if (act === 'drive') cy = yaw;
        cp = -0.2;
        dr.free = false;
        setAct('drone');
        say('Dron rejimi', 1400);
      } else if (!dr.free) {
        dr.free = true;
        say('Erkin kamera', 1400);
      } else {
        setAct(back);
        say(ACTS[back], 1200);
      }
    }
    if (k === 'KeyV' && act === 'walk') first = !first;
    if (k === 'KeyL') {
      world.showLabels = !world.showLabels;
      say(world.showLabels ? 'Nomlar yondi. To‘q sariq: taxminiy model' : 'Nomlar o‘chdi', 2200);
    }
    if (k === 'KeyC' && act === 'drive') {
      camI = (camI + 1) % 3;
      say(['Orqa kamera', 'Uzoq kamera', 'Kapot kamerasi'][camI], 1100);
    }
    if (k === 'KeyR' && act === 'drive') toRoad(v.x, v.z) ? say('Yo‘lga qaytdingiz', 1200) : 0;
    if (k === 'KeyX' && act === 'walk') {
      v.y = 0;
      toRoad(man.x, man.z, 160, 3, 1) && say('Mashina yaqin ko‘chada', 1600);
    }
    if (k === 'KeyN') {
      const T = Object.keys(TIMES);
      setTime(T[(T.indexOf(time) + 1) % 3]);
      say(TIMES[time].label, 1100);
      ui();
    }
    if (k === 'KeyB') say(act === 'drive' ? amb.radio() : 'Radio faqat mashinada ishlaydi', 1500);
    if (k === 'KeyH' && act === 'drive') snd.horn(true);
    if (k === 'KeyK') {
      snd.mute(!snd.muted);
      if (snd.muted) voice.stop();
      say(snd.muted ? 'Ovoz o‘chdi' : 'Ovoz yondi', 1100);
    }
    if (k === 'KeyF') $('#fps').hidden = !$('#fps').hidden;
  });
  addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (e.code === 'KeyH') snd.horn(false);
  });
  addEventListener('blur', () => {
    keys.clear();
    snd.horn(false);
  });
  const has = (...k) => (k.some((q) => keys.has(q)) ? 1 : 0);
  let drag = false;
  $('#gl').addEventListener('mousedown', () => {
    if (mode === 'play') {
      drag = true;
      lock(true);
    }
  });
  addEventListener('mouseup', () => {
    drag = false;
  });
  addEventListener('mousemove', (e) => {
    if (mode !== 'play' || !(document.pointerLockElement || drag)) return;
    turnCam(clamp(e.movementX, -160, 160), clamp(e.movementY, -160, 160));
  });
  const turnCam = (dx, dy) => {
    const s = 0.0023 * (S.sens / 100);
    if (S.invert) dy = -dy;
    if (act === 'drive') {
      off = clamp(off - dx * s, -2.8, 2.8);
      offT = 1.4;
    } else if (act === 'bus') {
      off = wrap(off - dx * s);
      cp = clamp(cp - dy * s, -1, 0.7);
    } else {
      cy -= dx * s;
      cp = clamp(cp - dy * s, -1.45, 1.3);
    }
  };
  addEventListener(
    'wheel',
    (e) => {
      if (mode === 'play' && act === 'walk') zoom = clamp(zoom * (e.deltaY > 0 ? 1.12 : 0.89), 1.6, 9);
    },
    { passive: true },
  );
  $('#start').onclick = go;
  $('#telex').onclick = () => show('play');
  const teleUi = (q) => {
    const L = $('#telelist'),
      n = q.trim().toLowerCase().replace(/[‘’`]/g, "'"),
      list = n
        ? rp.businesses
            .filter((b) => (b.name + ' ' + (TYPE[b.type] || '')).toLowerCase().includes(n))
            .slice(0, 40)
            .map((b) => {
              const [x, z] = b.interaction.p,
                h = b.entrance.h;
              return {
                n: b.name,
                t: TYPE[b.type],
                p: [x + Math.sin(h) * 3, z + Math.cos(h) * 3],
                h: h + Math.PI,
              };
            })
        : TP.map((t) => {
            const l = rp.landmarks.find((k) => k.id === t.id);
            return { ...t, t: l ? REF[l.ref] : '' };
          });
    L.replaceChildren(
      ...list.map((t) => {
        const b = document.createElement('button'),
          s = document.createElement('b'),
          m = document.createElement('small');
        s.textContent = t.n;
        m.textContent = t.t;
        b.append(s, m);
        b.onclick = async () => {
          b.disabled = true;
          await teleport(...t.p, t.h);
          show('play');
          lock(true);
        };
        return b;
      }),
    );
    if (!list.length) L.textContent = 'Bunday joy topilmadi. Boshqa nom yozib ko‘ring.';
  };
  $('#q').oninput = (e) => teleUi(e.target.value);
  let hitT = 0;
  v.onHit = (p) => {
    if (p > 1.2 && performance.now() - hitT > 160) {
      hitT = performance.now();
      snd.hit(p);
      game.hit(p);
      shake = Math.min(1.6, p * 0.13);
    }
  };

  // ---------- menyu ----------
  const opt = (box, items, cur, fn, attr = 'aria-pressed') => {
    box.replaceChildren(
      ...items.map(([k, html, css, label]) => {
        const b = document.createElement('button');
        b.innerHTML = html;
        if (css) b.style.background = css;
        if (label) b.ariaLabel = b.title = label;
        b.setAttribute(attr, k === cur);
        if (attr === 'aria-checked') b.setAttribute('role', 'radio');
        b.onclick = () => {
          fn(k);
          ui();
        };
        return b;
      }),
    );
  };
  const SUB = {
    vokzal: 'Asosiy boshlanish joyi',
    'bobur-haykali': 'Favvorali maydon',
    'yangi-bozor': "Bobur shoh ko'chasi",
    giotto: "Turizm ko'chasi",
    'bolalar-bogi': 'Charxpalak va attraksionlar',
  };
  const ui = () => {
    const f = document.activeElement?.parentElement,
      i = f?.id ? [...f.children].indexOf(document.activeElement) : -1;
    opt(
      $('#spawns'),
      SP.map((s, n) => [
        n,
        `<b>${s.n}</b><small>${SUB[s.id] || ''}</small><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21V4M5 11l7-7 7 7"/></svg>`,
      ]),
      spawnI,
      (n) => {
        spawnI = n;
        store.set('spawn2', n);
        pending = true;
        act = startAct;
        teleport(...SP[n].p, SP[n].h);
        $('#start').textContent = 'Boshlash';
      },
      'aria-checked',
    );
    opt($('#acts'), Object.entries(ACTS), startAct, (k) => {
      startAct = k;
      store.set('act', k);
      pending = true;
      act = k;
      teleport(...SP[spawnI].p, SP[spawnI].h);
      $('#start').textContent = 'Boshlash';
    });
    opt(
      $('#cars'),
      Object.keys(CARS).map((k) => [k, CARS[k].n]),
      carBusy || carId,
      (id) => !game.carBusy() && setCar(id),
    );
    $('#carnote').textContent = game.carBusy() ? 'Buyurtmani tugatgach almashtirasiz' : '';
    opt(
      $('#colors'),
      COLORS.map(([n, c], q) => [q, '', '#' + c.toString(16).padStart(6, '0'), n]),
      colorI,
      (n) => {
        colorI = n;
        store.set('color', n);
        car.paint.color.set(COLORS[n][1]);
      },
    );
    // qism-shahar
    opt(
      $('#havo'),
      Object.entries(WEATHER).map(([k, w]) => [k, w.label]),
      store.get('havo', 'auto'),
      (k) => {
        store.set('havo', k);
        world.setWeather(k, true);
      },
    );
    opt(
      $('#times'),
      Object.entries(TIMES).map(([k, t]) => [k, t.label]),
      time,
      setTime,
    );
    opt(
      $('#gfx'),
      Object.entries(GFX).map(([k, t]) => [k, t.label]),
      gfx,
      setGfx,
    );
    if (i >= 0) f.children[i]?.focus();
  };

  // ---------- asosiy sikl ----------
  let last = performance.now(),
    hudT = 0,
    fpsN = 0,
    fpsS = 0,
    slow = 0,
    tryF = 0,
    lockQ = false,
    shown = '',
    T = 0;
  const frame = (dt) => {
    T += dt;
    input.poll(dt, turnCam);
    const play = mode === 'play',
      P = input.axis,
      I = {
        f: has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown') || P.f,
        s: has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft') || P.s,
        run: has('ShiftLeft', 'ShiftRight') && (act !== 'walk' || game.canRun()),
        jump: has('Space'),
        up: has('Space') - has('KeyQ', 'KeyZ') || P.up,
      };
    if (play && act === 'drive') {
      v.in.gas = has('KeyW', 'ArrowUp') || P.gas;
      v.in.brake = has('KeyS', 'ArrowDown') || P.brake;
      v.in.steer = -I.s;
      v.in.hand = has('Space');
      if (game.g.quyish?.band) v.in = { gas: 0, brake: 0, steer: 0, hand: 1 }; // shlang ulangan
      game.control(v);
      v.wet = world.wet;
      v.step(dt);
      snd.update(v);
      if (v.atEdge) {
        v.atEdge--;
        say('Xarita hozircha shu yerda tugaydi', 1500);
      }
    }
    if (play) {
      dash.step(dt, act);
      diktor.step(dt, act);
    }
    if (play && act === 'walk' && !zalda()) man.step(dt, I, cy);
    if (play && act === 'drone') dr.step(dt, I, cy, cp);
    if (mode !== 'map') life.step(dt, T, me()); // qism-harakat
    if (play) game.step(dt, T);
    amb.step(dt, play, act);
    if (play) tut.step(dt);
    if (mode === 'map') return;
    if (mode === 'shot') {
      man.pose(T, true);
      carStep();
      car.inside(false);
      world.update(camera.position.x, camera.position.z, camera, T);
      life.draw(camera.position); // qism-harakat
      story.draw(dt, T, camera.position, act);
      shox.draw(dt, T, camera.position, game.g.quyish);
      return renderer.render(scene, camera);
    }
    carStep();
    car.inside(mode === 'play' && act === 'drive' && camI === 2);
    car.group.updateMatrixWorld();
    man.pose(
      T,
      act === 'drive' || act === 'bus' || zalda() ? false : !(act === 'walk' && first && mode !== 'menu'),
    );
    cameraStep(dt, T);
    const m = mode === 'menu' && act === 'drone' ? man : me();
    world.update(m.x, m.z, camera, T);
    life.draw(camera.position); // qism-harakat
    story.draw(dt, T, camera.position, act);
    shox.draw(dt, T, camera.position, game.g.quyish);
    renderer.render(scene, camera);
    hudT += dt;
    if (play && hudT > 0.06) {
      hudT = 0;
      const m = me(),
        s =
          act === 'drone'
            ? Math.round(dr.y)
            : Math.round(Math.abs(act === 'bus' ? life.ride.speed : v.fwd) * 3.6);
      $('#speed b').textContent = s;
      if (act === 'drive') dash.draw();
      $('#gear').textContent = v.rev ? 'R' : s < 1 ? 'N' : v.gear;
      mm.mini($('#mini'), act === 'walk' ? { x: man.x, z: man.z, h: cy, fwd: 0 } : m);
      const q = map.nearestRoad(m.x, m.z, 30, 4, m.y > 7 ? null : m.y),
        n = q && q.d < (act === 'drive' ? 3 : 16) ? d.names[q.q.r.n] : '';
      v.surface = !q || q.d > 2.2 ? 0.72 : 1;
      if (n !== shown && (n || !q || q.d > 3)) $('#street').textContent = shown = n;
      target = null;
      let tip = '';
      if (zalda()) {
        target = { tomosha: true };
        tip = 'Oxiriga o‘tkazish';
      } else if (world.room) {
        if (world.room.atDoor(man.x, man.z)) {
          target = { exit: true };
          tip = 'Tashqariga chiqish';
        } else if ((target = world.room.spot(man.x, man.z))) tip = target.joyi;
        else if (Math.hypot(world.room.x - man.x, world.room.z - man.z) < 2.6) {
          target = world.room.b;
          tip = target.name;
        }
      } else if (act === 'drive') {
        // servis yoki moyka oldida to'xtasa, mashinadan tushmay kiradi
        const b =
          Math.abs(v.fwd) < 2.5 &&
          !game.rent &&
          !game.carBusy() &&
          ustalar.find(
            (b) =>
              Math.hypot(b.access.x - v.x, b.access.z - v.z) < 6 ||
              Math.hypot(b.interaction.p[0] - v.x, b.interaction.p[1] - v.z) < 6,
          );
        if (b) {
          target = { ichkari: b };
          tip = `${b.name}: ichkariga kirish`;
        }
        // kolonka yoki zaryad ustuni yonida
        const u = !b && Math.abs(v.fwd) < 2.5 && game.g.kolonka(),
          st = game.state;
        if (u && (shoxKind(u.b) === 'tok' ? st.plug : !st.electric)) {
          target = kolonkada(u);
          tip = target.joyi + (shoxKind(u.b) === 'tok' ? ': zaryadlash' : ': yoqilg‘i quyish');
        }
      } else if (act === 'walk' && (tip = game.qissa.tip(man))) target = { qissa: true };
      else if (act === 'walk' && !game.qissa.qol) {
        if (Math.hypot(v.x - man.x, v.z - man.z) < 3.1 && Math.abs(v.y - man.y) < 2) {
          target = { car: true };
          tip = 'Mashinaga o‘tirish';
        } else {
          let b = api2.nearest(man.x, man.z, 3.4),
            bd = b ? Math.hypot(b.interaction.p[0] - man.x, b.interaction.p[1] - man.z) : 1.9;
          for (const q of shops) {
            const e = Math.hypot(q.interaction.p[0] - man.x, q.interaction.p[1] - man.z);
            if (e < bd) {
              bd = e;
              b = q;
            }
          }
          if (b && man.y < 2) {
            target = b;
            tip = b.name;
          }
        }
        const u = shox.yaqin(man.x, man.z, 1.9);
        if (
          u &&
          !target?.qissa &&
          Math.hypot(v.x - man.x, v.z - man.z) > Math.hypot(u.x - man.x, u.z - man.z)
        ) {
          target = kolonkada(u);
          tip = target.joyi;
        }
      }
      const Q = game.g.quyish;
      if (
        Q?.band &&
        !world.room &&
        (act === 'drive' || (act === 'walk' && Math.hypot(v.x - man.x, v.z - man.z) < 7))
      ) {
        target = { quyish: true };
        tip = `${Q.yozuv}, ${Q.summa.toLocaleString('ru-RU')} so‘m. To‘xtatish`;
      }
      tip ||= '';
      if ((act === 'walk' && !tip && !world.room && !game.qissa.qol) || act === 'bus') {
        tip = life.ride.tip();
        if (tip) target = { bus: true };
      }
      const P = $('#prompt');
      P.hidden = !tip || !!game.qissa.gap;
      $('#hud').classList.toggle('zal', zalda());
      if (tip && P.dataset.t !== tip) {
        P.dataset.t = tip;
        P.lastElementChild.textContent = tip;
      }
      if (!$('#panel').hidden && (!target || target.id !== $('#panel').dataset.id)) $('#panel').hidden = true;
    }
  };
  const loop = (now) => {
    requestAnimationFrame(loop);
    const raw = (now - last) / 1000;
    last = now;
    frame(Math.min(raw, 0.05));
    if (raw < 0.5) {
      fpsN++;
      fpsS += raw;
    }
    if (fpsS > 1) {
      const f = fpsN / fpsS;
      $('#fps').textContent =
        `${f.toFixed(0)} FPS  ${renderer.info.render.calls} chizish  ${(renderer.info.render.triangles / 1000).toFixed(0)}k uchburchak  ${renderer.getPixelRatio().toFixed(2)}x`;
      api.fps = f;
      fpsN = fpsS = 0;
      // sekin kompyuterda aniqlikni o'zi tushiradi; foydasi bo'lmasa qaytarib qo'yadi
      if (mode === 'play' && !document.hidden && !lockQ) {
        if (tryF && f < tryF * 1.06) {
          scale = Math.min(1, scale + 0.1);
          lockQ = true;
          resize();
        } else {
          tryF = 0;
          slow = f < 45 ? slow + 1 : 0;
          if (slow >= 3 && scale > 0.7) {
            tryF = f;
            scale = Math.max(0.7, scale - 0.1);
            slow = 0;
            resize();
          }
        }
      }
    }
  };
  const api2 = (window.AndijonCity = cityApi({
    d,
    rp,
    manifest: A.manifest,
    map,
    world,
    teleport,
    state: () => ({ mode: act, x: me().x, y: me().y, z: me().z, heading: act === 'walk' ? man.h : me().h }),
  }));
  const game = createGame({
    api: api2,
    rp,
    map,
    world,
    scene,
    parts: A.man,
    mm,
    man,
    v,
    say,
    panel,
    setTime,
    setAct,
    setCar,
    rent,
    onQissa: (e) => story.on(e),
    teleport,
    tush: () => tushish(),
    key: (k) => input.label(k),
    isMuted: () => true, // qism-interfeys: o'yin tovushlarini endi ambient.js chaladi (balandligi sozlanadi)
    getAct: () => act,
    getMode: () => mode,
    look: (h, p) => {
      cy = h;
      if (p !== undefined) cp = p;
    },
  });
  // faqat localhost'dagi sinov uchun: /?pul=100000000 naqd pulni shunchaga qo'yadi
  const pul = import.meta.env.DEV && new URLSearchParams(location.search).get('pul');
  if (pul && Number(pul) >= 0) {
    game.state.cash = Math.min(1e12, Math.floor(Number(pul)));
    history.replaceState(null, '', location.pathname); // yangilanganda qayta qo'yilmasin
    say('Naqd pul: ' + game.state.cash.toLocaleString('ru-RU') + ' so‘m', 3000);
  }
  const story = new QissaView({
    scene,
    map,
    world,
    man,
    v,
    parts: A.man,
    folk: A.folk,
    qissa: game.qissa,
    key: (k) => input.label(k),
  });
  const shox = new ShoxobchaView({ scene, world, map, rp, v, parts: { erkak: A.man, ...A.folk } });
  const diktor = createDiktor({ game, map, mm, v, voice, limits: dash.limits });
  const big = new BigMap({
    d,
    rp,
    mm,
    nav: game.nav,
    me,
    walk: () => act !== 'drive',
    busy: () => !!game.jobs.cur,
    go(o) {
      show('play');
      game.g.waypoint(o.b || { id: '', name: o.n, interaction: { p: o.p } });
      lock(true);
    },
    clear: () => game.g.waypoint(null),
    jump: ([x, z]) => teleport(x, z, me().h || 0, { car: act !== 'walk' }).then(() => show('play')),
    close: () => show('play'),
  });
  // qism-harakat
  await progress('Ko‘chalarga mashinalar chiqmoqda', 0.92);
  const life = createLife({
    scene,
    map,
    world,
    rp,
    parts: A.man,
    folk: A.folk,
    game,
    v,
    man,
    say,
    getAct: () => act,
    getMode: () => mode,
    getGfx: () => gfx,
    getCar: () => car,
    snd,
    d,
    setAct,
    stand,
    teleport,
    key: (k) => input.label(k),
  });
  // ---------- qism-interfeys ----------
  const amb = new Ambient(snd, { map, rp, world, man, dr, v, game, api: api2, traffic: life.traffic }),
    tut = new Tutorial({
      game,
      input,
      wasd,
      man,
      v,
      act: () => act,
      first: firstRun,
      tone: (...f) => snd.tone(...f),
    }),
    sets = new SettingsUi({
      input,
      voiceNote: () => voice.note(),
      save: () => game.save(),
      restart: () => tut.restart(),
      ui: () => ui(),
      change(k) {
        if (/all|engine|city|radio/.test(k)) snd.volume();
        if (/nav|diktor|speak/.test(k)) {
          clearTimeout(tryT);
          tryT = setTimeout(() => voice.say('Ikki yuz metrdan keyin o‘ngga buriling', true), 350);
        }
        if (k === 'speak' && !S.speak) voice.stop();
        if (k === 'all') snd.tone(660);
        if (/keys|hint/.test(k)) hints();
      },
    });
  $('#setopen').onclick = () => sets.open();
  const api = (window.__game = {
    snd,
    amb,
    dash,
    big,
    diktor,
    tut,
    sets,
    input,
    game,
    story,
    life, // qism-harakat
    shot(p, l, fov = 50) {
      show('shot');
      camera.position.set(...p);
      camera.fov = fov;
      camera.updateProjectionMatrix();
      camera.lookAt(...l);
    },
    v,
    man,
    dr,
    map,
    world,
    get car() {
      return car;
    },
    setCar,
    scene,
    camera,
    renderer,
    d,
    rp,
    frame,
    toRoad,
    teleport,
    stand,
    show,
    go,
    setAct,
    setTime,
    setGfx,
    interact,
    set cam(i) {
      camI = i;
    },
    set look(q) {
      [cy, cp] = q;
    },
    keys,
    get mode() {
      return mode;
    },
    get act() {
      return act;
    },
    get target() {
      return target;
    },
  });
  setTime(time);
  setGfx(gfx);
  act = startAct === 'drone' ? 'walk' : startAct;
  await progress('Vokzal atrofi qurilmoqda', 0.94);
  await teleport(...SP[spawnI].p, SP[spawnI].h);
  pending = true;
  hints();
  ui();
  show('menu');
  requestAnimationFrame(loop);
  setTimeout(() => $('#load').classList.add('off'), 250);
}
boot().catch((e) => {
  console.error(e);
  fail('Xatolik: ' + e.message);
});
