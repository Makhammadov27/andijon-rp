// Shahar hayoti: mashinalar oqimi, piyodalar, patrul. main.js shu fayl orqali ulanadi.
import { Streets, Traffic } from './traffic.js';
import { TrafficView } from './traffic-view.js';
import { Walks, People } from './people.js';
import { PeopleView } from './people-view.js';
import { LAW } from './game/config.js';

const SOFT = ['past', 'orta', 'yuqori'];
export function createLife({ scene, map, world, rp, parts, game, v, man, say, getAct, getMode, getGfx }) {
  const max = { past: 24, orta: 32, yuqori: 40 },
    streets = new Streets(map, rp, world.signals),
    traffic = new Traffic(streets, { max: 32 }),
    view = new TrafficView(scene, world, 44),
    people = new People(new Walks(map, streets.Z), { max: 38 }),
    folk = { past: 24, orta: 36, yuqori: 46 },
    env = { x: 0, z: 0, sees: (x, z, r) => world.view.sees(x, z, r), v, man: null, drive: false, block: [] };
  let warn = 0,
    T = 0;
  traffic.onMan = () => {
    if (T - warn < 4) return;
    warn = T;
    say('Ehtiyot bo‘ling, mashina!', 1600);
  };
  // bizneslar oldida turganlarni ham shu fayl jonlantiradi
  const st = world.people,
    pview = new PeopleView(
      scene,
      parts,
      st.m[0][0].map((m) => m.geometry),
      260,
    );
  people.statics(st.data, st.cells);
  st.update = () => {};
  env.cars = traffic.cars;
  people.onHit = (p, sp) => {
    v.vx *= 0.8;
    v.vz *= 0.8;
    v.onHit(Math.min(3, sp * 0.3));
    game.fine('Piyodani urib yubordingiz', LAW.person);
  };
  return {
    people,
    traffic,
    streets,
    env,
    // m: o'yinchi (piyoda, mashina yoki dron)
    step(dt, t, m) {
      T = t;
      if (world.room || getMode() === 'map' || dt <= 0) return;
      const act = getAct(),
        g = getGfx();
      traffic.max = max[SOFT.includes(g) ? g : 'orta'];
      env.x = m.x;
      env.z = m.z;
      env.drive = act === 'drive' && getMode() === 'play';
      env.man = act === 'walk' && getMode() === 'play' ? man : null;
      env.wet = world.wet || 0;
      people.max = folk[g] || folk.orta;
      traffic.step(dt, t, env);
      people.step(dt, t, env);
    },
    draw(cam) {
      if (world.room) return;
      view.update(traffic.cars, cam);
      pview.update(people.all, cam, world.view, T);
    },
  };
}
