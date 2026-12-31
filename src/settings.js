// Sozlamalar: saqlash, oynasi va yutuqni faylga chiqarish
const KEY = 'ad-sozlama',
  IMPORT = 'ad-import',
  APP = 'andijon-rp';

// Fayldan ochilgan yutuq shu yerda, hamma narsadan oldin joyiga qo'yiladi: ochiq sahifaning o'zi uni bosib yozmasin
try {
  const q = sessionStorage.getItem(IMPORT);
  if (q) {
    sessionStorage.removeItem(IMPORT);
    for (const k of Object.keys(localStorage)) if (k.startsWith('ad-')) localStorage.removeItem(k);
    for (const [k, v] of Object.entries(JSON.parse(q))) localStorage.setItem(k, v);
  }
} catch (e) {
  console.error(e);
}

const has = (k) => {
  try {
    return localStorage.getItem(k) !== null;
  } catch {
    return false;
  }
};
export const firstRun = !has('ad-oyin');

// [eng kichik, eng katta, boshlang'ich]
const NUM = {
  all: [0, 100, 80],
  engine: [0, 100, 70],
  city: [0, 100, 70],
  radio: [0, 100, 60],
  nav: [0, 100, 90],
  sens: [20, 300, 100],
  fov: [50, 85, 62],
};
export const S = { invert: false, hint: true, speak: true, diktor: 'ayol', keys: {}, station: 0, tut: -1 };
for (const k in NUM) S[k] = NUM[k][2];
try {
  const q = JSON.parse(localStorage.getItem(KEY)) || {};
  for (const k in NUM) if (Number.isFinite(q[k])) S[k] = Math.max(NUM[k][0], Math.min(NUM[k][1], q[k]));
  if (q.diktor === 'erkak') S.diktor = q.diktor;
  for (const k of ['invert', 'hint', 'speak']) if (typeof q[k] === 'boolean') S[k] = q[k];
  for (const k of ['station', 'tut']) if (Number.isInteger(q[k])) S[k] = q[k];
  for (const [k, v] of Object.entries(q.keys || {})) if (typeof v === 'string') S.keys[k] = v;
} catch {}
export const saveSettings = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch {}
};

// ---------- yutuq fayli ----------
export function exportText() {
  const data = {};
  for (const k of Object.keys(localStorage)) if (k.startsWith('ad-')) data[k] = localStorage.getItem(k);
  return JSON.stringify({ app: APP, v: 1, date: new Date().toISOString(), data }, null, 1);
}
// Fayl to'g'ri bo'lsa { data, day, money, biz }, aks holda xato matni
export function readSave(text) {
  let q, o;
  try {
    q = JSON.parse(text);
  } catch {
    return 'Bu fayl ochilmadi: Andijon RP yutug‘i emas';
  }
  if (q?.app !== APP || !q.data || typeof q.data !== 'object') return 'Bu fayl Andijon RP yutug‘i emas';
  const data = {};
  for (const [k, v] of Object.entries(q.data))
    if (/^ad-[a-z0-9]+$/.test(k) && typeof v === 'string') data[k] = v;
  try {
    o = JSON.parse(data['ad-oyin']);
  } catch {}
  if (!o || typeof o !== 'object') return 'Faylda yutuq topilmadi';
  return {
    data,
    day: Number(o.day) || 1,
    money: (Number(o.cash) || 0) + (Number(o.card) || 0),
    biz: Object.keys(o.biz || {}).length,
  };
}
const applySave = (data) => {
  sessionStorage.setItem(IMPORT, JSON.stringify(data));
  location.reload();
};

// ---------- oyna ----------
const SLIDE = [
  ['all', 'Umumiy ovoz', '%'],
  ['engine', 'Motor va mashina', '%'],
  ['city', 'Shahar', '%'],
  ['radio', 'Radio', '%'],
  ['nav', 'Navigator diktori', '%'],
  ['sens', 'Sichqon tezligi', '%'],
  ['fov', 'Ko‘rish burchagi', '°'],
];

