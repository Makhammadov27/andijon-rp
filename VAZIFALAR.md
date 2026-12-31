# Vazifalar

To'rtala qism tayyor va 2026-yil 30-dekabrda `oyin-logikasi` branch'iga jamlangan, 31-dekabrda `main` ga qo'shilgan.

| Qism | Branch | Nima qilindi |
|---|---|---|
| 1. Harakat | `qism-harakat` | mashinalar oqimi, yuradigan odamlar, patrul |
| 2. O'yin mazmuni | `qism-mazmun` | bo'sh bizneslarga xizmat, topshiriqlar, uy, kiyim, balans, tuning va sug'urta |
| 3. Interfeys va ovoz | `qism-interfeys` | sozlamalar, o'rgatish, shahar ovozi, radio, geympad, yutuqni faylga saqlash |
| 4. Shahar ko'rinishi | `qism-shahar` | tezlik, suratga qarab yasalgan binolar, ichki xonalar, ob-havo |

Jamlashda ulangani: yomg'irda yo'l sirpanchiq va yomg'ir ovozi bor, o'tayotgan mashinalar va patrul ovoz chiqaradi, almashtirilgan tugmalar telefonda ham to'g'ri yoziladi, o'rgatish tugagach topshiriqlar chiqadi.

10 ta yangi mashina qo'shildi: Matiz, Lacetti, Cobalt, Gentra, Kia K3 va K5, Tracker, Captiva, BYD Chazor va Seal 6. Telefondagi uzun ro'yxat 6 tadan bo'lib ko'rsatiladi, 7 keyingisiga o'tkazadi.

Transport: avtobus (92 bekat) va yuk mashinasi oqimda yuradi (`src/katta.js`, `src/traffic.js` dagi `large`).

Tezlik (Intel UHD, 1366×768, oqim va odamlar bilan): Past 60, O'rta 52, Yuqori 36–42 FPS (bozor va vokzal oldida 36–38). Yuqori sozlama sinov modellari bilan o'lchangan, haqiqiy odam va buyum modellari bilan kompyuter bo'sh paytda qayta o'lchash kerak.

Ko'cha hayoti (`kocha-hayoti`): bozor, bekat va supermarketlar yonida tarvuz rastasi, non aravachasi va do'konchalar bor, ulardan yegulik olinadi (`src/rasta.js`). Ko'chada olti xil yangi yo'lovchi yuradi: ayol, qiz, yigit, otaxon, onaxon, bola (`src/odamlar.js`). Ularning va ko'cha buyumlarining modellari `blender/odamlar.py` va `blender/kocha.py` dan chiqadi: `public/models/odamlar.glb`, `public/models/kocha.glb`. Fayl bo'lmasa, o'yin oddiy shakllar bilan ishlayveradi. Fayl birinchi marta qo'yilganda `npm run dev` ni qayta ishga tushiring.

Ichki xonalar va chiroqlar (`xona-kodi`): do'kon, kafe, bank va uy jihozlari `public/models/xona.glb` dan, ko'cha chiroqlari va favvoralar `public/models/chiroq.glb` dan olinadi. Fayl hali yo'q bo'lsa, oddiy shakllar ko'rinadi. Fayl qo'yilgach `node tools/test-xona.mjs` har bir modelning nomi, o'lchami va og'irligini tekshiradi.

## Qolgan ishlar

| Ish | Izoh |
|---|---|
| 61 ta bino taxminiy | surati yo'q, ro'yxati `MODELLAR.md` da. Birinchi navbatda surat kerak: kutubxona, avtosalon-1, avtosalon-3, avtosalon-4, restoran-2, restoran-3 |
| Yana mashina qo'shish | hozir 19 ta bor. Modeli `blender/mashinalar.py` bilan yasaladi, so'ng `node tools/raqam.mjs` raqamini yozadi, keyin `src/cars.js` va `src/game/config.js` dagi `GARAGE` ga kiritiladi |
| Yana elektromobil | Song Plus tokda, Chazor va Seal 6 gibrid yuradi. Yangisini qo'shganda id sini `config.js` dagi `PLUG` ga yozing |
| Ichki jihoz va chiroq modellari | `xona.glb` va `chiroq.glb` ni Antigravity yasaydi (`xona` branch'i). Kerakli nom va o'lchamlar `tools/test-xona.mjs` dagi `XONA` ro'yxatida |
| Tasodifiy sinov | `SEED=5 node tools/test-traffic.mjs` da bozorda mashina 40 soniya tiqilib qoladi va patrul to'xtab turgan o'yinchini 3 daqiqada to'xtata olmaydi. Oldingi kodda ham shunday |
| Ovozlarni quloqda baholash | sirena, yomg'ir va o'tayotgan mashinalar balandligi `src/police.js` va `src/ambient.js` da |

Onlayn o'yin (bir nechta o'yinchi) rejaga kirmagan, o'yin faqat shu kompyuterda o'ynaladi.

## Boshqa kompyuterda davom ettirish

```
git clone https://github.com/Makhammadov27/andijon-rp.git
cd andijon-rp
npm install
npm run dev
```

Papka oldindan bor bo'lsa:

```
git switch main
git pull
npm install
```

Yangi ish uchun `main` dan yangi branch oching. Tartib va qoidalar: [CONTRIBUTING.md](CONTRIBUTING.md).
