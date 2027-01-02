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

Avtobusda yurish (`avtobus`): bekatda E bosib manzil tanlanadi, oqimdagi avtobus kelib to'xtaydi, 3 000 so'm to'lab chiqiladi va u manzilga olib boradi. Yo'lda keyingi bekatda tushish yoki Probel bilan darrov yetib borish mumkin. Mantiqi `src/avtobus.js` da, salon va kamera `src/avtobus-view.js` da, sinovi `node tools/test-avtobus.mjs`. Salon `public/models/transport.glb` dan (`salon`, `salon_nur`, `salon_eshik`), fayl bo'lmasa oddiy shakllar ko'rinadi.

Transport va shahar hayoti modellari: `blender/transport.py` va `blender/hayot.py` dan `transport.glb` va `hayot.glb` chiqadi, `node tools/test-modellar.mjs` ularning nomi, o'lchami va og'irligini tekshiradi. Hammasi o'yinda, qo'lda tashiladigan yuklar (`yuk_...`) qissa topshiriqlarida ishlatiladi.

Poyezd (`poyezd`): vokzal yonidan o'tadigan bosh yo'lda yo'lovchi va yuk poyezdi navbat bilan ikki tomonga yuradi, yo'lovchi poyezdi vokzalda to'xtaydi. Uch kesishmada (Paxtakor va Abdurauf Fitratning ikki tomoni) shlagbaum yopiladi, mashinalar va odamlar kutadi. Yopiq shlagbaumdan o'tganga jarima, relsda turganni poyezd urib yuboradi. Mantiqi `src/poyezd.js`, chizilishi va ovozi `src/poyezd-view.js`, sinovi `node tools/test-poyezd.mjs`.

Avariya: mashinalar bir-biridan o'tib ketmaydi. Urilgan mashina og'irligiga qarab suriladi va buriladi, pachoqlanadi, avariya chirog'ini yoqib turadi, keyin yo'lga qaytadi. Turgan mashinalar ham suriladi. Mantiqi `src/avariya.js`, chizilishi (pachoq, parcha, tutun) `src/avariya-view.js`, yo'lga qaytish va patrul haydashi `src/erkin.js`, sinovi `node tools/test-avariya.mjs`. Avariya, qarama-qarshi yo'lak, bir tomonlama ko'chada teskari yurish, piyodalar yo'lagi va patrul ko'rgan tezlik uchun jarima narxi `src/game/config.js` dagi `LAW` da.

Tez yordam, patrul va evakuator: og'ir avariyaga, urib yuborilgan odamga va o'yinchi chaqirig'iga keladi (patrul faqat avariyaga). Yaqindagi ko'rinmaydigan joydan chiqadi, tez yordam va patrul odatda 10 soniyada yetib keladi, tiqilsa orqaga chiqib boshqa yo'l topadi. Ishi tugagach ketadi va ko'pi bilan 10 soniyada yo'qoladi. Ko'prik ustidagi avariyaga ham chiqadi: u yerda yashirin joy bo'lmasa, 90 metrdan uzoqda so'nib paydo bo'ladi. Patrul quvganda o'yinchi tezligiga moslashadi, ortda qolsa yaqinroq ko'chadan chiqadi (`src/police.js` dagi `PATROL`). Yo'l topishi va ketishi `src/aqlli.js`, oqimning sirenaga yo'l berishi `src/traffic.js` dagi `give` da, vaqt va masofalar `src/yordam.js` dagi `AID` da. Evakuator urilgan mashinani rampadan platformaga tortib olib ketadi. O'yinchi telefonda Holatim, Yordam chaqirish orqali chaqiradi, narxi `src/game/config.js` dagi `SOS` da. Yetib kela olmasa chaqiruv bekor bo'ladi va urilgan mashina o'zi ketadi. Mantiqi `src/yordam.js`, yozuvi, chirog'i, odamlari va rampasi `src/yordam-view.js`, o'lchami `src/katta.js`, sinovi `node tools/test-yordam.mjs`. Modellari `xizmat.glb` da (`blender/xizmat.py`), fayl bo'lmasa oddiy shakllar ko'rinadi. Avariya joyidagi uchburchak, konus, to'siq va uzilgan qismlarning mantiqi `src/avariya-joyi.js`, chizilishi `src/avariya-joyi-view.js`. `siniq_eshik` va `siniq_gildirak` hali ishlatilmaydi: mashinaning o'zida eshik va g'ildirak joyida qoladi.