// o: { input, change(k), save(), restart(), ui() }
export class SettingsUi {
  constructor(o) {
    this.o = o;
    const D = (this.dlg = document.querySelector('#settings')),
      $ = (s) => D.querySelector(s),
      el = (t, c, x) => {
        const e = document.createElement(t);
        if (c) e.className = c;
        if (x !== undefined) e.textContent = x;
        return e;
      };
    this.el = el;
    const ranges = {};
    for (const [k, n, u] of SLIDE) {
      const l = el('label', 'slide'),
        i = el('input'),
        v = el('output', '', S[k] + u);
      i.type = 'range';
      [i.min, i.max] = NUM[k];
      i.step = k === 'sens' ? 10 : k === 'fov' ? 1 : 5;
      i.value = S[k];
      i.dataset.k = k;
      i.oninput = () => {
        S[k] = +i.value;
        v.textContent = S[k] + u;
        saveSettings();
        o.change(k);
      };
      ranges[k] = i;
      l.append(el('span', '', n), v, i);
      $(k === 'sens' ? '#set-mouse' : k === 'fov' ? '#set-view' : '#set-sound').append(l);
    }
    const check = (k, n, to) => {
      const l = el('label', 'check'),
        i = el('input');
      i.type = 'checkbox';
      i.checked = S[k];
      i.dataset.k = k;
      i.onchange = () => {
        S[k] = i.checked;
        saveSettings();
        o.change(k);
      };
      l.append(i, el('span', '', n));
      $(to).append(l);
    };
    check('speak', 'Diktor yo‘lni aytib tursin', '#set-sound');
    const seg = el('div', 'seg'),
      who = [
        ['ayol', 'Ayol ovozi'],
        ['erkak', 'Erkak ovozi'],
      ].map(([k, n]) => {
        const b = el('button', '', n);
        b.type = 'button';
        b.onclick = () => {
          S.diktor = k;
          saveSettings();
          show();
          o.change('diktor');
        };
        return [k, b];
      }),
      show = () => who.forEach(([k, b]) => b.setAttribute('aria-pressed', k === S.diktor));
    seg.role = 'group';
    seg.ariaLabel = 'Diktor ovozi';
    seg.append(...who.map((q) => q[1]));
    this.voiceNote = el('small');
    $('#set-sound').append(seg, this.voiceNote);
    show();
    check('invert', 'Yuqori va pastni almashtirish', '#set-mouse');
    check('hint', 'Tugmalar yozuvi ekran pastida tursin', '#set-view');

    this.note = $('#set-note');
    $('#set-close').onclick = () => this.close();
    D.addEventListener('close', () => {
      o.input.grab = null;
      this.found = null;
      o.ui();
    });
    // tashqarisini bosish ham yopadi
    D.addEventListener('mousedown', (e) => e.target === D && this.close());
    addEventListener(
      'keydown',
      (e) => {
        if (!D.open || e.code !== 'Escape') return;
        e.preventDefault();
        e.stopImmediatePropagation();
        this.close();
      },
      true,
    );
    $('#set-keysreset').onclick = () => {
      S.keys = {};
      this.keysChanged();
      this.say('Tugmalar boshlang‘ich holatga qaytdi');
    };
    $('#set-tut').onclick = () => {
      S.tut = 0;
      saveSettings();
      o.restart();
      this.say('O‘yinga qaytsangiz, o‘rgatish boshidan boshlanadi');
    };
    $('#set-export').onclick = () => {
      o.save();
      const a = el('a');
      a.href = URL.createObjectURL(new Blob([exportText()], { type: 'application/json' }));
      a.download = `andijon-rp-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      this.say('Yutuq fayli yuklab olindi');
    };
    const file = $('#set-file');
    $('#set-import').onclick = () => file.click();
    file.onchange = async () => {
      const f = file.files[0];
      file.value = '';
      if (f) this.take(f.size > 4e6 ? '' : await f.text());
    };
    $('#set-apply').onclick = () => this.found && applySave(this.found.data);
  }
  say(t) {
    this.note.textContent = t;
  }
  take(text) {
    const q = readSave(text),
      b = this.dlg.querySelector('#set-apply');
    this.found = typeof q === 'string' ? null : q;
    b.hidden = !this.found;
    this.say(
      this.found
        ? `Faylda: ${q.day}-kun, ${Math.round(q.money).toLocaleString('ru-RU')} so‘m, ${q.biz} ta biznes. Ochsangiz, hozirgi yutuq o‘rniga shu turadi.`
        : q,
    );
    if (this.found) b.focus();
  }
  keysChanged() {
    saveSettings();
    this.o.change('keys');
    this.keys();
  }
  keys() {
    const { input } = this.o,
      { el } = this,
      L = this.dlg.querySelector('#set-keys');
    L.replaceChildren(
      ...input.actions.map(([code, n]) => {
        const r = el('div'),
          b = el('button', '', input.keyName(code));
        b.type = 'button';
        b.ariaLabel = `${n}: ${b.textContent}. Almashtirish`;
        b.onclick = () => {
          this.keys();
          const c = [...L.children][input.actions.findIndex((a) => a[0] === code)].lastChild;
          c.textContent = 'Tugmani bosing';
          c.classList.add('wait');
          c.focus();
          input.grab = (k) => {
            input.grab = null;
            const e = k === 'Escape' ? '' : input.bind(code, k);
            if (e) this.say(e);
            this.keysChanged();
            [...L.children][input.actions.findIndex((a) => a[0] === code)].lastChild.focus();
          };
        };
        r.append(el('span', '', n), b);
        return r;
      }),
    );
  }
  open() {
    this.say('');
    this.voiceNote.textContent = this.o.voiceNote();
    this.dlg.querySelector('[data-k=speak]').checked = S.speak;
    this.found = null;
    this.dlg.querySelector('#set-apply').hidden = true;
    this.dlg.querySelector('#set-pad').textContent = this.o.input.padInfo();
    this.keys();
    this.o.ui();
    this.dlg.showModal();
  }
  close() {
    this.dlg.close();
  }
}
