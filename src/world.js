import { ajrat, qachon, qozgalmas, shadowOnly, soyaQutisi, soyaYangila } from './soya.js';
import * as THREE from 'three';
import { PARKED, parkedKind } from './cars.js';
import { TALL } from './trees.js';
import { EKIN, KATAK, ekinlar, maysa } from './kokalam.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { noiseTexture, signTexture } from './textures.js';
import {
  C,
  hash,
  groundFlat,
  Solid,
  styleOf,
  addBuilding,
  addFence,
  addKerb,
  addMedian,
  addPipe,
  addAriq,
  buildBridge,
} from './citygeo.js';
import { trunk, box, lampGeos, propGeos, rastaGeos, orindiqGeo, Signals, fountain } from './street.js';
import { RASTA, ORDER, SELLER } from './rasta.js';
import { Signs, tileSigns } from './signs.js';
import { Landmarks } from './landmarks.js';
import { Weather, GREY } from './weather.js';
import { Room, roomKind } from './interior.js';
import { tibKind } from './tibbiyot.js';
import { servisKind } from './servis.js';
import { idoraKind } from './idora.js';
import { madaniyatKind } from './madaniyat.js';
import { shoxKind } from './shoxobcha.js';
import { birlashtir, uzoqKuzov, yaqinKuzov } from './kuzov.js';

const TILE = 160,
  TMP = new THREE.Color();

export const TIMES = {
  day: {
    label: 'Kunduz',
    sun: [0.62, 0.66, 0.42],
    sunC: 0xffe9cb,
    sunI: 4.3,
    hemi: [0xccd8e4, 0xa08d70, 1.35],
    top: 0x1f66bd,
    hor: 0xcfe0ec,
    fog: 0xc6d5e0,
    night: 0,
    mount: 0x8fa3b8,
    gnd: 0x5d564b,
    cloud: 0xffffff,
    expo: 0.92,
  },
  dusk: {
    label: 'Oqshom',
    sun: [-0.9, 0.2, 0.3],
    sunC: 0xffa45e,
    sunI: 3.3,
    hemi: [0x8f9ccb, 0x7a5f50, 0.95],
    top: 0x33477f,
    hor: 0xf0ab78,
    fog: 0xc99a80,
    night: 0.35,
    mount: 0x7d708e,
    gnd: 0x3f342d,
    cloud: 0xffc09a,
    expo: 0.92,
  },
  night: {
    label: 'Tun',
    sun: [0.4, 0.7, -0.5],
    sunC: 0x9db7ff,
    sunI: 0.6,
    hemi: [0x5a6c9c, 0x4a4038, 1.2],
    top: 0x060b1a,
    hor: 0x1f2942,
    fog: 0x161d33,
    night: 1,
    mount: 0x121829,
    gnd: 0x0c0d12,
    cloud: 0x2c3652,
    expo: 1.15,
  },
};
const U = {
  night: { value: 0 },
  top: { value: new THREE.Color() },
  hor: { value: new THREE.Color() },
  gnd: { value: new THREE.Color() },
  sunC: { value: new THREE.Color() },
  t: { value: 0 },
  dir: { value: new THREE.Vector3(0, 1, 0) },
  fogc: { value: new THREE.Color() },
  alt: { value: 0 },
  wet: { value: 0 },
  rain: { value: 0 },
  cover: { value: 0 },
  haze: { value: 0 },
};