Attraksionlar (`attraksion`): bolalar bog'ida charxpalak (15 000 so'm, 110 soniya) va karusel (8 000 so'm). Kirishida E bosiladi, Probel darrov tushiradi, C kamerani almashtiradi, oxirigacha aylangan kuch oladi. Mantiqi `src/attraksion.js`, chizilishi va kuyi `src/attraksion-view.js`, joyi `tools/rp.mjs` dagi `rides`.

Jonivorlar: kaptar galalari odam yoki mashina yaqinlashsa uchib, boshqa joyga qo'nadi, tunda bo'lmaydi. Mushuk yugurgan odamdan qochadi, kuchuk esa sekin yurganga ergashadi. Ularni mashina urmaydi. Mantiqi `src/jonivor.js`, chizilishi `src/jonivor-view.js`. Attraksion va jonivorlar sinovi: `node tools/test-jonivor.mjs`.

Haydash paneli (`haydash`): burilish chiroqlari (burilgach o'zi o'chadi), avariyka, yaqin va uzoq chiroq, signal, "Yana" tugmalari. Tezlik belgisi ko'chaga qaraydi: katta ko'cha 70, mahalla 50, hovli 30, 50 belgisidan keyin 250 metr 50. Radar ham shu cheklovga qaraydi, lekin 50 dan pastiga jarima yozmaydi. Mantiq: `src/haydash.js`, sinov: `tools/test-haydash.mjs`.

Mashina chiroqlari: burilish chirog'i fonarning o'zida yonadi, qaysi bo'lagi yonishi `src/povorot.js` dagi `TURN` jadvalida. Oqimdagi mashinalarning fara va fonar shu'lasi `src/cars.js` dagi `LAMP` da. Yangi mashina qo'shilsa ikkalasiga ham yoziladi, `tools/test-mashina.mjs` chiroq va raqam joyini tekshiradi.

Katta xarita: `src/xarita.js`, ro'yxat va qidiruv: `src/joylar.js`. Ikki joyga (6-maktab va N. To'xtasinov ko'chasi) mashina yo'li yo'q: ko'chasi tarmoqqa faqat o'yin chegarasidan tashqarida ulangan.

Navigator diktori: gaplari `src/diktor.js`, ovozi `src/diktor-ovoz.js`, sinov `tools/test-diktor.mjs`. Brauzerda `uz-UZ` ovozi bo'lsa (Microsoft Edge) o'sha gapiradi, bo'lmasa matn kirillga o'girilib ruscha ovozga beriladi, u ham bo'lmasa faqat ohang va karta.

Tezlik (Intel UHD, 1366×768, oqim va odamlar bilan, fonda boshqa dasturlar ochiq): Past 60, O'rta 50–60, Yuqori 40–56 FPS. Ortiqcha chizish `src/soya.js` da kamaytiriladi: qo'zg'almas narsalar (uy, daraxt, turgan mashina) soyasi saqlab qo'yiladi. Yangi qo'zg'almas narsa sahnaga `qozgalmas(mesh)` bilan qo'shilsin. Mashina kuzovi bitta buyruqda chiziladi (`src/kuzov.js`).

Ko'cha hayoti (`kocha-hayoti`): bozor, bekat va supermarketlar yonida tarvuz rastasi, non aravachasi va do'konchalar bor, ulardan yegulik olinadi (`src/rasta.js`). Ko'chada olti xil yangi yo'lovchi yuradi: ayol, qiz, yigit, otaxon, onaxon, bola (`src/odamlar.js`). Ularning va ko'cha buyumlarining modellari `blender/odamlar.py` va `blender/kocha.py` dan chiqadi: `public/models/odamlar.glb`, `public/models/kocha.glb`. Fayl bo'lmasa, o'yin oddiy shakllar bilan ishlayveradi. Fayl birinchi marta qo'yilganda `npm run dev` ni qayta ishga tushiring.

Ichki xonalar va chiroqlar (`xona-kodi`): do'kon, kafe, bank va uy jihozlari `public/models/xona.glb` dan, ko'cha chiroqlari va favvoralar `public/models/chiroq.glb` dan olinadi. Modellar `blender/xona.py` va `blender/chiroq.py` dan chiqadi. Fayl bo'lmasa, oddiy shakllar ko'rinadi. `node tools/test-xona.mjs` har bir modelning nomi, o'lchami va og'irligini tekshiradi.

Shifoxona, tug'ruqxona va stomatologiya: xonasi, narxlari va davolanish tartibi `src/tibbiyot.js` da, turi nomidan aniqlanadi (`tibKind`). Avval qabulxonada navbatga yoziladi, keyin shifokor stoli oldida muolaja tanlanadi. Jihozlari `public/models/shifoxona.glb` dan (`blender/shifoxona.py`), fayl bo'lmasa oddiy shakllar ko'rinadi. Sinovi `node tools/test-tibbiyot.mjs`.

Qissa: olti qahramon, 12 bob va takroriy ishlar. Suhbatlar, qadamlar va haqlar `src/game/qissa-matn.js` da, mantiqi `src/game/qissa.js` da (ekransiz ishlaydi), ko'rinishi `src/qissa-view.js` da. Tez yordamni o'yinchi haydaydigan furgon `src/maxsus.js` da. Yangi bob qo'shish uchun `BOB` ga yozuv qo'shiladi, `node tools/test-qissa.mjs` uni boshidan oxirigacha o'ynab, vaqt yetishini tekshiradi.

Avtoservis va avtomoyka: ish tartibi va xonalari `src/servis.js` da, ko'targich, portal, usta, suv va uchqun harakati `src/servis-view.js` da. Nosozlik ikki xil hisoblanadi: kuzov (avariyadan) va motor bilan yurish qismi (yurgan yo'ldan), `state.nosoz`. Jihozlari `public/models/servis.glb` dan olinadi, fayl bo'lmasa oddiy shakllar turadi. Sinovi `node tools/test-servis.mjs`.

