// Shahar hayoti: mashinalar oqimi, piyodalar, patrul. main.js shu fayl orqali ulanadi.
import { Streets, Traffic } from './traffic.js';
import { TrafficView } from './traffic-view.js';

const SOFT = ['past', 'orta', 'yuqori'];
export function createLife({ scene, map, world, rp, v, man, say, getAct, getMode, getGfx }) {
  const max = { past: 24, orta: 32, yuqori: 40 },
    streets = new Streets(map, rp, world.signals),
    traffic = new Traffic(streets, { max: 32 }),
    view = new TrafficView(scene, world, 44),
    env = { x: 0, z: 0, sees: (x, z, r) => world.view.sees(x, z, r), v, man: null, drive: false, block: [] };
  let warn = 0,
    T = 0;
  traffic.onMan = () => {
    if (T - warn < 4) return;
    warn = T;
    say('Ehtiyot bo‘ling, mashina!', 1600);
  };
  return {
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
      traffic.step(dt, t, env);
    },
    draw(cam) {
      if (!world.room) view.update(traffic.cars, cam);
    },
  };
}
