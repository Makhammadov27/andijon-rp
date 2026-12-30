# Andijon RP

Andijon markazining haqiqiy ko'chalari asosidagi 3D xarita va brauzer o'yini. Three.js va Vite'da yozilgan.

![Vokzal oldi](docs/ekran.jpg)

- 11 mingdan ortiq bino, haqiqiy ko'cha nomlari va konturlari (OpenStreetMap)
- 100 ta alohida modellangan bino: vokzal, Bobur haykali, Yangi bozor, Giotto, Korzinka va boshqalar
- 447 ta biznes nuqtasi: kirish, parkovka, yetkazish, NPC va egalik ma'lumoti bilan
- Piyoda, mashina, dron va erkin kamera; minimap va teleport; kun, oqshom va tun
- Ko'chada yuradigan mashinalar va odamlar, svetoforlar, patrul; ochiq havo, bulut, yomg'ir va tuman
- Do'kon, kafe, avtosalon, bank va uyning ichki xonalari
- 7 ta mashina: Malibu, Onix, Nexia 2, Nexia 3, Spark, Damas va Asaka. Har birining og'irligi, dvigateli va tezligi o'ziga xos

## O'yin

- **Ish:** Yandex taksi (J, Damasdan boshqa hamma mashinada), kuryerlik (EVOS, Oqtepa Lavash va Bananzadan), pochta posilkalari, yuk tashish (supermarket, bozor, mebel). Vokzaldan olingan yo'lovchi haqi yuqoriroq. GPS yo'lni minixaritada ko'rsatadi.
- **Topshiriqlar:** 15 ta asosiy va har kuni 3 ta kichik topshiriq, mukofoti bilan. Bir o'yin kuni 24 daqiqa.
- **Hayot:** qorin, suv, kuch va sog'liq. Deyarli hamma biznesda xizmat bor. Kvartirani ijaraga yoki sotib olsa bo'ladi: bepul uyqu, javon, garaj. Ko'ylak, shim, do'ppi, kurtka, soch va soqol almashadi.
- **Mashina:** boshida Nexia 2, qolganlarini menyudan bepul tanlash yoki avtosalondan olish mumkin (bepul olingani sotilmaydi, tuning va sug'urta ham faqat sotib olinganiga). Har birining bagi, holati va ish haqiga ta'siri alohida. Yoqilg'i shoxobchasi, avtoservis, avtomoyka.
- **Biznes:** to'liq yoki kreditga sotib olish, kassa, ombor, daraja, sotish.
- **Qoidalar:** qizil chiroq, radar va piyodani urish jarimalari. Jarima 1 mln so'mdan oshsa patrul quvadi; 60 soniya ko'rinmasangiz yo'qotadi. Kassada jarima 10% arzon.

Yutuq brauzerda saqlanadi, Sozlamalar oynasida uni faylga saqlab, boshqa brauzerda ochsa bo'ladi. Narxlar va muvozanat: `src/game/config.js`.

## Ishga tushirish

[Node.js](https://nodejs.org) 20.19 yoki yangisi kerak.

```
npm install
npm run dev
```

So'ng http://localhost:5173 ni oching. Windows'da `Oynash.bat` faylini ikki marta bosish ham yetadi.

Saytga qo'yish uchun `npm run build` ni bajaring va `dist` papkasining ichini yuklang. `index.html` ni to'g'ridan-to'g'ri ochib bo'lmaydi, server kerak.

## Boshqaruv

| Tugma | Vazifasi |
|---|---|
| W A S D, sichqon | yurish yoki haydash, qarash |
| Shift, Probel | yugurish, sakrash (mashinada qo'l tormozi) |
| E | mashinaga o'tirish va tushish, biznes oynasi |
| B | mashinada radio |
| P, 1–9 | telefon, ro'yxatdan tanlash |
| J | taksi ishini boshlash va tugatish |
| G | dron, keyin erkin kamera |
| T, M | joylar ro'yxati, xarita |
| X | mashinani chaqirish |
| V, C | piyodada va mashinada kamera |
| N, L, K, F | vaqt, nomlar, ovoz, FPS |

Tugmalarni Sozlamalar oynasida almashtirsa bo'ladi. Geympad ham ishlaydi.

## Papkalar

| Papka | Ichida |
|---|---|
| `src` | shahar va boshqaruv kodi |
| `src/game` | o'yin mantig'i: iqtisod, ishlar, GPS, biznes, topshiriqlar, uy |
| `public` | tayyor xarita, modellar va teksturalar |
| `tools` | xarita generatori, sinovlar, GLB eksport |
| `blender` | modellarni yasaydigan skriptlar |
| `data` | OpenStreetMap xom ma'lumoti va manbalar ro'yxati |

`npm run shahar` butun shaharni `export/andijon-shahar.glb` fayliga chiqaradi. U 100 MB dan katta, shuning uchun omborda saqlanmaydi.

Qilingan va qolgan ishlar: [VAZIFALAR.md](VAZIFALAR.md). Jamoada ishlash tartibi: [CONTRIBUTING.md](CONTRIBUTING.md). Boshqa loyihaga ulash: [INTEGRATSIYA.md](INTEGRATSIYA.md). Har bir modelning aniqligi va manbasi: [MODELLAR.md](MODELLAR.md).

## Mashina qo'shish

1. Modelni (`.glb`, `.fbx` yoki ularning zip'i) `cars/` papkasiga tashlang. Bu papka og'ir, GitHub'ga chiqmaydi.
2. `blender/mashinalar.py` dagi `CARS` ga yozuv qo'shing: fayl nomi, haqiqiy uzunligi va materiallarning vazifasi.
3. `blender -b --factory-startup -P blender/mashinalar.py -- <id>` ni ishga tushiring. Hammasini qayta yasash uchun `<id>` ni yozmang.
   Davlat raqami noto'g'ri joyda chiqsa, balandligini `tools/raqam.mjs` da to'g'rilab, `node tools/raqam.mjs` ni ishga tushiring.
4. `src/cars.js` ga nomi, og'irligi va dvigatelini, `src/game/config.js` dagi `GARAGE` ga narxi va bagini kiriting, keyin `npm test`.

## Mashina modellari mualliflari

| Mashina | Muallif | Litsenziya |
|---|---|---|
| Spark | [2012 Chevrolet Spark GT](https://sketchfab.com/3d-models/2012-chevrolet-spark-gt-12-lt-78557059b7194451a8ac2ad8f9a04d7d), Ddiaz Design | CC BY-NC-SA 4.0, **pul ishlashda ishlatib bo'lmaydi** |
| Damas | [Damas v2](https://sketchfab.com/3d-models/damas-v2-35c6a1c8e09a4b18a122fc50841c9ff0), Jamshidbek | CC BY 4.0 |
| Malibu, Onix, Nexia 2, Nexia 3 | faylda ko'rsatilmagan | aniqlanmagan |

Modellar o'yin uchun yengillashtirilgan va qismlarga ajratilgan.

## Ma'lumot manbasi

Xarita ma'lumoti © [OpenStreetMap](https://www.openstreetmap.org/copyright) ishtirokchilari, ODbL litsenziyasi. Do'kon va brend nomlari o'z egalariga tegishli, loyiha ular bilan bog'liq emas. Taxminiy deb belgilangan binolar haqiqiy ko'rinishidan farq qilishi mumkin.
