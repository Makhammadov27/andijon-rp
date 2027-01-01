// Davlat idoralari: turlari, xizmatlari, xonalar joylashuvi va idora.glb modellari (brauzersiz)
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { Room, roomKind } from '../src/interior.js';
import { pushOut } from '../src/rp.js';
import { actions, facts } from '../src/game/actions.js';
import { DAY } from '../src/game/config.js';
import { GameState } from '../src/game/state.js';
import { IDORA, IDORA_JIHOZ, idoraKind, soha } from '../src/idora.js';
import { JIHOZ } from '../src/tibbiyot.js';
let bad = 0;
const ok = (n, c, i = '') => {
  console.log(c ? 'OK  ' : 'XATO', n, i);
  if (!c) bad++;
};
const { businesses } = JSON.parse(readFileSync(new URL('../public/rp.json', import.meta.url))),
  byId = new Map(businesses.map((b) => [b.id, b])),
  all = businesses.filter((b) => b.type === 'idora'),
  by = (r) => all.find((b) => r.test(b.name)),
  nechta = (k) => all.filter((b) => idoraKind(b) === k).length;
// ---------- turi ----------
ok(
  'idora turi nomidan topiladi',
  idoraKind(by(/^Shahar DAN/)) === 'iib' &&
    idoraKind(by(/^Profilaktika/)) === 'iib' &&
    idoraKind(by(/^Harbiy sud/)) === 'sud' &&
    idoraKind(by(/iqtisodiy sudi/)) === 'sud' &&
    idoraKind(by(/Qishloq va suv/)) === 'idora' &&
    idoraKind(by(/Suvoqova/)) === 'idora' &&
    idoraKind(by(/prokuratura/)) === 'idora' &&
    !idoraKind({ type: 'bank', name: 'Sud' }) &&
    all.every((b) => roomKind(b) === idoraKind(b)),
  ['iib', 'sud', 'idora'].map((k) => `${k}: ${nechta(k)}`).join(', '),
);
const sohalar = ['hokimlik', 'soliq', 'adliya', 'aloqa', 'yordam', 'sugurta', 'ijro', 'oddiy'];
ok(
  'har sohada idora bor',
  sohalar.every((q) => all.some((b) => soha(b) === q)),
  sohalar.map((q) => `${q} ${all.filter((b) => soha(b) === q).length}`).join(', '),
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
oqi('shifoxona');
const M = oqi('idora');
if (M) {
  const yomon = Object.entries(IDORA_JIHOZ).filter(([n, J]) => {
    const q = M.find((m) => m.n === n);
    return (
      !q ||
      q.e.some((v, i) => Math.abs(v - J[i]) > J[i] * 0.04 + 0.005) ||
      q.tri > J[3] ||
      Math.abs(q.y) > 0.02 ||
      !q.toza
    );
  });
  ok('idora.glb: nomi, o‘lchami va og‘irligi joyida', !yomon.length, yomon.map((q) => q[0]).join(' '));
} else {
  console.log('OK   idora.glb hali yo‘q, oddiy shakllar ishlatiladi');
  // joylashuv tekshiruvi uchun o'lchamdagi qutilar
  for (const [n, [w, h, d]] of Object.entries(IDORA_JIHOZ)) {
    const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(72).fill(1), 3));
    g.userData.n = n;
    geo[n] = g;
  }
}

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
  folk = {
    yigit: Object.fromEntries(
      ['tana', 'bosh', 'yelka', 'bilak', 'son', 'boldir', 'uzoq'].map((n) => [n, part()]),
    ),
  },
  used = new Set();
