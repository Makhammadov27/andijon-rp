# Vazifalar

To'rtala qism tayyor va 2026-yil 30-dekabrda `oyin-logikasi` branch'iga jamlangan.

| Qism | Branch | Nima qilindi |
|---|---|---|
| 1. Harakat | `qism-harakat` | mashinalar oqimi, yuradigan odamlar, patrul |
| 2. O'yin mazmuni | `qism-mazmun` | bo'sh bizneslarga xizmat, topshiriqlar, uy, kiyim, balans, tuning va sug'urta |
| 3. Interfeys va ovoz | `qism-interfeys` | sozlamalar, o'rgatish, shahar ovozi, radio, geympad, yutuqni faylga saqlash |
| 4. Shahar ko'rinishi | `qism-shahar` | tezlik, suratga qarab yasalgan binolar, ichki xonalar, ob-havo |

Jamlashda ulangani: yomg'irda yo'l sirpanchiq va yomg'ir ovozi bor, o'tayotgan mashinalar va patrul ovoz chiqaradi, almashtirilgan tugmalar telefonda ham to'g'ri yoziladi, o'rgatish tugagach topshiriqlar chiqadi.

10 ta yangi mashina qo'shildi: Matiz, Lacetti, Cobalt, Gentra, Kia K3 va K5, Tracker, Captiva, BYD Chazor va Seal 6. Telefondagi uzun ro'yxat 6 tadan bo'lib ko'rsatiladi, 7 keyingisiga o'tkazadi.

Transport: avtobus (92 bekat) va yuk mashinasi oqimda yuradi (`src/katta.js`, `src/traffic.js` dagi `large`).

Tezlik (Intel UHD, 1366×768, oqim va odamlar bilan): Past 60, O'rta 52, Yuqori 32 FPS.

## Qolgan ishlar

| Ish | Izoh |
|---|---|
| 61 ta bino taxminiy | surati yo'q, ro'yxati `MODELLAR.md` da. Birinchi navbatda surat kerak: kutubxona, avtosalon-1, avtosalon-3, avtosalon-4, restoran-2, restoran-3 |
| Yana mashina qo'shish | hozir 17 ta bor. Modeli `blender/mashinalar.py` bilan yasaladi, keyin `src/cars.js` va `src/game/config.js` dagi `GARAGE` ga kiritiladi |
| Elektromobil | zaryadlash ishlaydi: BYD Chazor va Seal 6 gibrid. To'liq elektromobil qo'shilganda `config.js` dagi `PLUG` ga id sini yozish kifoya (`yuanup` va `songplus` yozib qo'yilgan) |
| Avtobus va yuk mashinasi modeli | hozir oddiy model `src/katta-view.js` da. `kocha.glb` ga `avtobus_yaqin_paint` kabi qismlar qo'shilsa, o'sha chiqadi |
| Patrul va piyodalar sinovi | `SEED=2 node tools/test-traffic.mjs` kabi boshqa tasodifiy boshlanishda patrul ba'zan o'yinchini yo'qotib qo'yadi |
| Ovozlarni quloqda baholash | sirena, yomg'ir va o'tayotgan mashinalar balandligi `src/police.js` va `src/ambient.js` da |
| `main` ga qo'shish | `oyin-logikasi` dan `main` ga PR ochiladi |

Onlayn o'yin (bir nechta o'yinchi) rejaga kirmagan, o'yin faqat shu kompyuterda o'ynaladi.

## Boshqa kompyuterda davom ettirish

```
git clone https://github.com/Makhammadov27/andijon-rp.git
cd andijon-rp
git switch oyin-logikasi
npm install
npm run dev
```

Papka oldindan bor bo'lsa:

```
git fetch
git switch oyin-logikasi
git pull
npm install
```

Yangi ish uchun `oyin-logikasi` dan yangi branch oching. Tartib va qoidalar: [CONTRIBUTING.md](CONTRIBUTING.md).
