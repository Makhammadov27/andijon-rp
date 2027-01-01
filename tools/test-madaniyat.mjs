// Kino, teatr, muzey, kutubxona va vokzallar: turlari, xonalari, tomoshasi, xizmatlari va madaniyat.glb (brauzersiz)
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { Room, roomKind } from '../src/interior.js';
import { pushOut } from '../src/rp.js';
import { actions, facts } from '../src/game/actions.js';
import { DAY } from '../src/game/config.js';
import { GameState } from '../src/game/state.js';
import { IDORA_JIHOZ } from '../src/idora.js';
import { JIHOZ } from '../src/tibbiyot.js';
import { MANZARA } from '../src/manzara.js';
import { KINDS } from '../src/odamlar.js';
import * as M from '../src/madaniyat.js';
import { davomi } from '../src/madaniyat-view.js';
let bad = 0;
const ok = (n, c, i = '') => {
  console.log(c ? 'OK  ' : 'XATO', n, i);
  if (!c) bad++;
};
const { businesses } = JSON.parse(readFileSync(new URL('../public/rp.json', import.meta.url))),
  byId = new Map(businesses.map((b) => [b.id, b])),
  all = businesses.filter((b) => M.madaniyatKind(b)),
  id = (k) => byId.get(k);
// ---------- turi ----------
const KUT = {
  kino: ['madaniyat-2', 'madaniyat-3'],
  teatr: ['madaniyat-1', 'qogirchoq-teatri', 'drama-teatri'],
  kutubxona: ['kutubxona', 'bobur-kutubxonasi'],
  muzey: ['muzey-1', 'muzey-2', 'olka-muzeyi', 'jome-madrasasi'],
  vokzal: ['vokzal', 'avtovokzal', 'avtovokzal-1', 'avtovokzal-2'],
};
ok(
  'turi nomidan topiladi',
  Object.entries(KUT).every(([k, L]) => L.every((q) => M.madaniyatKind(id(q)) === k)) &&
    all.length === 15 &&
    all.every((b) => roomKind(b) === M.madaniyatKind(b)),
  all.length,
);
const teatr = Object.values(M.SAHNA).flat(),
  manzara = [
    ...M.FILM.flatMap((q) => q.kadr.map((k) => k[0])),
    ...teatr.map((q) => q.fon),
    ...KUT.muzey.flatMap((q) =>
      M.eksponatlar(id(q))
        .slice(3)
        .map((e) => e.m),
    ),
  ];
ok(
  'hamma manzara chizilgan',
  manzara.every((n) => MANZARA[n]),
);
ok(
  'tomoshalar: gapiradigan odam sahnada bor, davomi 20-45 soniya',
  teatr.every((q) => q.gap.every(([i]) => q.kim[i]) && q.kim.every(([t]) => !t || KINDS[t])) &&
    [...M.FILM.map((q) => davomi('kino', q)), ...teatr.map((q) => davomi('teatr', q))].every(
      (t) => t > 20 && t < 45,
    ),
);
ok(
  'har kuni boshqa tomosha',
  M.bugun(id('madaniyat-2'), 1)[0] !== M.bugun(id('madaniyat-2'), 2)[0] &&
    M.bugun(id('drama-teatri'), 1)[0] !== M.bugun(id('drama-teatri'), 2)[0] &&
    M.bugun(id('qogirchoq-teatri'), 3)[0] === M.SAHNA.qogirchoq[0] &&
    M.bugun(id('madaniyat-1'), 3)[0] === M.SAHNA.bola[0],
);
ok(
  'qatnov jadvali vaqtga qarab suriladi',
  ['vokzal', 'avtovokzal'].every((k) => {
    const L = M.JADVAL[M.temirmi(id(k)) ? 'temir' : 'avto'];
    return (
      L.every((q, i) => !i || q[0] > L[i - 1][0]) &&
      M.qatnov(id(k), 600)[0][0] > 600 &&
      M.qatnov(id(k), 1439)[0] === L[0] &&
      M.qatnov(id(k), 1200).length === 5
    );
  }),
);

// ---------- modellar ----------
const geo = {},
  oqi = (f) => {
    const url = new URL(`../public/models/${f}.glb`, import.meta.url);
    if (!existsSync(url)) return null;
    const d = readFileSync(url),
      j = JSON.parse(d.subarray(20, 20 + d.readUInt32LE(12)).toString());
    return j.nodes.map((q) => {
      const p = j.meshes[q.mesh].primitives[0],
        a = j.accessors[p.attributes.POSITION],
        e = [0, 1, 2].map((i) => a.max[i] - a.min[i]),
        g = new THREE.BoxGeometry(...e).translate(...[0, 1, 2].map((i) => (a.max[i] + a.min[i]) / 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(72).fill(1), 3));
      g.userData.n = q.name;
      geo[q.name] = g;
      return {
        n: q.name,
        e,
        y: a.min[1],
        tri: (p.indices === undefined ? a.count : j.accessors[p.indices].count) / 3,
        toza: !q.translation && !q.rotation && !q.scale && p.attributes.COLOR_0 !== undefined,
      };
    });
  };