// Dunyo koordinatasidagi normalni teksturadan burish
function groundMaterial(a, d) {
  const M = maysa(d),
    zt = new THREE.DataTexture(M.data, M.w, M.h, THREE.RedFormat);
  zt.unpackAlignment = 1;
  zt.minFilter = zt.magFilter = THREE.LinearFilter;
  zt.needsUpdate = true;
  const m = new THREE.MeshLambertMaterial({
    vertexColors: true,
    depthWrite: false,
    stencilWrite: true,
    stencilRef: 1,
    stencilFunc: THREE.NotEqualStencilFunc,
    stencilZPass: THREE.ReplaceStencilOp,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      uC: { value: a.gc },
      uM: { value: a.gn },
      uZ: { value: zt },
      uZk: { value: new THREE.Vector4(M.x0, M.z0, 1 / (M.w * KATAK), 1 / (M.h * KATAK)) },
      uHor: U.hor,
      uTop: U.top,
      uWet: U.wet,
      uRain: U.rain,
      uT: U.t,
    });
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float lay; varying vec3 vW; varying float vL;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vL = lay;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
      precision highp sampler2DArray; varying vec3 vW; varying float vL; uniform sampler2DArray uC, uM; uniform vec3 uHor, uTop; uniform float uWet, uRain, uT; uniform sampler2D uZ; uniform vec4 uZk; vec3 gN; float gRef, gWet = 0.;
      // o'rilgan maysa: bir tekis yashil, o'roq izi yo'l-yo'l
      vec3 maysa(vec2 p, float mac){ vec3 t = texture(uC, vec3(p / 3., 3.)).rgb; float l = mix(dot(t, vec3(.3, .6, .1)), dot(textureLod(uC, vec3(p, 3.), 9.).rgb, vec3(.3, .6, .1)), .3), e = dot(p, vec2(.8, .6)) / 1.7, w = fwidth(e), st = clamp(sin(e * 3.14159) / (w * 3. + .12), -1., 1.) * smoothstep(.7, .15, w);
        return mix(t, vec3(.42, .79, .17) * l, .86) * (1.2 + .085 * st) * (.84 + .16 * mac); }`,
      )
      .replace(
        '#include <color_fragment>',
        `float L = floor(vL + .5), T = L > 8.5 ? 4. : L > 7.5 ? 2. : L > 6.5 ? 3. : L > 5.5 ? 0. : L; bool chiz = L > 5.5 && L < 6.5, yum = L > 6.5 && L < 8.5; float sc = T < .5 ? 4. : T < 1.5 ? 2.4 : T < 2.5 ? 5. : T < 3.5 ? 3. : T < 4.5 ? 4. : 3.;
        vec2 uv = vW.xz / sc; vec3 a = texture(uC, vec3(uv, T)).rgb, nn = texture(uM, vec3(uv, T)).xyz * 2. - 1.;
        float mac = dot(texture(uC, vec3(vW.xz * .0131, 2.)).rgb, vec3(.33)) / .2, mac2 = 1.;
        if (L < .5) a = mix(textureLod(uC, vec3(uv, 0.), 9.).rgb, a, .42) * (.9 + .1 * mac); else a *= .72 + .28 * mac;
        if (L > 6.5 && L < 7.5) a = maysa(vW.xz, mac);
        if (L > 7.5 && L < 8.5) a = mix(a * vec3(.34, .29, .25), mix(vec3(.05, .11, .025), vColor.rgb, .62) * (.75 + .25 * mac), smoothstep(45., 150., length(vW - cameraPosition)));
        if (L > 8.5) { vec2 g = vW.xz * vec2(1.25, 2.5); g.x += .5 * mod(floor(g.y), 2.); vec2 i = floor(g), f = min(fract(g), 1. - fract(g)) / vec2(1.25, 2.5), fw = fwidth(vW.xz); float j = smoothstep(.016 + fw.x, .004, min(f.x, f.y)) * smoothstep(.12, .03, max(fw.x, fw.y)), h = fract(sin(dot(i, vec2(12.98, 78.2))) * 43758.5); a *= vColor.rgb * mix(1., .78 + .34 * h, smoothstep(.3, .06, max(fw.x, fw.y))) * (1. - .5 * j); }
        if (L > 1.5 && L < 2.5) { float gn = dot(texture(uC, vec3(vW.xz * .0063 + .4, 2.)).rgb, vec3(.33)) / .2 * .6 + dot(texture(uC, vec3(vW.zx * .047, 2.)).rgb, vec3(.33)) / .2 * .4; a = mix(a * vColor.rgb, maysa(vW.xz, mac) * vec3(.98, .93, .95), .94 * smoothstep(.56, .76, gn));
          a = mix(a, maysa(vW.xz, mac), smoothstep(.34, .5, texture(uZ, (vW.xz - uZk.xy) * uZk.zw).r + (gn - 1.) * .3)); }
        if (chiz) { float w = texture(uC, vec3(vW.xz * .31, 0.)).r * 9. * (.5 + .5 * mac2); a = mix(a * 1.1, vColor.rgb * (.62 + .1 * mac), smoothstep(.55, .9, w)); } else if (L < 1.5 || L > 2.5 && L < 7.5) a *= vColor.rgb;
        diffuseColor.rgb = a; float far = clamp(1. - length(vW - cameraPosition) / 70., 0., 1.); gN = normalize(vec3(nn.x * far, 1.25, -nn.y * far)); gRef = L < .5 ? 1. : chiz ? .8 : .25;
        if (uWet > .01) { float hard = L < 1.5 || L > 3.5 && L < 4.5 || L > 5.5 && !yum ? 1. : .25, pn = dot(texture(uC, vec3(vW.xz * .021 + .7, 2.)).rgb, vec3(.33)) / .2, pud = smoothstep(.98, 1.2, pn) * hard;
          gWet = uWet * hard * mix(.5, 1., pud); diffuseColor.rgb *= 1. - .48 * uWet * mix(.7, 1., hard); vec3 flat3 = vec3(0., 1., 0.);
          float nd = length(vW - cameraPosition); if (uRain > .01 && nd < 22.) { vec2 rc = vW.xz * 2.6, ri = floor(rc), rf = fract(rc) - .5; float rh = fract(sin(dot(ri, vec2(12.98, 78.2))) * 43758.5), rp = fract(uT * 1.5 + rh * 9.), rd = length(rf) - rp * .42; flat3.xz += rf * smoothstep(.07, 0., abs(rd)) * (1. - rp) * 2.2 * uRain * (1. - nd / 22.); }
          gN = normalize(mix(gN, flat3, uWet * mix(.55, .97, pud) * hard)); }`,
      )
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(gN, 0.)).xyz);')
      .replace(
        '#include <opaque_fragment>',
        'vec3 vd = normalize(cameraPosition - vW); float fr = pow(1. - clamp(dot(vd, gN), 0., 1.), 5.); outgoingLight += uHor * fr * .16 * gRef; if (gWet > 0.) { vec3 rr = reflect(-vd, gN); vec3 rs = mix(uHor, uTop, sqrt(max(rr.y, 0.))); outgoingLight = mix(outgoingLight, rs * .8, gWet * (.04 + .82 * pow(1. - clamp(dot(vd, gN), 0., 1.), 3.6))); }\n#include <opaque_fragment>',
      );
  };
  return m;
}
// Bino va devor tagidagi yumshoq qorong'ilik
function contactShade(d) {
  const p = [],
    c = [],
    ix = [];
  let n = 0;
  const T = new Map(),
    tri = (x, z, a) => {
      const q = Math.floor(x / 150) * 1000 + Math.floor(z / 150);
      let l = T.get(q);
      l || T.set(q, (l = []));
      for (const v of a) l.push(v);
    };
  const strip = (ax, az, bx, bz, w, k) => {
    const l = Math.hypot(bx - ax, bz - az);
    if (l < 0.3) return;
    const nx = ((bz - az) / l) * w,
      nz = (-(bx - ax) / l) * w;
    p.push(ax, 0, az, bx, 0, bz, bx + nx, 0, bz + nz, ax + nx, 0, az + nz);
    c.push(k, k, 1, 1);
    tri(ax, az, [n, n + 1, n + 2, n, n + 2, n + 3]);
    n += 4;
  };
  for (const b of d.buildings) {
    if (b[0] === 3) continue;
    const w = Math.min(2.4, 0.9 + b[1] * 0.12);
    for (let i = 3; i < b.length; i += 2) {
      const j = i + 2 < b.length ? i + 2 : 3;
      strip(b[i], b[i + 1], b[j], b[j + 1], w, 0.42);
    }
  }
  const F = d.fences;
  for (let i = 0; i < F.length; i += 5) {
    strip(F[i], F[i + 1], F[i + 2], F[i + 3], 0.8, 0.5);
    strip(F[i + 2], F[i + 3], F[i], F[i + 1], 0.8, 0.5);
  }
  const P = d.parked;
  for (let i = 0; i < P.length; i += 4) {
    const s = Math.sin(P[i + 2]),
      q = Math.cos(P[i + 2]),
      at = (f, l) => [P[i] + s * f + q * l, P[i + 1] + q * f - s * l];
    for (const [o, k] of [[0, 0.22]]) {
      const A = [at(2, 0.75), at(2, -0.75), at(-2, -0.75), at(-2, 0.75)],
        B = [at(2.5, 1.2), at(2.5, -1.2), at(-2.5, -1.2), at(-2.5, 1.2)],
        z = n;
      for (const v of [...A, ...B]) p.push(v[0], 0, v[1]);
      c.push(k, k, k, k, 1, 1, 1, 1);
      ix.length = 0;
      ix.push(z, z + 1, z + 2, z, z + 2, z + 3);
      for (let e = 0; e < 4; e++) {
        const f = (e + 1) % 4;
        ix.push(z + e, z + f, z + 4 + f, z + e, z + 4 + f, z + 4 + e);
      }
      tri(P[i], P[i + 1], ix);
      n += 8;
    }
  }
  const pa = new THREE.Float32BufferAttribute(p, 3),
    ka = new THREE.Float32BufferAttribute(c, 1),
    out = new THREE.Group();
  const mt = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.MultiplyBlending,
    premultipliedAlpha: true,
    vertexShader:
      'attribute float k; varying float v; varying float z; void main(){ v = k; vec4 q = modelViewMatrix * vec4(position, 1.); z = length(q.xyz); gl_Position = projectionMatrix * q; }',
    fragmentShader:
      'varying float v; varying float z; void main(){ float f = mix(1., v + (1. - v) * (1. - (1. - v) * .0), clamp(1.3 - z / 170., 0., 1.)); gl_FragColor = vec4(vec3(f), 1.); }',
  });
  mt.transparent = false;
  for (const l of T.values()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', pa);
    g.setAttribute('k', ka);
    g.setIndex(l);
    const b = new THREE.Box3(),
      v = new THREE.Vector3();
    for (const i of l) b.expandByPoint(v.fromBufferAttribute(pa, i));
    g.boundingSphere = b.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(g, mt);
    m.renderOrder = 2;
    m.matrixAutoUpdate = false;
    out.add(m);
  }
  // shader 221 metrda butunlay so'ndiradi: undan uzoqdagi bo'laklar chizilmaydi
  out.userData.near = (cam) => {
    for (const m of out.children) {
      const { center: c, radius: r } = m.geometry.boundingSphere;
      m.visible = (c.x - cam.x) ** 2 + (c.z - cam.z) ** 2 + cam.y ** 2 < (r + 225) ** 2;
    }
  };
  return out;
}
function facadeMaterial(tex) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uA: { value: tex }, uNight: U.night, uHor: U.hor, uTop: U.top, uGnd: U.gnd });
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec4 auv; varying vec4 vA; varying vec3 vW; varying vec3 vN;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = auv; vW = position; vN = normal;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nprecision highp sampler2DArray; varying vec4 vA; varying vec3 vW; varying vec3 vN; uniform sampler2DArray uA; uniform float uNight; uniform vec3 uHor, uTop, uGnd;',
      )
      .replace(
        '#include <color_fragment>',
        `float L = floor(vA.z + .5); vec4 tx = texture(uA, vec3(vA.xy * .25, L)); float wl = step(abs(vN.y), .5);
        float dirt = dot(texture(uA, vec3((vW.xz + vW.zx * .3) * .021 + vW.y * .03, 8.)).rgb, vec3(.33)) / .45;
        diffuseColor.rgb = tx.rgb * mix(vColor.rgb, vec3(1.), tx.a) * mix(1., .62 + .38 * dirt, .8) * mix(1., mix(.62, 1., smoothstep(-.1, 2.1, vW.y)), wl);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `vec2 cell = floor(vA.xy); float hh = fract(sin(dot(cell, vec2(12.9898, 78.233)) + floor(vA.w + .5) * 3.17) * 43758.5453);
        float lit = tx.a * step(L > 2.5 ? .25 : .56, hh) * uNight; totalEmissiveRadiance += lit * mix(vec3(1., .62, .28), vec3(.85, .92, 1.), step(.86, hh)) * (.6 + .5 * hh) * (.55 + .45 * smoothstep(0., .6, fract(vA.y)));`,
      )
      .replace(
        '#include <opaque_fragment>',
        `if (tx.a > .01) { vec3 vd = normalize(vW - cameraPosition), N = normalize(vN + vec3(hh - .5, (fract(hh * 7.) - .5) * .5, fract(hh * 13.) - .5) * .05), r = reflect(vd, N); float fr = .10 + .75 * pow(1. - abs(dot(vd, N)), 3.5);
        vec3 sk = r.y > 0. ? mix(uHor, uTop, pow(r.y, .55)) : uGnd; sk *= mix(.42, 1., smoothstep(.02, .22, r.y + .05 * sin(r.x * 23. + r.z * 17.))); outgoingLight = mix(outgoingLight, sk * 1.15, fr * tx.a * (1. - lit * .7)); }\n#include <opaque_fragment>`,
      );
  };
  return m;
}

