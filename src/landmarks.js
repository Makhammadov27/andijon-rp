// Taniqli binolar: masofaga qarab GLB yuklash (streaming), LOD0/1/2 va xotiradan chiqarish
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { qozgalmas } from './soya.js';
const BASE = import.meta.env.BASE_URL + 'models/b/',
  ID = {
    tosh: 0,
    gisht: 1,
    metall: 2,
    oyna: 3,
    yozuv: 4,
    tom: 5,
    yashil: 6,
    bronza: 7,
    granit: 8,
    yogoch: 9,
  };
function material(tex, U) {
  // hamma material bitta chizishda: turi rangning alfa kanalida
  const m = new THREE.MeshLambertMaterial({ side: THREE.FrontSide, shadowSide: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      uA: { value: tex },
      uNight: U.night,
      uHor: U.hor,
      uTop: U.top,
      uGnd: U.gnd,
      uSun: U.sunC,
      uDir: U.dir,
    });
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec4 vcol; varying vec4 vC; varying vec3 vW; varying vec3 vN;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvC = vcol; vW = (modelMatrix * vec4(position, 1.)).xyz; vN = normal;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
      precision highp sampler2DArray; varying vec4 vC; varying vec3 vW; varying vec3 vN; uniform sampler2DArray uA; uniform float uNight; uniform vec3 uHor, uTop, uGnd, uSun, uDir;`,
      )
      .replace(
        '#include <color_fragment>',
        `int M = int(vC.a * 25.5 + .5); vec3 N0 = normalize(vN); float wl = step(abs(N0.y), .5); vec2 pw = wl > .5 ? vec2(dot(vW.xz, normalize(vec2(-N0.z, N0.x) + 1e-5)), vW.y) : vW.xz;
        vec3 c = vC.rgb; float dst = length(vW - cameraPosition);
        float dt = dot(texture(uA, vec3(pw * (M == 5 ? .5 : .29), M == 5 ? 5. : 8.)).rgb, vec3(.33)) / .45, big = dot(texture(uA, vec3(pw * .041 + .3, 8.)).rgb, vec3(.33)) / .45;
        if (M == 0) c *= mix(1., dt, .34) * mix(1., big, .22);
        else if (M == 1) { vec2 b = pw / vec2(.26, .078); b.x += .5 * mod(floor(b.y), 2.); vec2 f = abs(fract(b) - .5); float aa = clamp(1.4 - dst / 26., 0., 1.); float mo = max(smoothstep(.45, .48, f.x), smoothstep(.38, .44, f.y)); float hb = fract(sin(dot(floor(b), vec2(12.98, 78.2))) * 43758.5); c *= mix(1., mix(.84 + .28 * hb, 1.22, mo), aa) * mix(1., big, .3); }
        else if (M == 5) c *= mix(1., dt, .6); else if (M == 8) { float sp = fract(sin(dot(floor(pw * 90.), vec2(12.98, 78.2))) * 43758.5); c *= mix(1., .8 + .45 * sp, clamp(1. - dst / 18., 0., 1.)); }
        else if (M == 9) c *= mix(1., .8 + .3 * sin(pw.x * 60. + sin(pw.y * 4.) * 2.), clamp(1. - dst / 25., 0., .5)); else if (M == 6) c *= .75 + .4 * dt; else c *= mix(1., big, .1);
        if (M < 3) c *= mix(1., mix(.7, 1., smoothstep(-.1, 1.8, vW.y)), wl);
        diffuseColor.rgb = c;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `vec2 cell = floor(pw / vec2(2.6, 3.1)); float hh = fract(sin(dot(cell, vec2(12.9898, 78.233)) + floor(dot(vN, vec3(3., 7., 11.)))) * 43758.5453); float lit = M == 3 ? step(.4, hh) * uNight : 0.;
        totalEmissiveRadiance += lit * mix(vec3(1., .66, .32), vec3(.85, .92, 1.), step(.86, hh)) * .75; if (M == 4) totalEmissiveRadiance += c * uNight * 1.1;`,
      )
      .replace(
        '#include <opaque_fragment>',
        `vec3 vd = normalize(vW - cameraPosition); if (M == 3 || M == 8 || M == 7 || M == 2) { vec3 n2 = normalize(N0 + (M == 3 ? vec3(hh - .5, 0., fract(hh * 7.) - .5) * .035 : vec3(0.))), r = reflect(vd, n2); float fr = (M == 3 ? .13 + .72 * pow(1. - abs(dot(vd, n2)), 3.2) : M == 7 ? .22 : M == 8 ? .05 + .4 * pow(1. - abs(dot(vd, n2)), 4.) : .03 + .25 * pow(1. - abs(dot(vd, n2)), 4.));
        vec3 sk = r.y > 0. ? mix(uHor, uTop, pow(r.y, .55)) : uGnd; if (M == 3) sk *= mix(.45, 1., smoothstep(.02, .22, r.y + .05 * sin(r.x * 23. + r.z * 17.))); outgoingLight = mix(outgoingLight, sk * (M == 7 ? vC.rgb * 5. : vec3(1.1)), fr * (1. - lit * .7)); float sp = pow(max(dot(r, normalize(uDir)), 0.), M == 3 ? 300. : 40.); outgoingLight += uSun * sp * (M == 3 ? 1.6 : M == 7 ? .5 : .12) * (1. - uNight); }\n#include <opaque_fragment>`,
      );
  };
  return m;
}
// Suratli teksturasi bor tayyor model (Devonaboy masjidi): materiallari o'zida, tunda devori yoritiladi
function rasmli(g, U) {
  const M = new Map(),
    nur = {
      t_oyna: 'totalEmissiveRadiance += vec3(1., .72, .4) * uNight * .55;',
      t_brick: NUR(0.3),
      t_trim: NUR(0.42),
      t_dome_tile: NUR(0.4),
      t_girih_tile: NUR(0.34),
      t_granite: NUR(0.3),
      t_door: NUR(0.5),
      t_oddiy: NUR(0.3),
      t_oltin: NUR(0.6),
    };
  const mat = (o) => {
    let m = M.get(o.name);
    if (m) return m;
    m = new THREE.MeshLambertMaterial({
      map: o.map,
      normalMap: o.normalMap,
      vertexColors: !o.map,
      alphaTest: o.name === 't_panjara' ? 0.5 : 0,
      side: o.name === 't_panjara' ? THREE.DoubleSide : THREE.FrontSide,
      shadowSide: THREE.DoubleSide,
    });
    if (o.map) o.map.anisotropy = 8;
    if (nur[o.name])
      m.onBeforeCompile = (s) => {
        s.uniforms.uNight = U.night;
        s.fragmentShader = s.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform float uNight;')
          .replace('#include <emissivemap_fragment>', nur[o.name]);
      };
    m.customProgramCacheKey = () => 'rasmli' + (nur[o.name] || '');
    M.set(o.name, m);
    return m;
  };
  const L = [0, 1, 2].map(() => new THREE.Group());
  g.scene.updateMatrixWorld(true);
  g.scene.traverse((o) => {
    if (!o.isMesh) return;
    let p = o;
    while (p && !/^LOD\d/.test(p.name)) p = p.parent;
    const m = new THREE.Mesh(o.geometry, mat(o.material));
    m.castShadow = m.receiveShadow = true;
    L[+p.name[3]].add(m);
  });
  return L;
}
// pastdan tushgan yoritgich: ustun va tokchalar bo'rtib ko'rinadi, balandlikda so'nadi
const NUR = (k) => `{
  vec3 wn = inverseTransformDirection(normal, viewMatrix);
  float y = cameraPosition.y - dot(vViewPosition, viewMatrix[1].xyz),
    q = max(0., dot(wn, vec3(.55, -.3, .78)) * .5 + .5);
  totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .84, .58) * uNight * q * q * mix(1.25, .42, smoothstep(0., 34., y)) * ${k.toFixed(2)};
}`;
const tozala = (m) =>
  m.traverse((o) => {
    o.geometry?.dispose();
    if (o.material?.map) {
      o.material.map.dispose();
      o.material.normalMap?.dispose();
      o.material.dispose();
    }
  });
