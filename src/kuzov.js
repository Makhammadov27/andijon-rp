// Ko'chadagi mashinaning modeli: bo'yaladigan kuzovi va qolgan qismi bitta geometriyada, bitta buyruqda chiziladi.
// boya atributi: 1 bo'yaladi (instanceColor), 0 o'z rangida qoladi va yaltiroqroq
import * as THREE from 'three';

export function birlashtir(paint, rest) {
  const L = [paint, rest].map((g) => (g.index ? g.toNonIndexed() : g)),
    n = L.map((g) => g.attributes.position.count),
    o = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) {
    const v = new Float32Array((n[0] + n[1]) * 3);
    let t = 0;
    for (const g of L) {
      const a = g.attributes[k];
      for (let i = 0; i < a.count; i++) for (let c = 0; c < 3; c++) v[t++] = a.getComponent(i, c);
    }
    o.setAttribute(k, new THREE.BufferAttribute(v, 3));
  }
  o.setAttribute('boya', new THREE.BufferAttribute(new Float32Array(n[0] + n[1]).fill(1, 0, n[0]), 1));
  return o;
}
const rang = (s) => {
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float boya; varying float vBoya;')
    .replace(
      '#include <color_vertex>',
      `vBoya = boya; vColor = vec4(color.rgb, 1.);
      #ifdef USE_INSTANCING_COLOR
        vColor.rgb *= mix(vec3(1.), instanceColor.rgb, boya);
      #endif`,
    );
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBoya;');
};
// Yaqindagi mashina
export function yaqinKuzov() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    rang(s);
    s.fragmentShader = s.fragmentShader
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.18, .32, vBoya);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mix(.2, .15, vBoya);');
  };
  m.customProgramCacheKey = () => 'kuzov-yaqin';
  return m;
}
// Uzoqdagisi: PBR o'rniga oddiy yorug'lik va osmon aksi (videokartaga bir necha barobar yengil)
export function uzoqKuzov({ hor, top, gnd }) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uHor: hor, uTop: top, uGnd: gnd });
    rang(s);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vN;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvW = (instanceMatrix * vec4(position, 1.)).xyz; vN = mat3(instanceMatrix) * normal;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vW; varying vec3 vN; uniform vec3 uHor, uTop, uGnd;',
      )
      .replace(
        '#include <opaque_fragment>',
        `vec3 vd = normalize(vW - cameraPosition), N = normalize(vN); if (dot(vd, N) > 0.) N = -N; vec3 r = reflect(vd, N);
        vec3 sk = r.y > 0. ? mix(uHor, uTop, sqrt(r.y)) : mix(uHor, uGnd, min(1., -r.y * 5.));
        outgoingLight = mix(outgoingLight, sk, mix(.12, .05, vBoya) + .5 * pow(1. + dot(vd, N), 4.));\n#include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => 'kuzov-uzoq';
  return m;
}