for (const [b, joy] of [
  [by(/^Shahar DAN/), 'inspektor'],
  [by(/^Harbiy sud/), 'sudya'],
  [by(/shahar hokimligi/), 'hokim'],
  [by(/^Uzonline/), null],
])
  for (const model of [1, 0]) {
    const sc = new THREE.Scene(),
      r = new Room(sc, { b, man: [part(), part()], lods: {}, night: 0, xona: model ? geo : {}, folk }),
      S = r.S,
      t = b.name + (model ? '' : ' (modelsiz)'),
      free = (x, z) => !pushOut(r, { x: r.x + x, z: r.z + z, y: r.y }, 0.32, 1.75),
      Q = [[0, r.start[1] - r.z]],
      was = new Set(),
      hibs = (x, z) => x > 3.6 && z < -1.2 && r.kind === 'iib';
    let desk = false,
      door = false,
      spot = !joy,
      ichkari = false;
    while (Q.length) {
      const [x, z] = Q.pop();
      desk ||= Math.hypot(x, z) < 1 && !r.spot(r.x + x, r.z + z);
      door ||= r.atDoor(r.x + x, r.z + z);
      spot ||= r.spot(r.x + x, r.z + z)?.joy === joy;
      ichkari ||= hibs(x, z);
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
      `${t}: oyna, xodim va eshikka yo‘l bor`,
      free(0, r.start[1] - r.z) && desk && door && spot && !ichkari && !!r.spots.length === !!joy,
      [desk, door, spot].join(' '),
    );
    if (r.yotoq)
      ok(
        `${t}: hibsxonadan chiqib turadigan joy bo‘sh`,
        was.has([r.yotoq[0] - r.x, r.yotoq[1] - r.z].map((v) => v.toFixed(1)).join()) ||
          [...was].some((k) => {
            const [x, z] = k.split(',');
            return Math.hypot(x - r.yotoq[0] + r.x, z - r.yotoq[1] + r.z) < 0.25;
          }),
      );
    if (model) {
      const m4 = new THREE.Matrix4(),
        quti = [],
        out = new Set(),
        ust = [],
        e = 0.03;
      r.group.traverse((m) => {
        if (!m.isInstancedMesh) return;
        const n = m.geometry.userData.n || '?';
        used.add(n);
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
          if (!n.endsWith('_nur')) quti.push([n, q.expandByScalar(-0.02)]);
        }
      });
      ok(`${t}: jihozlar devor ichida`, !out.size, [...out].join(' '));
      quti.forEach(([n, a], i) =>
        quti.slice(i + 1).forEach(([m, c]) => {
          if (a.intersectsBox(c) && !/kursi/.test(n + m)) ust.push(n + '+' + m);
        }),
      );
      ok(`${t}: jihozlar bir-birining ichiga kirmaydi`, !ust.length, ust.join(' '));
    }
    r.close();
    ok(`${t}: yopilganda sahnadan ketadi`, !sc.children.length);
  }
const idle = Object.keys(IDORA_JIHOZ).filter((n) => !used.has(n));
ok('hamma jihoz ishlatiladi', !idle.length, idle.join(' '));
ok(
  'jihoz nomlari shifoxonanikidan boshqa',
  Object.keys(IDORA_JIHOZ).every((n) => !JIHOZ[n]),
);