// ---------- daraxt va chiroq ----------
const IMP = [10.11, 13.73, 7.19, 10.77]; // Blender'dagi rasm o'lchami (metr)
function treeMaterial(map, board, past) {
  const m = new THREE.MeshLambertMaterial({
    map,
    vertexColors: true,
    side: board ? THREE.FrontSide : THREE.DoubleSide,
    alphaTest: 0.42,
  });
  m.customProgramCacheKey = () => `barg${+!!board}${+!!past}`; // shader matni argumentga bog'liq
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uT: U.t, uSun: U.sunC });
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uT; varying vec3 vTint; varying vec3 vP;',
      )
      .replace(
        '#include <beginnormal_vertex>',
        board
          ? `vec3 ip = instanceMatrix[3].xyz; vec2 cd = normalize(cameraPosition.xz - ip.xz); vec3 objectNormal = vec3(cd.x * .45, .8, cd.y * .45);`
          : '#include <beginnormal_vertex>\nobjectNormal = normalize(objectNormal + vec3(0., position.y > 1.5 ? .75 : 0., 0.));',
      )
      .replace(
        '#include <defaultnormal_vertex>',
        board ? 'vec3 transformedNormal = normalMatrix * objectNormal;' : '#include <defaultnormal_vertex>',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvP = position; vec3 o = instanceMatrix[3].xyz; float hv = fract(sin(dot(floor(o.xz), vec2(12.98, 78.2))) * 43758.5); vTint = mix(vec3(.86, .92, .86), vec3(1.12, 1.06, .96), hv); float sw = max(position.y - 2., 0.) * .006; transformed.x += sin(uT * 1.3 + o.x + position.y * .7) * sw; transformed.z += cos(uT * 1.1 + o.z + position.x) * sw;`,
      )
      .replace(
        '#include <project_vertex>',
        board
          ? 'float sc = length(instanceMatrix[0].xyz); vec3 wp = ip + vec3(cd.y * position.x * sc, position.y * length(instanceMatrix[1].xyz), -cd.x * position.x * sc); vec4 mvPosition = viewMatrix * vec4(wp, 1.); gl_Position = projectionMatrix * mvPosition;'
          : '#include <project_vertex>',
      )
      .replace(
        '#include <worldpos_vertex>',
        board ? 'vec4 worldPosition = vec4(wp, 1.);' : '#include <worldpos_vertex>',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vP; varying vec3 vTint; uniform vec3 uSun;',
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>\n{ vec2 q = vMapUv * vec2(2048., ${past ? '1024.' : '1536.'}), a = dFdx(q), b = dFdy(q); float lod = max(0., .5 * log2(max(dot(a, a), dot(b, b)))); diffuseColor.a *= 1. + lod * .24; } diffuseColor.rgb *= ${past ? 'mix(vec3(1.), vTint, .6);' : 'vTint; if (vP.y < 1.2 && abs(vP.x) < .5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .77, .72), .88 * smoothstep(1.2, 1.12, vP.y));'}`,
      )
      .replace(
        '#include <normal_fragment_begin>',
        'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;',
      )
      .replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance += diffuseColor.rgb * (uSun * .10 + .05);',
      );
  };
  return m;
}
function impostor(k) {
  const S = IMP[k],
    g = new THREE.BufferGeometry(),
    e = 0.003,
    u0 = k * 0.25 + e,
    u1 = (k + 1) * 0.25 - e,
    v0 = 1 - 1024 / 1536 - e,
    v1 = e;
  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [-S / 2, -0.05, 0, S / 2, -0.05, 0, S / 2, S - 0.05, 0, -S / 2, S - 0.05, 0],
      3,
    ),
  );
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v1], 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(12).fill(1), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}

// Kamera ko'radigan sektor (tepadan qaraganda). Pastga tik qaralsa sektor yo'q: hammasi ko'rinadi
class View {
  constructor() {
    Object.assign(this, { x: 0, z: 0, sin: 0, cos: 1, half: 4, yaw: 0, v: new THREE.Vector3() });
  }
  // q: yangilanishlar orasida kamera burilishiga zaxira (radian)
  set(cam, q) {
    this.x = cam.position.x;
    this.z = cam.position.z;
    const f = cam.getWorldDirection(this.v),
      yaw = (this.yaw = Math.atan2(f.x, f.z)),
      sy = Math.sin(yaw),
      cy = Math.cos(yaw),
      t = Math.tan((cam.fov * Math.PI) / 360);
    let half = 0;
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        this.v.set(a * t * cam.aspect, b * t, -1).applyQuaternion(cam.quaternion);
        const k = this.v.x * sy + this.v.z * cy;
        half = Math.max(half, k < 0.05 ? 4 : Math.abs(Math.atan2(this.v.x * cy - this.v.z * sy, k)));
      }
    this.half = half + q;
    this.sin = sy;
    this.cos = cy;
    return this;
  }
  // markazi (x, z), radiusi r bo'lgan narsa ko'rinishi mumkinmi
  sees(x, z, r) {
    if (this.half > 2.6) return true;
    const dx = x - this.x,
      dz = z - this.z,
      d = Math.sqrt(dx * dx + dz * dz);
    if (d < r + 14) return true;
    const a = Math.abs(Math.atan2(dx * this.cos - dz * this.sin, dx * this.sin + dz * this.cos));
    return a < this.half + Math.asin(Math.min(1, r / d));
  }
}
const SLACK = 0.22, // sektor zaxirasi, kamera shuncha burilsa qayta tanlanadi
  SHADOW = 115; // bundan uzoqdagining soyasi soya xaritasiga tushmaydi

// Yer to'ri butun shaharniki. Har kadrda faqat ko'rinadigan bo'laklari chiziladi.
// Uchburchaklar tartibi saqlanadi: ustki qatlam oldin chiziladi.
class Ground {
  constructor(mesh) {
    const S = (this.S = 100),
      g = mesh.geometry,
      P = g.attributes.position.array,
      I = (this.I = g.index.array),
      n = I.length / 3,
      ids = new Map(),
      cell = new Uint16Array(n);
    this.C = [null]; // 0: katta uchburchaklar, doim chiziladi
    for (let i = 0; i < n; i++) {
      const [a, b, c] = [I[i * 3] * 3, I[i * 3 + 1] * 3, I[i * 3 + 2] * 3],
        x0 = Math.min(P[a], P[b], P[c]),
        x1 = Math.max(P[a], P[b], P[c]),
        z0 = Math.min(P[a + 2], P[b + 2], P[c + 2]),
        z1 = Math.max(P[a + 2], P[b + 2], P[c + 2]);
      if (x1 - x0 > S || z1 - z0 > S) continue;
      const u = Math.floor((x0 + x1) / 2 / S),
        w = Math.floor((z0 + z1) / 2 / S),
        k = u * 10007 + w;
      let q = ids.get(k);
      if (!q) {
        ids.set(k, (q = this.C.length));
        this.C.push([(u + 0.5) * S, (w + 0.5) * S]);
      }
      cell[i] = q;
    }
    // bir katakdagi ketma-ket uchburchaklar bitta bo'lak: [katak, boshi, oxiri]
    const run = [];
    for (let i = 0, s = 0; i < n; i++)
      if (i + 1 === n || cell[i + 1] !== cell[i]) {
        run.push(cell[i], s * 3, (i + 1) * 3);
        s = i + 1;
      }
    this.run = new Uint32Array(run);
    this.on = new Uint8Array(this.C.length);
    this.near = new Uint32Array(run.length / 3);
    this.at = [1e9, 1e9, 0];
    this.yaw = 1e9;
    this.out = new Uint32Array(I.length);
    this.g = g;
    g.setIndex(new THREE.BufferAttribute(this.out, 1).setUsage(THREE.DynamicDrawUsage));
  }
  update(view, R) {
    const { C, on, run, near, at, S, I, out } = this,
      moved = Math.hypot(view.x - at[0], view.z - at[1]) > 40 || Math.abs(R - at[2]) > 40;
    if (!moved && this.half === view.half > 2.6 && Math.abs(wrapA(view.yaw - this.yaw)) < SLACK * 0.8) return;
    on[0] = 1;
    if (moved) {
      this.at = [view.x, view.z, R];
      for (let i = 1; i < C.length; i++)
        on[i] = Math.hypot(C[i][0] - view.x, C[i][1] - view.z) < R + S * 1.42 + 80 ? 1 : 0;
      let n = 0;
      for (let i = 0; i < run.length; i += 3) if (on[run[i]]) near[n++] = i;
      this.n = n;
    }
    this.yaw = view.yaw;
    this.half = view.half > 2.6;
    // 40 m siljiguncha o'zgarmaydi, shuning uchun radiusga zaxira qo'shiladi
    for (let i = 1; i < C.length; i++) on[i] = view.sees(C[i][0], C[i][1], S * 1.42 + 45) ? 1 : 0;
    let m = 0;
    for (let i = 0; i < this.n; i++) {
      const t = near[i];
      if (on[run[t]]) for (let j = run[t + 1], e = run[t + 2]; j < e; j++) out[m++] = I[j];
    }
    const q = this.g.index;
    q.clearUpdateRanges();
    q.addUpdateRange(0, m);
    q.needsUpdate = true;
    this.g.setDrawRange(0, m);
  }
}
const wrapA = (a) => ((((a + Math.PI) % 6.28319) + 6.28319) % 6.28319) - Math.PI;

