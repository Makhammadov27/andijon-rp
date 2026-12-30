# Andijon RP

Andijon markazining haqiqiy ko'chalari asosidagi 3D xarita va brauzer o'yini. Three.js va Vite'da yozilgan.

![Vokzal oldi](docs/ekran.jpg)

- 11 mingdan ortiq bino, haqiqiy ko'cha nomlari va konturlari (OpenStreetMap)
- 100 ta alohida modellangan bino: vokzal, Bobur haykali, Yangi bozor, Giotto, Korzinka va boshqalar
- 446 ta biznes nuqtasi: kirish, parkovka, yetkazish, NPC va egalik ma'lumoti bilan
- Piyoda, mashina, dron va erkin kamera; minimap va teleport; kun, oqshom va tun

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
| G | dron, keyin erkin kamera |
| T, M | joylar ro'yxati, xarita |
| X | mashinani chaqirish |
| V, C | piyodada va mashinada kamera |
| N, L, K, F | vaqt, nomlar, ovoz, FPS |

## Papkalar

| Papka | Ichida |
|---|---|
| `src` | o'yin kodi |
| `public` | tayyor xarita, modellar va teksturalar |
| `tools` | xarita generatori, sinovlar, GLB eksport |
| `blender` | modellarni yasaydigan skriptlar |
| `data` | OpenStreetMap xom ma'lumoti va manbalar ro'yxati |

`npm run shahar` butun shaharni `export/andijon-shahar.glb` fayliga chiqaradi. U 100 MB dan katta, shuning uchun omborda saqlanmaydi.

Jamoada ishlash tartibi: [CONTRIBUTING.md](CONTRIBUTING.md). Boshqa loyihaga ulash: [INTEGRATSIYA.md](INTEGRATSIYA.md). Har bir modelning aniqligi va manbasi: [MODELLAR.md](MODELLAR.md).

## Ma'lumot manbasi

Xarita ma'lumoti © [OpenStreetMap](https://www.openstreetmap.org/copyright) ishtirokchilari, ODbL litsenziyasi. Do'kon va brend nomlari o'z egalariga tegishli, loyiha ular bilan bog'liq emas. Taxminiy deb belgilangan binolar haqiqiy ko'rinishidan farq qilishi mumkin.
