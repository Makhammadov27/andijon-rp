// Tugmalarni almashtirish va geympad. O'yinning hamma joyi standart tugmani (KeyE, KeyP, ...) kutadi:
// almashtirilgan tugma va geympad shu yerda standart tugmaga o'giriladi, shuning uchun boshqa kod o'zgarmaydi.
import { S } from './settings.js';

const ACTIONS = [
  ['KeyW', 'Oldinga, gaz'],
  ['KeyS', 'Orqaga, tormoz'],
  ['KeyA', 'Chapga'],
  ['KeyD', 'O‘ngga'],
  ['ShiftLeft', 'Yugurish'],
  ['Space', 'Sakrash, qo‘l tormozi'],
  ['KeyE', 'Harakat, mashinaga o‘tirish'],
  ['KeyP', 'Telefon'],
  ['KeyJ', 'Taksi ishi'],
  ['KeyM', 'Xarita'],
  ['KeyT', 'Joylar ro‘yxati'],
  ['KeyX', 'Mashinani chaqirish, avariya chirog‘i'],
  ['KeyR', 'Yo‘lga qaytish'],
  ['KeyC', 'Mashinada kamera'],
  ['KeyV', 'Piyodada kamera, mashinada o‘ngga burilish chirog‘i'],
  ['KeyZ', 'Chapga burilish chirog‘i'],
  ['KeyH', 'Signal'],
  ['KeyB', 'Radio'],
  ['KeyG', 'Dron'],
  ['KeyQ', 'Dron pastga'],
  ['KeyN', 'Kun va tun'],
  ['KeyL', 'Joy nomlari, mashinada yaqin chiroq'],
  ['KeyK', 'Ovozni o‘chirish'],
  ['KeyF', 'FPS, mashinada uzoq chiroq'],
  ['KeyY', 'Haydash panelida yana'],
  ['KeyO', 'Navigator diktori'],
];
const DEF = new Set(ACTIONS.map((a) => a[0]));
const NAME = {
  Space: 'Probel',
  ShiftLeft: 'Shift',
  ShiftRight: 'O‘ng Shift',
  ControlLeft: 'Ctrl',
  ControlRight: 'O‘ng Ctrl',
  AltLeft: 'Alt',
  AltRight: 'O‘ng Alt',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  Enter: 'Enter',
  Tab: 'Tab',
  CapsLock: 'Caps Lock',
  Backspace: 'Backspace',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Semicolon: ';',
  Quote: "'",
  Backquote: '`',
  Comma: ',',
  Period: '.',
  Slash: '/',
  Backslash: '\\',
};
const FIXED = /^(Escape|Digit\d|Numpad\d|Arrow\w+|Enter|Tab|Meta\w+|Control\w+|Alt\w+|F\d+|ContextMenu)$/;
const name = (c) => NAME[c] || c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ');

// Geympad (standart tartib): tugma raqami -> [piyoda, mashina, dron]
const PAD = {
  0: ['Space', 'Space', 'Space'],
  1: ['ShiftLeft', 'KeyH', 'KeyQ'],
  2: ['KeyJ', 'KeyJ', ''],
  3: ['KeyE', 'KeyE', 'KeyE'],
  4: ['KeyX', 'KeyB', ''],
  5: ['KeyV', 'KeyC', ''],
  7: ['ShiftLeft', '', ''],
  8: ['KeyM', 'KeyM', 'KeyM'],
  9: ['Escape', 'Escape', 'Escape'],
  10: ['', 'KeyX', 'ShiftLeft'],
  11: ['', 'KeyR', ''],
  12: ['KeyP', 'KeyP', ''],
  13: ['KeyG', 'KeyG', 'KeyG'],
  14: ['KeyT', 'KeyT', 'KeyT'],
  15: ['KeyN', 'KeyN', 'KeyN'],
};
const ACT = ['walk', 'drive', 'drone'];
const PADNAME = [
  'A',
  'B',
  'X',
  'Y',
  'LB',
  'RB',
  'LT',
  'RT',
  'Back',
  'Start',
  'L3',
  'R3',
  '✚↑',
  '✚↓',
  '✚←',
  '✚→',
];
const dead = (v) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84);

