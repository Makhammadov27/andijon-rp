// Shahar hayoti: mashinalar oqimi, piyodalar, patrul. main.js shu fayl orqali ulanadi.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Streets, Traffic } from './traffic.js';
import { TrafficView } from './traffic-view.js';
import { Walks, People } from './people.js';
import { PeopleView } from './people-view.js';
import { createBus } from './avtobus-view.js';
import { createRail } from './poyezd-view.js';
import { createPark } from './attraksion-view.js';
import { createAnimals } from './jonivor-view.js';
import { Police, PoliceView, Siren } from './police.js';
import { CAR, LAW, som } from './game/config.js';
import { fault, grade } from './avariya.js';
import { CrashFx } from './avariya-view.js';

const SOFT = ['past', 'orta', 'yuqori'];
export function createLife({
  scene,
  map,
  world,
  rp,
  parts,
  folk: extra,
  game,
  v,
  man,
  say,
  getAct,
  getMode,
  getGfx,
  getCar,
  snd,
  ...rest
}) {
  const max = { past: 24, orta: 32, yuqori: 40 },
    streets = new Streets(map, rp, world.signals),
    traffic = new Traffic(streets, { max: 32 }),
    view = new TrafficView(scene, world, 60),
    fx = new CrashFx(scene),
    people = new People(new Walks(map, streets.Z), { max: 38, kinds: ['erkak', ...Object.keys(extra)] }),
    folk = { past: 24, orta: 36, yuqori: 46 },
    env = { x: 0, z: 0, sees: (x, z, r) => world.view.sees(x, z, r), v, man: null, drive: false, block: [] };
  let warn = 0,
    T = 0;
  traffic.onMan = (sp, c) => {
    if (T - warn < (c?.loose ? 1.2 : 4)) return;
    warn = T;
    // avariyadan sirg'alib kelgan mashina piyodani ham urib ketadi
    if (c?.loose && sp > 4) {
      game.state.hp = Math.max(0, game.state.hp - (sp - 3) * 4);
      snd.hit(sp * 0.6);
      return say('Mashina urib yubordi', 2000);
    }
    say('Ehtiyot bo‘ling, mashina!', 1600);
  };
  // bizneslar oldida turganlarni ham shu fayl jonlantiradi
  const st = world.people,
    pview = new PeopleView(
      scene,
      { erkak: { ...parts, uzoq: mergeGeometries(st.m[0][0].map((m) => m.geometry)) }, ...extra },
      200,
    );
  people.statics(st.data, st.cells);
  st.update = () => {};
  // eski turg'un modellar endi chizilmaydi
  for (const m of st.m.flat(2)) m.count = m.userData.n = m.userData.sh = 0;
  env.cars = traffic.cars;
  people.onHit = (p, sp, c) => {
    if (c) return; // uni boshqa mashina urdi
    v.vx *= 0.8;
    v.vz *= 0.8;
    v.onHit(Math.min(3, sp * 0.3));
    game.fine('Piyodani urib yubordingiz', LAW.person);
  };
  // ---------- avariya ----------
  const { crash } = traffic;
  let wreckT = 0;
  v.wake = (i) => crash.unpark(i);
  crash.hide = (i, on) => {
    world.parked.off[on ? 'add' : 'delete'](i);
    world.parked.last = [1e9, 1e9];
  };
  crash.on = (e) => {
    const d = Math.hypot(e.x - env.x, e.z - env.z),
      k = Math.max(e.dv, e.dc);
    if (d < 120) fx.burst(e.x, e.y, e.z, Math.min(14, k), e.c.paint);
    if (!e.v) {
      // ko'chadagi boshqa avariya: ovozi masofaga qarab
      if (d < 90) snd.hit(k * (1 - d / 90) * 0.7);
      return;
    }
    getCar().hit(e.me, e.x, e.z, e.dv);
    const g = grade(e.dv);
    if (!g || T < wreckT) return;
    wreckT = T + 5;
    if (fault(e, game.law.wrong) === 'men')
      game.fine(
        ['', 'Mashinaga tegib ketdingiz', 'Avariya qildingiz', 'Og‘ir avariya qildingiz'][g],
        LAW.crash[g],
      );
    else {
      // aybdor zararni to'laydi: faqat shu zarbaning ta'miri
      const n = Math.max(20_000, Math.round(((e.dv - 1.5) * CAR.repair) / 1e4) * 1e4);
      game.state.earn(n);
      say(
        `Sizga urilishdi, ayb unda
Zararni to‘ladi: ${som(n)}`,
        3400,
      );
    }
  };
  // tutun: og'ir shikastlangan mashinalar va o'yinchining eskirgan mashinasi
  const smoke = (dt) => {
    const c = getCar(),
      { cond } = game.state;
    c.wear(cond);
    if (cond < 25 && Math.hypot(v.x - env.x, v.z - env.z) < 90) fx.hood(dt, 'v', v, 1 - cond / 25);
    for (const q of traffic.cars)
      if (q.loose && q.dmg > 7 && Math.hypot(q.x - env.x, q.z - env.z) < 90)
        fx.hood(dt, q.id, q, Math.min(1, q.dmg / 14));
    fx.step(dt);
  };
  const bus = createBus({
    scene,
    world,
    rp,
    map,
    traffic,
    game,
    man,
    parts,
    folk: extra,
    say,
    getAct,
    getMode,
    tone: (...f) => snd.tone(...f),
    ...rest,
  });
  const park = createPark({
    scene,
    world,
    map,
    rp,
    game,
    man,
    parts,
    folk: extra,
    say,
    snd,
    getAct,
    getMode,
    tone: (...f) => snd.tone(...f),
    ...rest,
  });
  // 'bus' holati: o'yinchi avtobusda, charxpalakda yoki karuselda. main.js qaysi biri ekanini bilmaydi
  const on = () => (park.riding ? park : bus);
  const ride = {
    tip: () => (park.riding || bus.riding ? on().tip() : bus.tip() || park.tip()),
    use: () => (park.riding || (!bus.riding && !bus.tip()) ? park : bus).use(),
    skip: () => on().skip(),
    nextView: () => on().nextView(),
    camera: (...a) => on().camera(...a),
    quit: () => (bus.riding ? bus : park).quit(),
    get speed() {
      return on().speed;
    },
    get hint() {
      return park.riding ? 'park' : 'bus';
    },
  };
  const train = createRail({ scene, world, map, streets, rp, game, v, man, say, snd, getAct, getMode });
  const animals = createAnimals({ scene, world, map, rp, man, v, traffic, people, getAct, getMode });
  // ---------- patrul ----------
  const siren = new Siren(snd),
    pol = new PoliceView(scene),
    bar = document.createElement('div');
  bar.id = 'patrul';
  bar.hidden = true;
  bar.innerHTML = '<i></i><b></b>';
  document.querySelector('#hud').append(bar);
  pol.setGlow(world.glowMat.map);
  const police = new Police(traffic, game.nav, {
    start: () => say('Patrul: to‘xtang!\nJarimangiz 1 mln so‘mdan oshdi', 3600),
    lost: () => say('Patrul sizni yo‘qotdi', 2600),
    caught: () => say(`Patrul to‘xtatdi\nUndirildi: ${som(game.seize())}`, 4200),
  });
  const you = { x: 0, z: 0, y: 0, speed: 0, walk: false, hidden: false };
  let barT = 0;
  const guard = (dt, m) => {
    const act = getAct();
    Object.assign(you, {
      x: m.x,
      z: m.z,
      y: m.y,
      speed: act === 'drive' ? Math.hypot(v.vx, v.vz) : man.fwd,
      walk: act === 'walk',
      hidden: !!world.room || act === 'drone',
    });
    police.step(dt, you, game.state.fines, env);
    // tezlikni patrul ko'rib qolsa
    if (act === 'drive' && !police.chase)
      game.offence(
        game.law.speeding(v, () => police.cars.some((c) => !c.loose && c.y < 2 && police.sees(c, you, 65))),
      );
    const C = police.chase;
    let d = 1e9;
    if (C) for (const c of police.cars) if (c.siren) d = Math.min(d, Math.hypot(c.x - m.x, c.z - m.z));
    siren.update(!!C && !world.room, d, T);
    if ((barT -= dt) > 0) return;
    barT = 0.2;
    bar.hidden = !C;
    if (C)
      bar.lastChild.textContent =
        C.hold > 0.2
          ? 'To‘xtab turing'
          : C.lost > 1
            ? `Ko‘rinmayapsiz: ${Math.ceil(60 - C.lost)} s`
            : `Patrul ${Math.round(d)} m, to‘xtang`;
  };
  return {
    bus,
    park,
    ride,
    train,
    animals,
    // piyoda kamerasi avtobus yoki vagon ichiga kirib qolmasin
    sight: (...a) => Math.min(bus.sight(...a), train.rail.sight(...a)),
    police,
    people,
    traffic,
    streets,
    env,
    // m: o'yinchi (piyoda, mashina yoki dron)
    step(dt, t, m) {
      T = t;
      if (getMode() !== 'play') siren.update(false, 0, t);
      if (getMode() === 'map' || dt <= 0) return;
      if (world.room) {
        train.quiet();
        return guard(dt, m);
      }
      const act = getAct(),
        g = getGfx();
      traffic.max = max[SOFT.includes(g) ? g : 'orta'];
      env.x = m.x;
      env.z = m.z;
      env.drive = act === 'drive' && getMode() === 'play';
      env.man = act === 'walk' && getMode() === 'play' ? man : null;
      env.wet = world.wet || 0;
      people.max = folk[g] || folk.orta;
      env.rail = train.on ? train.rail : null;
      train.step(dt, t, m, people.all, traffic.cars);
      traffic.step(dt, t, env);
      bus.step(dt, env);
      park.step(dt, m);
      people.step(dt, t, env);
      animals.step(dt, m);
      smoke(dt);
      if (getMode() === 'play') guard(dt, m);
    },
    draw(cam) {
      if (world.room) return;
      view.update(traffic.cars, cam, T);
      fx.draw(cam, world.t?.night || 0);
      pol.update(traffic.cars, cam, T);
      train.draw(cam);
      park.draw(cam);
      animals.draw(cam, T);
      pview.update(people.all, cam, world.view, T);
    },
  };
}
