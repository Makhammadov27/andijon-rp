# Vazifalar: ishni kompyuterlarga bo'lish

Ish 4 qismga bo'lingan. Har bir qismning o'z fayllari bor, shuning uchun bir vaqtda qilinsa ham to'qnashmaydi. Oxirida hammasi bitta kompyuterda jamlanadi.

| Qism | Branch | Nima qilinadi | Kompyuter |
|---|---|---|---|
| 1. Harakat | `qism-harakat` | yuradigan mashinalar, odamlar, politsiya | oddiy |
| 2. O'yin mazmuni | `qism-mazmun` | bo'sh bizneslar, topshiriqlar, uy | oddiy |
| 3. Interfeys va ovoz | `qism-interfeys` | sozlamalar, o'rgatish, shahar ovozi, geympad | oddiy, ovozi eshitiladigan |
| 4. Shahar ko'rinishi | `qism-shahar` | binolar, ichki xonalar, ob-havo, tezlik | Blender o'rnatilgan, eng kuchlisi |

Kompyuter 2 ta bo'lsa: birida 1, keyin 2; ikkinchisida 3, keyin 4. Kompyuter 3 ta bo'lsa: 2 va 3 bittasida ketma-ket qilinadi.

## Hozirgi kamchiliklar

2026-yil 30-dekabrda kod o'qib va o'yin ishga tushirib tekshirilgan.

| Kamchilik | Holati | Qism |
|---|---|---|
| Ko'chada harakat yo'q | hamma mashina to'xtab turadi, yo'llar bo'sh | 1 |
| Odamlar qimirlamaydi | bizneslar oldida haykaldek turadi, yo'lda yuradigani yo'q | 1 |
| Politsiya yo'q | jarima yoziladi, lekin hech kim to'xtatmaydi yoki quvmaydi | 1 |
| Bo'sh bizneslar | 446 tadan 91 tasida (idora, go'zallik saloni, pochta, elektronika, muzey, vokzal va boshqalar) xizmat yo'q | 2 |
| Maqsad yo'q | faqat bir xil buyurtmalar, topshiriq va hikoya yo'q | 2 |
| O'yinchining uyi yo'q | faqat mehmonxonada uxlanadi | 2 |
| Kiyim kam | faqat ko'ylak rangi almashadi | 2 |
| Sozlama kam | ovoz balandligi va sichqon tezligi sozlanmaydi, tugmalar almashmaydi | 3 |
| Boshlovchiga o'rgatish yo'q | nima qilishni o'yin aytmaydi | 3 |
| Shahar jim | faqat motor, shina, shamol, zarba va signal ovozi bor | 3 |
| Geympad ishlamaydi | faqat klaviatura va sichqon | 3 |
| Yutuq zaxirasi yo'q | brauzer tozalansa hammasi o'chadi | 3 |
| 71 ta bino taxminiy | surati topilmagan, haqiqiysiga o'xshamasligi mumkin (`MODELLAR.md`) | 4 |
| Binolar ichiga kirib bo'lmaydi | faqat eshik oldida oyna ochiladi | 4 |
| Ob-havo yo'q | yomg'ir va tuman yo'q | 4 |
| Tezlik past | Intel UHD noutbukda bitta kadr: Past 20–24 ms, O'rta 26–37 ms, Yuqori 37–41 ms (30 FPS uchun 33 ms dan kam kerak) | 4 |
| Ko'chadagi Nexia 2 da raqam yo'q | uzoqdan ko'rinadigan modelida tushib qolgan | 4 |

Onlayn o'yin (bir nechta o'yinchi) ro'yxatga kirmagan, chunki o'yin faqat shu kompyuterda o'ynaladi.

## Har bir kompyuterda boshlash

Avval `oyin-logikasi` branch'i GitHub'da bo'lishi shart. U yerda o'yinning eng yangi holati turadi, `main` esa eskiroq.

```
git clone https://github.com/Makhammadov27/andijon-rp.git
cd andijon-rp
git switch oyin-logikasi
git switch -c qism-harakat
npm install
npm run dev
```

`qism-harakat` o'rniga o'z qismingizning branch nomini yozing.