class Scatter {
  // kamera atrofidagi obyektlarni oz sonli chizishda ko'rsatadi; lods = [[geo, mat, soya], ...]
  constructor(scene, data, stride, kinds, max, dist, look) {
    Object.assign(this, { data, stride, dist, look, cells: new Map(), last: [1e9, 1e9] });
    for (let i = 0; i < data.length; i += stride) {
      const k = Math.floor(data[i] / 60) * 10007 + Math.floor(data[i + 1] / 60),
        q = this.cells.get(k);
      q ? q.push(i) : this.cells.set(k, [i]);
    }
    this.m = kinds.map((lods) =>
      lods.map((parts, l) => {
        let im;
        return parts.map(([g, mat, sh]) => {
          const m = new THREE.InstancedMesh(g, mat, max[l]);
          im ? (m.instanceMatrix = im) : (im = m.instanceMatrix);
          const u = m.userData;
          u.n = u.sh = m.count = 0;
          m.matrixAutoUpdate = false;
          m.castShadow = !!sh;
          m.receiveShadow = false;
          if (sh === 2) shadowOnly(m, () => u.sh > 0);
          else
            qachon(
              m,
              () => u.n > 0,
              () => u.sh > 0,
            );
          if (sh) {
            // soyaga orqadagilar ham kerak, ekranga esa yo'q
            m.onBeforeShadow = () => {
              m.count = u.sh;
            };
            m.onAfterShadow = () => {
              m.count = u.n;
            };
          }
          scene.add(qozgalmas(m));
          return m;
        });
      }),
    );
  }
  update(view, R, force) {
    if (this.last[0] === 1e9) soyaYangila();
    const { x, z } = view,
      still = !force && Math.hypot(x - this.last[0], z - this.last[1]) < 9;
    if (still && this.last[3] === view.half > 2.6 && Math.abs(wrapA(view.yaw - this.last[2])) < SLACK * 0.8)
      return;
    this.last = still
      ? [this.last[0], this.last[1], view.yaw, view.half > 2.6]
      : [x, z, view.yaw, view.half > 2.6];
    const D = this.data,
      S = this.stride,
      n = this.m.map((l) => l.map(() => 0)),
      G = this.m.map((l) => l.map(() => [[], [], []])), // ko'rinadigan yaqin, faqat soyasi kerak, ko'rinadigan uzoq
      near = still ? this.near : (this.near = []);
    if (!still) {
      for (let i = Math.floor((x - R) / 60); i <= Math.floor((x + R) / 60); i++)
        for (let j = Math.floor((z - R) / 60); j <= Math.floor((z + R) / 60); j++)
          for (const o of this.cells.get(i * 10007 + j) || []) {
            const dx = D[o] - x,
              dz = D[o + 1] - z,
              d = Math.sqrt(dx * dx + dz * dz);
            if (d > R) continue;
            near.push([d, o]);
          }
      near.sort((a, b) => a[0] - b[0]); // yaqini birinchi: ortidagilar bekorga bo'yalmaydi
    }
    for (const [d, o] of near) {
      const q = this.look(D, o),
        L = this.m[q[0]];
      let l = 0;
      while (l < L.length - 1 && d > this.dist[l]) l++;
      const see = view.sees(D[o], D[o + 1], 9 + (this.wide || 0));
      if (d > SHADOW ? see : see || L[l].some((m) => m.castShadow))
        G[q[0]][l][d > SHADOW ? 2 : see ? 0 : 1].push([o, q]);
    }
    const put = (o, [k, a, s, tall = 1, y = 0], l) => {
      const P = this.m[k][l],
        q0 = n[k][l];
      if (q0 >= P[0].instanceMatrix.count) return;
      n[k][l]++;
      const c = Math.cos(a) * s,
        h = Math.sin(a) * s,
        e = P[0].instanceMatrix.array,
        q = q0 * 16;
      e[q] = c;
      e[q + 1] = 0;
      e[q + 2] = -h;
      e[q + 3] = 0;
      e[q + 4] = 0;
      e[q + 5] = s * tall;
      e[q + 6] = 0;
      e[q + 7] = 0;
      e[q + 8] = h;
      e[q + 9] = 0;
      e[q + 10] = c;
      e[q + 11] = 0;
      e[q + 12] = D[o];
      e[q + 13] = y;
      e[q + 14] = D[o + 1];
      e[q + 15] = 1;
      if (this.tint) this.tint(P, q0, D, o);
    };
    this.m.forEach((L, k) =>
      L.forEach((P, l) => {
        const g = G[k][l],
          c = g.map((Q) => {
            for (const [o, q] of Q) put(o, q, l);
            return n[k][l];
          });
        P.forEach((m) => {
          m.userData.sh = c[1];
          m.userData.n = m.count = g[2].length ? c[2] : c[0];
          for (const a of [m.instanceMatrix, m.instanceColor])
            if (a) {
              a.clearUpdateRanges();
              a.addUpdateRange(0, c[2] * a.itemSize);
              a.needsUpdate = true;
            }
          if ((m.visible = c[2] > 0) && !m.userData.own) {
            m.userData.own = true;
            ajrat(m);
          }
        });
      }),
    );
  }
}

function ferris([x, z]) {
  const g = new THREE.Group(),
    w = new THREE.Group(),
    R = 15,
    H = 18,
    st = new THREE.MeshLambertMaterial({ color: 0xf2f2ee });
  for (const s of [1.3, -1.3]) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(R, 0.16, 5, 40), st);
    t.position.z = s;
    w.add(t);
  }
  const spoke = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, R * 2, 0.12), st, 16),
    m = new THREE.Matrix4();
  for (let i = 0; i < 16; i++) {
    m.makeRotationZ(((i % 8) * Math.PI) / 8);
    m.setPosition(0, 0, i < 8 ? 1.3 : -1.3);
    spoke.setMatrixAt(i, m);
  }
  w.add(spoke);
  const cabs = [];
  for (let i = 0; i < 16; i++) {
    const c = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 0.8, 1.7, 8),
      new THREE.MeshLambertMaterial({ color: [0xd23b32, 0xf0b429, 0x2c78c4, 0x3a9d5d][i % 4] }),
    );
    c.userData.a = (i / 16) * 6.2832;
    g.add(c);
    cabs.push(c);
  }
  w.position.y = H;
  g.add(w);
  for (const s of [2.4, -2.4])
    for (const q of [1, -1]) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.4, Math.hypot(H, 7), 0.4), st);
      l.position.set(q * 3.5, H / 2, s);
      l.rotation.z = q * Math.atan2(7, H);
      g.add(l);
    }
  g.position.set(x, 0, z);
  g.rotation.y = 0.6;
  g.traverse((o) => {
    o.castShadow = true;
  });
  g.userData.tick = (t) => {
    w.rotation.z = t * 0.05;
    for (const c of cabs) {
      const a = c.userData.a + t * 0.05;
      c.position.set(Math.cos(a) * R, H + Math.sin(a) * R - 1.1, 0);
    }
  };
  g.userData.tick(0);
  return g;
}

