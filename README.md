# رفّ القراءة

تطبيق قراءة شخصي (PWA) يعمل دون إنترنت: قارئ PDF وEPUB وTXT، وورد القرآن ومتابعة الختمة، ونصوص إنجليزية مع حفظ الكلمات ومراجعتها.

HTML وCSS وJavaScript دون build step. تُحفظ البيانات في المتصفح (`localStorage` و`IndexedDB`) ولا تُرسل إلى أي خادم.

## التشغيل محلياً

```bash
python3 -m http.server 8000
```

## الملفات

- `app.js`: منطق التطبيق
- `texts.js`: النصوص الإنجليزية وأسئلتها
- `quran.json`: نص المصحف مقسّماً على 604 صفحات
- `sw.js`: العمل دون إنترنت. ارفع قيمة `V` عند تغيير `vendor` أو `fonts` أو `icons` أو `quran.json`

## المصادر

- نص القرآن: [quran-json](https://github.com/risan/quran-json) (CC BY 4.0)، مع تحويل رموز التنوين المتتابع إلى Unicode القياسي
- ترقيم الصفحات والأجزاء: quran-meta (MIT)
- PDF.js (Apache 2.0) وJSZip (MIT)
- الخطوط: Alexandria وNoto Naskh Arabic وLiterata وAmiri Quran (SIL OFL 1.1)