## Hamma uchun qoidalar

1. Faqat o'z qismingizdagi fayllarni o'zgartiring. Boshqa qismning fayli kerak bo'lsa, tegmang, PR tavsifida yozib qoldiring.
2. Yangi imkoniyatni yangi faylga yozing. `src/main.js` ga faqat ulash satrlarini qo'shing va ularni izoh bilan belgilang, masalan `// qism-harakat`.
3. `README.md`, `CONTRIBUTING.md` va `VAZIFALAR.md` ga tegmang, ular jamlashda yangilanadi.
4. Yangi sinov yozsangiz, `tools/test-<nom>.mjs` ga yozing va `package.json` dagi `test` satri oxiriga qo'shing.
5. O'yindagi yozuvlar o'zbekcha. Yangi kutubxona qo'shilmaydi. 50 MB dan katta fayl yuklanmaydi.
6. Eski yutuq ochilishi kerak: `ad-oyin` saqlovidagi maydonlarni o'chirmang va nomini almashtirmang.
7. Har bir bandni tugatgach alohida commit qiling. Shunda ish chala qolsa ham tayyor qismi olinadi.

Tugatgach:

```
npm run format
npm test
npm run build
git add .
git commit -m "Harakat: mashinalar oqimi"
git push -u origin qism-harakat
```

So'ng GitHub'da PR oching. **Base** qilib `main` emas, `oyin-logikasi` ni tanlang.

---

## 1-qism. Harakat (`qism-harakat`)

**Fayllar:** yangi `src/traffic.js`, `src/people.js`, `src/police.js`; `src/physics.js`, `src/map.js`, `src/car.js`, `src/cars.js`, `src/rp.js`, `src/city-api.js`; yangi `tools/test-traffic.mjs`.

