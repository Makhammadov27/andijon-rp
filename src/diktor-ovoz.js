// Navigator diktori: ovoz tanlash, gapirish va ekrandagi burilish kartasi. Gaplari: src/diktor.js
import { Diktor, SAY, cyr } from './diktor.js';
import { S } from './settings.js';
import { dist, minutes } from './joylar.js';

const synth = globalThis.speechSynthesis,
  WOMAN = /madina|irina|svetlana|google|dariya/i,
  MAN = /sardor|pavel|dmitry/i,
  // yo'nalish belgisi: [chizig'i, uchi]
  ARROW = {
    left: ['M16 20v-6a4 4 0 00-4-4H5', 'M9 5l-5 5 5 5'],
    right: ['M8 20v-6a4 4 0 014-4h7', 'M15 5l5 5-5 5'],
    sleft: ['M15 20v-5L7 7', 'M7 13V6h7'],
    sright: ['M9 20v-5l8-8', 'M17 13V6h-7'],
    uturn: ['M17 20V9a5 5 0 00-10 0v6', 'M3 12l4 4 4-4'],
    go: ['M12 20V5', 'M6 10l6-6 6 6'],
  };

// ---------- ovoz ----------
export class Voice {
  constructor(snd) {
    this.snd = snd;
    this.bad = new Set(); // ishlamagan ovozlar (masalan, internet yo'q)
    this.queue = null;
    this.now = null;
    synth?.getVoices(); // ro'yxat keyinroq keladi, oldindan so'raymiz
  }
  // o'zbekcha bo'lsa o'sha, bo'lmasa ruscha ovoz kirillcha matnni o'qiydi
  pick() {
    const L = (synth?.getVoices() || []).filter((v) => !this.bad.has(v.name)),
      want = S.diktor === 'erkak' ? MAN : WOMAN;
    for (const lang of ['uz', 'ru']) {
      const T = L.filter((v) => v.lang.toLowerCase().startsWith(lang));
      if (T.length)
        return { v: T.find((v) => want.test(v.name)) || T[0], lang, fit: T.some((v) => want.test(v.name)) };
    }
    return null;
  }
  get volume() {
    return this.snd.muted ? 0 : Math.min(1, (S.all / 80) * (S.nav / 100));
  }
  // now: gapirayotganini bo'lib aytadi
  say(t, now) {
    if (!S.speak || !this.volume) return;
    if (this.now && !now) return void (this.queue = t);
    this.queue = null;
    if (this.now) {
      this.now.onend = this.now.onerror = null;
      synth.cancel();
    }
    this.speak(t);
  }
  speak(t) {
    const q = this.pick();
    if (!q) return this.snd.tone(660, 880); // gapira olmasa mayin ohang, matni kartada
    const u = (this.now = new SpeechSynthesisUtterance(q.lang === 'uz' ? t : cyr(t)));
    u.voice = q.v;
    u.lang = q.v.lang;
    u.volume = this.volume;
    u.rate = q.lang === 'uz' ? 1.05 : 1;
    u.pitch = q.fit ? 1 : S.diktor === 'erkak' ? 0.75 : 1.15;
    const end = () => {
      if (this.now !== u) return;
      clearTimeout(this.guard);
      this.now = null;
      const n = this.queue;
      this.queue = null;
      if (n) this.speak(n);
      else this.snd.duck(false);
    };
    u.onend = end;
    u.onerror = (e) => {
      if (this.now !== u) return;
      if (/network|synthesis|voice|language/.test(e.error)) {
        this.bad.add(q.v.name);
        this.now = null;
        return this.speak(t); // boshqa ovoz bilan
      }
      end();
    };
    // brauzer tugaganini aytmay qolsa navbat to'xtab qolmasin
    clearTimeout(this.guard);
    this.guard = setTimeout(end, 4000 + t.length * 110);
    this.snd.duck(true);
    synth.speak(u);
  }
  stop() {
    this.queue = null;
    if (!this.now) return;
    this.now = null;
    clearTimeout(this.guard);
    synth.cancel();
    this.snd.duck(false);
  }
  // sozlamada ko'rsatiladigan izoh
  note() {
    const q = this.pick();
    if (!q) return 'Brauzeringizda mos ovoz topilmadi. O‘zbekcha ovoz Microsoft Edge’da bor.';
    return q.lang === 'uz'
      ? 'O‘zbekcha ovoz tayyor.'
      : 'Bu brauzerda o‘zbekcha ovoz yo‘q, matnni ruscha ovoz o‘qiydi. O‘zbekcha ovoz Microsoft Edge’da bor.';
  }
}

// ---------- navigator ----------
export function createDiktor({ game, map, mm, v, voice, limits }) {
  const { nav, state, law } = game,
    near = (x, z, r) => map.nearestRoad(x, z, r, 4),
    D = new Diktor(
      (x, z) => {
        const i = nav.ids.get(x + ',' + z);
        return i === undefined ? 0 : new Set(nav.E[i].map((e) => e[0])).size;
      },
      (x, z) => map.d.names[near(x, z, 8)?.q.r.n] || '',
    ),
    box = document.createElement('div');
  box.id = 'turn';
  box.hidden = true;
  box.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path/><path/></svg><b></b><span></span><small></small>';
  document.querySelector('#hud').append(box);
  const [svg, b, span, small] = box.children;
  let t = 0,
    old = '';
  const put = (e, x) => e.textContent !== x && (e.textContent = x);
  return {
    D,
    voice,
    last: '',
    // yurish holati o'zgarganda
    stop() {
      D.clear();
      voice.stop();
      box.hidden = true;
    },
    step(dt, act) {
      if (act !== 'drive') {
        if (!box.hidden || D.path) this.stop();
        return;
      }
      if ((t += dt) < 0.12) return;
      const n = mm.nav,
        kmh = Math.abs(v.fwd) * 3.6,
        q = D.step(t, {
          p: n?.path && n.at !== undefined ? n.path : null,
          key: n ? `${n.x},${n.z}` : '',
          left: n?.at,
          kmh,
          limit: limits.kmh,
          radar: !!state.gear.nav && v.fwd * 3.6 > law.max(v) && v.y < 2 && law.near(v, 130),
          fuel: state.fuel / state.tank,
          electric: state.electric,
          street: map.d.names[near(v.x, v.z, 14)?.q.r.n] || '',
        });
      t = 0;
      if (q) {
        this.last = q.t;
        voice.say(q.t, q.now);
      }
      box.hidden = !D.path;
      if (box.hidden) return;
      const k = D.next,
        a = k && k.d < 1500 ? k.k : 'go';
      if (a !== old) {
        old = a;
        [...svg.children].forEach((e, i) => e.setAttribute('d', ARROW[a][i]));
      }
      put(b, k ? dist(k.d) : dist(n.at));
      put(span, k ? k.n || SAY[k.k][0].toUpperCase() + SAY[k.k].slice(1) : 'Manzilgacha to‘g‘ri');
      put(small, `Jami ${dist(n.at)}, ${minutes(n.at)} daqiqa`);
    },
  };
}
