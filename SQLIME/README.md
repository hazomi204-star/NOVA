# NOVA SQLIME — مختبر SQLite في المتصفح

<p align="center">
  <strong>اكتب استعلامات SQL، افتح قواعد بيانات SQLite، وجرّب النتائج مباشرة في المتصفح.</strong>
</p>

<p align="center">
  <a href="https://hazomi204-star.github.io/-NOVA-SQLIME/">فتح NOVA SQLIME</a> ·
  <a href="https://github.com/hazomi204-star/-NOVA-SQLIME">المصدر</a> ·
  <a href="https://github.com/hazomi204-star/-NOVA-SQLIME/settings/pages">إعداد Pages</a>
</p>

## المميزات

- **SQLite داخل المتصفح:** يعمل محرك قاعدة البيانات عبر WebAssembly دون الحاجة إلى خادم تطبيق.
- **استعلامات SQL:** دعم ميزات SQLite مثل الجداول والفهارس والعروض والمعاملات وCTE ودوال النوافذ.
- **فتح قواعد البيانات:** إمكانية تحميل ملف SQLite محلي أو استخدام مصدر متاح عبر URL.
- **حفظ ومشاركة الاستعلامات:** يدعم المشروع سير عمل مشاركة الاستعلامات وقواعد البيانات وفق تكاملاته المتاحة.
- **واجهة متجاوبة:** مصممة للعمل على الشاشات الكبيرة والهواتف.

## النشر اليدوي على GitHub Pages

هذا المستودع مجهز كموقع ثابت. لنشره من الفرع الرئيسي:

1. افتح **Settings → Pages**.
2. في **Build and deployment** اختر **Deploy from a branch**.
3. اختر **main** ثم **/(root)**.
4. اضغط **Save** وانتظر انتهاء نشر GitHub Pages.

الرابط:
https://hazomi204-star.github.io/-NOVA-SQLIME/

### ملاحظات التشغيل

- يعتمد تحميل محرك SQLite WebAssembly على حزمة SQLite الرسمية المثبت إصدارها في ملف `js/sqlite/manager.js`، وتُحمّل عبر CDN.
- يحتاج المتصفح إلى اتصال بالإنترنت لتحميل ملفات الحزمة أول مرة.
- لا يحتاج الموقع إلى خادم خلفي لتشغيل استعلامات SQLite محليًا.
- ملف `.nojekyll` موجود لتعطيل معالجة Jekyll الافتراضية.

## التشغيل محليًا

يمكن تشغيل الموقع الثابت بخادم ملفات محلي، مثل:

```bash
python3 -m http.server 8000
```

ثم افتح `http://localhost:8000`.

## الحقوق والترخيص

NOVA SQLIME مبني على مشروع Sqlime الأصلي من [Anton Zhiyanov](https://antonz.org/). تم الاحتفاظ بإشعارات المصدر وملف الترخيص الأصلي. راجع [LICENSE](LICENSE) قبل إعادة الاستخدام أو التوزيع.
