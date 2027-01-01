// data/referenslar.json va MODELLAR.md: har bir model qayerdan olingani va qanchalik aniqligi
import { readFileSync, writeFileSync } from 'node:fs';
const J = (f) => JSON.parse(readFileSync(new URL('../' + f, import.meta.url))),
  rp = J('public/rp.json'),
  m = J('public/models/b/manifest.json');
const R = { real: 'Suratlar asosida', qisman: 'Qisman suratlar asosida', taxminiy: 'TAXMINIY' };
const L = rp.landmarks.map((l) => ({
  id: l.id,
  nom: l.name,
  turi: l.t,
  holat: l.ref,
  izoh: l.note,
  manba: l.src,
  model: `public/models/b/${l.id}.glb`,
  uchburchak: m[l.id]?.tris,
  lat: +(40.75775 - l.z / 111050).toFixed(6),
  lon: +(72.3565 + l.x / (111320 * Math.cos((40.75775 * Math.PI) / 180))).toFixed(6),
}));
writeFileSync(new URL('../data/referenslar.json', import.meta.url), JSON.stringify(L, null, 1));
const sec = (k) =>
  `## ${R[k]} (${L.filter((l) => l.holat === k).length} ta)\n\n| Nomi | Fayl | LOD0 / 1 / 2 uchburchak | Manba |\n|---|---|---|---|\n` +
  L.filter((l) => l.holat === k)
    .map(
      (l) =>
        `| ${l.nom} | \`${l.id}.glb\` | ${(l.uchburchak || []).join(' / ')} | ${l.manba ? `[havola](${encodeURI(decodeURI(l.manba)).replace(/[()]/g, (c) => '%' + c.charCodeAt(0).toString(16))})` : 'topilmadi'} |`,
    )
    .join('\n') +
  '\n';
writeFileSync(
  new URL('../MODELLAR.md', import.meta.url),
  `# Bino modellari\n\nBarcha fayllar \`public/models/b/\` papkasida. Suratlar faqat qarab chizish uchun ishlatilgan, loyihaga ko'chirilmagan.\n\nDevonaboy masjidi bundan mustasno: [Biloliddin Makhmudovning tayyor modeli](https://github.com/bilol-makhmudov/monuments) (CC BY-SA 4.0), teksturalari Wikimedia Commons suratlaridan (Ahmadjonova Azizaxon, Abdurahmon Egamberdiyev, Petar Milošević). O'yin uchun yengillashtirilgan: \`blender/devonaboy.py\`.\n\n${sec('real')}\n${sec('qisman')}\n${sec('taxminiy')}`,
);
console.log(
  Object.keys(R)
    .map((k) => k + ' ' + L.filter((l) => l.holat === k).length)
    .join(', '),
);
