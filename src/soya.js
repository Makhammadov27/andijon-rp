// Ortiqcha chizishni kamaytiruvchi yordamchilar: qaysi obyekt ekranga, qaysi biri faqat soyaga kerak.
import * as THREE from 'three';

// Soya xaritasining ko'rish qutisi: three obyektdan shu quti bilan so'rasa, soya chizilyapti
let quti = null;
export const soyaQutisi = (light) => {
  quti = light.shadow.getFrustum();
};
// Obyekt qachon chizilishini o'zimiz aytamiz: ekran() va soya() rost qaytarsa chiziladi.
// Bo'sh obyekt ro'yxatga umuman kirmaydi, shuning uchun videokarta ham, protsessor ham dam oladi
export function qachon(m, ekran, soya = ekran) {
  m.frustumCulled = true;
  m.intersectsFrustum = (f) => !!(f === quti ? soya() : ekran());
  return m;
}
// Faqat soya tushiradigan (o'zi ko'rinmaydigan) obyekt
export function shadowOnly(m, soya = () => true) {
  m.castShadow = true;
  m.receiveShadow = false;
  return qachon(m, () => false, soya);
}

// Bir material ham oddiy, ham ko'paytirilgan (instanced), ham bo'yalgan obyektda ishlatilsa, three har
// almashganda shader dasturini qaytadan qidiradi. Har holat uchun alohida nusxa: dasturi bir marta topiladi
const nusxa = new WeakMap(),
  tur = (o) =>
    (o.isInstancedMesh ? 'i' : 'o') +
    (o.instanceColor ? 'r' : '') +
    (o.geometry.attributes.color?.itemSize === 4 ? 4 : 3);
export function ajrat(o) {
  const m = o.material,
    k = tur(o);
  let t = nusxa.get(m);
  if (!t) nusxa.set(m, (t = { [k]: m }));
  if (!t[k]) {
    t[k] = m.clone();
    if (Object.hasOwn(m, 'onBeforeCompile')) t[k].onBeforeCompile = m.onBeforeCompile;
    if (Object.hasOwn(m, 'customProgramCacheKey')) t[k].customProgramCacheKey = m.customProgramCacheKey;
  }
  o.material = t[k];
  nusxa.set(t[k], t);
  // soya materiali ham shunday. Kesilgan bargli (alphaTest) materialning o'z nusxasi three da bor
  if (o.isInstancedMesh && !o.customDepthMaterial && !m.alphaTest)
    o.customDepthMaterial = CHUQUR[o.instanceColor ? 1 : 0];
  return o;
}
const CHUQUR = [new THREE.MeshDepthMaterial(), new THREE.MeshDepthMaterial()];

// Qo'zg'almas narsalar (uy, daraxt, ustun, turgan mashina) soyasi saqlab qo'yiladi: har kadrda uning nusxasi
// ustiga faqat harakatdagilari chiziladi. Saqlangani joy o'zgarsa yoki ESKI ms o'tsa yangilanadi
const ESKI = 500;
let eskirdi = true;
export const qozgalmas = (o) => {
  o.qozgalmas = true;
  return o;
};
// qo'zg'almas narsa o'zgardi (masalan, turgan mashina joyidan ketdi): kutmasdan yangilanadi
export const soyaYangila = () => {
  eskirdi = true;
};
export function soyaSaqla(renderer, light) {
  const M = renderer.shadowMap,
    chiz = M.render,
    ildiz = () => ({ visible: true, layers: new THREE.Layers(), children: [] }),
    turgan = ildiz(),
    yurgan = ildiz(),
    sh = light.shadow,
    joy = new Float64Array(7),
    yangi = new Float64Array(7),
    bosh = () => {};
  let nusxa = null,
    vaqt = 0;
  M.render = (lights, scene, camera) => {
    if (!M.enabled || lights.length !== 1 || lights[0] !== light) return chiz.call(M, lights, scene, camera);
    turgan.children.length = yurgan.children.length = 0;
    for (const o of scene.children) if (o.visible) (o.qozgalmas ? turgan : yurgan).children.push(o);
    light.position.toArray(yangi, 0);
    light.target.position.toArray(yangi, 3);
    yangi[6] = sh.camera.right;
    const t = performance.now(),
      w = sh.mapSize.x;
    if (eskirdi || t - vaqt > ESKI || !sh.map || nusxa?.width !== w || yangi.some((v, i) => v !== joy[i])) {
      chiz.call(M, lights, turgan, camera);
      if (nusxa?.width !== w) {
        nusxa?.dispose();
        nusxa = new THREE.WebGLRenderTarget(w, w);
        nusxa.depthTexture = new THREE.DepthTexture(w, w, sh.map.depthTexture.type);
        renderer.initRenderTarget(nusxa);
      }
      renderer.copyTextureToTexture(sh.map.depthTexture, nusxa.depthTexture);
      joy.set(yangi);
      vaqt = t;
      eskirdi = false;
    } else renderer.copyTextureToTexture(nusxa.depthTexture, sh.map.depthTexture);
    const tozala = renderer.clear;
    renderer.clear = bosh; // nusxa o'chib ketmasin
    try {
      chiz.call(M, lights, yurgan, camera);
    } finally {
      renderer.clear = tozala;
    }
  };
}
