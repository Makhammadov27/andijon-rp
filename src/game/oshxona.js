// Kuryer buyurtma oladigan oshxonalar: EVOS, Oqtepa Lavash va Bananza. Nomi bo'yicha topiladi, har birining o'z taomlari bor.
const OSH = [
  { re: /^evos$/i, menu: ['lavash', 'shaurma', 'gamburger', 'hot-dog', 'kartoshka fri', 'kola'] },
  {
    re: /^oqtepa lavash$/i,
    menu: ['tandir lavash', 'donar pita', 'naggets', 'gamburger', 'kartoshka fri', 'kola'],
  },
  {
    re: /^bananza$/i,
    menu: ['pitsa', 'tandir jo‘ja', 'Mixup burger', 'muzqaymoq', 'shirinlik', 'limonad'],
  },
];
const menu = (b) => OSH.find((o) => o.re.test(b.name))?.menu;
export const oshxona = (b) => !!menu(b);
// Buyurtma tarkibi: 2-3 xil taom, masalan "2 ta lavash, 1 ta kola"
export function taom(b, rng = Math.random) {
  const M = [...(menu(b) || [])],
    out = [];
  for (let n = 2 + Math.floor(rng() * 2); n > 0 && M.length; n--)
    out.push(`${1 + Math.floor(rng() * 3)} ta ${M.splice(Math.floor(rng() * M.length), 1)[0]}`);
  return out.join(', ');
}