export class Landmarks {
  constructor(scene, rp, man, tex, U) {
    this.scene = scene;
    this.gl = new GLTFLoader();
    this.U = U;
    this.mat = material(tex, U);
    this.far = 600;
    this.busy = 0;
    this.L = rp.landmarks
      .filter((l) => man[l.id])
      .map((l) => ({ ...l, m: man[l.id], lod: [null, null, null], st: 0, cur: -1 }));
  }
  async load(l) {
    if (l.st) return l.pr;
    l.st = 1;
    this.busy++;
    return (l.pr = this.gl
      .loadAsync(BASE + l.id + '.glb')
      .then((g) => {
        const qoy = (m, k) => {
          m.position.set(l.x, 0, l.z);
          m.updateMatrix();
          m.matrixAutoUpdate = false;
          m.visible = false;
          this.scene.add(qozgalmas(m));
          l.lod[k] = m;
        };
        if (l.m.tex) {
          rasmli(g, this.U).forEach(qoy);
          l.st = 2;
          return;
        }
        for (let k = 0; k < 3; k++) {
          const parts = [];
          let nv = 0,
            ni = 0;
          g.scene.traverse((o) => {
            if (o.isMesh && (o.parent?.name === 'LOD' + k || o.name.startsWith('LOD' + k))) {
              parts.push(o);
              nv += o.geometry.attributes.position.count;
              ni += o.geometry.index.count;
            }
          });
          const P = new Float32Array(nv * 3),
            N = new Int8Array(nv * 4),
            K = new Uint8Array(nv * 4),
            I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
          let v = 0,
            q = 0;
          for (const o of parts) {
            const { position: p, normal: n, color: c } = o.geometry.attributes,
              x = o.geometry.index,
              id = ID[o.material.name.replace('m_', '')] ?? 0;
            for (let i = 0; i < p.count; i++) {
              const j = v + i;
              P[j * 3] = p.getX(i);
              P[j * 3 + 1] = p.getY(i);
              P[j * 3 + 2] = p.getZ(i);
              N[j * 4] = n.getX(i) * 127;
              N[j * 4 + 1] = n.getY(i) * 127;
              N[j * 4 + 2] = n.getZ(i) * 127;
              K[j * 4] = c ? c.getX(i) * 255 : 200;
              K[j * 4 + 1] = c ? c.getY(i) * 255 : 200;
              K[j * 4 + 2] = c ? c.getZ(i) * 255 : 200;
              K[j * 4 + 3] = id * 10;
            }
            for (let i = 0; i < x.count; i++) I[q++] = x.getX(i) + v;
            v += p.count;
            o.geometry.dispose();
          }
          const G = new THREE.BufferGeometry();
          G.setAttribute('position', new THREE.BufferAttribute(P, 3));
          G.setAttribute('normal', new THREE.BufferAttribute(N, 4, true));
          G.setAttribute('vcol', new THREE.BufferAttribute(K, 4, true));
          G.setIndex(new THREE.BufferAttribute(I, 1));
          G.computeBoundingSphere();
          const m = new THREE.Mesh(G, this.mat);
          m.castShadow = m.receiveShadow = true;
          qoy(m, k);
        }
        l.st = 2;
      })
      .catch((e) => {
        console.warn('Model yuklanmadi', l.id, e.message);
        l.st = 3;
      })
      .finally(() => {
        this.busy--;
      }));
  }
  near(x, z, R) {
    return this.L.map((l) => [Math.max(0, Math.hypot(l.x - x, l.z - z) - l.m.r), l])
      .filter((q) => q[0] < R)
      .sort((a, b) => a[0] - b[0]);
  }
  prime(x, z, R = 260) {
    const t = performance.now() + 9000;
    return Promise.all(
      this.near(x, z, R).map(([, l]) => {
        l.hold = t;
        return this.load(l);
      }),
    );
  }
  update(x, z, y = 0) {
    for (const l of this.L) {
      const d = Math.max(0, Math.hypot(l.x - x, l.z - z) - l.m.r),
        D = Math.hypot(d, Math.max(0, y - l.m.h));
      if (l.st === 0 && d < this.far * 1.05 && this.busy < 2) this.load(l);
      if (l.st !== 2) continue;
      if (d > this.far * 1.7 && !(l.hold > performance.now())) {
        for (const m of l.lod) {
          this.scene.remove(m);
          tozala(m);
        }
        l.lod = [null, null, null];
        l.st = 0;
        l.cur = -1;
        continue;
      }
      const a = 62 + (l.cur === 0 ? 8 : 0),
        b = 190 + (l.cur === 1 ? 15 : 0),
        k = d > this.far ? -1 : D < a ? 0 : D < b ? 1 : 2;
      if (k !== l.cur) {
        l.lod.forEach((m, i) => {
          m.visible = i === k;
        });
        l.cur = k;
      }
    }
  }
}
