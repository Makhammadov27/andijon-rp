# Jamoada ishlash

## Boshlash

```
git clone https://github.com/Makhammadov27/andijon-rp.git
cd andijon-rp
npm install
npm run dev
```

## Ish tartibi

`main` doim ishlaydigan holatda turadi. Har bir vazifa alohida branch'da qilinadi.

```
git switch main
git pull
git switch -c taksi-rejimi      # vazifa nomi
# ... kod yozasiz ...
npm run format
npm test
npm run build
git add .
git commit -m "Taksi buyurtmasi qo'shildi"
git push -u origin taksi-rejimi
```

So'ng GitHub'da **Compare & pull request** ni bosing. Boshqa bir kishi ko'rib chiqqach, `main` ga qo'shiladi.

## Kodni bo'lib olish

Bir vaqtda bitta faylni ikki kishi o'zgartirmasin, shunda to'qnashuv chiqmaydi.

| Yo'nalish | Fayllar |
|---|---|
| Mashina va fizika | `src/cars.js`, `src/physics.js`, `src/car.js`, `src/audio.js`, `src/map.js` |
| Oqim, yuradigan odamlar, patrul | `src/life.js`, `src/traffic*.js`, `src/people*.js`, `src/odamlar.js`, `src/police.js`, `src/roadgraph.js` |
| Piyoda, dron, bizneslar | `src/rp.js`, `src/city-api.js` |
| Iqtisod, ishlar, biznes, telefon | `src/game/` |
| Interfeys va xarita oynasi | `index.html`, `src/style.css`, `src/minimap.js`, `src/settings.js`, `src/input.js`, `src/tutorial.js` |
| Shahar ovozi va radio | `src/ambient.js`, `src/audio.js` |
| Shahar ko'rinishi | `src/world.js`, `src/citygeo.js`, `src/landmarks.js`, `src/street.js`, `src/rasta.js`, `src/signs.js`, `src/weather.js`, `src/interior.js` |
| Xarita ma'lumoti va bizneslar ro'yxati | `tools/build-map.mjs`, `tools/rp.mjs`, `tools/nomlar.mjs`. Xarita ikki qismdan yig'iladi: markaz (`data/osm-raw.json`) va eski shahar (`data/osm-shimol.json`) |
| 3D modellar | `blender/`, `public/models/` |

`src/main.js` hammasini bog'laydi. Yangi imkoniyatni alohida faylga yozing, `main.js` ga faqat ulash satrini qo'shing.

## Qoidalar

- `public/andijon.json`, `public/rp.json` va `public/models/b/`, `public/models/cars/` va `src/cars.json` skriptlar bilan yasaladi, ularni qo'lda tahrirlamang. Xarita uchun `tools/` ni o'zgartirib `npm run map`, mashina uchun `blender/mashinalar.py`, keyin `node tools/raqam.mjs` (davlat raqamlari joyi) ni ishga tushiring. Gul va butalarning joyi `tools/bog.mjs` da, modellari `blender/bog.py` da.
- Generator seed'ini o'zgartirmang, aks holda butun shahar boshqacha bo'lib qoladi.
- O'yindagi barcha yozuvlar o'zbekcha. Tugma nomini to'g'ridan-to'g'ri yozmang, `input.label('KeyE')` yoki o'yin ichida `g.key('KeyE')` ishlating: o'yinchi tugmani almashtirgan bo'lishi mumkin.
- Eski yutuq ochilishi kerak: `ad-oyin` saqlovidagi maydonlarni o'chirmang va nomini almashtirmang.
- Parol, token va `.env` fayllarini repoga qo'shmang.
- 50 MB dan katta fayl yuklamang.
