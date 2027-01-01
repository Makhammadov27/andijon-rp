// OpenStreetMap xom ma'lumotini o'yin xaritasiga o'giradi.
// Shahar ikki bo'lakda quriladi: markaz (data/osm-raw.json) va eski shahar (data/osm-shimol.json).
// Har bo'lakning urug'i alohida: birini o'zgartirish ikkinchisidagi bino va daraxtlarni surmaydi.
// Ishga tushirish: npm run map
// O'lchov: metr. x = sharq, z = janub (shimol = -z).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { buildRP, LANDMARKS, ESKI } from './rp.mjs';
import { streetName } from './nomlar.mjs';
import { ekish } from './bog.mjs';

const LAT0 = 40.75775,
  LON0 = 72.3565;
const MZ = 111050,
  MX = 111320 * Math.cos((LAT0 * Math.PI) / 180);
const px = (p) => [(p.lon - LON0) * MX, -(p.lat - LAT0) * MZ];
const ll = (lat, lon) => px({ lat, lon });
const r2 = (v) => Math.round(v * 10) / 10;
const flat = (pts) => pts.flatMap(([x, z]) => [r2(x), r2(z)]);

const osm = (f) => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))).elements;

// ---------- geometriya yordamchilari ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const area = (p) => {
  let a = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1];
  return a / 2;
};
function segDist(x, z, ax, az, bx, bz) {
  const dx = bx - ax,
    dz = bz - az,
    l = dx * dx + dz * dz;
  const t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0;
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}
function inside(x, z, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (
      p[i][1] > z !== p[j][1] > z &&
      x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]
    )
      c = !c;
  return c;
}
class Grid {
  constructor(s) {
    this.s = s;
    this.m = new Map();
    this.q = 0;
  }
  add(it, x0, z0, x1, z1) {
    for (let i = Math.floor(Math.min(x0, x1) / this.s); i <= Math.floor(Math.max(x0, x1) / this.s); i++)
      for (let j = Math.floor(Math.min(z0, z1) / this.s); j <= Math.floor(Math.max(z0, z1) / this.s); j++) {
        const k = i * 10007 + j;
        const c = this.m.get(k);
        c ? c.push(it) : this.m.set(k, [it]);
      }
  }
  near(x, z, r) {
    const out = new Set();
    for (let i = Math.floor((x - r) / this.s); i <= Math.floor((x + r) / this.s); i++)
      for (let j = Math.floor((z - r) / this.s); j <= Math.floor((z + r) / this.s); j++)
        for (const it of this.m.get(i * 10007 + j) || []) out.add(it);
    return out;
  }
}
// Relation a'zolaridan yopiq halqa yig'ish
function rings(rel, role) {
  const parts = rel.members
    .filter((m) => m.type === 'way' && m.geometry && (m.role || 'outer') === role)
    .map((m) => m.geometry.filter(Boolean).map(px));
  const out = [];
  while (parts.length) {
    let cur = parts.shift();
    for (let guard = 0; guard < 200 && dist(cur[0], cur.at(-1)) > 0.05; guard++) {
      const i = parts.findIndex((p) => dist(p[0], cur.at(-1)) < 0.05 || dist(p.at(-1), cur.at(-1)) < 0.05);
      if (i < 0) break;
      let p = parts.splice(i, 1)[0];
      if (dist(p[0], cur.at(-1)) > 0.05) p = p.reverse();
      cur = cur.concat(p.slice(1));
    }
    if (cur.length > 3) out.push(cur);
  }
  return out;
}
const openRing = (p) => (dist(p[0], p.at(-1)) < 0.05 ? p.slice(0, -1) : p);
const levelsOf = (g) => {
  const v = parseFloat(g['building:levels']);
  if (v > 0) return Math.min(v, 25);
  const h = parseFloat(g.height);
  return h > 0 ? h / 3.1 : 0;
};
const uz = (g) => (g['name:uz'] || g.name || '').replace(/[ʻʼ’`‘]/g, "'").trim();

// old: bundan oldin qurilgan bo'lak. Uning narsalari hisobga olinadi, lekin qayta chiqarilmaydi.
function build({ els, BBOX, seed, taniqli, old = null, svetofor = [] }) {
  const [minX, maxZ] = ll(BBOX.s, BBOX.w),
    [maxX, minZ] = ll(BBOX.n, BBOX.e);
  const PAD = 60;
  // eski bo'lak o'z chetidan p metr tashqarigacha to'ldirgan: yangisi shu yerdan boshlanadi
  const inMap = ([x, z], p = PAD) =>
    x > minX - p && x < maxX + p && z > minZ - p && z < maxZ + (old ? -Math.abs(p) : p);
  const eski = (pts) => !!old && pts.some(([x, z]) => x > minX && x < maxX && z >= maxZ);

  // Takrorlanadigan tasodif: har safar bir xil shahar chiqadi
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // ---------- binolar ----------
  const buildings = [];
  const bGrid = new Grid(25);
  function addBuilding(poly, g, id = 0) {
    poly = openRing(poly);
    if (poly.length < 3) return;
    const es = eski(poly);
    if (es ? !old.ids.has(id) || !poly.some((p) => p[1] < maxZ + 60) : !poly.some((p) => inMap(p, 0))) return;
    if (area(poly) < 0) poly.reverse();
    const A = Math.abs(area(poly));
    if (A < 6) return;
    // eng uzun tomon bo'yicha o'lcham
    let best = 0,
      ang = 0;
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length],
        d = dist(p, q);
      if (d > best) {
        best = d;
        ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
      }
    });
    let u0 = 1e9,
      u1 = -1e9,
      v0 = 1e9,
      v1 = -1e9;
    for (const [x, z] of poly) {
      const u = x * Math.cos(ang) + z * Math.sin(ang),
        v = -x * Math.sin(ang) + z * Math.cos(ang);
      u0 = Math.min(u0, u);
      u1 = Math.max(u1, u);
      v0 = Math.min(v0, v);
      v1 = Math.max(v1, v);
    }
    const L = Math.max(u1 - u0, v1 - v0),
      W = Math.min(u1 - u0, v1 - v0);
    let lv = levelsOf(g),
      t = g.building; // turi: 0 hovli uyi, 1 ko'p qavatli, 2 jamoat/do'kon, 3 ayvon (tom)
    let kind;
    if (t === 'roof') kind = 3;
    else if (
      t === 'apartments' ||
      (t === 'yes' && !g.name && !g.shop && !g.amenity && L > 34 && W > 8.5 && W < 17 && A > 380)
    )
      kind = 1;
    else if (
      g.name ||
      g.shop ||
      g.amenity ||
      g.tourism ||
      /school|kinder|hosp|univ|college|train|mosque|industrial|constr/.test(t) ||
      A > 330
    )
      kind = 2;
    else kind = 0;
    if (!lv)
      lv =
        kind === 1
          ? rnd() < 0.7
            ? 4
            : 5
          : kind === 2
            ? A > 900
              ? 2
              : A > 260 && rnd() < 0.5
                ? 2
                : 1
            : A > 90 && rnd() < 0.1
              ? 2
              : 1;
    const h =
      kind === 3
        ? 4
        : kind === 1
          ? lv * 2.9 + 0.9
          : kind === 2
            ? lv * 3.5 + 0.8
            : lv === 1
              ? 2.9 + rnd() * 0.9
              : lv * 3.1;
    const b = { p: poly, h, k: kind, lv: Math.round(lv), n: uz(g), A, id };
    if (es) b.eski = 1;
    buildings.push(b);
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length];
      bGrid.add({ b, p, q }, p[0], p[1], q[0], q[1]);
    });
  }
  for (const e of els) {
    const g = e.tags || {};
    if (!g.building || g.building === 'no') continue;
    const P = taniqli.find((L) => L.osm === e.id)?.kontur;
    if (P) addBuilding(P(ll), g, e.id);
    else if (e.type === 'way') addBuilding(e.geometry.map(px), g, e.id);
    else if (e.type === 'relation' && g.type === 'multipolygon')
      for (const r of rings(e, 'outer')) addBuilding(r, g, e.id);
  }
  const bDist = (x, z, r) => {
    let d = 1e9,
      b = null;
    for (const s of bGrid.near(x, z, r)) {
      const v = segDist(x, z, s.p[0], s.p[1], s.q[0], s.q[1]);
      if (v < d) {
        d = v;
        b = s.b;
      }
    }
    return [d, b];
  };
  const inBuilding = (x, z) => {
    const seen = new Set();
    for (const s of bGrid.near(x, z, 30)) {
      if (seen.has(s.b)) continue;
      seen.add(s.b);
      if (inside(x, z, s.b.p)) return s.b;
    }
    return null;
  };

  // ---------- yo'llar ----------
  // c: 0 shoh ko'cha, 1 asosiy, 2 o'rta, 3 mahalla, 4 xizmat, 5 piyoda
  const CLS = {
    primary: 0,
    primary_link: 0,
    secondary: 1,
    secondary_link: 1,
    tertiary: 2,
    tertiary_link: 2,
    residential: 3,
    unclassified: 3,
    living_street: 3,
    service: 4,
    pedestrian: 5,
    footway: 5,
    path: 5,
    steps: 5,
  };
  const names = old ? old.names : [''];
  const nameId = (n) => {
    n = streetName(n);
    let i = names.indexOf(n);
    if (i < 0) i = names.push(n) - 1;
    return i;
  };
  function width(g) {
    const t = g.highway,
      one = g.oneway === 'yes',
      ln = parseFloat(g.lanes);
    if (/_link/.test(t)) return [5.5, 1];
    if (ln > 0 && ln < 9) return [ln * 3.5 + 0.6, ln];
    switch (t) {
      case 'primary':
        return one ? [10, 3] : [14.4, 4];
      case 'secondary':
        return one ? [7.6, 2] : [10, 2];
      case 'tertiary':
        return one ? [7, 2] : [8, 2];
      case 'residential':
      case 'unclassified':
        return [6, one ? 1 : 2];
      case 'living_street':
        return [5, 1];
      case 'service':
        return [3.8, 1];
      case 'pedestrian':
        return [5, 0];
      default:
        return [2, 0];
    }
  }
  const BR_UP = [1562301538, 1378576893, 1562301540],
    BR_DN = [1562301541, 1378576894, 1562301539];
  const ways = els.filter(
    (e) => e.type === 'way' && e.tags?.highway in CLS && e.nodes && e.tags.area !== 'yes',
  );
  const deg = new Map(),
    halfAt = new Map();
  for (const w of ways) {
    w.c = CLS[w.tags.highway];
    [w.w, w.l] = width(w.tags);
    w.pts = w.geometry.map(px);
    const o = old?.yol.get(w.id);
    if (o) w.w = o.w;
    // tor joyda yo'l binoga kirib qolmasin
    if (!o && w.c <= 4 && !BR_UP.includes(w.id) && !BR_DN.includes(w.id)) {
      const ds = [];
      for (let i = 1; i < w.pts.length; i++) {
        const a = w.pts[i - 1],
          b = w.pts[i],
          n = Math.max(1, Math.round(dist(a, b) / 6));
        for (let k = 0; k <= n; k++) {
          const x = a[0] + ((b[0] - a[0]) * k) / n,
            z = a[1] + ((b[1] - a[1]) * k) / n;
          ds.push(bDist(x, z, 12)[0]);
        }
      }
      ds.sort((a, b) => a - b);
      const lim = 2 * (ds[Math.floor(ds.length * 0.06)] - 0.4);
      w.w = Math.max(Math.min(w.w, 3.2 + (w.c < 3 ? 3 : 0)), Math.min(w.w, lim));
    }
    if (w.c <= 3)
      w.nodes.forEach((n, i) => {
        deg.set(n, (deg.get(n) || 0) + (i === 0 || i === w.nodes.length - 1 ? 1 : 2));
        halfAt.set(n, Math.max(halfAt.get(n) || 0, w.w / 2));
      });
  }
  const byId = new Map(ways.map((w) => [w.id, w]));

  const roads = [],
    bridges = [];
  const BRIDGE_H = 7.2;
  const smooth = (t) => {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  };
  for (const ids of old ? [] : [BR_UP, BR_DN]) {
    let pts = [];
    for (const id of ids) {
      const p = byId.get(id).pts;
      pts = pts.concat(pts.length ? p.slice(1) : p);
    }
    // 6 metrli bo'laklarga
    const f = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1],
        b = pts[i],
        n = Math.max(1, Math.ceil(dist(a, b) / 6));
      for (let k = 1; k <= n; k++) f.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
    }
    let L = 0;
    const s = f.map((p, i) => (L += i ? dist(p, f[i - 1]) : 0));
    const ramp = 235;
    bridges.push({
      w: 9.6,
      p: flat(f),
      h: s.map((v) => Math.round(BRIDGE_H * smooth(v / ramp) * smooth((L - v) / ramp) * 100) / 100),
      n: nameId(uz(byId.get(ids[1]).tags)),
    });
  }
  const onBridge = (x, z, m) =>
    bridges.some((b) => {
      for (let i = 2; i < b.p.length; i += 2)
        if (segDist(x, z, b.p[i - 2], b.p[i - 1], b.p[i], b.p[i + 1]) < b.w / 2 + m) return true;
      return false;
    });

  const trim = (w, id) => r2(w.c <= 3 && (deg.get(id) || 0) > 2 ? halfAt.get(id) + 1.2 : 0);
  for (const w of ways) {
    if (BR_UP.includes(w.id) || BR_DN.includes(w.id)) continue;
    if (w.tags.bridge && w.c === 5) continue; // piyodalar ko'prigi: keyingi bosqich
    const one = w.tags.oneway === 'yes' || w.tags.oneway === '-1';
    if (w.tags.oneway === '-1') {
      w.pts.reverse();
      w.nodes.reverse();
    }
    const n = nameId(uz(w.tags));
    let cur = [w.pts[0]],
      start = w.nodes[0],
      i0 = 0;
    const flush = (end, i1) => {
      // oldingi bo'lakda bor yo'l: o'zi olinadi; yangi chorraha qo'shilgan bo'lsa shu bo'laklar o'rniga o'tadi
      const s = old?.yol.get(w.id)?.find((r) => r.i0 <= i0 && r.i1 >= i1),
        yangi = s && (s.i0 !== i0 || s.i1 !== i1 || trim(w, start) !== s.a || trim(w, end) !== s.b);
      if (s && !yangi) {
        roads.push({ ...s, eski: 1 });
        return;
      }
      if (s) old.almash.add(s);
      if (cur.length > 1 && (s || cur.some((p) => inMap(p)))) {
        const t = (id) => (w.c <= 3 && (deg.get(id) || 0) > 2 ? halfAt.get(id) + 1.2 : 0);
        roads.push({
          c: w.c,
          w: r2(w.w),
          l: w.l,
          o: one ? 1 : 0,
          n,
          a: r2(t(start)),
          b: r2(t(end)),
          p: flat(cur),
          pts: cur,
          wid: w.id,
          i0,
          i1,
        });
      }
    };
    for (let i = 1; i < w.pts.length; i++) {
      cur.push(w.pts[i]);
      if (i === w.pts.length - 1 || (w.c <= 3 && deg.get(w.nodes[i]) > 2)) {
        flush(w.nodes[i], i);
        cur = [w.pts[i]];
        start = w.nodes[i];
        i0 = i;
      }
    }
  }
  const rGrid = new Grid(25);
  roads.forEach((r) => {
    for (let i = 1; i < r.pts.length; i++)
      rGrid.add(
        { r, a: r.pts[i - 1], b: r.pts[i] },
        r.pts[i - 1][0],
        r.pts[i - 1][1],
        r.pts[i][0],
        r.pts[i][1],
      );
  });
  // Yo'l chetigacha masofa (manfiy = yo'l ustida)
  const rDist = (x, z, r, maxC = 4, skip = null) => {
    let d = 1e9;
    for (const s of rGrid.near(x, z, r + 10))
      if (s.r.c <= maxC && s.r !== skip)
        d = Math.min(d, segDist(x, z, s.a[0], s.a[1], s.b[0], s.b[1]) - s.r.w / 2);
    return d;
  };

  // Mahalla va undan katta yo'l o'qi ustida turgan binolar xaritadagi xato: olib tashlanadi
  const drop = new Set();
  for (const r of roads)
    if (r.c <= 3)
      for (let i = 1; i < r.pts.length; i++) {
        const a = r.pts[i - 1],
          b = r.pts[i],
          n = Math.ceil(dist(a, b) / 2);
        for (let k = 0; k <= n; k++) {
          const h = inBuilding(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n);
          if (h) drop.add(h);
        }
      }
  for (const b of buildings) if (!drop.has(b) && b.p.some(([x, z]) => onBridge(x, z, 0.3))) drop.add(b);
  // Ko'prik ostidan o'tgan bino: baland joyda pasaytiriladi, past joyda olib tashlanadi
  for (const br of bridges)
    for (let i = 0; i < br.h.length; i++)
      for (const o of [-1, -0.5, 0, 0.5, 1]) {
        const j = Math.min(i, br.h.length - 2),
          dx = br.p[j * 2 + 2] - br.p[j * 2],
          dz = br.p[j * 2 + 3] - br.p[j * 2 + 1],
          l = Math.hypot(dx, dz),
          b = inBuilding(
            br.p[i * 2] - (dz / l) * o * (br.w / 2 + 0.4),
            br.p[i * 2 + 1] + (dx / l) * o * (br.w / 2 + 0.4),
          );
        if (b && !drop.has(b)) {
          if (br.h[i] > 5.8) {
            b.h = Math.min(b.h, 4.2);
            b.lv = 1;
          } else drop.add(b);
        }
      }
  for (const b of drop) buildings.splice(buildings.indexOf(b), 1);
  for (const [k, v] of bGrid.m)
    bGrid.m.set(
      k,
      v.filter((s) => !drop.has(s.b)),
    );
  console.log('olib tashlangan bino:', drop.size);

  // ---------- maydonlar ----------
  // 0 maysa, 1 park, 2 stadion maydoni, 3 suv, 4 sanoat, 5 qabriston, 6 yugurish yo'lagi
  const areas = [];
  const areaKind = (g) => {
    if (g.natural === 'water' || g.leisure === 'swimming_pool') return 3;
    if (g.leisure === 'pitch') return 2;
    if (g.leisure === 'track') return 6;
    if (g.leisure === 'park' || g.tourism === 'theme_park') return 1;
    if (/grass|forest|recreation/.test(g.landuse || '') || g.leisure === 'garden') return 0;
    if (/industrial|military|construction|railway/.test(g.landuse || '')) return 4;
    if (g.landuse === 'cemetery') return 5;
    return -1;
  };
  for (const e of els) {
    const g = e.tags || {};
    if (g.building || g.highway) continue;
    const k = areaKind(g);
    if (k < 0) continue;
    const rs =
      e.type === 'way' && e.geometry ? [e.geometry.map(px)] : e.type === 'relation' ? rings(e, 'outer') : [];
    for (let p of rs) {
      p = openRing(p);
      if (p.length < 3 || !p.some((q) => inMap(q, 0))) continue;
      areas.push({ k, pts: p, A: Math.abs(area(p)), n: uz(g), eski: eski(p) });
    }
  }
  const ORDER = [2, 1, 4, 5, 0, 3, 3];
  areas.sort((a, b) => ORDER[a.k] - ORDER[b.k] || b.A - a.A);

  // ---------- temir yo'l ----------
  const izlar = els
      .filter((e) => e.type === 'way' && e.tags?.railway === 'rail')
      .map((e) => ({ p: e.geometry.map(px), eski: old && old.rel.has(e.id) }))
      .filter((q) => q.p.some((c) => inMap(c))),
    rails = izlar.filter((q) => !q.eski).map((q) => q.p);
  const railGrid = new Grid(25);
  // qo'shni bo'lakdan kirib kelgan rels ham hisobda: ustiga narsa qo'yilmaydi
  izlar.forEach(({ p }) => {
    for (let i = 1; i < p.length; i++) railGrid.add([p[i - 1], p[i]], ...p[i - 1], ...p[i]);
  });
  const railDist = (x, z, r) => {
    let d = 1e9;
    for (const [a, b] of railGrid.near(x, z, r)) d = Math.min(d, segDist(x, z, a[0], a[1], b[0], b[1]));
    return d;
  };

  // ---------- piyodalar o'tish joyi ----------
  const crossings = [];
  for (const e of els)
    if (e.type === 'node' && /crossing/.test(e.tags?.highway || '')) {
      const [x, z] = px(e);
      let best = null,
        bd = 6;
      for (const s of rGrid.near(x, z, 12))
        if (s.r.c <= 2) {
          const d = segDist(x, z, s.a[0], s.a[1], s.b[0], s.b[1]);
          if (d < bd) {
            bd = d;
            best = s;
          }
        }
      if (best && !(old && z >= maxZ))
        crossings.push([
          r2(x),
          r2(z),
          Math.round(Math.atan2(best.b[0] - best.a[0], best.b[1] - best.a[1]) * 1000) / 1000,
          best.r.w,
        ]);
    }

  // Eski shaharda o'tish joylari xaritada belgilanmagan: katta chorraha, maktab, shifoxona, bozor va masjid oldiga
  // hamda keng ko'chalarda har 350 metrga o'zimiz qo'yamiz
  if (old) {
    const len = (r) => r.pts.reduce((s, p, i) => s + (i ? dist(p, r.pts[i - 1]) : 0), 0),
      // yo'lning boshidan s metrdagi nuqta: [x, z, ux, uz]
      point = (r, s) => {
        for (let i = 1; i < r.pts.length; i++) {
          const a = r.pts[i - 1],
            b = r.pts[i],
            l = dist(a, b);
          if (s <= l || i === r.pts.length - 1)
            return [
              a[0] + ((b[0] - a[0]) * s) / l,
              a[1] + ((b[1] - a[1]) * s) / l,
              (b[0] - a[0]) / l,
              (b[1] - a[1]) / l,
            ];
          s -= l;
        }
      },
      // yo'ldagi eng yaqin nuqta: [masofa, boshidan necha metr]
      foot = (r, x, z) => {
        let best = [1e9, 0],
          L = 0;
        for (let i = 1; i < r.pts.length; i++) {
          const a = r.pts[i - 1],
            b = r.pts[i],
            l = dist(a, b) || 1e-6,
            t = Math.max(0, Math.min(l, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / l)),
            d = Math.hypot(a[0] + ((b[0] - a[0]) * t) / l - x, a[1] + ((b[1] - a[1]) * t) / l - z);
          if (d < best[0]) best = [d, L + t];
          L += l;
        }
        return best;
      },
      far = (x, z, R) => crossings.every((q) => Math.hypot(q[0] - x, q[1] - z) > R),
      // joyi yaroqlimi: uchlari trotuarda, boshqa ko'cha, bino, temir yo'l va ko'prikdan narida
      one = (r, s) => {
        if (s < r.a + 3 || s > len(r) - r.b - 3) return null;
        const [x, z, ux, uz] = point(r, s);
        if (z >= maxZ - 20 || !inMap([x, z], -25) || onBridge(x, z, 6) || railDist(x, z, 20) < 14)
          return null;
        for (const o of [1, -1]) {
          const X = x - uz * o * (r.w / 2 + 0.9),
            Z = z + ux * o * (r.w / 2 + 0.9);
          if (inBuilding(X, Z) || bDist(X, Z, 3)[0] < 0.8 || rDist(X, Z, 4, 4, r) < 0.4) return null;
        }
        return [r2(x), r2(z), Math.round(Math.atan2(ux, uz) * 1000) / 1000, r.w];
      },
      // ajratgichli ko'chada narigi yarmi bilan birga
      put = (r, s, gap) => {
        const q = one(r, s);
        if (!q || !far(q[0], q[1], gap)) return false;
        const L = [q];
        if (r.o && r.c <= 1) {
          const h = q[2];
          for (const t of roads) {
            if (t === r || !t.o || t.c > 1) continue;
            const [d, k] = foot(t, q[0], q[1]);
            if (d > 32 || d < 4) continue;
            const [x, z, ux, uz] = point(t, k);
            if (Math.sin(h) * ux + Math.cos(h) * uz > -0.9) continue;
            if (Math.abs((x - q[0]) * Math.sin(h) + (z - q[1]) * Math.cos(h)) > 2) continue;
            const e = one(t, k);
            if (!e) return false;
            L.push(e);
            break;
          }
          if (L.length < 2) return false;
        }
        crossings.push(...L);
        return true;
      };
    const big = roads.filter((r) => r.c <= 2 && !r.drv),
      near = (x, z) => svetofor.some((j) => Math.hypot(j[0] - x, j[1] - z) < 45);
    for (const e of els)
      if (e.tags?.highway === 'traffic_signals') {
        const p = px(e);
        if (p[1] < maxZ && inMap(p) && !near(...p)) svetofor.push(p);
      }
    for (const j of svetofor)
      for (const r of big)
        for (const end of [0, 1]) {
          const E = end ? r.pts.at(-1) : r.pts[0];
          if (dist(E, j) > 30 || len(r) < 34) continue;
          for (const o of [3.6, 6, 9]) {
            const s = (end ? r.b : r.a) + o;
            if (put(r, end ? len(r) - s : s, 11)) break;
          }
        }
    const spot = (x, z, R, gap) => {
      const L = big.map((r) => [...foot(r, x, z), r]).filter((q) => q[0] < R);
      for (const [, s, r] of L.sort((a, b) => a[0] - b[0]).slice(0, 2))
        for (const o of [0, 8, -8, 16, -16, 26, -26]) if (put(r, s + o, gap)) return;
    };
    for (const e of els) {
      const g = e.tags || {};
      if (
        !/^(school|college|kindergarten|university|hospital|clinic|marketplace|place_of_worship|theatre)$/.test(
          g.amenity || '',
        ) &&
        g.tourism !== 'museum'
      )
        continue;
      const P =
        e.type === 'node'
          ? [px(e)]
          : (e.geometry || e.members?.find((m) => m.geometry)?.geometry || []).map(px);
      if (P.length)
        spot(P.reduce((a, p) => a + p[0], 0) / P.length, P.reduce((a, p) => a + p[1], 0) / P.length, 110, 90);
    }
    for (const r of big) if (r.c <= 1) for (let s = 60; s < len(r) - 40; s += 25) put(r, s, 320);
  }

  // ---------- daraxt, chiroq, devor ----------
  const trees = [],
    lamps = [],
    fences = [];
  const tGrid = new Grid(10);
  // o'tish joyining ikki uchi daraxt va ustunlardan xoli
  const zebra = (x, z) =>
    crossings.some(
      (q) =>
        Math.hypot(q[0] - x, q[1] - z) < q[3] / 2 + 3.5 &&
        Math.abs((x - q[0]) * Math.sin(q[2]) + (z - q[1]) * Math.cos(q[2])) < 3,
    );
  const freeTree = (x, z, gap) => {
    for (const t of tGrid.near(x, z, gap)) if (Math.hypot(t[0] - x, t[1] - z) < gap) return false;
    return true;
  };
  function tree(x, z, kind, gap = 4) {
    if (
      !inMap([x, z], 20) ||
      rDist(x, z, 4) < 0.7 ||
      bDist(x, z, 4)[0] < 1.6 ||
      inBuilding(x, z) ||
      railDist(x, z, 6) < 4 ||
      onBridge(x, z, 3) ||
      (old && zebra(x, z)) ||
      !freeTree(x, z, gap)
    )
      return;
    const t = [r2(x), r2(z), kind, Math.round((0.75 + rnd() * 0.55) * 100) / 100];
    trees.push(t);
    tGrid.add(t, x, z, x, z);
  }
  // Yo'l bo'ylab yurish: har `step` metrda fn(x, z, nx, nz, s)
  function along(pts, step, from, to, fn) {
    let L = 0;
    for (let i = 1; i < pts.length; i++) L += dist(pts[i - 1], pts[i]);
    let s = from,
      acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1],
        b = pts[i],
        d = dist(a, b);
      if (d < 0.01) continue;
      const ux = (b[0] - a[0]) / d,
        uz2 = (b[1] - a[1]) / d;
      while (s <= acc + d && s <= L - to) {
        fn(a[0] + ux * (s - acc), a[1] + uz2 * (s - acc), -uz2, ux, s);
        s += step;
      }
      acc += d;
    }
  }
  for (const r of roads) {
    if (r.c > 3) continue;
    const h = r.w / 2,
      main = r.c <= 2;
    for (const sd of [1, -1]) {
      along(r.pts, main ? 9 : 15, r.a + 5 + rnd() * 4, r.b + 5, (x, z, nx, nz) => {
        if (!main && rnd() < 0.45) return;
        const o = (h + (main ? 1.3 : 0.9)) * sd + (rnd() - 0.5) * 0.4;
        tree(x + nx * o, z + nz * o, main ? (rnd() < 0.8 ? 0 : 2) : rnd() < 0.3 ? 1 : 2, 6);
      });
    }
    if (r.c <= 1) {
      let k = 0;
      along(r.pts, 32, r.a + 8, r.b + 4, (x, z, nx, nz) => {
        const sd = r.o ? 1 : k++ % 2 ? 1 : -1,
          o = (h + 0.7) * sd,
          X = x + nx * o,
          Z = z + nz * o;
        if (
          !(old && (Z >= maxZ || zebra(X, Z))) &&
          rDist(X, Z, 4) > 0.4 &&
          !inBuilding(X, Z) &&
          !onBridge(X, Z, 1)
        )
          lamps.push([r2(X), r2(Z), Math.round(Math.atan2(-nx * sd, -nz * sd) * 1000) / 1000]);
      });
    }
  }
  const inArea = (x, z, ks) => areas.some((a) => ks.includes(a.k) && inside(x, z, a.pts));
  for (const a of areas)
    if (a.k <= 1 || a.k === 5) {
      const xs = a.pts.map((p) => p[0]),
        zs = a.pts.map((p) => p[1]),
        x0 = Math.min(...xs),
        x1 = Math.max(...xs),
        z0 = Math.min(...zs),
        z1 = Math.max(...zs);
      const n = Math.min(900, a.A / (a.k === 1 ? 75 : 110));
      for (let i = 0; i < n * 1.6; i++) {
        const x = x0 + rnd() * (x1 - x0),
          z = z0 + rnd() * (z1 - z0);
        if (inside(x, z, a.pts) && rDist(x, z, 4, 5) > 0.8 && !inArea(x, z, [2, 3, 6]))
          tree(x, z, rnd() < 0.5 ? 0 : rnd() < 0.5 ? 1 : 2, 5.5);
      }
    }
  for (const b of buildings)
    if (b.k === 1) {
      const cx = b.p.reduce((s, p) => s + p[0], 0) / b.p.length,
        cz = b.p.reduce((s, p) => s + p[1], 0) / b.p.length;
      for (let i = 0; i < 9; i++) {
        const a = rnd() * 6.283,
          d = 12 + rnd() * 22;
        const x = cx + Math.cos(a) * d,
          z = cz + Math.sin(a) * d;
        if (!inArea(x, z, [2, 3, 6])) tree(x, z, rnd() < 0.35 ? 1 : 2, 6);
      }
    }
  for (const e of els)
    if (e.type === 'node' && e.tags?.natural === 'tree') {
      const [x, z] = px(e);
      tree(x, z, 0, 3);
    }

  // Mahalla devorlari va darvozalari
  for (const r of roads) {
    if (r.c !== 3) continue;
    for (const sd of [1, -1]) {
      let run = [];
      const flush = () => {
        for (let i = 0; i + 1 < run.length;) {
          const gate = i % 7 === 3;
          let j = i + 1;
          if (!gate)
            while (
              j + 1 < run.length &&
              j % 7 !== 3 &&
              j - i < 6 &&
              Math.abs(
                (run[j][0] - run[i][0]) * (run[j + 1][1] - run[i][1]) -
                  (run[j][1] - run[i][1]) * (run[j + 1][0] - run[i][0]),
              ) < 0.35
            )
              j++;
          fences.push([
            r2(run[i][0]),
            r2(run[i][1]),
            r2(run[j][0]),
            r2(run[j][1]),
            gate ? 1 + Math.floor(rnd() * 5) : 0,
          ]);
          i = j;
        }
        run = [];
      };
      along(r.pts, 3, Math.max(1, r.a), Math.max(1, r.b), (x, z, nx, nz) => {
        const o = (r.w / 2 + 1.7) * sd,
          X = x + nx * o,
          Z = z + nz * o;
        const [d, b] = bDist(X, Z, 20),
          [dIn] = bDist(X + nx * sd * 6, Z + nz * sd * 6, 12);
        const ok =
          inMap([X, Z], 0) &&
          b &&
          b.k !== 1 &&
          d < 16 &&
          d > 0.3 &&
          dIn < 13 &&
          !inBuilding(X, Z) &&
          rDist(X, Z, 5) > 1.2 &&
          railDist(X, Z, 9) > 7 &&
          !onBridge(X, Z, 3) &&
          !inArea(X, Z, [1, 2, 3, 6]);
        if (ok) run.push([X, Z]);
        else flush();
      });
      flush();
    }
  }

  // ---------- bordyur ----------
  const kerbs = [];
  for (const r of roads)
    if (r.c <= 2)
      for (const sd of [1, -1]) {
        let run = [];
        const flush = () => {
          for (let i = 0; i + 1 < run.length;) {
            let j = i + 1;
            while (
              j + 1 < run.length &&
              j - i < 12 &&
              Math.abs(
                (run[j][0] - run[i][0]) * (run[j + 1][1] - run[i][1]) -
                  (run[j][1] - run[i][1]) * (run[j + 1][0] - run[i][0]),
              ) < 0.12
            )
              j++;
            kerbs.push(r2(run[i][0]), r2(run[i][1]), r2(run[j][0]), r2(run[j][1]), sd);
            i = j;
          }
          run = [];
        };
        along(r.pts, 2, Math.max(0.1, r.a), Math.max(0.1, r.b), (x, z, nx, nz) => {
          const o = (r.w / 2 + 0.12) * sd,
            X = x + nx * o,
            Z = z + nz * o;
          if (
            inMap([X, Z], 0) &&
            rDist(X, Z, 4, 4, r) > 0.5 &&
            !onBridge(X, Z, 0.6) &&
            railDist(X, Z, 6) > 2.5
          )
            run.push([X, Z]);
          else flush();
        });
        flush();
      }
  // ---------- elektr ustunlari va simlar (mahalla) ----------
  const poles = [],
    wires = [];
  for (const r of roads)
    if (r.c === 3) {
      let prev = null;
      const sd = rnd() < 0.5 ? 1 : -1;
      along(r.pts, 31, r.a + 3, r.b + 2, (x, z, nx, nz) => {
        const o = (r.w / 2 + 1.15) * sd,
          X = x + nx * o,
          Z = z + nz * o;
        if (
          !inMap([X, Z], 0) ||
          rDist(X, Z, 5) < 0.6 ||
          inBuilding(X, Z) ||
          bDist(X, Z, 4)[0] < 0.4 ||
          onBridge(X, Z, 6) ||
          railDist(X, Z, 8) < 6
        ) {
          prev = null;
          return;
        }
        for (let i = trees.length - 1; i >= 0; i--)
          if (Math.abs(trees[i][0] - X) < 2.2 && Math.abs(trees[i][1] - Z) < 2.2) trees.splice(i, 1);
        poles.push(r2(X), r2(Z), Math.round(Math.atan2(nx, nz) * 1000) / 1000);
        if (prev) wires.push(r2(prev[0]), r2(prev[1]), r2(X), r2(Z));
        prev = [X, Z];
      });
    }
  // ---------- to'xtab turgan mashinalar ----------
  const parked = [],
    pGrid = new Grid(12),
    tg2 = new Grid(10);
  trees.forEach((t) => tg2.add(t, t[0], t[1], t[0], t[1]));
  for (let i = 0; i < poles.length; i += 3)
    tg2.add([poles[i], poles[i + 1]], poles[i], poles[i + 1], poles[i], poles[i + 1]);
  lamps.forEach((t) => tg2.add(t, t[0], t[1], t[0], t[1]));
  for (const r of roads)
    if (r.c >= 1 && r.c <= 4)
      for (const sd of [1, -1]) {
        const pr = [0, 0.1, 0.16, 0.13, 0.12][r.c],
          off = r.c <= 2 ? r.w / 2 - 1.05 : r.c === 3 ? r.w / 2 + 0.15 : r.w / 2 + 0.95;
        if (r.c === 3 && r.w < 5) continue;
        if (r.c <= 2 && r.o && sd < 0) continue;
        along(r.pts, 6.2, r.a + 9, r.b + 9, (x, z, nx, nz) => {
          if (rnd() > pr) return;
          const X = x + nx * off * sd,
            Z = z + nz * off * sd,
            ux = nz,
            uzz = -nx,
            h = Math.atan2(ux, uzz) + (r.o || sd > 0 ? 0 : Math.PI) + (rnd() - 0.5) * 0.05;
          for (const t of [-2.3, 0, 2.3])
            for (const w of [-0.95, 0.95]) {
              const a = X + ux * t + nx * w,
                b = Z + uzz * t + nz * w;
              if (
                !inMap([a, b], -8) ||
                inBuilding(a, b) ||
                bDist(a, b, 3)[0] < 0.35 ||
                rDist(a, b, 3, 4, r) < 0.5 ||
                railDist(a, b, 6) < 5 ||
                onBridge(a, b, 4)
              )
                return;
              for (const q of tg2.near(a, b, 1.6)) if (Math.hypot(q[0] - a, q[1] - b) < 1.45) return;
            }
          for (const q of crossings) if (Math.hypot(q[0] - X, q[1] - Z) < 9) return;
          for (const q of pGrid.near(X, Z, 6)) if (Math.hypot(q[0] - X, q[1] - Z) < 5.4) return;
          const p = [r2(X), r2(Z), Math.round(h * 1000) / 1000, Math.floor(rnd() * 100)];
          parked.push(p);
          pGrid.add(p, X, Z, X, Z);
        });
      }

  // ---------- Andijon RP qatlami ----------
  // Navruz Mall binolari OSM'da alohida (tashqi konturlar)
  {
    const rel = els.find((e) => e.id === 10687571);
    if (rel && !rel.tags?.building)
      for (const m of rel.members)
        if (m.role !== 'inner' && m.geometry)
          addBuilding(
            m.geometry.map(px),
            { building: 'retail', name: 'Navruz Mall', 'building:levels': '2' },
            m.ref,
          );
  }
  const RP = buildRP({
    els,
    buildings,
    roads,
    bridges,
    areas,
    names,
    crossings,
    svetofor,
    trees,
    lamps,
    fences,
    poles,
    parked,
    kerbs,
    ll,
    px,
    dist,
    area,
    inside,
    segDist,
    bGrid,
    rGrid,
    Grid,
    bDist,
    inBuilding,
    rDist,
    railDist,
    onBridge,
    inMap,
    r2,
    along,
    flat,
    inArea,
    addBuilding,
    taniqli,
    old,
    maxZ,
  });
  for (const a of RP.pave) areas.push({ k: a.k, pts: a.p, A: 0, n: '' });

  // Daraxtlarni siyraklashtirish. Eng oxirida va tasodifsiz: shahardagi boshqa narsalar joyida qoladi.
  const TREE_GAP = 11,
    sparse = [],
    sGrid = new Grid(12);
  for (const t of trees) {
    if ([...sGrid.near(t[0], t[1], TREE_GAP)].some((q) => Math.hypot(q[0] - t[0], q[1] - t[1]) < TREE_GAP))
      continue;
    sparse.push(t);
    sGrid.add(t, t[0], t[1], t[0], t[1]);
  }

  return {
    bounds: [minX, minZ, maxX, maxZ].map(r2),
    ids: new Set(buildings.map((b) => b.id)),
    rel: new Set(els.filter((e) => e.type === 'way' && e.tags?.railway === 'rail').map((e) => e.id)),
    yol: roads.reduce((m, r) => {
      if (!r.wid) return m;
      const L = m.get(r.wid) || [];
      L.w = ways.find((w) => w.id === r.wid).w;
      L.push(r);
      return m.set(r.wid, L);
    }, new Map()),
    almash: new Set(),
    names,
    roads,
    bridges,
    areas: areas.filter((a) => !a.eski),
    rails,
    crossings,
    trees: sparse,
    lamps,
    fences,
    kerbs,
    poles,
    wires,
    parked,
    buildings,
    styles: RP.styles(),
    rp: RP.rp,
    blender: RP.blender,
    soni: RP.soni,
    inBuilding,
    along,
  };
}

// ---------- ikkala bo'lak ----------
const markaz = build({
  els: osm('osm-raw.json'),
  BBOX: { s: 40.7455, w: 72.335, n: 40.77, e: 72.378 },
  seed: 60170100,
  taniqli: LANDMARKS,
});
const shimol = build({
  els: [...osm('osm-raw.json').filter((e) => e.type === 'way'), ...osm('osm-shimol.json')],
  BBOX: { s: 40.77, w: 72.335, n: 40.7915, e: 72.378 },
  seed: 60170200,
  taniqli: ESKI,
  old: markaz,
  // xaritada svetofori belgilanmagan, lekin keng ko'chalar kesishib tiqilib qoladigan chorrahalar, metrda
  svetofor: [
    [-1235, -3273, 1], // qayrilish joyi: ikki tomonga navbat bilan yonadi
    [-241, -2398],
    [-546, -2130],
    [1204, -1633],
  ],
});
// markazning shimoliy chegarasidan oshib o'tgan narsalari olinadi: u yerni endi ikkinchi bo'lak to'ldiradi
const chek = markaz.bounds[1],
  ichki = (a, n) => {
    const o = [];
    for (let i = 0; i < a.length; i += n) if (a[i + 1] >= chek) o.push(...a.slice(i, i + n));
    return o;
  };
{
  const R = markaz.rp;
  const ok = markaz.lamps.map((l) => l[1] >= chek);
  markaz.lamps = markaz.lamps.filter((_, i) => ok[i]);
  R.lampK = R.lampK.filter((_, i) => ok[i]);
  for (const [k, n] of [
    ['signals', 4],
    ['bench', 3],
    ['bin', 3],
    ['billboards', 4],
  ])
    R[k] = ichki(R[k], n);
  R.medians = R.medians.map((m) => ({ ...m, p: ichki(m.p, 2) })).filter((m) => m.p.length > 4);
}
const qosh = (k) => [...markaz[k], ...shimol[k]],
  bor = (a) => a.filter((q) => !q.eski);
const roads = [...markaz.roads.filter((r) => !markaz.almash.has(r)), ...bor(shimol.roads)],
  buildings = [...markaz.buildings, ...bor(shimol.buildings)],
  inBuilding = (x, z) => markaz.inBuilding(x, z) || shimol.inBuilding(x, z),
  styles = buildings.map((b) => b.st || 0);
const [minX, , maxX, maxZ] = markaz.bounds,
  minZ = shimol.bounds[1];
const rp = { ...markaz.rp };
for (const k of Object.keys(shimol.rp))
  if (k === 'signals')
    // svetofor fazasi chorraha raqamidan olinadi
    rp[k] = [...rp[k], ...shimol.rp[k].map((v, i) => (i % 4 === 3 ? v + 2 * markaz.rp.junctions.length : v))];
  else if (Array.isArray(rp[k])) rp[k] = [...rp[k], ...shimol.rp[k]];
const yoz = (f, d) => writeFileSync(new URL('../' + f, import.meta.url), JSON.stringify(d));
yoz('data/bino-kirish.json', [...markaz.blender, ...shimol.blender]);

const ferris = ll(40.7656089, 72.3577161).map(r2);
const out = {
  v: 1,
  bounds: [minX, minZ, maxX, maxZ],
  names: shimol.names,
  ferris,
  roads: roads.sort((a, b) => b.c - a.c).map(({ pts, drv, wid, i0, i1, eski, ...r }) => r),
  bridges: markaz.bridges,
  areas: qosh('areas').map((a) => ({ k: a.k, p: flat(a.pts), n: a.n })),
  rails: qosh('rails').map(flat),
  crossings: qosh('crossings'),
  trees: qosh('trees').flat(),
  lamps: qosh('lamps').flat(),
  fences: qosh('fences').flat(),
  kerbs: qosh('kerbs'),
  poles: qosh('poles'),
  wires: qosh('wires'),
  parked: qosh('parked').flat(),
  buildings: buildings.map((b) => [b.lm ? b.k + 10 : b.k, r2(b.h), b.lv, ...flat(b.p)]),
  styles,
};
mkdirSync(new URL('../public/', import.meta.url), { recursive: true });
console.log(
  'kokalamzor',
  ekish(out, rp, JSON.parse(readFileSync(new URL('../public/models/b/manifest.json', import.meta.url)))),
);
yoz('public/rp.json', rp);
const s = JSON.stringify(out);
writeFileSync(new URL('../public/andijon.json', import.meta.url), s);
const cnt = [0, 0, 0, 0];
buildings.forEach((b) => cnt[b.k]++);
console.log(
  'uslublar',
  styles.reduce((o, v) => ((o[v] = (o[v] || 0) + 1), o), {}),
);
let onRoad = 0;
for (const r of roads)
  if (r.c <= 3)
    markaz.along(r.pts, 5, 0, 0, (x, z) => {
      if (inBuilding(x, z)) onRoad++;
    });
console.log({
  MB: (s.length / 1e6).toFixed(2),
  olcham: [r2(maxX - minX), r2(maxZ - minZ)],
  binolar: buildings.length,
  turi: cnt,
  yollar: roads.length,
  daraxt: out.trees.length / 4,
  chiroq: out.lamps.length / 3,
  devor: out.fences.length / 5,
  bordyur: out.kerbs.length / 5,
  ustun: out.poles.length / 3,
  mashina: out.parked.length / 4,
  otish: out.crossings.length,
  maydon: out.areas.length,
  'yol binoda (nuqta)': onRoad,
});
console.log(out.bridges.map((b) => [b.h.length, Math.max(...b.h)]));