oqi('xona');
oqi('shifoxona');
oqi('idora');
const G = oqi('madaniyat');
if (G) {
  const yomon = Object.entries(M.MAD_JIHOZ).filter(([n, J]) => {
    const q = G.find((m) => m.n === n);
    return (
      !q ||
      q.e.some((v, i) => Math.abs(v - J[i]) > J[i] * 0.04 + 0.005) ||
      q.tri > J[3] ||
      Math.abs(q.y) > 0.02 ||
      !q.toza
    );
  });
  ok('madaniyat.glb: nomi, o‘lchami va og‘irligi joyida', !yomon.length, yomon.map((q) => q[0]).join(' '));
} else {
  console.log('OK   madaniyat.glb hali yo‘q, oddiy shakllar ishlatiladi');
  for (const [n, [w, h, d]] of Object.entries(M.MAD_JIHOZ)) {
    const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(72).fill(1), 3));
    g.userData.n = n;
    geo[n] = g;
  }
}

// ---------- xonalar ----------
const ctx = new Proxy(
  {},
  {
    get: (o, k) =>
      /Gradient/.test(String(k))
        ? () => ({ addColorStop() {} })
        : k === 'measureText'
          ? () => ({ width: 100 })
          : (o[k] ?? (() => {})),
    set: () => true,
  },
);
globalThis.document = { createElement: () => ({ getContext: () => ctx, width: 0, height: 0 }) };
const part = () => {
    const g = new THREE.BoxGeometry(0.2, 0.4, 0.2);
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(72).fill(1), 3));
    return g;
  },
  folk = {
    yigit: Object.fromEntries(
      ['tana', 'bosh', 'yelka', 'bilak', 'son', 'boldir', 'uzoq'].map((n) => [n, part()]),
    ),
  },
  used = new Set(),
  och = (b, model, o = {}) => {
    const sc = new THREE.Scene();
    return [
      sc,
      new Room(sc, { b, man: [part(), part()], lods: {}, night: 0, xona: model ? geo : {}, folk, ...o }),
    ];
  };
for (const b of all)
  for (const model of [1, 0]) {
    const [sc, r] = och(b, model),
      S = r.S,
      t = b.name + (model ? '' : ' (modelsiz)'),
      free = (x, z) => !pushOut(r, { x: r.x + x, z: r.z + z, y: r.y }, 0.32, 1.75),
      Q = [[0, r.start[1] - r.z]],
      was = new Set(),
      joy = new Set();
    let desk = false,
      door = false;
    while (Q.length) {
      const [x, z] = Q.pop(),
        s = r.spot(r.x + x, r.z + z);
      desk ||= Math.hypot(x, z) < 1 && !s;
      door ||= r.atDoor(r.x + x, r.z + z);
      if (s) joy.add(s.joy);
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
      `${t}: kassa, eshik va hamma joyga yo‘l bor`,
      free(0, r.start[1] - r.z) && desk && door && joy.size === r.spots.length,
      [desk, door, `${joy.size}/${r.spots.length}`].join(' '),
    );
    ok(
      `${t}: joylar bir-biriga aralashmaydi`,
      r.spots.every((p, i) =>
        r.spots.every((q, j) => i === j || Math.hypot(p.x - q.x, p.z - q.z) > Math.max(p.r, q.r)),
      ),
    );
    if (model) {
      const m4 = new THREE.Matrix4(),
        quti = [],
        out = new Set(),
        ust = [],
        e = 0.03;
      r.group.traverse((m) => {
        const n = m.geometry?.userData.n;
        if (n) used.add(n);
        if (!m.isInstancedMesh) return;
        m.geometry.computeBoundingBox();
        for (let i = 0; i < m.count; i++) {
          m.getMatrixAt(i, m4);
          const q = m.geometry.boundingBox.clone().applyMatrix4(m4);
          if (
            q.min.x < -S.w - e ||
            q.max.x > S.w + e ||
            q.min.z < -S.b - e ||
            q.max.z > S.f + e ||
            q.max.y > S.h
          )
            out.add(n);
          if (!(n || '').endsWith('_nur')) quti.push([n || '?', q.expandByScalar(-0.03)]);
        }
      });
      ok(`${t}: jihozlar devor ichida`, !out.size, [...out].join(' '));
      // stul stol tagiga kiradi, tovar javonda, buyum vitrinada turadi
      quti.forEach(([n, a], i) =>
        quti.slice(i + 1).forEach(([m, c]) => {
          if (a.intersectsBox(c) && !/^stul|javon_|mol_|kassa|peshtaxta|eksponat/.test(n + ' ' + m))
            ust.push(n + '+' + m);
        }),
      );
      ok(`${t}: jihozlar bir-birining ichiga kirmaydi`, !ust.length, [...new Set(ust)].join(' '));
    }
    r.close();
    ok(`${t}: yopilganda sahnadan ketadi`, !sc.children.length);
  }