export class Input {
  // h: { mode(), act() }
  constructor(h) {
    this.h = h;
    this.actions = ACTIONS;
    this.grab = null; // sozlamada yangi tugma kutilayotgan bo'lsa
    this.pad = false; // oxirgi harakat geympaddan bo'ldimi
    this.axis = { f: 0, s: 0, gas: 0, brake: 0, up: 0, lx: 0, ly: 0 };
    this.held = {};
    this.rep = 0;
    this.map();
    for (const t of ['keydown', 'keyup']) addEventListener(t, (e) => this.key(e), true);
    addEventListener('mousedown', () => this.usePad(false), true);
  }
  // bosilgan tugma -> standart tugma
  map() {
    for (const k in S.keys) if (!DEF.has(k) || FIXED.test(S.keys[k]) || S.keys[k] === k) delete S.keys[k];
    // oldin bo'sh bo'lgan tugma yangi amalga berilgan bo'lsa, eski ko'chirish bekor bo'ladi
    for (let n = 1; n;) {
      n = 0;
      for (const k in S.keys)
        if (DEF.has(S.keys[k]) && !S.keys[S.keys[k]]) {
          delete S.keys[k];
          n = 1;
        }
    }
    const used = new Set();
    for (const k of DEF) {
      if (used.has(S.keys[k] || k)) delete S.keys[k];
      used.add(S.keys[k] || k);
    }
    this.inv = new Map(ACTIONS.map(([k]) => [S.keys[k] || k, k]));
  }
  // xato bo'lsa matni qaytadi; band tugma bosilsa ikkalasi almashadi
  bind(act, code) {
    if (FIXED.test(code)) return `${name(code)} band, boshqa tugma tanlang`;
    const other = this.inv.get(code),
      old = S.keys[act] || act;
    if (other === act) return '';
    S.keys[act] = code;
    if (other) S.keys[other] = old;
    this.map();
    return other ? `Almashdi: ${ACTIONS.find((a) => a[0] === other)[1]} endi ${name(old)}` : '';
  }
  keyName(code) {
    return name(S.keys[code] || code);
  }
  // ekrandagi yozuv uchun: geympad ishlatilayotgan bo'lsa uning tugmasi
  label(code, act = this.h.act()) {
    if (this.pad) {
      const a = ACT.indexOf(act === 'bus' ? 'drive' : act),
        b = Object.keys(PAD).find((q) => PAD[q][a] === code);
      if (b) return PADNAME[b];
    }
    return this.keyName(code);
  }
  usePad(on) {
    if (this.pad === on) return;
    this.pad = on;
    document.body.classList.toggle('pad', on);
    this.onSwitch?.();
  }
  key(e) {
    if (!e.isTrusted) return; // o'zimiz yuborgan
    if (e.type === 'keydown') this.usePad(false);
    if (this.grab && e.type === 'keydown') {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) this.grab(e.code);
      return;
    }
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || document.querySelector('dialog[open]')) return;
    if (e.type === 'keydown' && !/play|map/.test(this.h.mode())) return;
    const to = this.inv.get(e.code) ?? (DEF.has(e.code) ? '' : e.code);
    if (to === e.code) return;
    e.stopImmediatePropagation();
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    if (to) this.send(e.type, to, e.repeat);
  }
  send(type, code, repeat = false) {
    (document.activeElement || document.body).dispatchEvent(
      new KeyboardEvent(type, { code, key: code, repeat, bubbles: true, cancelable: true }),
    );
  }

  // ---------- geympad ----------
  padInfo() {
    const p = [...(navigator.getGamepads?.() || [])].find((q) => q?.connected);
    return p
      ? `Geympad ulangan: ${p.id.replace(/\s*\(.*$/, '')}`
      : 'Geympad topilmadi. Ulang va istalgan tugmasini bosing.';
  }
  // ochiq oyna: undagi tugmalar geympad bilan tanlanadi
  box() {
    for (const q of ['dialog[open]', '#menu', '#tele', '#map', '#phone', '#panel']) {
      const e = document.querySelector(q);
      if (e && e.getClientRects().length) return e;
    }
    return null;
  }
  move(box, x, y) {
    const L = [...box.querySelectorAll('button, input, a[href]')].filter(
        (e) => !e.disabled && e.getClientRects().length && e.type !== 'file',
      ),
      a = document.activeElement,
      mid = (e) => {
        const r = e.getBoundingClientRect();
        return [r.left + r.width / 2, r.top + r.height / 2];
      };
    if (!L.length) return;
    if (!L.includes(a)) {
      // ro'yxat yangilangan bo'lsa, oldingi joyga eng yaqini; menyuda katta tugma
      if (!this.at && box.id === 'menu') return this.focus(document.querySelector('#start'));
      const [px, py] = this.at || mid(L[0]);
      const d = (e) => Math.hypot(mid(e)[0] - px, mid(e)[1] - py);
      return this.focus(L.reduce((m, e) => (d(e) < d(m) ? e : m)));
    }
    if (a.type === 'range' && x) {
      a.value = +a.value + x * (+a.step || 1);
      a.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    const [ax, ay] = mid(a);
    let best = null,
      bd = 1e9;
    for (const e of L) {
      if (e === a) continue;
      const [ex, ey] = mid(e),
        go = (ex - ax) * x + (ey - ay) * y,
        side = Math.abs((ex - ax) * y) + Math.abs((ey - ay) * x);
      if (go < 4) continue;
      const d = go + side * 2.2;
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    if (best) this.focus(best);
  }
  focus(e) {
    e.focus();
    e.scrollIntoView({ block: 'nearest' });
    const r = e.getBoundingClientRect();
    this.at = [r.left + r.width / 2, r.top + r.height / 2];
  }
  // har kadrda; look(dx, dy) kamerani buradi
  poll(dt, look) {
    const p = [...(navigator.getGamepads?.() || [])].find((q) => q?.connected && q.buttons.length > 9),
      A = this.axis;
    if (!p) {
      if (this.live) this.drop();
      return;
    }
    this.live = true;
    const b = (i) => p.buttons[i]?.value || 0,
      [lx, ly, rx, ry] = [0, 1, 2, 3].map((i) => dead(p.axes[i] || 0));
    if (lx || ly || rx || ry || p.buttons.some((q) => q.pressed)) this.usePad(true);
    const mode = this.h.mode(),
      act = this.h.act(),
      play = mode === 'play',
      box = this.box(),
      a = ACT.indexOf(act === 'bus' ? 'drive' : act); // avtobusda ham o'sha tugmalar
    // yangi oyna ochildi: tanlash boshidan, menyuda katta tugmadan
    if (box?.id !== this.was) {
      this.was = box?.id;
      this.at = null;
      if (this.pad && this.was === 'menu') this.move(box, 0, 1);
    }
    A.f = play ? -ly : 0;
    A.s = play ? lx : 0;
    A.gas = play && act === 'drive' ? b(7) : 0;
    A.brake = play && act === 'drive' ? b(6) : 0;
    A.up = play && act === 'drone' ? b(7) - b(6) : 0;
    if (play && (rx || ry)) look(rx * dt * 1300, ry * dt * 900);
    if (mode === 'load') return;

    // oynada yo'nalish: krestovina, menyularda chap stik ham
    const st = box && !play,
      nx = b(15) - b(14) || (st && Math.abs(lx) > 0.5 ? Math.sign(lx) : 0),
      ny = b(13) - b(12) || (st && Math.abs(ly) > 0.5 ? Math.sign(ly) : 0);
    if (box && (nx || ny)) {
      this.rep -= dt;
      if (this.rep <= 0) {
        this.move(box, ny ? 0 : nx, ny);
        this.rep = this.nav ? 0.13 : 0.4;
        this.nav = true;
      }
    } else {
      this.rep = 0;
      this.nav = false;
    }
    p.buttons.forEach((q, i) => {
      const on = i === 7 ? q.value > 0.4 : q.pressed,
        was = this.held[i];
      if (on === !!was) return;
      if (!on) {
        if (typeof was === 'string') this.send('keyup', was);
        return delete this.held[i];
      }
      this.held[i] = true;
      if (box) {
        if (i === 0) {
          const e = document.activeElement;
          return box.contains(e) && e !== box ? e.click() : this.move(box, 0, 1);
        }
        if (i === 1) return this.send('keydown', 'Escape');
        if (i > 11) return;
        if (!play && i !== 9 && !(i === 8 && mode === 'map')) return;
      }
      const code = PAD[i]?.[a];
      if (!code) return;
      this.held[i] = code;
      this.send('keydown', code);
    });
  }
  drop() {
    this.live = false;
    for (const i in this.held) if (typeof this.held[i] === 'string') this.send('keyup', this.held[i]);
    this.held = {};
    for (const k in this.axis) this.axis[k] = 0;
    this.usePad(false);
  }
}
