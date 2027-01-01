// Tibbiyot: xonalar joylashuvi, davolanish tartibi va shifoxona.glb modellari (brauzersiz)
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { Room, roomKind } from '../src/interior.js';
import { pushOut } from '../src/rp.js';
import { actions, facts } from '../src/game/actions.js';
import { GameState } from '../src/game/state.js';
import { JIHOZ, NARX, TISH, tibKind, xulosa } from '../src/tibbiyot.js';
let bad = 0;
const ok = (n, c, i = '') => {
  console.log(c ? 'OK  ' : 'XATO', n, i);
  if (!c) bad++;
};
const { businesses } = JSON.parse(readFileSync(new URL('../public/rp.json', import.meta.url))),
  all = businesses.filter((b) => b.type === 'shifoxona'),
  by = (r) => all.find((b) => r.test(b.name));
// ---------- turi ----------
ok(
  'muassasa turi nomidan topiladi',
  tibKind(by(/^5-poliklinika/)) === 'klinika' &&
    tibKind(by(/^DentAs/)) === 'tish' &&
    tibKind(by(/^Shahar stomat/)) === 'tish' &&
    tibKind(by(/^1-tug/)) === 'tugruq' &&
    tibKind(by(/Perenotal/)) === 'tugruq' &&
    !tibKind(by(/SES/)) &&
    !tibKind(by(/ekspertiza/)) &&
    !tibKind({ type: 'bank', name: 'x' }),
  ['klinika', 'tish', 'tugruq', null]
    .map((k) => `${k}: ${all.filter((b) => tibKind(b) === k).length}`)
    .join(', '),
);
// ---------- modellar ----------
const f = readFileSync(new URL('../public/models/shifoxona.glb', import.meta.url)),
  j = JSON.parse(f.subarray(20, 20 + f.readUInt32LE(12)).toString()),
  geo = {};
for (const q of j.nodes) {
  const p = j.meshes[q.mesh].primitives[0],
    a = j.accessors[p.attributes.POSITION],
    g = new THREE.BoxGeometry(...[0, 1, 2].map((i) => a.max[i] - a.min[i])).translate(
      ...[0, 1, 2].map((i) => (a.max[i] + a.min[i]) / 2),
    );
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(72).fill(1), 3));
  g.userData = { n: q.name, tri: (p.indices === undefined ? a.count : j.accessors[p.indices].count) / 3, a };
  g.userData.toza = !q.translation && !q.rotation && !q.scale && p.attributes.COLOR_0 !== undefined;
  geo[q.name] = g;
}
const yomon = Object.entries(JIHOZ).filter(([n, [w, h, d, tri, nur]]) => {
  const L = [geo[n], nur && geo[n + '_nur']].filter(Boolean);
  if (L.length < (nur ? 2 : 1)) return true;
  const e = [0, 1, 2].map(
    (i) => Math.max(...L.map((q) => q.userData.a.max[i])) - Math.min(...L.map((q) => q.userData.a.min[i])),
  );
  return (
    [w, h, d].some((v, i) => Math.abs(e[i] - v) > v * 0.04 + 0.005) ||
    Math.abs(geo[n].userData.a.min[1]) > 0.02 ||
    L.some((q) => !q.userData.toza) ||
    L.reduce((s, q) => s + q.userData.tri, 0) > tri
  );
});
ok('shifoxona.glb: nomi, o‘lchami va og‘irligi joyida', !yomon.length, yomon.map((q) => q[0]).join(' '));
// ---------- xonalar ----------
const ctx = new Proxy(
  {},
  { get: (o, k) => (k === 'measureText' ? () => ({ width: 100 }) : (o[k] ?? (() => {}))), set: () => true },
);
globalThis.document = { createElement: () => ({ getContext: () => ctx, width: 0, height: 0 }) };
const part = () => {
    const g = new THREE.BoxGeometry(0.2, 0.4, 0.2);
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(72).fill(1), 3));
    return g;
  },
  folk = Object.fromEntries(
    ['ayol', 'yigit'].map((k) => [
      k,
      Object.fromEntries(
        ['tana', 'etak', 'bosh', 'yelka', 'bilak', 'son', 'boldir', 'uzoq'].map((n) => [n, part()]),
      ),
    ]),
  ),
  used = new Set();
