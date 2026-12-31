// Sozlamalar, yutuq fayli, tugma almashtirish va geympad tekshiruvi (brauzersiz)
import { readFileSync } from 'node:fs';
const store = () => {
  const o = {};
  Object.defineProperties(o, {
    getItem: { value: (k) => (Object.hasOwn(o, k) ? o[k] : null) },
    setItem: { value: (k, v) => void (o[k] = String(v)) },
    removeItem: { value: (k) => void delete o[k] },
  });
  return o;
};
const def = (k, value) => Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
def('localStorage', store());
def('sessionStorage', store());
let bad = 0;
const ok = (n, c) => {
  console.log(c ? 'OK  ' : 'XATO', n);
  if (!c) bad++;
};

// ---------- sozlamalar ----------
localStorage.setItem('ad-oyin', '{"eski":1}');
localStorage.setItem('boshqa', 'tegilmasin');
sessionStorage.setItem(
  'ad-import',
  JSON.stringify({
    'ad-oyin': '{"cash":7,"card":3,"day":4,"biz":{"a":{}}}',
    'ad-sozlama': '{"all":900,"sens":"x","fov":70,"invert":true,"keys":{"KeyP":"KeyU","KeyM":5}}',
  }),
);
const { S, exportText, readSave, firstRun } = await import('../src/settings.js');
ok('fayldan ochilgan yutuq joyiga tushadi', JSON.parse(localStorage['ad-oyin']).cash === 7);
ok('import bir marta ishlaydi', sessionStorage.getItem('ad-import') === null);
ok('begona yozuvga tegilmaydi', localStorage.boshqa === 'tegilmasin');
ok('chegaradan chiqqan son qisiladi', S.all === 100);
ok('buzuq son o‘rniga boshlang‘ich qiymat', S.sens === 100);
ok('to‘g‘ri sozlama saqlanadi', S.fov === 70 && S.invert === true);
ok('buzuq tugma tashlanadi', S.keys.KeyP === 'KeyU' && !('KeyM' in S.keys));
ok('yutuq bor joyda birinchi kirish emas', firstRun === false);
const q = readSave(exportText());
ok('saqlangan fayl qayta o‘qiladi', q.day === 4 && q.money === 10 && q.biz === 1);
ok('faylga faqat o‘yin yozuvlari kiradi', !('boshqa' in q.data) && 'ad-sozlama' in q.data);
ok('buzuq fayl xato beradi', typeof readSave('{') === 'string');
ok(
  'begona fayl xato beradi',
  typeof readSave('{"a":1}') === 'string' && typeof readSave('null') === 'string',
);
ok(
  'yutuqsiz fayl xato beradi',
  typeof readSave(JSON.stringify({ app: 'andijon-rp', data: { 'ad-gfx': 'past' } })) === 'string',
);

// ---------- tugmalar va geympad ----------
const sent = [];
class Ev {
  constructor(type, o) {
    Object.assign(this, { type }, o);
  }
}
def('KeyboardEvent', Ev);
def('addEventListener', () => {});
const body = { classList: { toggle() {} }, dispatchEvent: (e) => sent.push(`${e.type}:${e.code}`) };
def('document', { body, activeElement: body, querySelector: () => null });
let pads = [];
def('navigator', { getGamepads: () => pads });
const { Input } = await import('../src/input.js');
S.keys = {};
let mode = 'play',
  act = 'walk';
const I = new Input({ mode: () => mode, act: () => act });
const press = (code, type = 'keydown', o = {}) => {
  let stop = false;
  sent.length = 0;
  I.key({
    isTrusted: true,
    type,
    code,
    target: { tagName: 'BODY' },
    preventDefault() {},
    stopImmediatePropagation: () => (stop = true),
    ...o,
  });
  return [stop, sent.join()];
};
ok('standart tugma o‘zgarishsiz o‘tadi', press('KeyP')[0] === false);
ok('bo‘sh tugmaga ko‘chirish', I.bind('KeyP', 'KeyU') === '' && press('KeyU')[1] === 'keydown:KeyP');
ok('eski tugma endi ishlamaydi', press('KeyP')[0] === true && sent.length === 0);
ok('band tugma bilan almashadi', I.bind('KeyE', 'KeyM') !== '' && press('KeyM')[1] === 'keydown:KeyE');
ok('almashgan ikkinchi tugma', press('KeyE')[1] === 'keydown:KeyM' && I.keyName('KeyM') === 'E');
ok('qo‘yib yuborish ham o‘giriladi', press('KeyM', 'keyup')[1] === 'keyup:KeyE');
S.keys = { KeyP: 'KeyO', KeyT: 'KeyI' };
I.map();
ok(
  'yangi amal olgan tugma: eski ko‘chirish bekor',
  press('KeyO')[0] === false && press('KeyP')[0] === false && press('KeyI')[1] === 'keydown:KeyT',
);
S.keys = { KeyP: 'KeyU', KeyE: 'KeyM', KeyM: 'KeyE' };
I.map();
ok('raqam va Esc band qilinmaydi', I.bind('KeyE', 'Digit1') !== '' && I.bind('KeyE', 'Escape') !== '');
ok('yozish maydonida o‘girilmaydi', press('KeyU', 'keydown', { target: { tagName: 'INPUT' } })[0] === false);
const codes = I.actions.map((a) => S.keys[a[0]] || a[0]);
ok('ikki harakatda bitta tugma yo‘q', new Set(codes).size === codes.length);
S.keys = { KeyP: 'KeyE' };
I.map();
ok('to‘qnashgan yozuv tuzatiladi', I.inv.size === I.actions.length);
S.keys = {};
I.map();

const pad = { connected: true, id: 'Sinov', axes: [0, 0, 0, 0], buttons: [] };
for (let i = 0; i < 16; i++) pad.buttons.push({ pressed: false, value: 0 });
const set = (i, v) => (pad.buttons[i] = { pressed: v > 0.5, value: v });
pads = [pad];
let look = 0;
const poll = () => {
  sent.length = 0;
  I.poll(0.016, (x) => (look += x));
  return sent.join();
};
pad.axes = [0.1, -1, 0.5, 0];
poll();
ok('stik: yurish, qarash va sokin oraliq', I.axis.f === 1 && I.axis.s === 0 && look > 0);
act = 'drive';
pad.axes = [0, 0, 0, 0];
set(7, 0.6);
poll();
ok('RT gazni ohista beradi', I.axis.gas === 0.6 && I.axis.brake === 0);
set(7, 0);
set(3, 1);
ok('Y mashinadan tushiradi', poll() === 'keydown:KeyE' && poll() === '');
set(3, 0);
ok('Y qo‘yib yuborildi', poll() === 'keyup:KeyE');
set(1, 1);
poll();
pads = [];
ok('geympad uzilsa tugma bosilib qolmaydi', poll() === 'keyup:KeyH' && I.axis.gas === 0);

// ---------- xarita tanlovi ----------
const { MAPKIND } = await import('../src/joylar.js');
const { businesses } = JSON.parse(readFileSync(new URL('../public/rp.json', import.meta.url)));
for (const [k, n, t] of MAPKIND)
  if (Array.isArray(t)) ok(`xaritada bor: ${n}`, businesses.some((b) => t.includes(b.type)) && !!k);

console.log(bad ? `${bad} ta xato` : 'Hammasi joyida');
process.exit(bad ? 1 : 0);
