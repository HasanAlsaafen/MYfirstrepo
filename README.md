# تطبيق تحميل الفيديو

تطبيق ويب محلي مبني على Node.js و Express و yt-dlp.

## التشغيل السريع

- Windows: اضغط مرتين على `start-windows.bat`
- Ubuntu: نفّذ `bash start-linux.sh`

يثبّت الملف ما ينقص ويحدّث yt-dlp ويفتح التطبيق. يمكن فتحه من الهاتف على شبكة Wi-Fi نفسها بالعنوان الظاهر بجانب `Phone`.

## المتطلبات (للتشغيل اليدوي)

1. Node.js 22 أو أحدث
2. yt-dlp (أحدث إصدار)
3. ffmpeg

Windows:

```
winget install OpenJS.NodeJS.LTS
winget install yt-dlp.yt-dlp
winget install Gyan.FFmpeg
```

Linux أو macOS:

```
pip install -U "yt-dlp[default]"
```

ثم ثبّت ffmpeg من مدير الحزم: `sudo apt install ffmpeg` أو `brew install ffmpeg`.

## التشغيل

```
npm install
npm start
```

ثم افتح http://localhost:3000

## الاستخدام من الهاتف

شغّل `npm run lan` والهاتف متصل بشبكة Wi-Fi نفسها، ثم افتح العنوان الذي يظهر بجانب `Phone`.
هذا الوضع بلا كلمة مرور ما لم تضبط `APP_PASSWORD`، فاستخدمه على شبكة موثوقة فقط.

## النشر كموقع على الإنترنت

يحتاج الموقع إلى استضافة تدعم Docker (مثل Render أو Railway أو أي VPS). الاستضافة الثابتة مثل GitHub Pages لا تكفي.

1. ارفع محتويات المجلد إلى مستودع GitHub خاص.
2. أنشئ Web Service جديدة من المستودع، واختر Docker.
3. اضبط مسار Health Check على `/healthz` إن طُلب منك.

الموقع مفتوح لكل من لديه الرابط. لحمايته بكلمة مرور، أضف متغير البيئة `APP_PASSWORD`، ثم ادخل بأي اسم مستخدم.
على VPS استخدم HTTPS دائمًا (عبر Caddy أو Nginx) حتى لا تنتقل كلمة المرور مكشوفة:

```
docker build -t video-downloader .
docker run -d --restart unless-stopped -p 127.0.0.1:3000:3000 -e APP_PASSWORD="..." video-downloader
```

قد يحظر YouTube وبعض المواقع عناوين شركات الاستضافة، فيعمل الرابط محليًا ويفشل على الخادم.
لتحديث yt-dlp على الخادم، أعد بناء الصورة دون cache.

## ملاحظات

- إذا توقف موقع معين عن العمل، حدّث yt-dlp أولًا.
- الفيديوهات الخاصة والمحمية بنظام DRM غير مدعومة.
- تُحذف الملفات المؤقتة بعد ساعة (15 دقيقة في وضع النشر) أو عند إيقاف التطبيق.
- حمّل المحتوى الذي تملكه أو لديك إذن بتحميله، وراعِ شروط الموقع.
