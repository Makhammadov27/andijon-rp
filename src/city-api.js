// Andijon RP loyihasiga ulash uchun tashqi interfeys: window.AndijonCity
export function cityApi({ d, rp, manifest, map, world, teleport, state }) {
  const L = new Map(),
    byId = new Map(rp.businesses.map((b) => [b.id, b])),
    KEY = 'ad-egalik',
    emit = (n, v) => (L.get(n) || []).forEach((f) => f(v));
  let own = {};
  try {
    own = JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {}
  for (const [k, v] of Object.entries(own)) if (byId.has(k)) byId.get(k).ownership.owner = v;
  return {
    version: 1,
    seed: rp.seed,
    bounds: d.bounds,
    origin: { lat: 40.75775, lon: 72.3565 },
    landmarks: rp.landmarks,
    businesses: rp.businesses,
    teleports: rp.teleports,
    spawn: rp.spawn,
    toLatLon: (x, z) => ({
      lat: 40.75775 - z / 111050,
      lon: 72.3565 + x / (111320 * Math.cos((40.75775 * Math.PI) / 180)),
    }),
    fromLatLon: (lat, lon) => ({
      x: (lon - 72.3565) * 111320 * Math.cos((40.75775 * Math.PI) / 180),
      z: (40.75775 - lat) * 111050,
    }),
    getBusiness: (id) => byId.get(id) || null,
    byType: (t) => rp.businesses.filter((b) => b.type === t),
    modelUrl: (id) => (manifest[id] ? `models/b/${id}.glb` : null),
    nearest(x, z, R = 60, type) {
      let best = null,
        bd = R;
      for (const b of rp.businesses) {
        if (type && b.type !== type) continue;
        const e = Math.hypot(b.interaction.p[0] - x, b.interaction.p[1] - z);
        if (e < bd) {
          bd = e;
          best = b;
        }
      }
      return best;
    },
    setOwner(id, owner) {
      const b = byId.get(id);
      if (!b) return false;
      b.ownership.owner = owner;
      owner ? (own[id] = owner) : delete own[id];
      try {
        localStorage.setItem(KEY, JSON.stringify(own));
      } catch {}
      emit('owner', b);
      return true;
    },
    groundHeight: (x, z, y = 0) => map.ground(x, z, y),
    isInsideBuilding: (x, z) => !!map.inside(x, z),
    nearestRoad: (x, z, r) => map.nearestRoad(x, z, r),
    teleport,
    get player() {
      return state();
    },
    setLabels: (v) => {
      world.showLabels = v;
    },
    on(n, f) {
      L.has(n) || L.set(n, []);
      L.get(n).push(f);
      return () =>
        L.set(
          n,
          L.get(n).filter((q) => q !== f),
        );
    },
    emit,
  };
}
