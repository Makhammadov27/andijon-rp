# Andijon RP: boshqa loyihaga ulash

O'lchov birligi metr. `x` sharqqa, `z` janubga, `y` tepaga. Markaz: 40.75775, 72.3565. Seed: 170100, shuning uchun shahar har safar bir xil.

## Ishga tushirish

```
npm run dev      # ishlab chiqish
npm run build    # dist papkasiga yig'ish
npm run map      # OSM'dan xarita va bizneslarni qayta yasash
npm run binolar  # bino GLB modellarini qayta yasash (Blender 4.5, kerak bo'lsa BLENDER o'zgaruvchisida yo'li)
npm run shahar   # export/andijon-shahar.glb (106 MB, Git'ga kirmaydi)
npm test
```

## Fayllar

| Fayl | Nima |
|---|---|
| `public/andijon.json` | yo'llar, binolar, daraxtlar, devorlar |
| `public/rp.json` | bizneslar, spawn, teleport, svetofor, belgilar |
| `public/models/b/*.glb` | har bino alohida, ichida LOD0, LOD1, LOD2 |
| `public/models/b/manifest.json` | sodda to'qnashuv shakllari (`col`) va zinalar (`deck`) |
| `export/andijon-shahar.glb` | butun shahar bitta faylda |

## Biznes yozuvi

`id`, `type`, `name`, `entrance {p, h}`, `interaction {p, r}`, `parking [{p, h, street}]`, `delivery {p}`, `npc {p, h}`, `access {x, z, d, ok}`, `ownership {owner, price, forSale, income, staff}`, `model`, `ref`.
`p` doim `[x, z]`, `h` radianda yo'nalish. `street: true` bo'lsa mashina yo'l chetiga qo'yiladi. To'qnashuv shakli `model` bo'lsa manifestda, bo'lmasa bino konturining o'zi.
Narxlar o'yin uchun hisoblangan, haqiqiy bozor narxi emas.

## O'yin ichidan: `window.AndijonCity`

```js
const c = window.AndijonCity;
c.getBusiness('giotto');
c.nearest(x, z, 60, 'dorixona');
c.setOwner('giotto', 'oyinchi-1');          // brauzerda saqlanadi, serverga o'zingiz ulaysiz
await c.teleport(c.spawn.p[0], c.spawn.p[1], c.spawn.h);
c.on('interact', (b) => ochMenyu(b));       // yana: owner, mode, teleport, game
c.groundHeight(x, z, y); c.isInsideBuilding(x, z); c.fromLatLon(40.7617, 72.3522);
c.player;                                    // { mode, x, y, z, heading }
```
