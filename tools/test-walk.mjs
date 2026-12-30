// Piyoda sinovi: yer usti o'tish yo'lining zinasidan chiqib, narigi tomonga o'tish; bizneslarga yurib borish
import { readFileSync } from 'node:fs';
import { CityMap } from '../src/map.js';
const J = (f) => JSON.parse(readFileSync(new URL('../public/' + f, import.meta.url))),
  d = J('andijon.json'),
  rp = J('rp.json'),
  man = J('models/b/manifest.json'),
  map = new CityMap(d, rp, man);
let bad = 0;
const ok = (n, c, i = '') => {
  console.log(c ? 'OK  ' : 'XATO', n, i);
  if (!c) bad++;
};
const push = (p) => {
  let b = 0;
  map.walls.each(p.x, p.z, 0.32, (w) => {
    if (p.y > w.y1 - 0.3 || p.y + 1.75 < w.y0) return;
    const dx = w.bx - w.ax,
      dz = w.bz - w.az,
      L = dx * dx + dz * dz || 1,
      t = Math.max(0, Math.min(1, ((p.x - w.ax) * dx + (p.z - w.az) * dz) / L));
    if (Math.hypot(p.x - w.ax - dx * t, p.z - w.az - dz * t) < 0.31) b = 1;
  });
  map.posts.each(p.x, p.z, 3, (q) => {
    if (p.y < (q.y1 ?? 5) - 0.2 && Math.hypot(p.x - q.x, p.z - q.z) < 0.31 + q.r) b = 2;
  });
  return b;
};
const L = rp.landmarks.find((l) => l.id === 'yer-usti-otish'),
  D = man[L.id].deck;
let y = 0,
  top = 0,
  stuck = 0;
const S = D.map((q) => [L.x + q[0], L.z + q[1], L.x + q[2], L.z + q[3], q[4], q[5]]);
for (const q of S.filter((q) => Math.min(q[4], q[5]) < 0.5)) {
  let [ax, az, bx, bz, h0, h1] = q;
  if (h0 > h1) [ax, az, bx, bz] = [bx, bz, ax, az];
  y = 0;
  let block = 0;
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.1);
  for (let i = 0; i <= n; i++) {
    const p = { x: ax + ((bx - ax) * i) / n, z: az + ((bz - az) * i) / n };
    y = map.ground(p.x, p.z, y);
    p.y = y;
    const b = push(p);
    if (b) block = b;
  }
  top = Math.max(top, y);
  if (block) stuck++;
  ok(
    'zinaga chiqish',
    y > Math.max(h0, h1) - 0.3 && !block,
    `balandlik ${y.toFixed(1)}${block ? ", to'siq " + block : ''}`,
  );
}
const ids = new Set(rp.businesses.map((b) => b.id));
ok('ID takrorlanmaydi', ids.size === rp.businesses.length, ids.size);
ok(
  'har biznesda barcha nuqtalar bor',
  rp.businesses.every(
    (b) =>
      b.entrance?.p &&
      b.interaction?.p &&
      Array.isArray(b.parking) &&
      b.delivery?.p &&
      b.npc?.p &&
      b.ownership &&
      b.type,
  ),
);
const inB = rp.businesses.filter((b) => map.inside(...b.interaction.p));
ok('harakat nuqtasi bino ichida emas', inB.length === 0, inB.map((b) => b.id).join(' '));
const tl = rp.teleports.filter((t) => {
  const [x, z] = map.free(...t.p);
  return Math.hypot(x - t.p[0], z - t.p[1]) > 6 || map.inside(x, z);
});
ok("teleport nuqtalari bo'sh joyda", !tl.length, tl.map((t) => t.id).join(' '));
ok(
  'mashina boradigan bizneslar',
  rp.businesses.filter((b) => b.access.ok).length / rp.businesses.length > 0.98,
  `${rp.businesses.filter((b) => b.access.ok).length}/${rp.businesses.length}`,
);
process.exit(bad ? 1 : 0);
