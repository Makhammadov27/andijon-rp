// Birinchi kirishdagi o'rgatish: 6 qadam, har biri o'zi bajarilganini sezadi. Holati sozlamada (S.tut) turadi.
import { S, saveSettings } from './settings.js';

const END = 100;

export class Tutorial {
  // h: { game, input, wasd(), man, v, act(), first, tone() }
  constructor(h) {
    this.h = h;
    // -1: hali hal qilinmagan. Eski o'yinchiga ko'rsatilmaydi; menyudan chiqib ketgan yangi o'yinchiga esa keyin ham chiqadi
    if (S.tut < 0) {
      S.tut = h.first ? 0 : END;
      saveSettings();
    }
    const k = (c) => h.input.label(c),
      g = h.game;
    this.steps = [
      {
        t: 'Yurib ko‘ring',
        x: () => `${h.wasd()} bilan yuring, ${h.input.pad ? 'o‘ng stik' : 'sichqon'} bilan atrofga qarang`,
        ok: () => h.act() === 'drive' || this.path > 8,
      },
      {
        t: 'Mashinaga o‘tiring',
        x: () =>
          h.act() === 'drone'
            ? `${k('KeyE')}: yerga tushish`
            : `Mashina yoniga borib ${k('KeyE')} ni bosing. Uzoqda bo‘lsa, ${k('KeyX')} uni chaqiradi`,
        ok: () => h.act() === 'drive',
      },
      {
        t: 'Haydab ko‘ring',
        x: () =>
          h.input.pad
            ? 'RT gaz, LT tormoz, chap stik rul. 100 metr yuring'
            : `${k('KeyW')} gaz, ${k('KeyS')} tormoz, ${k('KeyA')} va ${k('KeyD')} rul. 100 metr yuring`,
        ok: () => h.act() === 'drive' && this.path > 100,
      },
      {
        t: 'Telefonni oching',
        x: () => `${k('KeyP')} ni bosing: ishlar, garaj, sumka va yaqin joylar shu yerda`,
        ok: () => !document.querySelector('#phone').hidden,
      },
      {
        t: 'Ish boshlang',
        x: () => {
          const e = !g.jobs.on && g.jobs.taxiBlocked?.();
          return e || `${k('KeyJ')} ni bosing: Yandex taksi buyurtma bera boshlaydi`;
        },
        ok: () => g.jobs.on || !!g.jobs.cur,
      },
      {
        t: 'Yo‘lovchini oling',
        x: () =>
          g.jobs.cur
            ? 'Minixaritadagi ko‘k chiziq bo‘ylab boring va sariq doirada to‘xtang'
            : 'Mashinada kuting, buyurtma hozir keladi',
        ok: () => !!g.jobs.cur && g.jobs.cur.stage !== 'pickup',
      },
    ];
    const c = (this.card = document.createElement('div'));
    c.id = 'tut';
    c.hidden = true;
    c.setAttribute('role', 'status');
    for (const q of ['small', 'b', 'span', 'em']) c.append((this[q] = document.createElement(q)));
    document.querySelector('#hud').append(c);
    addEventListener('keydown', (e) => {
      if (e.code !== 'Enter' || e.repeat || this.card.hidden || !this.card.getClientRects().length) return;
      if (document.activeElement?.tagName === 'BUTTON') return; // Enter tanlangan tugmaniki
      S.tut = END;
      saveSettings();
      this.card.hidden = true;
    });
    this.reset();
  }
  reset() {
    this.path = 0;
    this.last = null;
    this.wait = 0;
  }
  restart() {
    S.tut = 0;
    this.reset();
  }
  step(dt) {
    if (S.tut >= END) {
      if (this.bye > 0 && (this.bye -= dt) <= 0) this.card.hidden = true;
      return;
    }
    const q = this.steps[S.tut],
      m = this.h.act() === 'drive' ? this.h.v : this.h.man,
      d = this.last ? Math.hypot(m.x - this.last[0], m.z - this.last[1]) : 0;
    if (d < 3) this.path += d; // teleport hisobga kirmaydi
    this.last = [m.x, m.z];
    this.card.hidden = false;
    this.show(`O‘rgatish ${S.tut + 1}/${this.steps.length}`, q.t, q.x(), 'Enter: o‘tkazib yuborish');
    this.wait += dt;
    if (this.wait < 1 || !q.ok()) return; // yozuvni o'qib ulgursin
    this.reset();
    S.tut++;
    this.h.tone(660, 880);
    if (S.tut >= this.steps.length) {
      S.tut = END;
      this.bye = 7;
      this.show(
        'O‘rgatish tugadi',
        'Barakalla!',
        'Yo‘lovchini manziliga yetkazing. Pul yig‘ib, biznes oling',
        '',
      );
    }
    saveSettings();
  }
  show(a, b, c, d) {
    for (const [k, t] of [
      ['small', a],
      ['b', b],
      ['span', c],
      ['em', d],
    ])
      if (this[k].textContent !== t) this[k].textContent = t;
  }
}
