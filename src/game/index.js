// O'yin mantig'ini shahar bilan bog'laydi. main.js faqat shu faylni chaqiradi.
import * as THREE from 'three';
import './game.css';
import { ME, LAW, FIRST_CAR, SHIRTS, WEAR, som, short } from './config.js';
import { GameState } from './state.js';
import { Nav, along } from './nav.js';
import { Jobs } from './jobs.js';
import { Law } from './law.js';
import { GameUi, PAGES, el, list } from './ui.js';
import { actions, facts } from './actions.js';
import { Walker } from '../rp.js';
import { ISH } from '../servis.js';
import { IDORA } from '../idora.js';
import { isStation } from './xizmat.js';
import { Quyish, YETADI, eshik, oraliq, shoxKind, ustunlar } from '../shoxobcha.js';
import { check } from './quests.js';
import { dresser } from './kiyim.js';
import { tibKind } from '../tibbiyot.js';
import { Qissa } from './qissa.js';

const KEY = 'ad-oyin';
const PHASE = { day: 9 * 60, dusk: 18 * 60, night: 21 * 60 };
// Boshlashda qaysi mashina yuklanadi: tanlov o'yin saqlovida turadi
export const savedCar = () => {
  try {
    return new GameState(JSON.parse(localStorage.getItem(KEY))).car;
  } catch {
    return FIRST_CAR;
  }
};
const phaseOf = (m) => (m < 330 || m >= 1200 ? 'night' : m < 420 || m >= 1080 ? 'dusk' : 'day');
const LOW = {
  food: 'Qorningiz ochdi',
  water: 'Chanqadingiz',
  energy: 'Charchadingiz. Uxlash yoki dam olish kerak',
};