for (const [nom, b] of [
  ['klinika', by(/^5-poliklinika/)],
  ['tish', by(/^DentAs/)],
  ['tugruq', by(/^1-tug/)],
])
  for (const model of [1, 0]) {
    const sc = new THREE.Scene(),
      r = new Room(sc, { b, man: [part(), part()], lods: {}, night: 0, xona: model ? geo : {}, folk }),
      S = r.S,
      t = nom + (model ? '' : ' (modelsiz)'),
      free = (x, z) => !pushOut(r, { x: r.x + x, z: r.z + z, y: r.y }, 0.32, 1.75),
      Q = [[0, S.f - 2.9]],
      was = new Set();
    let desk = false,
      door = false,
      doc = false;
    while (Q.length) {
      const [x, z] = Q.pop();
      desk ||= Math.hypot(x, z) < 1 && !r.spot(r.x + x, r.z + z);
      door ||= r.atDoor(r.x + x, r.z + z);
      doc ||= r.spot(r.x + x, r.z + z)?.joy === 'shifokor';
      for (const [i, k] of [
        [0.2, 0],
        [-0.2, 0],
        [0, 0.2],
        [0, -0.2],
      ]) {
        const n = [x + i, z + k],
          key = n.map((v) => v.toFixed(1)).join();
        if (was.has(key) || Math.abs(n[0]) > S.w || n[1] > S.f || n[1] < -S.b || !free(...n)) continue;
        was.add(key);
        Q.push(n);
      }
    }
    ok(
      `${t}: qabulxona, shifokor va eshikka yo‘l bor`,
      roomKind(b) === nom && free(0, S.f - 2.9) && desk && door && doc,
    );
    if (r.yotoq) {
      const [x, z] = [r.yotoq[0] - r.x, r.yotoq[1] - r.z];
      ok(
        `${t}: muolajadan keyin turadigan joy bo‘sh va undan chiqsa bo‘ladi`,
        free(x, z) && [...was].some((k) => Math.hypot(k.split(',')[0] - x, k.split(',')[1] - z) < 0.3),
      );
    }
    const M = new THREE.Matrix4(),
      B = new THREE.Box3(),
      quti = [],
      out = new Set();
    r.group.traverse((m) => {
      if (!m.isInstancedMesh) return;
      const n = m.geometry.userData.n || '?';
      used.add(n);
      m.geometry.computeBoundingBox();
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, M);
        const q = B.copy(m.geometry.boundingBox).applyMatrix4(M).clone(),
          e = 0.03;
        if (
          q.min.x < -S.w - e ||
          q.max.x > S.w + e ||
          q.min.z < -S.b - e ||
          q.max.z > S.f + e ||
          q.max.y > S.h
        )
          out.add(n);
        if (!n.endsWith('_nur')) quti.push([n, q.expandByScalar(-0.02)]);
      }
    });
    if (!model) {
      r.close();
      continue;
    }
    ok(`${t}: jihozlar devor ichida`, !out.size, [...out].join(' '));
    const ust = [];
    quti.forEach(([n, a], i) =>
      quti.slice(i + 1).forEach(([m, c]) => {
        // stul stol tagiga kiradi
        if (a.intersectsBox(c) && !/kursi/.test(n + m)) ust.push(n + '+' + m);
      }),
    );
    ok(`${t}: jihozlar bir-birining ichiga kirmaydi`, !ust.length, ust.join(' '));
    r.close();
    ok(`${t}: yopilganda sahnadan ketadi`, !sc.children.length);
  }
const idle = Object.keys(JIHOZ).filter((n) => !used.has(n));
ok('hamma jihoz ishlatiladi', !idle.length, idle.join(' '));
// ---------- davolanish ----------
const yangi = (b, hp) => {
  const state = new GameState();
  Object.assign(state, { hp, cash: 1e6, card: 0 });
  const g = {
      state,
      jobs: { blocked: () => '' },
      say() {},
      syncTime() {},
      yotqiz: (t, fn) => fn(),
      navbat: null,
    },
    doc = { ...b, id: b.id + '/shifokor', bosh: b.id, joy: 'shifokor' },
    bos = (q, r) => {
      const a = actions(q, g).find((e) => r.test(e.n));
      if (a && !a.no) a.run();
      return a && !a.no;
    };
  return { state, g, doc, bos };
};
{
  const b = by(/^5-poliklinika/);
  ok(
    'xulosa holatga qarab',
    !xulosa(100)[1] && ['dori', 'tomchi', 'yotish'].every((k, i) => xulosa([85, 55, 15][i])[1] === k),
  );
  for (const [hp, k, min] of [
    [85, 'dori', 20],
    [55, 'tomchi', 120],
    [15, 'yotish', 480],
  ]) {
    const { state: s, doc, bos } = yangi(b, hp),
      c = s.clock;
    const oldin = bos(doc, /olish|davolanish/);
    bos(b, /navbat/);
    const keyin = bos(doc, /olish|davolanish/);
    ok(
      `${hp}%: navbatsiz bo‘lmaydi, keyin sog‘ayadi`,
      !oldin &&
        keyin &&
        s.hp === 100 &&
        s.money === 1e6 - NARX.navbat - NARX[k] &&
        Math.abs(((s.clock - c + 1440) % 1440) - min) < 1,
    );
    ok('har safar yangi navbat', !bos(doc, /olish|davolanish|retsept/i));
  }
  const q = yangi(b, 100);
  ok('sog‘lom odam navbatga yozilmaydi', !q.bos(b, /navbat/));
  ok('shifokor oynasida xulosa ko‘rinadi', facts(q.doc, q.state).length === 2);
  const p = yangi(b, 50);
  p.state.cash = 1000;
  ok('puli yetmasa yozilmaydi', !p.bos(b, /navbat/));
  const boshqa = yangi(b, 50);
  boshqa.bos(by(/^4-poliklinika/), /navbat/);
  ok('boshqa shifoxona navbati bu yerda o‘tmaydi', !boshqa.bos(boshqa.doc, /olish/));
}
{
  const { state: s, doc, bos } = yangi(by(/^DentAs/), 60);
  bos(by(/^DentAs/), /navbat/);
  ok('tish davolanadi', bos(doc, /davolash/) && s.hp === 90 && s.money === 1e6 - NARX.navbat - TISH.davo);
  bos(by(/^DentAs/), /navbat/);
  ok('oqartirilgan tish choychaqani oshiradi', bos(doc, /oqartirish/) && s.tipK > 1);
  for (const [r, hp] of [
    [/SES/, 60],
    [/ekspertiza/, 65],
  ]) {
    const q = yangi(by(r), 50);
    ok(
      by(r).name + ': navbat yo‘q, kichik xizmat bor',
      !q.bos(by(r), /navbat/) && q.bos(by(r), /sog‘liq/) && q.state.hp === hp,
    );
  }
}
console.log(bad ? `${bad} ta xato` : 'Hammasi joyida');
process.exit(bad ? 1 : 0);