// ---------- xizmatlar ----------
const yangi = (b, o = {}, rng = () => 0) => {
  const s = new GameState({ cash: 2e7 }, byId);
  Object.assign(s, o);
  const g = {
      state: s,
      gap: [],
      say: (t) => g.gap.push(t),
      jobs: { blocked: () => '', cur: null, post: (q) => ({ src: q }) },
      begin: (c) => (g.job = c),
      carNear: () => true,
      syncTime() {},
      yotqiz: (t, fn) => fn(),
      sud: null,
      rng,
    },
    joy = (k) => ({ ...b, id: b.id + '/' + k, bosh: b.id, joy: k }),
    bos = (q, r) => {
      const a = actions(q, g).find((e) => r.test(e.n));
      if (!a || a.no) return false;
      a.run();
      return true;
    };
  return { s, g, joy, bos };
};
{
  const b = by(/^Shahar DAN/),
    { s, joy, bos } = yangi(b, { fines: 1_200_000 }),
    I = joy('inspektor'),
    m = s.money;
  ok('jarimaning yarmi to‘lanadi', bos(b, /yarmini/) && s.fines === 600_000 && m - s.money === 600_000);
  const c = s.clock;
  ok(
    'jamoat ishi jarimani kamaytiradi, kuniga bir marta',
    bos(I, /Jamoat/) && s.fines === 300_000 && s.clock - c === 240 && !bos(I, /Jamoat/),
  );
  const d = s.day,
    y = s.stars;
  ok(
    'hibsxona hamma jarimani o‘chiradi, lekin reyting tushadi',
    bos(I, /Hibsxona/) && !s.fines && s.stars < y && s.day === d + 1 && s.clock === 480,
  );
  ok('jarimasiz odam o‘tirmaydi', !bos(I, /Hibsxona/) && !bos(I, /Jamoat/) && !bos(b, /Jarima/));
  s.cond = 50;
  const yomon = bos(I, /ko‘rik/);
  s.cond = 90;
  ok('ko‘rikdan faqat soz mashina o‘tadi', !yomon && bos(I, /ko‘rik/) && s.korik && !bos(I, /ko‘rik/));
  const n = new GameState(JSON.parse(JSON.stringify(s)), byId);
  n.seen = { ...n.seen };
  ok('ko‘rik saqlanadi va muddati tugaydi', n.korik && ((n.play += 7 * DAY), !n.korik));
  ok('oynada jarima ko‘rinadi', facts(b, s).some((q) => q[0] === 'Jarimangiz') && facts(I, s).length === 1);
}
{
  const b = by(/^Harbiy sud/);
  for (const [nom, r, rng, kut, p] of [
    ['aybni tan olish', /tan olib/, 0.99, 750_000, 0],
    ['isbotlash, yutsa', /isbotlash/, 0.1, 500_000, 0],
    ['isbotlash, yutqazsa', /isbotlash/, 0.9, 1_100_000, 0],
    ['advokat, yutsa', /Advokat/, 0.5, 500_000, IDORA.sud.advokat.p],
    ['advokat, yutqazsa', /Advokat/, 0.95, 1_000_000, IDORA.sud.advokat.p],
  ]) {
    const { s, g, joy, bos } = yangi(b, { fines: 1e6 }, () => rng),
      J = joy('sudya'),
      m = s.money,
      oldin = bos(J, r);
    bos(b, /shikoyat/);
    ok(
      `sud: ${nom}`,
      !oldin && bos(J, r) && s.fines === kut && m - s.money === IDORA.ariza + p && !bos(J, r),
      g.gap.at(-1),
    );
    ok('  kuniga bitta sud', !bos(b, /shikoyat/) && ((s.play += DAY), bos(b, /shikoyat/)));
  }
  const { bos } = yangi(b);
  ok(
    'jarimasiz shikoyat yo‘q, majlisni kuzatsa bo‘ladi',
    !bos(b, /shikoyat/) && bos(b, /kuzatish/) && !bos(b, /kuzatish/),
  );
}
{
  const H = by(/shahar hokimligi/),
    q = yangi(H),
    h = q.joy('hokim'),
    biz = businesses.find((b) => b.ownership.forSale);
  const oldin = q.bos(h, /subsidiya/);
  q.bos(H, /guvohnoma/);
  q.s.biz[biz.id] = { till: 0, stock: 1, level: 1, debt: 0, missed: 0 };
  const k = q.s.card;
  ok(
    'subsidiya faqat guvohnomali tadbirkorga',
    !oldin &&
      q.s.doc &&
      q.bos(h, /subsidiya/) &&
      q.s.card - k === IDORA.subsidiya.n &&
      !q.bos(h, /subsidiya/),
  );
  const S = by(/^Shahar soliq/),
    t = yangi(S);
  t.s.earn(5_000_000);
  ok('soliq keshbeki bir marta qaytadi', t.bos(S, /keshbek/) && t.s.card >= 50_000 && !t.bos(S, /keshbek/));
  const A = by(/^Ucell/),
    a = yangi(A);
  ok(
    'internet tarifi',
    a.bos(A, /internet/) && a.s.tarif && !a.bos(A, /internet/) && ((a.s.play += 7 * DAY), !a.s.tarif),
  );
  const Y = by(/ijtimoiy/),
    y = yangi(Y, { cash: 5000, card: 0 });
  ok('moddiy yordam puli yo‘qlarga', y.bos(Y, /yordam/) && y.s.money === 155_000 && !y.bos(Y, /yordam/));
  const O = by(/^Paxtasanoat/),
    o = yangi(O);
  ok(
    'oddiy idorada hujjat yetkazish ishi bor, guvohnoma qayerda ekani aytiladi',
    o.bos(O, /Hujjat/) &&
      o.g.job.src === O &&
      /adliyada/.test(actions(O, o.g).find((e) => /guvohnoma/.test(e.n)).no),
  );
}
console.log(bad ? `${bad} ta xato` : 'Hammasi joyida');
process.exit(bad ? 1 : 0);
