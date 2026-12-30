// Ob-havo: ochiq, bulut, yomg'ir, tuman. Osmon, yorug'lik, tuman masofasi, ho'l yo'l va yomg'ir tomchilari.
// Boshqa kod uchun: world.weather (nomi), world.wet va world.rain (0..1).
import * as THREE from 'three';

export const WEATHER = {
  auto: { label: 'Tabiiy' },
  ochiq: { label: 'Ochiq', cover: 0, sun: 1, hemi: 1, fog: 1, haze: 0, wet: 0, rain: 0, p: 50 },
  bulut: { label: 'Bulut', cover: 0.85, sun: 0.22, hemi: 1.2, fog: 0.95, haze: 0.1, wet: 0, rain: 0, p: 25 },
  yomgir: { label: 'Yomg‘ir', cover: 1, sun: 0.1, hemi: 1.1, fog: 0.72, haze: 0.35, wet: 1, rain: 1, p: 17 },
  tuman: { label: 'Tuman', cover: 1, sun: 0.14, hemi: 1.2, fog: 0.24, haze: 1, wet: 0.15, rain: 0, p: 8 },
};
const KEYS = ['cover', 'sun', 'hemi', 'fog', 'haze', 'wet', 'rain'];
// bulutli osmon rangi, kun vaqtiga qarab
export const GREY = { day: 0xb4bcc3, dusk: 0x8d8287, night: 0x151a26 };

export class Weather {
  constructor(scene) {
    this.name = 'ochiq';
    this.auto = false;
    this.now = Object.fromEntries(KEYS.map((k) => [k, WEATHER.ochiq[k]]));
    this.left = 0; // tabiiy rejimda keyingi o'zgarishgacha (soniya)
    this.u = { t: { value: 0 }, k: { value: 0 }, c: { value: new THREE.Color() } };
    scene.add((this.drops = this.rainMesh()));
  }
  rainMesh() {
    const N = 3200,
      p = new Float32Array(N * 6),
      e = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
      const [x, y, z] = [Math.random(), Math.random(), Math.random()];
      p.set([x, y, z, x, y, z], i * 6);
      e[i * 2 + 1] = 1;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('e', new THREE.BufferAttribute(e, 1));
    const m = new THREE.LineSegments(
      g,
      new THREE.ShaderMaterial({
        uniforms: this.u,
        transparent: true,
        depthWrite: false,
        fog: false,
        // tomchilar kamera atrofidagi qutida aylanadi
        vertexShader: `attribute float e; uniform float t; varying float a;
          void main(){ vec3 B = vec3(34., 17., 34.), q = position * B; q.y -= t * (15. + 5. * fract(position.x * 37.)); q.x += t * 1.6;
          vec3 w = mod(q - cameraPosition, B) - B * .5 + cameraPosition; w += e * vec3(-.05, .55, 0.);
          float d = length(w - cameraPosition); a = smoothstep(1.4, 3.5, d) * (1. - smoothstep(9., 17., d)) * (1. - e * .7); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
        fragmentShader:
          'uniform float k; uniform vec3 c; varying float a; void main(){ gl_FragColor = vec4(c, a * k * .42); }',
      }),
    );
    m.frustumCulled = false;
    m.renderOrder = 8;
    m.visible = false;
    return m;
  }
  // k: WEATHER kaliti; now: silliq o'tishsiz
  set(k, now) {
    if (!WEATHER[k]) k = 'auto';
    this.auto = k === 'auto';
    if (this.auto) this.roll();
    else this.name = k;
    if (now) Object.assign(this.now, Object.fromEntries(KEYS.map((q) => [q, WEATHER[this.name][q]])));
  }
  roll() {
    const L = Object.entries(WEATHER).filter(([k, w]) => w.p && k !== this.next);
    let r = Math.random() * L.reduce((s, q) => s + q[1].p, 0);
    this.name = (L.find((q) => (r -= q[1].p) < 0) || L[0])[0];
    this.next = this.name;
    this.left = 200 + Math.random() * 280;
  }
  // true: ko'rinish o'zgardi, yorug'likni qayta hisoblash kerak
  step(t, inside) {
    const dt = Math.min(0.1, Math.max(0, t - (this.t ?? t)));
    this.t = t;
    if (this.auto && (this.left -= dt) < 0) this.roll();
    const w = WEATHER[this.name],
      n = this.now;
    let ch = false;
    for (const k of KEYS) {
      const d = w[k] - n[k];
      if (!d) continue;
      // yo'l ho'l bo'lishi tez, qurishi sekin
      const v = (k === 'wet' && d < 0 ? 0.02 : 0.12) * dt;
      n[k] = Math.abs(d) <= v ? w[k] : n[k] + Math.sign(d) * v;
      ch = true;
    }
    this.u.t.value = t % 1000;
    this.u.k.value = n.rain;
    this.drops.visible = n.rain > 0.02 && !inside;
    return ch;
  }
}