// h: { api, map, world, scene, parts, mm, man, v, say, panel, setTime, setAct, teleport, isMuted, getAct }
export function createGame(h) {
  const { api, map, world, scene, mm, man, v, say } = h,
    byId = new Map(api.businesses.map((b) => [b.id, b]));
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(KEY));
  } catch {}
  const state = new GameState(saved, byId),
    nav = new Nav(map),
    jobs = new Jobs({ businesses: api.businesses, nav, state }),
    law = new Law(map, { junctions: h.rp.junctions, signals: h.rp.signals }, world.signals),
    ui = new GameUi(document.querySelector('#hud')),
    // yuk mashinaning orqa eshigidan ortiladi
    parked = () => {
      const r = v.spec.rear + 0.6;
      return { x: v.x - Math.sin(v.h) * r, z: v.z - Math.cos(v.h) * r, cx: v.x, cz: v.z };
    },
    qissa = new Qissa({ map, nav, state, byId, parked, odamlar: world.people.data, gulzor: h.rp.gulzor });
  jobs.band = () => !!qissa.cur;
  qissa.toxtat = () =>
    jobs.cur || jobs.on ? 'Hozir ishda ekansiz. Avval buyurtmani tugating, keyin gaplashamiz.' : '';
  let page = null,
    biz = null,
    items = [],
    ask = null,
    busy = false,
    wiped = false,
    timeBy = false,
    saveT = 0,
    uiT = 0,
    navT = 0,
    route = null,
    shopAt = null,
    wardAt = null,
    questT = 2,
    radarT = 0;

  // egalik: haqiqat manbai — o'yin saqlovi
  for (const b of api.businesses) {
    const has = !!state.biz[b.id];
    if (has !== (b.ownership.owner === ME)) api.setOwner(b.id, has ? ME : null);
  }
  const save = () => {
    if (wiped) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
  };
  addEventListener('pagehide', save);

  // ---------- ovoz ----------
  let ac;
  const tone = (...f) => {
    if (h.isMuted()) return;
    ac ??= new AudioContext();
    f.forEach((q, i) => {
      const o = ac.createOscillator(),
        a = ac.createGain(),
        t = ac.currentTime + i * 0.09;
      o.type = 'triangle';
      o.frequency.value = q;
      a.gain.setValueAtTime(0.12, t);
      a.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      o.connect(a).connect(ac.destination);
      o.start(t);
      o.stop(t + 0.3);
    });
  };

  // ---------- manzil belgisi va yo'lovchi ----------
  const mark = new THREE.Group();
  {
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 64;
    const q = c.getContext('2d'),
      r = q.createLinearGradient(0, 0, 0, 64);
    r.addColorStop(0, 'rgba(255,255,255,0)');
    r.addColorStop(1, 'rgba(255,255,255,.75)');
    q.fillStyle = r;
    q.fillRect(0, 0, 4, 64);
    const M = (o) =>
      new THREE.MeshBasicMaterial({
        color: 0xf6b52e,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
        ...o,
      });
    mark.beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, 0.5, 0),
      M({ map: new THREE.CanvasTexture(c) }),
    );
    mark.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2),
      M({ opacity: 0.9 }),
    );
    mark.ring.position.y = 0.09;
    for (const o of [mark.beam, mark.ring]) o.renderOrder = 4;
    mark.add(mark.beam, mark.ring);
    mark.visible = false;
    scene.add(mark);
  }
  const guest = new Walker(map, h.parts);
  guest.group.visible = false;
  scene.add(guest.group);
  let gGo = null; // yo'lovchi yurib boradigan nuqta
  const shirtOf = (w, c) => {
    for (const j of [w.tana, ...w.arm.map((a) => a[0])]) j.children[0].material.color.set(c);
  };
  const guestAt = (p, look) => {
    guest.reset(p.x, p.z, Math.atan2(look.x - p.x, look.z - p.z));
    shirtOf(guest, SHIRTS[1 + Math.floor(Math.random() * (SHIRTS.length - 1))]);
    guest.pose(0, true);
    gGo = null;
  };
  const guestStep = (dt, t) => {
    if (!guest.group.visible) return;
    guest.fwd = 0;
    if (gGo) {
      const p = gGo.car ? v : gGo,
        dx = p.x - guest.x,
        dz = p.z - guest.z,
        d = Math.hypot(dx, dz);
      gGo.t -= dt;
      if (d < (gGo.car ? 1.5 : 0.6) || gGo.t < 0) {
        guest.group.visible = false;
        gGo = null;
        return;
      }
      const s = Math.min(d, 3.2 * dt);
      guest.x += (dx / d) * s;
      guest.z += (dz / d) * s;
      guest.h = Math.atan2(dx, dz);
      guest.fwd = 3;
      guest.ph += guest.fwd * dt * 3.1;
    }
    guest.pose(t, true);
  };

  // ---------- telefon va oynalar ----------
  const phone = () => !ui.phone.hidden;
  // 9 tadan uzun ro'yxat bo'laklab ko'rsatiladi: 1-6 tanlaydi, 7 keyingisiga o'tkazadi
  const PAGE = 6;
  let part = 0;
  const split = (all) => {
    if (all.length < 10) return all;
    const n = Math.ceil(all.length / PAGE);
    part %= n;
    return [
      ...all.slice(part * PAGE, (part + 1) * PAGE),
      { n: part < n - 1 ? 'Keyingilari' : 'Boshiga', p: `${part + 1} / ${n}`, run: () => part++ },
    ];
  };
  const draw = () => {
    const p = PAGES[page](g);
    items = split(p.items);
    ui.screen(
      p.title,
      p.rows,
      items,
      pick,
      page === 'main' ? `Raqamni bosing. ${g.key('KeyP')} yopish` : `0 orqaga   ${g.key('KeyP')} yopish`,
    );
  };
  const drawBiz = () => {
    const E = document.querySelector('#panel'),
      dl = E.querySelector('dl');
    items = split(actions(biz, g));
    dl.prepend(
      ...facts(biz, state).map(([k, x]) => {
        const r = el('div');
        if (x.length > 44) r.className = 'matn';
        r.append(el('dt', '', k), el('dd', '', x));
        return r;
      }),
    );
    // amallar tepada: uzun ro'yxatda ham ko'rinib tursin
    if (items.length) dl.before(list(items, pick));
  };
  const refresh = () => {
    if (phone()) draw();
    else if (biz && !document.querySelector('#panel').hidden) h.panel(biz);
  };
  function pick(i) {
    const a = items[i];
    if (!a) return;
    if (a.no) {
      tone(180);
      return say(a.no, 1300);
    }
    const m = state.money;
    a.run();
    if (state.money !== m) tone(660, 880);
    refresh();
    save();
  }
  api.on('interact', (b) => {
    if (biz?.id !== b.id) part = 0;
    biz = b;
    ui.phone.hidden = true;
    drawBiz();
  });

  const USTUN = api.businesses.flatMap(ustunlar);
  // benzin quyish yoki zaryadlash ketyapti (src/shoxobcha.js)
  const quyishStep = (dt) => {
    const q = g.quyish;
    if (!q) return;
    const e = q.step(dt, !rent && Math.abs(v.fwd) < 1.5 && oraliq(v, q.u) < YETADI + 1);
    if (e === 'boldi') {
      if (q.q > 0) {
        say(`${shoxKind(q.u.b) === 'tok' ? 'Zaryadlandi' : 'Quyildi'}: ${q.yozuv}, ${som(q.summa)}`, 2600);
        api.emit('game', { t: 'ustabitdi' });
      } else say('To‘xtatildi', 1200);
      refresh();
      save();
    } else if (e === 'tugadi') {
      g.quyish = null;
      refresh();
    }
  };
  const pos = () => (h.getAct() === 'drive' ? v : man);
  const g = {
    key: h.key || ((k) => k.replace('Key', '')), // almashtirilgan tugma yoki geympad nomi
    state,
    jobs,
    say,
    get page() {
      return phone() ? page : null;
    },
    get wp() {
      return wp;
    },
    carNear: (b) =>
      b
        ? Math.min(
            Math.hypot(v.x - b.interaction.p[0], v.z - b.interaction.p[1]),
            b.access.ok ? Math.hypot(v.x - b.access.x, v.z - b.access.z) : 1e9,
          ) < 30
        : Math.hypot(v.x - man.x, v.z - man.z) < 6 || h.getAct() === 'drive',
    closest(f, from = pos()) {
      let best = null,
        bd = 1e9;
      for (const b of api.businesses) {
        const d = Math.hypot(b.interaction.p[0] - from.x, b.interaction.p[1] - from.z);
        if (d < bd && f(b)) {
          bd = d;
          best = b;
        }
      }
      return best;
    },
    open(p) {
      page = p;
      part = 0;
      document.querySelector('#panel').hidden = true;
      draw();
    },
    close() {
      ui.phone.hidden = true;
      page = null;
    },
    // xavfli amal: ikki marta bosish
    confirm(k, text, fn) {
      if (ask?.k === k && performance.now() - ask.t < 5000) {
        ask = null;
        return fn();
      }
      ask = { k, t: performance.now() };
      say(text, 2500);
    },
    owner(b, who = ME) {
      api.setOwner(b.id, who);
    },
    dress: () => paint(state),
    // kiyim: do'konda sotib olinadi, uyda bori almashtiriladi
    get ward() {
      return wardAt;
    },
    wardrobe(b, home) {
      wardAt = { b, home, t: null };
      shopAt = b;
      g.open('wear');
    },
    putOn(t, i) {
      if (!state.putOn(t, i)) return;
      g.dress();
      say(`${WEAR[t].n}: ${WEAR[t].c[i][0]}`, 1300);
    },
    sud: null, // shikoyat arizasi qabul qilingan sud
    navbat: null, // shifokor navbatiga yozilgan muassasa
    // palatada yotqizib davolash: ekran qorayadi, keyin karavot yonida turadi
    async yotqiz(t, fn, joy = true) {
      if (busy) return;
      busy = true;
      document.querySelector('#panel').hidden = true;
      await ui
        .blackout(t, () => {
          fn();
          const r = world.room;
          if (joy && r?.yotoq) man.reset(...r.yotoq, 0, r.y);
          save();
        })
        .finally(() => (busy = false));
    },
    // kolonka: shu shoxobchaning (id berilmasa istalganining) mashina yetgan ustuni
    kolonka: (id) => (rent || v.y > 2 ? null : eshik(v, id ? USTUN.filter((u) => u.b.id === id) : USTUN)),
    quyish: null,
    quy(u, n) {
      if (!u || g.quyish) return;
      g.quyish = new Quyish(state, u, n);
      v.vx = v.vz = v.r = 0;
      document.querySelector('#panel').hidden = true;
      say(shoxKind(u.b) === 'tok' ? 'Zaryad ulanmoqda' : 'Xodim shlangni olib kelyapti', 1800);
    },
    toxtat: () => g.quyish?.toxtat(),
    rulda: () => h.getAct() === 'drive',
    tush: () => h.tush(),
    // servis va moyka: usta ishlayotganda boshqa amal yo'q
    ustaBand: () => !!world.room?.usta?.band,
    // k: ish turi, text: tugagandagi xabar. Mashina xonada bo'lsa ish ko'z oldida bajariladi
    usta(k, text) {
      const u = world.room?.usta,
        tugadi = () => {
          state.vaqt(ISH[k].min);
          g.syncTime();
          say(text, 2000);
          api.emit('game', { t: 'ustabitdi' });
          refresh();
          save();
        };
      if (!u?.boshla(k, tugadi)) return tugadi();
      document.querySelector('#panel').hidden = true;
      man.h = Math.atan2(u.x + world.room.x - man.x, u.z + world.room.z - man.z);
      h.look?.(man.h + 0.32); // o'yinchining orqasi mashinani to'smasin
      say(k === 'yuvish' ? 'Moyka ishlayapti' : 'Usta ishga tushdi', 2000);
    },
    // kino va teatr: o'yinchi kresloga o'tiradi, tugagach fn
    chipta: null,
    tomosha(q, fn) {
      const tugadi = () => {
        fn();
        g.syncTime();
        api.emit('game', { t: 'ustabitdi' });
        refresh();
        save();
      };
      say('', 1); // eski xabar ekranni to'smasin
      if (!world.room?.usta?.boshla?.(q, tugadi)) return tugadi();
      document.querySelector('#panel').hidden = true;
      man.fwd = 0;
      h.look?.(Math.PI, 0);
    },
    // marshrutka: boshqa vokzalga
    vokzallar: (b) => api.businesses.filter((q) => isStation(q) && q.access.ok && q.id !== b.id),
    async bor(t, q) {
      if (busy) return;
      busy = true;
      document.querySelector('#panel').hidden = true;
      await ui
        .blackout(t, async () => {
          await h.teleport(...q.interaction.p, q.entrance.h, { car: false });
          state.vaqt(25);
          g.syncTime();
          save();
        })
        .finally(() => (busy = false));
    },
    syncTime() {
      timeBy = true;
      if (phaseOf(state.clock) !== world.time) h.setTime(phaseOf(state.clock));
      timeBy = false;
    },
    waypoint(b) {
      wp = b;
      route = null;
      navT = 0;
      g.close();
      if (b) say('Yo‘nalish: ' + b.name, 1500);
    },
    kitchens() {
      const { x, z } = pos();
      return jobs
        .sources('courier')
        .map((b) => ({ b, d: Math.hypot(b.interaction.p[0] - x, b.interaction.p[1] - z) }))
        .sort((p, q) => p.d - q.d);
    },
    guide(kind) {
      const L = new Set(jobs.sources(kind)),
        b = g.closest((q) => L.has(q));
      g.waypoint(b);
      say(`${b.name}: eshigi oldida ${g.key('KeyE')} ni bosing`, 3000);
    },
    // yo'lovchi yoki yuk bor paytda mashina almashtirilmaydi
    carLock: () =>
      qissa.mashinada
        ? 'avval topshiriqni tugating'
        : jobs.cur && !jobs.cur.foot
          ? 'avval buyurtmani tugating'
          : h.getAct() === 'drive' && Math.abs(v.fwd) > 1
            ? 'avval to‘xtang'
            : '',
    useCar: (id) => h.setCar(id),
    salon(b) {
      shopAt = b;
      g.open('salon');
    },
    store(b) {
      shopAt = b;
      g.open('store');
    },
    begin(c) {
      if (!c) return say('Hozircha buyurtma yo‘q. Birozdan keyin urinib ko‘ring', 2000);
      wp = null;
      route = null;
      navT = 0;
      document.querySelector('#panel').hidden = true;
      biz = null;
      tone(520, 780);
      say(
        c.foot
          ? `${c.src.name}: ${c.food}. ${c.drops.length} ta manzil`
          : 'Yuk ortildi. Ehtiyot bo‘lib haydang',
        c.foot ? 4200 : 2200,
      );
      if (c.kind === 'taxi') EV.order();
    },
    taxi() {
      if (jobs.on) {
        const c = jobs.cur;
        jobs.shift(false);
        guest.group.visible = false;
        return say(
          c && c.stage !== 'pickup' ? 'Yo‘lovchi yo‘lda qoldi. Reyting tushdi' : 'Yandex taksi ishi tugadi',
          1800,
        );
      }
      const e = jobs.cur ? 'Avval buyurtmani tugating' : jobs.taxiBlocked();
      if (e) return say(e, 2600);
      jobs.shift(true);
      say('Yandex taksi ishi boshlandi' + (h.getAct() === 'drive' ? '' : '. Mashinaga o‘tiring'), 1800);
    },
    qissa,
    // qahramon turgan joyga yo'l
    qissaga() {
      const k = qissa.kim[qissa.kutyapti];
      if (k) g.waypoint({ id: '', name: k.n, interaction: { p: [k.at.x, k.at.z] } });
    },
    qissaStop() {
      g.close();
      hikoya(qissa.yiqil('To‘xtatdingiz'));
    },
    drop() {
      jobs.cancel();
      g.close();
      say('Buyurtma bekor qilindi', 1500);
    },
    reset() {
      wiped = true;
      for (const id in state.biz) api.setOwner(id, null);
      localStorage.removeItem(KEY);
      location.reload();
    },
  };
  let wp = null;
  const paint = dresser(man);

  addEventListener(
    'keydown',
    (e) => {
      if (h.getMode() !== 'play' || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.code,
        d = /^(?:Digit|Numpad)(\d)$/.exec(k);
      if (k === 'Escape' && phone()) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return g.close();
      }
      if (e.repeat) return;
      if (k === 'KeyP') return phone() ? g.close() : g.open('main');
      if (k === 'KeyJ') return g.taxi();
      if (!d) return;
      if (phone()) return d[1] === '0' ? (page === 'main' ? g.close() : g.open('main')) : pick(d[1] - 1);
      if (!document.querySelector('#panel').hidden && d[1] !== '0') pick(d[1] - 1);
    },
    true,
  );

  // ---------- hodisalar ----------
  const EV = {
    low: (e) => (say(LOW[e.k], 2600), tone(300, 240)),
    bill: (e) => say(`Kredit to‘lovi: ${som(e.n)}`, 2600),
    missed: (e) => say(`${e.b.name}: kredit to‘lanmadi. Yana ${e.left} marta, keyin bank oladi`, 4200),
    lost: (e) => {
      api.setOwner(e.b.id, null);
      say(`${e.b.name} qarz uchun bankka o‘tdi`, 4500);
    },
    order: () => {
      const c = jobs.cur;
      guestAt(c.target, v);
      tone(620, 620, 820);
      say(`Buyurtma: ${c.from.b.name}`, 2400);
    },
    board: (e) => {
      gGo = { car: true, t: 6 };
      tone(700);
      say(`Manzil: ${e.c.target.n}`, 2400);
    },
    drop: (e) => (tone(660, 880), say('+' + som(e.n), 1500)),
    done: (e) => {
      if (e.c.kind === 'taxi') {
        const c = Math.cos(v.h),
          s = Math.sin(v.h),
          d = e.c.to.b.interaction.p;
        guestAt({ x: v.x - c * 1.6, z: v.z + s * 1.6 }, { x: d[0], z: d[1] });
        gGo = { x: d[0], z: d[1], t: 6 };
      }
      tone(660, 880, 1100);
      say(
        `+${som(e.pay)}   ${'★'.repeat(e.stars)}` +
          (e.tip ? `\nchoychaqa ${som(e.tip)}${e.gul ? ', guldasta yoqdi' : ''}` : '') +
          (e.cut ? `\nyuk shikasti −${som(e.cut)}` : '') +
          (e.up ? `\n${state.level}-darajaga chiqdingiz` : ''),
        3600,
      );
      save();
    },
    late: (e) => {
      guest.group.visible = false;
      tone(260, 200);
      say(
        e.c.stage === 'pickup' ? 'Yo‘lovchi kutmay ketib qoldi' : 'Juda kechikdingiz. Buyurtma bekor bo‘ldi',
        2800,
      );
    },
    jump: () => {
      guest.group.visible = false;
      say('Ko‘chib o‘tdingiz, buyurtma bekor bo‘ldi', 2800);
    },
    blocked: (e) => say(e.why, 3000),
    evict: () => say('Ijara to‘lanmadi, uydan chiqdingiz. Narsalaringiz saqlanadi', 4200),
    quest: (e) => {
      tone(523, 659, 784, 1046);
      say(`Topshiriq bajarildi: ${e.q.n}\n+${som(e.n)}` + (e.next ? `\nKeyingisi: ${e.next.n}` : ''), 4500);
      save();
    },
    daily: (e) => {
      tone(523, 659, 784);
      say(`Kunlik topshiriq: ${e.q.n}\n+${som(e.n)}` + (e.all ? '\nBugungi uchalasi tugadi' : ''), 3800);
      save();
    },
    lane: (e) => fine('Qarama-qarshi yo‘lakda haydadingiz', e.n),
    oneway: (e) => fine('Bir tomonlama ko‘chada teskari haydadingiz', e.n),
    path: (e) => fine('Piyodalar yo‘lagida haydadingiz', e.n),
    patrol: (e) => fine(`Patrul ko‘rdi: ${e.kmh} km/soat, ruxsat ${e.max}`, e.n),
    red: (e) => fine('Qizil chiroqdan o‘tdingiz', e.n),
    radar: (e) => fine(`Radar: ${e.kmh} km/soat, ruxsat ${e.max}`, e.n),
    dead: () => {
      if (busy) return;
      busy = true;
      if (rent) smena(false);
      hikoya(qissa.yiqil('Hushingizni yo‘qotdingiz').map((q) => ({ ...q, tez: false })));
      jobs.shift(false);
      jobs.cancel();
      guest.group.visible = false;
      g.close();
      const b = g.closest((q) => tibKind(q) === 'klinika');
      ui.blackout('Hushingizni yo‘qotdingiz', async () => {
        h.setAct('walk');
        const n = state.revive(),
          [x, z] = b.interaction.p,
          q = b.entrance.h;
        // binoga qarab turadi: kamera ko'cha tomonda qoladi, devor ichida emas
        await h.teleport(x + Math.sin(q) * 2, z + Math.cos(q) * 2, q + Math.PI);
        say(`Shifoxonadasiz. Davolanish: ${som(n)}`, 4000);
        save();
      }).finally(() => (busy = false));
    },
  };
  const fine = (t, n) => {
    if (state.korik && !rent) n = Math.round((n * (1 - IDORA.korik.off)) / 1000) * 1000; // ko'rikdan o'tgan
    state.fines += n;
    tone(880, 440);
    say(`${t}\njarima ${som(n)}`, 3200);
  };
  const emit = (L) => {
    for (const e of L) {
      EV[e.t]?.(e);
      if (e.t === 'done' || e.t === 'drop') questT = 3.8; // avval haq haqidagi xabar o'qilsin
      api.emit('game', e);
    }
  };

  // ---------- qissa ----------
  let rent = null; // tez yordamda ishlayotganda o'z mashinasi qolgan joy
  const smena = (on) => {
    if (on) rent = { x: v.x, z: v.z, h: v.h, y: v.y };
    h.rent(on);
    if (!on) {
      v.reset(rent.x, rent.z, rent.h, rent.y);
      rent = null;
    }
  };
  // qora ekran ortida: mashina almashadi, stansiyaga boriladi
  const almash = async (on, text, soat, keyin) => {
    // boshqa qora ekran tugashini kutadi, aks holda bob shu qadamda qotib qolardi
    while (busy) await new Promise((r) => setTimeout(r, 200));
    if (keyin ? qissa.cur?.q.t !== 'tez' : !on && !rent) return;
    busy = true;
    await ui
      .blackout(text, async () => {
        const { at } = qissa.kim.dilnoza,
          s = byId.get('shifoxona-26').access;
        if (on) {
          smena(true);
          h.setAct('drive');
          await h.teleport(s.x, s.z, v.h);
        } else {
          h.setAct('walk');
          if (rent) smena(false);
          await h.teleport(at.x + Math.sin(at.h) * 1.7, at.z + Math.cos(at.h) * 1.7, at.h + Math.PI, {
            car: false,
          });
        }
        if (soat) {
          state.setClock(soat);
          g.syncTime();
        }
      })
      .finally(() => (busy = false));
    px = v.x;
    pz = v.z;
    if (keyin) hikoya(qissa.almashdi(on, on ? v : man));
  };
  const HIK = {
    bob: (e) => {
      wp = null;
      say(e.m.takror ? e.m.n : `${qissa.i + 1}-bob\n${e.m.n}`, 2600);
    },
    qadam: ({ q }) => {
      route = null;
      navT = 0;
      if (q.t === 'tez')
        almash(
          q.on,
          q.on ? 'Tez yordam mashinasiga o‘tdingiz' : 'Bemor shifokorlarga topshirildi',
          q.soat,
          true,
        );
      if (q.t === 'tamom')
        ui.blackout(q.matn, async () => {
          state.setClock(8 * 60);
          g.syncTime();
          hikoya(qissa.keyingi(man));
        });
      if (q.t === 'yuk' && h.getAct() === 'drive') say(`${g.key('KeyE')}: mashinadan tushing`, 2200);
    },
    nuqta: ({ q }) => say(`${q.k} / ${q.J.length}`, 900),
    oldi: () => say('Ketdik!', 1200),
    topdi: () => say('Uzuk topildi! Temurga qaytaring', 2400),
    ishyoq: () => say('Hozircha ish yo‘q. Birozdan keyin keling', 2200),
    yiqildi: (e) => {
      say(`${e.why}\n${e.m.n}: qaytadan boshlash uchun ${qissa.kim[e.m.kim].n} oldiga boring`, 4600);
      if (e.tez) almash(false, 'Smena to‘xtatildi');
    },
    bobtamom: (e) => {
      questT = 6;
      say(
        `${e.m.takror ? 'Ish bajarildi' : 'Bob tugadi'}: ${e.m.n}\n+${som(e.pay)}` +
          (e.oxiri
            ? '\nQissa tugadi. Qahramonlarda yana ish bor'
            : !e.m.takror && e.next
              ? `\nKeyingisi: ${e.next.n}, ${qissa.kim[e.next.kim].n}`
              : ''),
        5200,
      );
      save();
    },
  };
  const hikoya = (L) => {
    for (const e of L || []) {
      h.onQissa?.(e);
      api.emit('game', e);
      HIK[e.t]?.(e);
    }
  };

  const guide = (dt, p, act) => {
    const t = jobs.cur
      ? jobs.cur.target
      : qissa.cur
        ? qissa.target
        : wp && { x: wp.interaction.p[0], z: wp.interaction.p[1], r: 4, n: wp.name };
    mark.visible = !!t;
    if (!t) {
      route = null;
      mm.nav = null;
      return null;
    }
    mark.position.set(t.x, 0, t.z);
    mark.ring.scale.set(t.r, 1, t.r);
    const far = Math.hypot(t.x - p.x, t.z - p.z);
    mark.beam.scale.set(t.r * 0.96, 3 + Math.min(30, far * 0.12), t.r * 0.96);
    mark.beam.material.opacity = Math.min(0.85, 0.25 + far / 120);
    if (!jobs.cur && !qissa.cur && far < 6) {
      wp = null;
      say('Yetib keldingiz', 1400);
    }
    navT -= dt;
    const walk = act !== 'drive';
    let a = route?.p && along(route.p, p.x, p.z);
    if (
      !route ||
      route.t.x !== t.x ||
      route.t.z !== t.z ||
      route.walk !== walk ||
      (navT <= 0 && (!a || a.off > 25))
    ) {
      const r = nav.route(p.x, p.z, t.x, t.z, {
        walk,
        y: p.y > 2.5 ? p.y : null,
        h: walk ? null : v.h,
      });
      route = { p: r?.p, t, walk };
      navT = 2;
      a = r && along(r.p, p.x, p.z);
    }
    mm.nav = { path: route.p, x: t.x, z: t.z, at: a?.left };
    return { left: a ? Math.max(a.left, far) : far, n: t.n };
  };

  g.dress();
  let info = null,
    px = v.x,
    pz = v.z;
  return {
    state,
    jobs,
    nav,
    law,
    g,
    save,
    // tashqaridan vaqt o'zgartirilsa (menyu yoki N) soat ham suriladi
    timeSet(k) {
      if (!timeBy && phaseOf(state.clock) !== k) state.setClock(PHASE[k]);
    },
    // rul va gaz fizikaga berilishidan oldin
    control(car) {
      const k = rent ? 1 : state.power;
      car.in.gas *= k;
      if (!k && (car.rev || car.fwd < 0.5)) car.in.brake = 0;
    },
    // menyuda hamma mashina bepul tanlanadi, faqat yo'lovchi yoki yuk bor paytda almashmaydi
    carBusy: () => (!!jobs.cur && !jobs.cur.foot) || qissa.mashinada,
    qissa,
    // E: qahramon, yuk yoki buyum. Qissaga aloqasi bo'lmasa false
    qissaUse() {
      if (busy) return true;
      const L = qissa.use(man);
      hikoya(L);
      return !!L;
    },
    get rent() {
      return !!rent;
    },
    fine, // qism-harakat: piyoda urilganda
    offence: (f) => f && !rent && emit([f]),
    // qism-harakat: patrul to'xtatdi
    seize() {
      const n = state.seize();
      save();
      refresh();
      return n;
    },
    carSet(id) {
      if (!state.cars[id]) state.addCar(id, { free: 1 });
      state.car = id;
      save();
      refresh();
    },
    fade: (t, f) => ui.blackout(t, f),
    canRun: () => state.energy > 3 && !qissa.qol,
    hit(p) {
      const { cond } = state,
        { kuzov } = state.nosoz;
      state.hit(p);
      if (rent) {
        // xizmat mashinasi
        state.cond = cond;
        state.cars[state.car].kuz = kuzov;
      }
      hikoya(qissa.zarba(p));
      jobs.hit(p);
    },
    step(dt, t) {
      if (busy) return;
      quyishStep(dt);
      const act = h.getAct(),
        p = act === 'drive' ? v : man;
      if (act === 'drive') {
        const d = Math.hypot(v.x - px, v.z - pz);
        if (d < 5 && !rent) state.drive(d, v.in.gas);
        const f = !rent && law.step(dt, t, v); // sirena bilan qizilda ham o'tiladi
        if (f) emit([f]);
      } else law.reset();
      px = v.x;
      pz = v.z;
      emit(state.tick(dt, act === 'walk' && man.fwd > 4 ? 1 : 0));
      if (busy) return;
      emit(jobs.step(dt, { act, x: p.x, z: p.z, speed: v.fwd }));
      hikoya(qissa.step(dt, { act: world.room ? 'drone' : act, x: p.x, z: p.z, speed: v.fwd }));
      guestStep(dt, t);
      // boshqa xabar o'qib bo'linguncha kutadi
      if ((questT -= dt) < 0) {
        const e = check(state);
        questT = e ? 5 : 1;
        if (e) emit([e]);
      }
      radarT -= dt;
      if (
        act === 'drive' &&
        state.gear.nav &&
        radarT < 0 &&
        v.fwd * 3.6 > law.max(v) &&
        v.y < 2 &&
        law.near(v, 130)
      ) {
        radarT = 12;
        api.emit('game', { t: 'warn' });
        say(`Oldinda radar, ${law.max(v)} km/soat`, 1800);
      }
      if ((uiT += dt) > 0.12) {
        info = guide(uiT, p, act);
        const k = !qissa.cur && !jobs.cur && qissa.kim[qissa.kutyapti];
        mm.belgi = k ? k.at : null;
        ui.update(
          state,
          jobs,
          act,
          info,
          g.key,
          qissa,
          k ? Math.hypot(k.at.x - p.x, k.at.z - p.z) : 0,
          !!rent,
        );
        uiT = 0;
        if ((page === 'salon' || page === 'wear' || page === 'store') && phone() && shopAt) {
          const [x, z] = shopAt.interaction.p;
          if (act !== 'walk' || Math.hypot(man.x - x, man.z - z) > 6) g.close();
        }
        if (phaseOf(state.clock) !== world.time) g.syncTime();
      }
      if ((saveT += dt) > 10) {
        saveT = 0;
        save();
      }
    },
  };
}