**Tayyor narsalar:** `map.nearestRoad()`, `game.nav.route()` (yo'l topish), `world.signals.phase(j, t)` (0 bo'lsa qizil), `world.A.lods` (ko'chadagi yengil mashina modellari), `game.state.fines`.

1. **Mashinalar oqimi**
   - O'yinchi atrofida 25–40 ta mashina yuradi, uzoqdagilari yo'qoladi va yangisi ko'rinmaydigan joyda paydo bo'ladi.
   - O'ng tomondan yuradi, bir tomonlama yo'lga teskari kirmaydi, qizilda to'xtaydi, oldidagi mashina va odamga urilmaydi.
   - Turlari `cars.js` dagi `MIX` nisbatida. Hammasi `InstancedMesh` bilan chiziladi.
   - O'yinchi urilsa, zarba `v.onHit` orqali o'tadi (mashina holati shunda tushadi).
2. **Yuradigan odamlar**
   - Trotuarda 30–50 kishi yuradi, zebradan o'tadi, mashinadan qochadi.
   - Odam urib yuborilsa: odam yiqilib turadi, o'yinchiga jarima yoziladi. Qon va shafqatsizlik bo'lmasin.
3. **Politsiya**
   - 2–3 ta patrul mashinasi shaharda yuradi.
   - Jarima 1 mln so'mdan oshsa, patrul quvadi. Yetib olib to'xtatsa, jarima undiriladi. 60 soniya ko'rinmasa, quvish tugaydi.

**Tayyor deb hisoblanadi:**
- Avtomatik sinovda oqim 10 daqiqa yuradi: tiqilib qolgan, binoga kirgan yoki qizilda o'tgan mashina yo'q.
- "O'rta" grafikada bitta kadrga 4 ms dan ko'p qo'shilmaydi.
- Yandex taksi, kuryer va yuk ishlari oqim ichida ham oxirigacha bajariladi.

---

## 2-qism. O'yin mazmuni (`qism-mazmun`)

**Fayllar:** `src/game/` ichidagi hamma `.js` (`game.css` dan tashqari); yangi `src/game/quests.js`, `src/game/home.js`; `tools/test-game.mjs`.

**Tayyor narsalar:** `config.js` (narxlar), `actions.js` (biznes oynasidagi amallar), `ui.js` dagi `PAGES` (telefon sahifalari), `jobs.js` (ishlar).

1. **Bo'sh bizneslarga xizmat**
   - Pochta: posilka yetkazish ishi. Elektronika: telefon va navigator yaxshilash. Go'zallik saloni: soch va soqol. Gullar: sovg'a.
   - Zargarlik: taqinchoq olib, keyin sotish. Muzey, madaniyat, yodgorlik: chipta va tajriba. Kassa: to'lov va jarima to'lash. Idora: hujjat ishlari, litsenziya. Xizmat ko'rsatish (`xizmat`): kichik ta'mir.
   - Vokzal va avtovokzal: yo'lovchi ko'p, taksi haqi balandroq. Ibodatxona: bepul dam olish. Zaryadlash: faqat elektromobil uchun, hozircha "tez orada".
   - `infratuzilma` turi (piyodalar ko'prigi) xizmatsiz qoladi.
2. **Topshiriqlar**
   - 12–15 ta ketma-ket topshiriq: birinchi taksi, birinchi 5 mln, birinchi biznes, hamma mashinani haydash va hokazo.
   - Har kuni 3 ta kichik kunlik topshiriq, mukofoti bilan. Telefonda "Topshiriqlar" sahifasi.
3. **Uy**
   - Turar-joylardan kvartira olish yoki ijaraga olish. Uyda bepul uxlash, narsa saqlash, garaj.
4. **Kiyim:** ko'ylakdan tashqari shim, do'ppi va kurtka rangi.
5. **Balans**
   - Yangi o'yinchi birinchi biznesini 1–2 soatda ola olsin. Buni sinovda hisoblab chiqing.
   - Menyudan mashina bepul tanlanadi. Avtosalondan sotib olishning foydasi bo'lsin: masalan, sotib olinganiga tuning va sug'urta.

**Tayyor deb hisoblanadi:** `infratuzilma` dan boshqa har bir biznesda kamida bitta xizmat bor (sinov buni tekshiradi), eski yutuq ochiladi, Damasda Yandex taksi yopiqligicha qoladi.

---

## 3-qism. Interfeys va ovoz (`qism-interfeys`)

**Fayllar:** `index.html`, `src/style.css`, `src/game/game.css`, `src/minimap.js`, `src/audio.js`; yangi `src/settings.js`, `src/input.js`, `src/tutorial.js`, `src/ambient.js`. `src/main.js` dagi tugma va sichqonni o'qiydigan joy ham shu qismniki.

1. **Sozlamalar oynasi**
   - Umumiy, motor va shahar ovozi alohida; sichqon tezligi; ko'rish burchagi; tugmalarni almashtirish.
   - Yutuqni faylga saqlash va fayldan ochish.
2. **O'rgatish:** birinchi kirishda 5–6 qadam (yurish, mashinaga o'tirish, telefon, birinchi buyurtma). O'tkazib yuborsa bo'ladi.
3. **Shahar ovozi**
   - Ko'cha shovqini, qushlar, tunda chigirtka, bozorda odamlar ovozi, qadam tovushi, pul tushganda va tugma bosilganda yengil tovush.
   - Mashina radiosi: kodda yaratilgan sokin kuy. Birovning qo'shig'i qo'shilmaydi.
   - Motor ovozi past va yumshoqligicha qolsin. Quloqda eshitib sozlang, bu ishni faqat odam baholay oladi.
4. **Geympad:** haydash, yurish, telefon.
5. **Ko'rinish**
   - 1366×768 va 1920×1080 da hech narsa ustma-ust tushmaydi.
   - Katta xaritada biznes turini tanlab ko'rsatish (kafe, yoqilg'i, shifoxona).

**Tayyor deb hisoblanadi:** hamma sozlama sahifa yangilangach ham saqlanadi, saqlangan fayl boshqa brauzerda ochiladi, konsolda xato yo'q.

---

## 4-qism. Shahar ko'rinishi (`qism-shahar`)

**Fayllar:** `src/world.js`, `src/citygeo.js`, `src/landmarks.js`, `src/street.js`, `src/signs.js`, `src/textures.js`, `src/assets.js`, `src/trees.js`; `blender/`, `tools/` dagi generatorlar, `public/`, `data/`, `MODELLAR.md`; yangi `src/weather.js`, `src/interior.js`.

