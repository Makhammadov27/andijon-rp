// Haydovchi paneli: pastdagi tugmalar, tezlik belgisi va aylanish shkalasi. Mantiqi: src/haydash.js
import { Lamps, Limits } from './haydash.js';
import { S } from './settings.js';

const svg = (d) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`,
  ICON = {
    left: svg('<path d="M11 5l-7 7 7 7v-4h9V9h-9z"/>'),
    right: svg('<path d="M13 5l7 7-7 7v-4H4V9h9z"/>'),
    hazard: svg('<path d="M12 4L3 20h18z"/><path d="M12 10v5M12 17.4v.1"/>'),
    low: svg('<path d="M12 5c5 0 9 3 9 7s-4 7-9 7z"/><path d="M9 7l-6 2M9 11l-6 2M9 15l-6 2"/>'),
    high: svg('<path d="M12 5c5 0 9 3 9 7s-4 7-9 7z"/><path d="M9 7H3M9 12H3M9 17H3"/>'),
    horn: svg('<path d="M4 9v6h4l6 5V4L8 9z"/><path d="M17.5 9a4 4 0 010 6M20 6.500a8 8 0 010 11"/>'),
    more: svg(
      '<path d="M4 7h9M19 7h1M4 12h2M12 12h8M4 17h8M18 17h2"/><circle cx="16" cy="7" r="2.200"/><circle cx="9" cy="12" r="2.200"/><circle cx="15" cy="17" r="2.200"/>',
    ),
    radio: svg(
      '<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M6 9l11-5"/><circle cx="8.500" cy="14.500" r="2.500"/><path d="M14 13h4M14 16.500h4"/>',
    ),
    cam: svg(
      '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7l2-3h4l2 3"/><circle cx="12" cy="13.500" r="3.500"/>',
    ),
    back: svg('<path d="M4 10h10a5 5 0 010 10h-4"/><path d="M8 6l-4 4 4 4"/>'),
    voice: svg(
      '<circle cx="9" cy="8" r="4"/><path d="M2.500 20a6.500 6.500 0 0113 0"/><path d="M16.500 5.500a4 4 0 010 5M19.500 3.500a8 8 0 010 9"/>',
    ),
    phone: svg('<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>'),
    map: svg(
      '<path d="M9 4L3 6.500V20l6-2.500 6 2.500 6-2.500V4l-6 2.500z"/><path d="M9 4v13.500M15 6.500V20"/>',
    ),
    time: svg('<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>'),
  },
  // [kalit, tugma, nomi]
  MAIN = [
    [
      ['left', 'KeyZ', 'Chapga burilish'],
      ['hazard', 'KeyX', 'Avariya chirog‘i'],
      ['right', 'KeyV', 'O‘ngga burilish'],
    ],
    [
      ['low', 'KeyL', 'Yaqin chiroq'],
      ['high', 'KeyF', 'Uzoq chiroq'],
      ['horn', 'KeyH', 'Signal'],
    ],
    [['more', 'KeyY', 'Yana']],
  ],
  MORE = [
    ['radio', 'KeyB', 'Radio'],
    ['cam', 'KeyC', 'Kamera'],
    ['back', 'KeyR', 'Yo‘lga qaytish'],
    ['voice', 'KeyO', 'Diktor'],
    ['phone', 'KeyP', 'Telefon'],
    ['map', 'KeyM', 'Xarita'],
    ['time', 'KeyN', 'Vaqt'],
  ],
  CELLS = 12;

export function createDash({ input, map, rp, snd, v, getCar, night }) {
  const lamps = new Lamps(),
    limits = new Limits(map, rp.signs),
    hud = document.querySelector('#hud'),
    speed = document.querySelector('#speed'),
    box = document.createElement('div'),
    extra = document.createElement('div'),
    row = document.createElement('div'),
    sign = document.createElement('div'),
    rev = document.createElement('div'),
    B = {};
  box.id = 'dash';
  extra.className = 'group';
  extra.hidden = true;
  row.className = 'row';
  sign.id = 'limit';
  sign.title = 'Ruxsat etilgan tezlik';
  rev.id = 'rev';
  for (let i = 0; i < CELLS; i++) rev.append(document.createElement('i'));
  speed.prepend(sign);
  speed.append(rev);
  const button = ([k, code, n], text) => {
    const b = document.createElement('button'),
      c = document.createElement('kbd');
    b.type = 'button';
    b.tabIndex = -1; // probel haydashda tugmani bosib yubormasin
    b.title = b.ariaLabel = n;
    b.innerHTML = ICON[k];
    b.append(c);
    if (text) {
      const s = document.createElement('span');
      s.textContent = n;
      b.append(s);
    }
    const up = () => input.send('keyup', code);
    b.onpointerdown = (e) => {
      e.preventDefault();
      input.send('keydown', code);
    };
    b.onpointerup = b.onpointerleave = up;
    B[k] = { b, c, code };
    return b;
  };
  for (const G of MAIN) {
    const g = document.createElement('div');
    g.className = 'group';
    g.append(...G.map((q) => button(q, q[0] === 'more')));
    row.append(g);
  }
  extra.append(...MORE.map((q) => button(q, true)));
  box.append(extra, row);
  hud.append(box);
  // har xil qiymat faqat o'zgarganda yoziladi
  const old = {},
    set = (k, x, fn) => {
      if (old[k] === x) return;
      old[k] = x;
      fn(x);
    },
    press = (k, on) => set(k, on, (x) => B[k].b.classList.toggle('on', x));
  const lights = () => {
    const n = night();
    getCar().lights(n, lamps.low(n > 0.2), lamps.high);
  };
  return {
    lamps,
    limits,
    lights,
    labels() {
      for (const k in B) B[k].c.textContent = input.label(B[k].code, 'drive');
    },
    // haydash paytidagi tugma: ishlatilsa true
    key(k) {
      if (k === 'KeyZ') lamps.signal(1);
      else if (k === 'KeyV') lamps.signal(-1);
      else if (k === 'KeyX') lamps.warn();
      else if (k === 'KeyL') lamps.toggleLow(night() > 0.2);
      else if (k === 'KeyF') lamps.toggleHigh();
      else if (k === 'KeyY') extra.hidden = !extra.hidden;
      else return false;
      if (k === 'KeyL' || k === 'KeyF') {
        lights();
        snd.tick(true);
      }
      this.draw();
      return true;
    },
    // act: hozirgi holat. Mashinadan tushganda faqat avariya chirog'i ishlab turadi
    step(dt, act) {
      if (act !== 'drive') lamps.turn = 0;
      const e = lamps.step(dt, v);
      if (e && act === 'drive') snd.tick(e === 'on');
      getCar().signal(lamps.left, lamps.right);
      if (act === 'drive') v.limit = limits.step(dt, v);
    },
    draw() {
      const n = night() > 0.2,
        kmh = Math.abs(v.fwd) * 3.6;
      press('left', lamps.left);
      press('right', lamps.right);
      press('hazard', lamps.hazard && lamps.lit);
      press('low', lamps.low(n));
      press('high', lamps.high);
      press('horn', !!snd.h);
      press('voice', S.speak);
      press('more', !extra.hidden);
      set('limit', limits.kmh, (x) => (sign.textContent = x));
      set('over', kmh > limits.kmh + 2, (x) => speed.classList.toggle('over', x));
      set('rev', Math.round(Math.max(0, Math.min(1, (v.rpm - 700) / 5300)) * CELLS), (x) => {
        for (let i = 0; i < CELLS; i++) rev.children[i].className = i < x ? (i > 9 ? 'hot' : 'on') : '';
      });
    },
  };
}