const idle = Object.keys(M.MAD_JIHOZ).filter((n) => !used.has(n));
ok('hamma jihoz ishlatiladi', !idle.length, idle.join(' '));
ok(
  'jihoz nomlari boshqa fayllarnikidan farq qiladi',
  Object.keys(M.MAD_JIHOZ).every((n) => !JIHOZ[n] && !IDORA_JIHOZ[n]),
);

// ---------- tomosha ----------
for (const k of ['madaniyat-2', 'drama-teatri', 'qogirchoq-teatri']) {
  const b = id(k),
    gap = [],
    nur = [],
    [, r] = och(b, 1, {
      say: (t) => gap.push(t),
      nur: (v) => nur.push(v),
      parts: { erkak: folk.yigit, ...folk },
    }),
    U = r.usta,
    q = M.bugun(b, 0)[0],
    soni = r.group.children.length,
    L = [];
  let tugadi = 0,
    t = 0,
    eng = 0,
    nan = false;
  U.step(t);
  ok(`${b.name}: boshlanadi`, U.boshla(q, () => tugadi++) && U.tomoshada && !U.boshla(q, () => {}));
  const cam = new THREE.PerspectiveCamera(60, 16 / 9),
    look = new THREE.Vector3();
  while (U.tomoshada && t < 90) {
    U.step((t += 0.04));
    eng = Math.max(eng, U.ochiq);
    L.push(U.ochiq);
    U.kamera(cam, Math.PI, 0, look);
    nan ||= ![...cam.position, ...look, cam.fov, U.xira].every(Number.isFinite);
  }
  ok(
    `${b.name}: o‘zi tugaydi`,
    tugadi === 1 && Math.abs(t - davomi(U.kind, q)) < 1 && !nan,
    `${t.toFixed(0)} s`,
  );
  if (U.kind === 'teatr')
    ok(
      `${b.name}: parda ochilib yopiladi, hamma gap aytiladi`,
      eng > 0.99 && L[0] < 0.1 && U.ochiq === 0 && gap.length === q.gap.length + 1,
      gap.length,
    );
  for (let i = 0; i < 60; i++) U.step((t += 0.04));
  ok(
    `${b.name}: zal qorayib, yana yorishadi, aktyorlar ketadi`,
    Math.min(...nur) < 0.5 && nur.at(-1) > 0.97 && r.group.children.length === soni,
    `${Math.min(...nur).toFixed(2)} ${nur.at(-1).toFixed(2)}`,
  );
  U.boshla(q, () => tugadi++);
  U.otkaz();
  U.step((t += 0.04));
  ok(`${b.name}: o‘tkazib yuborsa ham tugaydi`, tugadi === 2 && !U.tomoshada);
  U.boshla(q, () => tugadi++);
  r.close();
  ok(`${b.name}: o‘rtasida chiqib ketsa ham hisobga olinadi`, tugadi === 3);
}

