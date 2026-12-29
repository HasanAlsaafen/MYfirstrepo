# رفّ القراءة

تطبيق قراءة شخصي (PWA) يعمل دون إنترنت: قارئ PDF وEPUB وTXT، وورد القرآن ومتابعة الختمة، ونصوص إنجليزية مع حفظ الكلمات ومراجعتها.

HTML وCSS وJavaScript دون build step. تُحفظ البيانات في المتصفح (`localStorage` و`IndexedDB`) ولا تُرسل إلى أي خادم. عند تفعيل التذكيرات فقط، يُرسل عنوان الإشعارات والمواعيد وطول السلسلة إلى خادم `push`. وعند تفعيل جلب المعاني، تُرسل الكلمة التي تلمسها إلى dictionaryapi.dev.

## التشغيل محلياً

```bash
python3 -m http.server 8000
```

## الملفات

- `app.js`: منطق التطبيق
- `texts.js`: النصوص الإنجليزية وأسئلتها، وحزمة كلمات C1
- `quran.json`: نص المصحف مقسّماً على 604 صفحات
- `sw.js`: العمل دون إنترنت. ارفع قيمة `V` عند تغيير `vendor` أو `fonts` أو `icons` أو `quran.json`

- `push/`: خادم التذكيرات (Web Push) على Render، ويوقظه workflow باسم `raff-reminders` في الفرع `main`

## المصادر

- نص القرآن: [quran-json](https://github.com/risan/quran-json) (CC BY 4.0)، مع تحويل رموز التنوين المتتابع إلى Unicode القياسي
- ترقيم الصفحات والأجزاء: quran-meta (MIT)
- القاموس الإنجليزي العربي `vendor/enar.json`: مشتق من [FreeDict eng-ara](https://github.com/freedict/fd-dictionaries) وArabeyes، رخصة GPL 2 أو أحدث (`vendor/enar-COPYING.txt`)
- المترجم `vendor/mt`: نموذج [Firefox Translations](https://github.com/mozilla/firefox-translations-models) إنجليزي عربي (MPL 2.0) بمحرك bergamot-translator (MPL 2.0)، يعمل على الجهاز
- PDF.js (Apache 2.0) وJSZip (MIT) وTesseract.js (Apache 2.0) لقراءة الكلمات من الكتب المصوّرة
- الخطوط: Alexandria وNoto Naskh Arabic وLiterata وAmiri Quran (SIL OFL 1.1)

## أحكام التجويد
`vendor/tajwid.js` يستخرج أحكام كل كلمة من الرسم والضبط، و`vendor/tajwid-notes.json` فيه تنبيهات المواضع (المقطوع والموصول، التاءات، أوجه حفص). يُبنى الثاني بـ `tools/tajwid/notes.py`، وتقارن بقية الملفات النتائج بمكتبة quranic-phonemizer كلمةً كلمة.