function sky(noise) {
  const u = {
    top: U.top,
    hor: U.hor,
    gnd: U.gnd,
    sunC: U.sunC,
    night: U.night,
    t: U.t,
    mount: { value: new THREE.Color() },
    fogc: U.fogc,
    alt: U.alt,
    cover: U.cover,
    haze: U.haze,
    cloud: { value: new THREE.Color() },
    sun: { value: new THREE.Vector3() },
    n: { value: noise },
  };
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    side: THREE.BackSide,
    depthWrite: false,
    depthFunc: THREE.LessEqualDepth,
    stencilWrite: true,
    stencilRef: 1,
    stencilFunc: THREE.NotEqualStencilFunc,
    fog: false,
    vertexShader:
      'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 top, hor, mount, sun, sunC, gnd, cloud; uniform float night, t, alt, cover, haze; uniform vec3 fogc; uniform sampler2D n;
      float h1(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float N(vec2 p){ return (texture2D(n, p).r - .59) * 2.6; }
      void main(){ vec3 v = normalize(d); float y = max(v.y, 0.); vec3 c = mix(hor, top, pow(y, .5));
        float s = max(dot(v, normalize(sun)), 0.); vec3 gl = sunC * (pow(s, 1400.) * 14. + pow(s, 60.) * .30 + pow(s, 8.) * .16) * (1. - night * .9);
        vec2 p = v.xz / (y + .22) * .050 + t * .0004; float f = N(p) * .56 + N(p * 2.7 + .3) * .27 + N(p * 6.9) * .13 + N(p * 17.) * .06, dn = mix(smoothstep(.52 - .4 * cover, .86 - .3 * cover, f) * smoothstep(.015, .2, y), 1., cover * cover);
        float f2 = N(p + normalize(sun).xz * .035) * .56 + N((p + normalize(sun).xz * .03) * 2.7 + .3) * .27; vec3 cc = cloud * mix(.62, 1.08, clamp(.5 + (f - f2 - .12) * 2.2, 0., 1.)); gl *= 1. - cover * .92; c = mix(c + gl * (1. - dn * .7), mix(cc, hor, mix(.25, .6, cover) * (1. - y)) + gl * .25, dn * mix(.86, 1., cover));
        float a = atan(v.x, v.z), m1 = .034 + .014 * sin(a * 7.) + .010 * sin(a * 17. + 1.) + .006 * sin(a * 41.) + .003 * sin(a * 97.) + .0015 * sin(a * 213.); m1 *= .5 + .5 * smoothstep(-.5, .8, v.z);
        float sn = smoothstep(m1 * .5, m1 * .95, v.y + .005 * sin(a * 130.) + .003 * sin(a * 310.)); vec3 mc = mix(mount, mix(mount, vec3(1.), .6 * (1. - night * .85)), sn); c = mix(c, mix(mc, hor, .5), smoothstep(.0015, -.0015, v.y - m1));
        vec2 g0 = vec2(a * cos(asin(v.y)), asin(v.y)) * 110., g = floor(g0), sf = g0 - g - .5 + (vec2(h1(g + 5.), h1(g + 9.)) - .5) * .6; c += (1. - dn) * night * step(.955, h1(g)) * smoothstep(.10, .02, length(sf)) * 1.3 * smoothstep(.12, .4, v.y) * h1(g + 3.) * smoothstep(.5, 1., night);
        c = mix(c, gnd, smoothstep(-.03, -.16, v.y)); gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
       gl_FragColor.rgb = mix(gl_FragColor.rgb, fogc, max(mix(.3, 1., alt) * exp(-abs(v.y) * mix(24., 11., alt)), haze * (1. - .35 * smoothstep(.1, .9, v.y))));
}`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m);
  s.frustumCulled = false;
  s.renderOrder = 3;
  s.userData.u = u;
  return s;
}

export class World {
  constructor(scene, d, A, rp, man) {
    this.A = A;
    this.rp = rp;
    this.scene = scene;
    this.d = d;
    this.tiles = [];
    this.view = new View();
    this.seen = new THREE.Vector3(1e9, 0, 0);
    this.far = 650;
    const nt = noiseTexture();
    this.sky = sky(nt);
    scene.add(this.sky);
    scene.fog = new THREE.Fog(0xffffff, 120, 640);
    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    const c = this.sun.shadow.camera;
    c.left = c.bottom = -62;
    c.right = c.top = 62;
    c.near = 10;
    c.far = 320;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.06;
    scene.add(this.sun, this.sun.target);
    soyaQutisi(this.sun);
    // yashirin obyektlarning joyi hisoblanmaydi, ko'ringan kadrda baribir yangilanadi
    scene.updateMatrixWorld = (force) => {
      for (const o of scene.children) if (o.visible) o.updateMatrixWorld(force);
    };
    this.hemi = new THREE.HemisphereLight();
    scene.add(this.hemi);
    this.havo = new Weather(scene);
    this.gmat = groundMaterial(A, d);
    this.fmat = facadeMaterial(A.fac);
    this.sg = new Signs(d, rp);
    this.lm = new Landmarks(scene, rp, man, A.fac, U);
  }
  *build() {
    const d = this.d,
      sc = this.scene,
      rp = this.rp;
    yield ['Yo\u2018llar chizilmoqda', 0.35];
    {
      const m = groundFlat(d, rp).mesh(this.gmat);
      m.receiveShadow = true;
      m.renderOrder = 1;
      m.frustumCulled = false;
      m.matrixAutoUpdate = false;
      this.ground = new Ground(m);
      sc.add(m, (this.contact = contactShade(d)));
    }
    yield ['Shahar bo\u2018laklarga ajratilmoqda', 0.5]; // chunk: mazmuni oldindan, geometriyasi yaqinlashganda quriladi
    const T = new Map(),
      at = (x, z) => {
        const i = Math.floor(x / TILE),
          j = Math.floor(z / TILE),
          k = i * 10007 + j;
        let t = T.get(k);
        if (!t)
          T.set(
            k,
            (t = {
              x: (i + 0.5) * TILE,
              z: (j + 0.5) * TILE,
              b: [],
              f: [],
              k: [],
              med: [],
              pipe: [],
              ariq: [],
              biz: [],
              sgn: [],
              plate: [],
              bill: [],
              m: [null, null, null],
              cur: -1,
              s: null,
            }),
          );
        return t;
      };
    d.buildings.forEach((b, i) => at(b[3], b[4]).b.push(i));
    const each = (a, st, k) => {
      for (let i = 0; i < a.length; i += st) at(a[i], a[i + 1])[k].push(i);
    };
    each(d.fences, 5, 'f');
    each(d.kerbs, 5, 'k');
    each(rp.pipe, 4, 'pipe');
    each(rp.ariq, 4, 'ariq');
    each(rp.signs, 4, 'sgn');
    each(rp.plates, 4, 'plate');
    each(rp.billboards, 4, 'bill');
    rp.businesses.forEach((b, i) => {
      if (b.sign) at(b.sign[0], b.sign[1]).biz.push(i);
    });
    rp.medians.forEach((m) => {
      for (let i = 2; i < m.p.length; i += 2)
        at(m.p[i - 2], m.p[i - 1]).med.push([[m.p[i - 2], m.p[i - 1]], [m.p[i], m.p[i + 1]], m.w, i / 2]);
    });
    this.tiles = [...T.values()];
    const br = new Solid();
    buildBridge(d, br);
    sc.add(qozgalmas(br.mesh(this.fmat)));
    yield ['Daraxtlar ekilmoqda', 0.7];
    const vm = (this.vm = new THREE.MeshLambertMaterial({ vertexColors: true })),
      A = this.A,
      tm = treeMaterial(A.leaf, false),
      bm2 = treeMaterial(A.leaf, true),
      geo = (n) => A.trees[n][0].geometry;
    this.trees = new Scatter(
      sc,
      d.trees,
      4,
      [0, 1, 2, 3].map((k) => [
        [
          [geo('tree' + k), tm],
          [geo('mid' + k), tm, 2],
        ],
        [[geo('mid' + k), tm, true]],
        [[impostor(k), bm2]],
      ]),
      [140, 420, 2600],
      [26, 62],
      (D, o) => [D[o + 2], hash(o) * 6.28, D[o + 3], TALL[D[o + 2]]],
    );
    // gulzor, buta va bezak o'simliklari
    if (A.bog) {
      const om = treeMaterial(A.bogTex, false, true),
        g = (n) => A.bog[n];
      this.ekin = new Scatter(
        sc,
        ekinlar(d, rp),
        6,
        // gul va o'tning soyasi bilinmaydi, faqat buta tushiradi
        EKIN.map((n, k) => [[[g(n), om, k < 3]], [[g(n + '_uzoq'), om]]]),
        [420, 1500],
        [this.low ? 20 : 34],
        (D, o) => [D[o + 3], D[o + 2], D[o + 4], D[o + 5]],
      );
    }
    // to'xtab turgan mashinalar
    const pm = yaqinKuzov(),
      pf = uzoqKuzov(U),
      CC = [
        0xe9e9e4, 0xe9e9e4, 0xe9e9e4, 0xe9e9e4, 0xe4e4df, 0xf0f0ea, 0x9aa1a6, 0x8b9196, 0x0d0e10, 0x23262a,
        0x123c70, 0x6e0c14, 0x5c6b58, 0xb9a98a,
      ].map((h) => new THREE.Color(h));
    this.parked = new Scatter(
      sc,
      d.parked,
      4,
      PARKED.map((id) =>
        A.lods[id].map((q, l, L) => {
          const g = birlashtir(...q);
          // yaqindagi mashinaning soyasi ham yengil modeldan tushadi
          return l || !L[1]
            ? [[g, l ? pf : pm, true]]
            : [
                [g, pm],
                [L[1][0], pf, 2],
              ];
        }),
      ),
      [18, 70],
      [16],
      (D, o) => [parkedKind(D[o], D[o + 1]), D[o + 2], this.parked.off.has(o) ? 0 : 1],
    );
    this.kuzov = [pm, pf]; // oqimdagi mashinalarga ham shu (src/traffic-view.js)
    this.parked.off = new Set(); // avariyada joyidan qo'zg'alganlari
    this.parked.tint = (P, i, D, o) => P[0].setColorAt(i, CC[D[o + 3] % CC.length]);
    const pc = C(0xaaa79f),
      poleG = mergeGeometries([
        trunk(8.4, 0.17, pc, 7),
        box(0.1, 0.12, 1.5, 0, 7.9, 0, pc),
        box(0.08, 0.16, 0.08, 0, 8.03, 0.65, C(0xdfe5e6)),
        box(0.08, 0.16, 0.08, 0, 8.03, -0.65, C(0xdfe5e6)),
        box(0.08, 0.16, 0.08, 0, 8.03, 0.2, C(0xdfe5e6)),
      ]);
    this.poles = new Scatter(sc, d.poles, 3, [[[[poleG, vm, true]]]], [260], [], (D, o) => [0, D[o + 2], 1]);
    {
      const cell = new Map(),
        W = d.wires;
      for (let i = 0; i < W.length; i += 4) {
        const [ax, az, bx, bz] = [W[i], W[i + 1], W[i + 2], W[i + 3]],
          l = Math.hypot(bx - ax, bz - az),
          nx = (bz - az) / l,
          nz = -(bx - ax) / l,
          id = Math.floor(ax / 600) * 1000 + Math.floor(az / 600);
        cell.has(id) || cell.set(id, []);
        const w = cell.get(id);
        for (const o of [-0.65, 0.2, 0.65])
          for (let k = 0; k < 5; k++)
            for (const t of [k / 5, (k + 1) / 5])
              w.push(ax + (bx - ax) * t + nx * o, 8.1 - 0.55 * 4 * t * (1 - t), az + (bz - az) * t + nz * o);
      }
      const m = new THREE.LineBasicMaterial({ color: 0x23262a, transparent: true, opacity: 0.7 });
      this.wires = new THREE.Group();
      for (const w of cell.values()) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(w, 3));
        g.computeBoundingSphere();
        const o = new THREE.LineSegments(g, m);
        o.matrixAutoUpdate = false;
        this.wires.add(o);
      }
      sc.add(this.wires);
    }
    // chiroq.glb kelsa o'sha modellar, bo'lmasa oddiy shakllar
    const CH = this.A.chiroq,
      lg = lampGeos().map((g, i) => {
        const n = 'chiroq_' + ['oddiy', 'tilla', 'yashil', 'qosh', 'bog'][i];
        return CH[n + '_uzoq'] ? [CH[n] || g, CH[n + '_uzoq']] : [CH[n] || g];
      }),
      LK = rp.lampK;
    this.lamps = new Scatter(
      sc,
      d.lamps,
      3,
      lg.map((l) => l.map((g) => [[g, vm, true]])),
      [320, 320],
      [50],
      (D, o) => [LK[o / 3] || 0, D[o + 2], 1],
    );
    this.glowMat = new THREE.MeshBasicMaterial({
      color: 0xffd9a0,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      map: glowTex(),
    });
    // har chiroq turining nuri o'z lampasida: [yon tomonga, balandlik, kattaligi]
    const glowGeo = (z, y, r, both) => {
      const L = [new THREE.PlaneGeometry(24, 24).rotateX(-Math.PI / 2).translate(0, 0.04, z)];
      for (const q of both ? [z || 2.5, -(z || 2.5)] : [z])
        L.push(
          new THREE.PlaneGeometry(r, r).translate(0, y, q),
          new THREE.PlaneGeometry(r, r).rotateY(Math.PI).translate(0, y, q),
          new THREE.PlaneGeometry(r, r).rotateY(Math.PI / 2).translate(0, y, q),
          new THREE.PlaneGeometry(r, r).rotateY(-Math.PI / 2).translate(0, y, q),
        );
      return mergeGeometries(L);
    };
    this.glow = new Scatter(
      sc,
      d.lamps,
      3,
      [
        glowGeo(2.1, 7.85, 1.5),
        glowGeo(0, 7.85, 3.2),
        glowGeo(0, 7.3, 2.8),
        glowGeo(0, 8.82, 1.5, true),
        glowGeo(0, 3.55, 1.5),
      ].map((g) => [[[g, this.glowMat]]]),
      [600],
      [],
      (D, o) => [LK[o / 3] || 0, D[o + 2], 1],
    );
    this.glow.wide = 14;
    this.gm = this.glow.m.map((k) => k[0][0]);
    for (const m of this.gm) m.renderOrder = 5;
    {
      const D = [];
      const add = (a, st, k) => {
        for (let i = 0; i < a.length; i += st) D.push(a[i], a[i + 1], a[i + 2], k);
      };
      add(rp.bench, 3, 0);
      add(rp.bin, 3, 1);
      add(rp.signs, 4, 2);
      add(rp.plates, 4, 3);
      add(rp.bus, 3, 4);
      add(rp.billboards, 4, 5);
      add(rp.signals, 4, 6);
      for (const o of this.A.rasta) D.push(o.x, o.z, o.h, 7 + ORDER.indexOf(o.k));
      // kocha.glb kelsa o'sha modellar, bo'lmasa oddiy shakllar
      add(rp.orindiq || [], 3, 7 + ORDER.length);
      const K = this.A.kocha,
        name = ['skameyka', 'urna', '', '', 'bekat', 'reklama', 'svetofor', ...ORDER, 'orindiq'],
        fine = !!Object.keys(K).length;
      this.props = new Scatter(
        sc,
        D,
        4,
        [...propGeos(), ...rastaGeos(), orindiqGeo()].map((g, i) => {
          const near = K[name[i]] || g;
          return fine
            ? [[[near, vm, true]], [[K[name[i] + '_uzoq'] || near, vm, true]]]
            : [[[near, vm, true]]];
        }),
        [220, 220],
        [42],
        (D, o) => [D[o + 3], D[o + 2], 1],
      );
    }
    this.people = this.crowd();
    this.signals = new Signals(sc, rp.signals);
    this.founts = rp.fountains.map((f) => {
      const g = fountain(f, this.A.chiroq);
      sc.add(g);
      return g;
    });
    this.wheel = ferris(d.ferris);
    sc.add(this.wheel);
    this.labels = rp.landmarks.map((l) => {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: null,
          fog: false,
          transparent: true,
          depthWrite: false,
          depthTest: false,
        }),
      );
      s.scale.set(15, 2.8, 1);
      s.position.set(l.x, l.h, l.z);
      s.visible = false;
      s.renderOrder = 9;
      s.userData.l = l;
      sc.add(s);
      return s;
    });
    this.showLabels = false;
    yield ['Tayyor', 1];
  }
  crowd() {
    // bizneslar oldidagi odamlar
    const D = [],
      rp = this.rp,
      g = this.A.man,
      split = (white) => {
        const out = [];
        for (const [n, x, y, z, rx] of [
          ['tana', 0, 0.97, 0, 0],
          ['bosh', 0, 1.56, 0.01, 0],
          ['yelka', 0.205, 1.42, 0, 0.05],
          ['yelka', -0.205, 1.42, 0, 0.05],
          ['bilak', 0.21, 1.14, 0.01, -0.15],
          ['bilak', -0.21, 1.14, 0.01, -0.15],
          ['son', 0.095, 0.93, 0, 0],
          ['son', -0.095, 0.93, 0, 0],
          ['boldir', 0.095, 0.5, 0, 0],
          ['boldir', -0.095, 0.5, 0, 0],
        ]) {
          const q = g[n].index ? g[n].toNonIndexed() : g[n].clone(),
            P = q.attributes.position,
            N = q.attributes.normal,
            K = q.attributes.color,
            p = [],
            m = [],
            c = [];
          for (let i = 0; i < P.count; i += 3) {
            if ((K.getX(i) > 0.95 && K.getZ(i) > 0.95) !== white) continue;
            for (let j = i; j < i + 3; j++) {
              p.push(P.getX(j), P.getY(j), P.getZ(j));
              m.push(N.getX(j), N.getY(j), N.getZ(j));
              c.push(K.getX(j), K.getY(j), K.getZ(j));
            }
          }
          if (!p.length) continue;
          const o = new THREE.BufferGeometry();
          o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
          o.setAttribute('normal', new THREE.Float32BufferAttribute(m, 3));
          o.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
          o.rotateX(rx).translate(x, y, z);
          out.push(o);
        }
        return mergeGeometries(out);
      };
    // supa yoki zinadagi odam beligacha botib qolmasin: bino zinalari balandligi
    const decks = rp.landmarks.flatMap((l) =>
      (this.A.manifest[l.id]?.deck || []).map((q) => [
        q[0] + l.x,
        q[1] + l.z,
        q[2] + l.x,
        q[3] + l.z,
        ...q.slice(4),
      ]),
    );
    const deckY = (x, z) => {
      let y = 0;
      for (const [ax, az, bx, bz, h0, h1, w] of decks) {
        const dx = bx - ax,
          dz = bz - az,
          t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1);
        if (t < 0 || t > 1 || Math.hypot(x - ax - dx * t, z - az - dz * t) > w / 2) continue;
        const h = h0 + (h1 - h0) * t;
        if (h < 2) y = Math.max(y, h);
      }
      return y;
    };
    rp.businesses.forEach((b, i) => {
      if (b.type === 'infratuzilma') return;
      const n = /bozor|vokzal|savdo/.test(b.type) ? 7 : hash(i + 4) < 0.7 ? 1 + Math.floor(hash(i) * 2) : 0,
        [x, z] = b.npc.p,
        h = b.npc.h;
      for (let k = 0; k < n; k++) {
        const s = (hash(i * 3 + k) - 0.5) * (n > 3 ? 26 : 3),
          o = hash(i * 7 + k) * (n > 3 ? 7 : 1.6);
        const X = x + Math.cos(h) * s + Math.sin(h) * o,
          Z = z - Math.sin(h) * s + Math.cos(h) * o;
        if (this.A.rasta.some((q) => Math.hypot(q.x - X, q.z - Z) < 2)) continue; // rasta ustida turmasin
        D.push(X, Z, hash(i + k * 5) * 6.28, i * 7 + k, deckY(X, Z));
      }
    });
    // rasta sotuvchilari
    this.A.rasta.forEach((o, i) => {
      const q = RASTA[o.k].seller;
      if (!q) return;
      const c = Math.cos(o.h),
        s = Math.sin(o.h);
      D.push(o.x + c * q[0] + s * q[1], o.z - s * q[0] + c * q[1], o.h, SELLER + i, 0);
    });
    const S = new Scatter(
        this.scene,
        D,
        5,
        [
          [
            [
              [split(true), this.vm, true],
              [split(false), this.vm],
            ],
          ],
        ],
        [120],
        [],
        (Q, o) => [0, Q[o + 2], 0.94 + hash(Q[o + 3] * 4) * 0.1, 1, Q[o + 4]],
      ),
      CC = [
        0xf2f2ee, 0x2f4f7a, 0x7a2f33, 0x3b5a44, 0x8a8f96, 0x1f2226, 0xc9a26a, 0x5a7fa8, 0xd8d2c4, 0x64406e,
      ].map((h) => new THREE.Color(h));
    S.tint = (P, i, Q, o) => P[0].setColorAt(i, CC[Q[o + 3] % CC.length]);
    return S;
  }
  buildTile(t, lod) {
    const s = new Solid(),
      d = this.d,
      rp = this.rp;
    for (const i of t.b) addBuilding(s, d.buildings[i], i + 1, styleOf(d, i), lod);
    for (const i of t.f) addFence(s, d.fences, i);
    if (lod < 2) for (const i of t.k) addKerb(s, d.kerbs, i);
    for (const m of t.med) addMedian(s, ...m, lod);
    if (lod < 2) for (const i of t.pipe) addPipe(s, rp.pipe, i, lod);
    if (lod === 0) for (const i of t.ariq) addAriq(s, rp.ariq, i);
    if (!s.k) {
      t.m[lod] = new THREE.Group();
      return;
    }
    const m = s.mesh(this.fmat);
    m.visible = false;
    if (lod === 2) m.castShadow = false;
    this.scene.add(qozgalmas(m));
    t.m[lod] = m;
    if (lod < 2 && !t.s) {
      t.s = tileSigns(this.sg, t, styleOf);
      for (const q of t.s) {
        q.visible = false;
        this.scene.add(q);
      }
    }
  }
  dropTile(t, l) {
    const m = t.m[l];
    if (!m) return;
    this.scene.remove(m);
    m.geometry?.dispose();
    t.m[l] = null;
    if (t.cur === l) t.cur = -1;
  }
  stream(cam, budget) {
    const F = this.F || this.far,
      R = F + TILE * 0.72,
      Q = [],
      q0 = this.low ? 95 : 135,
      up = Math.max(0, cam.y - 12);
    for (const t of this.tiles) {
      const e = Math.hypot(
          Math.max(0, Math.abs(t.x - cam.x) - TILE / 2),
          Math.max(0, Math.abs(t.z - cam.z) - TILE / 2),
        ),
        d = Math.hypot(e, up);
      t.d = d;
      if (e > R + 220) {
        if (t.m[0] || t.m[1] || t.m[2]) {
          for (let l = 0; l < 3; l++) this.dropTile(t, l);
          if (t.s) {
            for (const q of t.s) {
              this.scene.remove(q);
              q.geometry.dispose();
            }
            t.s = null;
          }
        }
        continue;
      }
      const h = t.cur,
        w = e > F ? -1 : d < q0 - (h === 0 ? 0 : 12) ? 0 : d < 330 + (h === 1 ? 14 : 0) ? 1 : 2;
      if (w >= 0 && !t.m[w]) Q.push([d, t, w]);
      if (d > q0 + 150) this.dropTile(t, 0);
      const s =
        w < 0
          ? -1
          : t.m[w]
            ? w
            : ([0, 1, 2].filter((l) => t.m[l]).sort((a, b) => Math.abs(a - w) - Math.abs(b - w))[0] ?? -1);
      if (s !== t.cur || (s >= 0 && !t.m[s].visible)) {
        for (let l = 0; l < 3; l++) if (t.m[l]) t.m[l].visible = l === s;
        t.cur = s;
      }
      if (t.s) for (const q of t.s) q.visible = s >= 0 && d < 300;
    }
    Q.sort((a, b) => a[0] - b[0]);
    const t0 = performance.now();
    let n = 0;
    for (const [, t, w] of Q) {
      if (n && performance.now() - t0 > budget) break;
      this.buildTile(t, w);
      n++;
    }
    return Q.length - n;
  }
  prime(x, z, y = 2) {
    const c = new THREE.Vector3(x, y, z);
    let g = 0;
    while (this.stream(c, 1e9) > 0 && g++ < 5);
    this.stream(c, 0);
    this.lm.update(x, z, y);
  }
  setTime(k) {
    const t = (this.t = TIMES[k]),
      u = this.sky.userData.u;
    this.time = k;
    u.sun.value.set(...t.sun);
    U.gnd.value.set(t.gnd);
    U.night.value = t.night;
    this.dir = new THREE.Vector3(...t.sun).normalize();
    if (this.glowMat) this.glowMat.opacity = t.night > 0.9 ? 0.8 : t.night > 0 ? 0.16 : 0;
    U.dir.value.copy(this.dir);
    this.tint();
    this.sg.night(t.night);
  }
  // ob-havo: WEATHER kaliti yoki 'auto'
  setWeather(k, now) {
    this.havo.set(k, now);
    this.tint();
    if (now) this.onSky?.();
  }
  get weather() {
    return this.havo.name;
  }
  get wet() {
    return this.havo.now.wet;
  }
  get rain() {
    return this.havo.now.rain;
  }
  // kun vaqti ranglariga ob-havoni qo'shadi
  tint() {
    const { cover, sun, hemi, haze, wet, rain } = this.havo.now,
      t = this.t,
      u = this.sky.userData.u,
      g = GREY[this.time],
      mix = (c, to, k) => c.lerp(TMP.set(to), k);
    mix(u.top.value.set(t.top), g, cover * 0.85).multiplyScalar(1 - cover * 0.18);
    mix(u.hor.value.set(t.hor), g, cover * 0.9);
    mix(u.mount.value.set(t.mount), g, Math.min(1, cover * 0.6 + haze));
    mix(u.cloud.value.set(t.cloud), g, cover * 0.95);
    mix(this.scene.fog.color.set(t.fog), g, cover * 0.9);
    U.fogc.value.copy(this.scene.fog.color).convertLinearToSRGB();
    U.sunC.value.set(t.sunC).multiplyScalar((t.night > 0.9 ? 0.15 : 1) * sun);
    this.sun.color.set(t.sunC);
    this.hemi.groundColor.set(t.hemi[1]);
    this.sun.intensity = t.sunI * sun;
    mix(this.hemi.color.set(t.hemi[0]), g, cover * 0.5);
    this.hemi.intensity = t.hemi[2] * hemi;
    this.havo.u.c.value.set(t.fog).lerp(TMP.set(0xffffff), 0.4);
    U.cover.value = cover;
    U.haze.value = haze;
    U.wet.value = wet;
    U.rain.value = rain;
    if (this.room) this.roomLight();
  }
  // ---------- ichki xona ----------
  // biznes ichiga kirish; xonasi yo'q bo'lsa null. body: o'yinchi, u xonada ham ko'rinadi
  // o: servis uchun { car: yaqinda turgan mashina, holat }
  enter(b, body, o = {}) {
    if (!roomKind(b)) return null;
    this.leave();
    this.room = new Room(this.scene, {
      b,
      man: this.people.m[0][0].map((m) => m.geometry),
      lods: this.A.lods,
      xona: {
        ...this.A.xona,
        ...((tibKind(b) || idoraKind(b) || madaniyatKind(b)) && this.A.shifoxona),
        ...((idoraKind(b) || madaniyatKind(b)) && this.A.idora),
        ...(madaniyatKind(b) && this.A.madaniyat),
        ...(shoxKind(b) && this.A.yoqilgi),
        ...(servisKind(b) && this.A.servis),
      },
      parts: { erkak: this.A.man, ...this.A.folk },
      ...o,
      // zal qorayadi: kino va teatr
      nur: (k) => {
        this.xira = k;
        this.roomLight();
      },
      folk: this.A.folk,
      night: this.t.night,
    });
    this.body = body;
    this.hid = new Set();
    this.xira = 1;
    this.shadowBox(11);
    this.roomLight();
    return this.room;
  }
  leave() {
    if (!this.room) return;
    this.room.close();
    this.room = null;
    for (const o of this.hid) o.visible = true;
    this.shadowBox(62);
    this.tint();
  }
  shadowBox(r) {
    const c = this.sun.shadow.camera;
    c.left = c.bottom = -r;
    c.right = c.top = r;
    c.updateProjectionMatrix();
  }
  // xonada: shiftdan tushgan bir tekis iliq yorug'lik
  roomLight() {
    if (!this.room) return;
    const { x, y, z } = this.room;
    this.sun.color.set(0xfff0d8);
    this.sun.intensity = 1.5 * this.xira;
    this.sun.target.position.set(x, y, z);
    this.sun.position.set(x + 9, y + 30, z + 11);
    this.hemi.color.set(0xfff6ea);
    this.hemi.groundColor.set(0xd2c6b4);
    this.hemi.intensity = 2.3 * this.xira;
  }
  setFar(f, low) {
    this.low = low;
    this.wait = true;
    this.far = this.lm.far = f;
    this.scene.fog.near = f * 0.25;
    this.scene.fog.far = f * 0.97;
    for (const q of [
      this.trees,
      this.lamps,
      this.parked,
      this.poles,
      this.glow,
      this.props,
      this.people,
      this.ekin,
    ])
      if (q) q.last = [1e9, 1e9];
  }
  // x, z: soya markazi (o'yinchi)
  update(x, z, camera, t) {
    const far = this.room ? 45 : 2400; // xonadan shahar ko'rinmaydi
    if (camera.far !== far) {
      camera.far = far;
      camera.updateProjectionMatrix();
    }
    if (this.room) {
      this.scene.fog.near = 200;
      this.scene.fog.far = 400;
      // shaharni umuman chizmaymiz
      for (const o of this.scene.children)
        if (
          o.visible &&
          !o.isLight &&
          o !== this.body &&
          o !== this.room.group &&
          o !== this.room.usta?.car?.group
        ) {
          o.visible = false;
          this.hid.add(o);
        }
      return this.room.update(t, camera);
    }
    const cam = camera.position,
      view = this.view.set(camera, SLACK);
    {
      const a = (U.alt.value = Math.max(0, Math.min(1, (cam.y - 18) / 90))),
        F = (this.F = this.lm.far = this.far * (1 + a * (this.low ? 0.5 : 0.9)));
      // osmon o'zgarsa mashina kuzovidagi aksni ham yangilash kerak: onSky (main.js), har 3 soniyada va oxirida
      const ch = this.havo.step(t);
      if (ch) this.tint();
      if (ch ? t - (this.envT || 0) > 3 : this.envCh) {
        this.envT = t;
        this.onSky?.();
      }
      this.envCh = ch;
      const { fog, haze } = this.havo.now;
      this.scene.fog.near = F * (0.25 + a * 0.15) * fog * (1 - haze * 0.95);
      this.scene.fog.far = F * 0.97 * fog;
    }
    // shahar bo'laklari: kamera joyidan qo'zg'alganda yoki qurilishi tugamaganda
    if (this.wait || t > this.seeT || cam.distanceToSquared(this.seen) > 4) {
      this.seen.copy(cam);
      this.seeT = t + 0.25;
      this.wait = this.stream(cam, 4) > 0;
      this.lm.update(cam.x, cam.z, cam.y);
      this.contact.userData.near(cam);
      for (const o of this.wires.children) {
        const { center: c, radius: r } = o.geometry.boundingSphere;
        o.visible = Math.hypot(c.x - cam.x, c.z - cam.z) < r + this.F;
      }
    }
    U.t.value = t;
    this.ground.update(view, this.F);
    this.trees.update(view, Math.min(this.F * 0.85, 900));
    this.lamps.update(view, this.far * 0.6);
    this.parked.update(view, Math.min(210, this.far * 0.34));
    this.poles.update(view, Math.min(300, this.far * 0.5));
    this.props.update(view, Math.min(190, this.far * 0.32));
    this.ekin?.update(view, Math.min(this.low ? 90 : 170, this.far * 0.3));
    this.people.update(view, Math.min(110, this.far * 0.2));
    this.signals.update(t);
    for (const m of this.gm) m.visible = false;
    if (this.glowMat.opacity > 0) {
      this.glow.update(view, this.far * 0.7);
      for (const m of this.gm) m.visible = m.count > 0;
    }
    const s = 124 / this.sun.shadow.mapSize.x,
      // soya markazi 96 nuqtalab (~8 m) suriladi: saqlangan soya shu oraliqda o'zgarmaydi (src/soya.js)
      X = Math.round(x / s / 96) * s * 96,
      Z = Math.round(z / s / 96) * s * 96;
    this.sun.target.position.set(X, 0, Z);
    this.sun.position.set(X, 0, Z).addScaledVector(this.dir, 160);
    this.wheel.userData.tick(t);
    for (const f of this.founts)
      if ((f.visible = Math.hypot(f.position.x - cam.x, f.position.z - cam.z) < 220)) f.userData.tick(t);
    for (const q of this.labels) {
      const e = Math.hypot(q.position.x - cam.x, q.position.z - cam.z);
      q.visible = this.showLabels && e < 420 && e > 12;
      if (q.visible) {
        if (!q.material.map) {
          const l = q.userData.l,
            h = this.lm.L.find((v) => v.id === l.id)?.m.h || 8;
          q.material.map = signTexture(
            l.name + (l.ref === 'taxminiy' ? ' (taxminiy)' : ''),
            l.ref === 'taxminiy' ? '#b5651d' : l.ref === 'qisman' ? '#5a6a2a' : '#0b4c9c',
          );
          q.material.needsUpdate = true;
          q.position.y = h + 4;
        }
        q.material.opacity = Math.min(1, (420 - e) / 80);
        const k = 0.55 + e / 160;
        q.scale.set(15 * k, 2.8 * k, 1);
      }
    }
  }
}
function glowTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d'),
    q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  q.addColorStop(0, '#fff');
  q.addColorStop(0.35, 'rgba(255,255,255,.45)');
  q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = q;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