**Kerak:** Blender (`INTEGRATSIYA.md` da 4.5 ko'rsatilgan), yo'li `BLENDER` o'zgaruvchisida. Boshqa versiya bo'lsa, avval bitta binoni yasab, natijasini tekshiring.

1. **Tezlik, birinchi navbatda** (1-qismdagi mashinalar ham joy talab qiladi)
   - Intel UHD da "O'rta" grafika 26–37 ms dan 25 ms ga tushsin.
   - Qayerdan boshlash: soya chizish, daraxt va bino LOD masofalari, ekranda ko'rinmaydiganini chizmaslik.
2. **Taxminiy binolar**
   - Avval ko'p ko'rinadigan 15 tasi: hokimlik, Jiddai masjidi, kutubxona, kuranti, Royal Garden, Hyundai, uchta avtosalon va markazdagi restoranlar.
   - Surat kerak. Andijonda bo'lsangiz, o'zingiz oldidan va yonidan suratga olib bering, shunda aniq chiqadi.
3. **Ichki xonalar:** 5 turga bittadan umumiy xona: do'kon, kafe, avtosalon, bank, uy. Eshikda E bosilsa ichkariga kiriladi.
4. **Ob-havo:** ochiq, bulut, yomg'ir (yo'l yaltiraydi), tuman. Holati `world.weather` da tursin.
5. **Ko'chadagi Nexia 2 raqami:** `kocha.glb` dagi `nexia2_*` modellariga raqam qo'shish.

**Tayyor deb hisoblanadi:** tezlik oldin va keyin o'lchanib PR'ga yozilgan, generator `seed`i o'zgarmagan, yo'l va bizneslar joyida qolgan, `npm test` o'tadi.

---

## Claude'ga beriladigan matn

Har bir kompyuterda loyiha papkasini ochib, shu matnni yuboring. Raqam va branch nomini almashtiring.

> VAZIFALAR.md, CONTRIBUTING.md va README.md ni o'qi. Biz 1-qismni qilamiz, branch `qism-harakat`, asosi `oyin-logikasi`. Faqat shu qismdagi fayllarga teg, "Hamma uchun qoidalar" ga amal qil. Bandlarni tartib bilan bajar, har birini brauzerda o'ynab tekshir va alohida commit qil. Oxirida `npm run format`, `npm test`, `npm run build` ni ishga tushir, nima qilingani va nima qolganini yozib ber. GitHub'ga yuborishdan oldin mendan so'ra.

## Oxirida jamlash

Bitta kompyuterda, hamma qism GitHub'ga chiqqach, Claude'ga shu matnni yuboring:

> VAZIFALAR.md dagi hamma qism GitHub'da tayyor. Ularni `oyin-logikasi` ga jamla.

Jamlash tartibi:

1. `git fetch`, so'ng `qism-shahar`, `qism-harakat`, `qism-mazmun`, `qism-interfeys` ketma-ket qo'shiladi. Har biridan keyin `npm test` va `npm run build`.
2. To'qnashuv faqat `src/main.js` va `package.json` da kutiladi, ikkala tomonning satrlari ham saqlanadi.
3. Qismlar bir-biriga ulanadi:
   - yomg'irda yo'l sirpanchiq bo'ladi va yomg'ir ovozi chiqadi (4 → 1, 3);
   - biznesga kirganda ichki xona ochiladi, uy ham shunday (4 → 2);
   - o'rgatish oynasi topshiriqlarga bog'lanadi (3 → 2);
   - oqim va patrul mashinalari ovoz chiqaradi (1 → 3);
   - geympad va tugma sozlamalari yangi oynalarda ham ishlaydi (3 → 2).
4. To'liq o'ynab tekshiriladi: yangi o'yin, eski yutuq, uch xil ish, biznes, uy, politsiya, kun va tun, yomg'ir, hamma mashina, uch xil grafikada tezlik.
5. `README.md`, `CONTRIBUTING.md` va `MODELLAR.md` yangilanadi, keyin `oyin-logikasi` dan `main` ga PR ochiladi.