Davlat idoralari: `src/idora.js`. Turi nomidan aniqlanadi (`idoraKind`): IIB va DAN, sud, fuqarolik idorasi; fuqarolik idorasining xizmati sohasiga qarab (`soha`). Narx, muddat va imkonlar `IDORA` da. Jihozlari `public/models/idora.glb` dan, qolgani `shifoxona.glb` dan, fayl bo'lmasa oddiy shakllar turadi. Sinovi `node tools/test-idora.mjs`.

Kino, teatr, muzey, kutubxona va vokzallar: `src/madaniyat.js`. Turi nomidan aniqlanadi (`madaniyatKind`). Filmlar `FILM`, spektakllar `SAHNA`, eksponatlar `eksponatlar`, safar va qatnovlar `SAFAR`, `JADVAL` da. Yangi film yoki spektakl shu ro'yxatga qo'shilsa bas. Ekran, parda va aktyorlar harakati `src/madaniyat-view.js` da, hamma rasm `src/manzara.js` da chiziladi. Jihozlari `public/models/madaniyat.glb` dan, qolgani `shifoxona.glb` va `idora.glb` dan, fayl bo'lmasa oddiy shakllar turadi. Sinovi `node tools/test-madaniyat.mjs`.

Yoqilg'i va zaryadlash shoxobchalari: `src/shoxobcha.js`. Kolonka va zaryad ustunlarining joyi biznesning eshigi va parkovkasidan hisoblanadi (`ustunlar`), xarita skripti ham shundan foydalanadi. Quyish hisobi `Quyish` da: pul quyilgan miqdorga qarab yechiladi, istalgan payt to'xtatsa bo'ladi. Xodim, shlang va kolonka ekrani `src/shoxobcha-view.js` da. Jihozlari `public/models/yoqilgi.glb` dan, fayl bo'lmasa oddiy shakllar turadi. Sinovi `node tools/test-shoxobcha.mjs`.

## Qolgan ishlar

| Ish | Izoh |
|---|---|
| 61 ta bino taxminiy | surati yo'q, ro'yxati `MODELLAR.md` da. Birinchi navbatda surat kerak: kutubxona, avtosalon-1, avtosalon-3, avtosalon-4, restoran-2, restoran-3 |
| Yana mashina qo'shish | hozir 19 ta bor. Modeli `blender/mashinalar.py` bilan yasaladi, so'ng `node tools/raqam.mjs` raqamini yozadi, keyin `src/cars.js` va `src/game/config.js` dagi `GARAGE` ga kiritiladi |
| Yana elektromobil | Song Plus tokda, Chazor va Seal 6 gibrid yuradi. Yangisini qo'shganda id sini `config.js` dagi `PLUG` ga yozing |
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
