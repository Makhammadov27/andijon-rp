// Blender'da tayyorlangan model va teksturalarni yuklash
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { kits } from './odamlar.js';
const BASE = import.meta.env.BASE_URL;
const image = (u) =>
  new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => no(new Error('Yuklanmadi: ' + u));
    i.src = BASE + u;
  });

// Rasm: chap yarmi rang, o'ng yarmi normal (yoki oyna niqobi). WebGL uchun qatorlar pastdan tepaga.
async function layers(files, N, wantNormal) {
  const L = files.length,
    col = new Uint8Array(N * N * 4 * L),
    nor = wantNormal ? new Uint8Array(N * N * 4 * L) : null,
    c = document.createElement('canvas');
  c.width = 2 * N;
  c.height = N;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  const imgs = await Promise.all(files.map(([f]) => image(`tex/${f}.webp`)));
  imgs.forEach((im, l) => {
    g.drawImage(im, 0, 0, 2 * N, N);
    const d = new Uint32Array(g.getImageData(0, 0, 2 * N, N).data.buffer),
      C = new Uint32Array(col.buffer, l * N * N * 4, N * N),
      M = nor && new Uint32Array(nor.buffer, l * N * N * 4, N * N),
      mask = files[l][1];
    for (let y = 0; y < N; y++) {
      const s = (N - 1 - y) * 2 * N,
        t = y * N;
      for (let x = 0; x < N; x++) {
        const p = d[s + x],
          q = d[s + N + x];
        C[t + x] = (p & 0xffffff) | (mask && ((q >> 16) & 255) > 127 ? 0xff000000 : 0);
        if (M) M[t + x] = q;
      }
    }
  });
  const tex = (data, srgb) => {
    const t = new THREE.DataArrayTexture(data, N, N, L);
    t.format = THREE.RGBAFormat;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = srgb ? 3 : 1;
    t.needsUpdate = true;
    return t;
  };
  return [tex(col, true), nor && tex(nor, false)];
}
// GLB ichidagi meshlarni nomi bo'yicha guruhlash
const pick = (g) => {
  const o = {};
  g.scene.updateMatrixWorld(true);
  g.scene.traverse((m) => {
    if (m.isMesh) {
      const n =
        m.parent && m.parent.name && !m.parent.isScene && m.parent !== g.scene ? m.parent.name : m.name;
      (o[n] ||= []).push(m);
    }
  });
  return o;
};
// obyekt nomi -> geometriya
const flat = (g) => {
  const o = {};
  g.scene.updateMatrixWorld(true);
  g.scene.traverse((m) => {
    if (m.isMesh) o[m.name] = m.geometry;
  });
  return o;
};
// Haydaladigan mashina faqat tanlanganda yuklanadi
const cars = {};
export const loadCar = (id) =>
  (cars[id] ||= new GLTFLoader()
    .loadAsync(BASE + (id === 'asaka' ? 'models/asaka.glb' : `models/cars/${id}.glb`))
    .then(pick)
    .catch((e) => {
      delete cars[id];
      throw e;
    }));
export async function loadAssets(low, tick) {
  const gl = new GLTFLoader(),
    model = (u) => gl.loadAsync(BASE + 'models/' + u),
    N = low ? 512 : 1024;
  const json = async (u) => {
    const r = await fetch(BASE + u);
    if (!r.ok) throw new Error('Yuklanmadi: ' + u);
    return r.json();
  };
  // qo'shimcha modellar (vite.config.js): fayli yo'q yoki buzuq bo'lsa oddiysi ko'rinadi
  const more = async (n) => {
    if (!__EXTRA__.includes(n)) return {};
    try {
      return flat(await model(n + '.glb'));
    } catch (e) {
      console.warn(n + '.glb ochilmadi', e);
      return {};
    }
  };
  const [asaka, street, trees, leaf, odam, rp, manifest, folk, kocha, chiroq, bog, xizmat] =
    await Promise.all([
      loadCar('asaka'),
      model('cars/kocha.glb'),
      model('trees.glb'),
      image('models/trees.png'),
      model('odam.glb'),
      json('rp.json'),
      json('models/b/manifest.json'),
      more('odamlar'),
      more('kocha'),
      more('chiroq'),
      more('bog'), // gulzor va butalar
      more('xizmat'), // tez yordam, evakuator, avariya joyidagi buyumlar
    ]);
  await tick();
  const [fac] = await layers(
    [
      ['f_house', 1],
      ['f_flat', 1],
      ['f_office', 1],
      ['f_shop', 1],
      ['g_shifer'],
      ['g_bitumen'],
      ['f_fence'],
      ['f_gate'],
      ['g_concrete'],
      ['g_asphalt'],
      ['f_brick', 1],
      ['f_modern', 1],
      ['f_classic', 1],
      ['f_glass', 1],
      ['f_frame'],
      ['f_garage'],
      ['f_school', 1],
    ],
    N,
    false,
  );
  await tick();
  const [gc, gn] = await layers(
    [['g_asphalt'], ['g_paver'], ['g_soil'], ['g_grass'], ['g_concrete'], ['g_gravel']],
    N,
    true,
  );
  const leafTex = (im) => {
      const t = new THREE.Texture(im);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 1;
      t.needsUpdate = true;
      t.flipY = false;
      return t;
    },
    lt = leafTex(leaf);
  const man = flat(odam);
  // turgan mashinalar: id -> [[yaqin bo'yoq, qolgani], [uzoq bo'yoq, qolgani]]
  const lods = { asaka: [[asaka.lodpaint[0].geometry, asaka.lodrest[0].geometry]] };
  for (const [n, [m]] of Object.entries(pick(street))) {
    const [id, far, part] = n.split('_');
    ((lods[id] ||= [[], []])[+(far === 'uzoq')] ||= [])[+(part === 'rest')] = m.geometry;
  }
  const bt = bog.buta && (await image('models/bog.png').catch(() => null));
  const A = {
    bog: bt && bog,
    bogTex: bt && leafTex(bt),
    man,
    folk: kits(folk),
    kocha,
    chiroq,
    xizmat,
    xona: {},
    shifoxona: {},
    transport: {},
    hayot: {},
    rp,
    manifest,
    lods,
  };
  Object.assign(A, { trees: pick(trees), leaf: lt, fac, gc, gn });
  more('transport').then((o) => (A.transport = o)); // avtobus saloni, poyezd
  more('hayot').then((o) => (A.hayot = o)); // attraksionlar va jonivorlar
  more('xona').then((o) => (A.xona = o)); // ichki jihozlar kutilmaydi: biznesga kirguncha yuklanib bo'ladi
  more('servis').then((o) => (A.servis = o)); // ko'targich, asbob javoni, moyka cho'tkasi
  more('idora').then((o) => (A.idora = o)); // IIB, sud va boshqa idoralar jihozlari
  more('yoqilgi').then((o) => (A.yoqilgi = o)); // kolonka, zaryad ustuni, shlang uchi, do'kon javonlari
  more('madaniyat').then((o) => (A.madaniyat = o)); // kreslo, parda, vitrina, kitob javoni, tablo
  more('shifoxona').then((o) => (A.shifoxona = o)); // shifoxona, stomatologiya va tug'ruqxona jihozlari
  return A;
}