// ---------- xizmatlar ----------
const yangi = (b, o = {}) => {
  const s = new GameState({ cash: 2e7 }, byId);
  Object.assign(s, o);
  const g = {
      state: s,
      gap: [],
      say: (t) => g.gap.push(t),
      jobs: { blocked: () => '', taxiBlocked: () => '', cur: null, station: (q) => ({ src: q }) },
      begin: (c) => (g.job = c),
      carNear: () => true,
      syncTime() {},
      yotqiz: (t, fn) => fn(),
      tomosha: (q, fn) => ((g.korgan = q), fn()),
      vokzallar: (q) => all.filter((e) => M.madaniyatKind(e) === 'vokzal' && e.id !== q.id),
      bor: (t, q) => (g.borgan = q),
    },
    joy = (k) => ({ ...b, id: b.id + '/' + k, bosh: b.id, joy: k }),
    top = (q, r) => actions(q, g).find((e) => r.test(e.n)),
    bos = (q, r) => {
      const a = top(q, r);
      if (!a || a.no) return false;
      a.run();
      return true;
    };
  return { s, g, joy, bos, top };
};
for (const [k, r, narx] of [
  ['madaniyat-2', /^Film/, M.NARX.kino],
  ['drama-teatri', /^Spektakl/, M.NARX.teatr],
]) {
  const b = id(k),
    { s, g, joy, bos } = yangi(b),
    Z = joy('zal'),
    m = s.money,
    x = s.xp;
  ok(
    `${b.name}: chiptasiz kiritilmaydi, chipta bilan kuniga bir marta`,
    !bos(Z, /tomosha/) &&
      bos(b, r) &&
      m - s.money === narx &&
      !bos(b, r) &&
      bos(Z, /tomosha/) &&
      s.xp > x &&
      g.korgan &&
      m - s.money === narx &&
      !bos(Z, /tomosha/) &&
      !bos(b, r) &&
      ((s.play += DAY), bos(b, r)),
  );
}
{
  const b = id('olka-muzeyi'),
    { s, joy, bos } = yangi(b),
    L = M.eksponatlar(b),
    x = s.xp;
  ok(
    'muzey: chiptasiz o‘rganib bo‘lmaydi',
    !bos(joy(L[0].k), /rganish/) && bos(b, /^Muzey/) && !bos(b, /^Muzey/),
  );
  ok(
    'muzey: beshta eksponat, har biri kuniga bir marta',
    L.length === 5 &&
      L.every((q) => bos(joy(q.k), /rganish/) && !bos(joy(q.k), /rganish/)) &&
      s.xp - x === 95,
    s.xp - x,
  );
  const [sc, r] = och(b, 1);
  ok(
    'muzey: eksponat izohi oynada chiqadi',
    r.spots.every((q) => facts(q.b, s)[0][1].length > 60),
  );
  r.close();
  void sc;
}
{
  const b = id('kutubxona'),
    { s, joy, bos } = yangi(b),
    O = joy('oqish');
  ok(
    'kutubxona: a’zo bo‘lib kitob o‘qiladi',
    !bos(O, /Boburnoma/) && bos(b, /a’zo/) && !bos(b, /a’zo/) && bos(O, /Boburnoma/) && !bos(O, /Boburnoma/),
  );
  s.play += DAY;
  s.energy = 90;
  ok('kutubxona: a’zolik saqlanadi, ertaga yana o‘qiladi', !bos(b, /a’zo/) && bos(O, /Boburnoma/));
  s.energy = 10;
  ok('kutubxona: charchagan odam o‘qimaydi', !bos(O, /Savdo/));
}
{
  const b = id('vokzal'),
    { s, g, bos, top, joy } = yangi(b, { clock: 600, energy: 100 }),
    d = s.day,
    m = s.money;
  ok(
    'vokzal: Toshkentga borib ertasiga qaytadi, kuniga bitta safar',
    bos(b, /Toshkent/) &&
      s.day === d + 1 &&
      s.clock === 540 &&
      m - s.money === 180_000 &&
      !bos(b, /Samarqand/),
  );
  s.play += DAY;
  s.energy = 100;
  s.clock = 300;
  const e = s.day;
  ok('vokzal: tongda ketsa ham ertasiga qaytadi', bos(b, /Samarqand/) && s.day === e + 1);
  ok('vokzal: marshrutka boshqa vokzalga olib boradi', bos(b, /Marshrutka/) && g.borgan.id !== b.id);
  ok('vokzal: yo‘lovchi olish joyida qoldi', bos(b, /Yo‘lovchi/) && g.job.src === b);
  s.food = 40;
  ok('vokzal: bufet', bos(joy('bufet'), /Somsa/) && s.food > 40 && !top(joy('bufet'), /Yo‘lovchi/));
  ok('vokzal: yaqin qatnovlar oynada', facts(b, s).filter((q) => /^\d\d:\d\d$/.test(q[0])).length === 3);
  g.jobs.cur = {};
  s.play += DAY;
  s.energy = 100;
  ok('vokzal: buyurtma paytida safar yo‘q', !bos(b, /Toshkent/) && !bos(b, /Marshrutka/));
  const A = id('avtovokzal'),
    a = yangi(A, { clock: 600 });
  ok('avtovokzal: Farg‘onaga kechgacha', a.bos(A, /Farg‘ona/) && a.s.clock === 960);
}
ok(
  'amallar to‘qqiztadan oshmaydi',
  all.every((b) => actions(b, yangi(b).g).length <= 9),
);
console.log(bad ? `${bad} ta xato` : 'Hammasi joyida');
process.exit(bad ? 1 : 0);
