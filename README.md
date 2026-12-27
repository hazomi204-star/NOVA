# NOVA — منصة أدوات المطور

<p align="center">
  <strong>بوابة موحدة لأدوات الملفات والبيانات والبنية التحتية.</strong><br/>
  تطبيقات مستقلة، وتجربة واحدة، مع تشغيل كل مكوّن في البيئة المناسبة له.
</p>

<p align="center">
  <a href="https://hazomi204-star.github.io/NOVA/">الموقع المباشر</a> ·
  <a href="https://github.com/hazomi204-star/NOVA">المستودع</a> ·
  <a href="https://github.com/hazomi204-star/NOVA/settings/pages">إعداد GitHub Pages</a>
</p>

## عن NOVA

NOVA هي البوابة الرئيسية لمجموعة أدوات ومشاريع مترابطة. تجمع روابط التطبيقات وتعرّف المستخدم بوظائفها، بينما يبقى كل تطبيق في مستودعه أو بيئة تشغيله المناسبة.

### التطبيقات

| المشروع | الوظيفة | طريقة التشغيل |
|---|---|---|
| **NOVA FILE / OpenFile** | أدوات الملفات والمستندات والصور والصوت والفيديو والمطورين | تطبيق ويب مبني بـ React وVite؛ يحتاج إلى ناتج البناء لتقديمه عبر Pages |
| **NOVA SQLIME** | مختبر SQLite تفاعلي داخل المتصفح باستخدام WebAssembly | موقع ثابت مستقل |
| **NOVA CAP** | CAPTCHA للتحقق من الطلبات والزيارات الآلية | يحتاج إلى خدمة خلفية للتحقق |
| **NOVA WORKERD** | بيئة تشغيل JavaScript وWebAssembly | برنامج خادم، وليس موقعًا ثابتًا |

## النشر اليدوي للبوابة عبر GitHub Pages

لنشر صفحة البوابة الموجودة في جذر هذا المستودع:

1. افتح **Settings → Pages**.
2. اختر **Deploy from a branch**.
3. اختر الفرع **main** والمجلد **/(root)**.
4. اضغط **Save** وانتظر اكتمال النشر.

رابط البوابة:
https://hazomi204-star.github.io/NOVA/

> هذا الإعداد ينشر بوابة NOVA الموجودة في `index.html`. لا يحوّل تلقائيًا مصدر تطبيق React إلى تطبيق منشور؛ تطبيق OpenFile يحتاج إلى بناء Vite ونشر مجلد ناتج البناء.

## التطوير محليًا

يتطلب تطبيق OpenFile بيئة Node.js. بعد استنساخ المستودع وتثبيت الاعتماديات:

```bash
npm ci
npm run build:pages
```

راجع `package.json` وملفات المشروع لمعرفة أوامر التطوير والبناء المتاحة في الإصدار الحالي.

## البنية

- `index.html` — بوابة NOVA الثابتة.
- `openfile.html` — مدخل تطبيق OpenFile المستخدم في عملية البناء.
- `portal/` — مصدر واجهة البوابة.
- `src/` — مصدر تطبيق OpenFile.
- `scripts/` — أدوات البناء والتحقق وتجهيز الملفات.

## المشاريع المرتبطة

- [NOVA SQLIME](https://github.com/hazomi204-star/-NOVA-SQLIME)
- [NOVA CAP](https://github.com/hazomi204-star/nova1)
- [NOVA WORKERD](https://github.com/hazomi204-star/NOVA-WORKERD)

## الحقوق والتراخيص

هذا المستودع يجمع ويطوّر واجهة NOVA ومكونات مشاريع مفتوحة المصدر. تبقى حقوق المؤلفين الأصليين وإشعاراتهم وتراخيصهم محفوظة داخل ملفات كل مشروع. تطبيق OpenFile مبني على مشروع [OpenFile الأصلي](https://github.com/aniruddhaadak80/OpenFile)؛ راجع ملفات الترخيص والإشعارات في المستودع قبل إعادة الاستخدام أو التوزيع.


## Unified NOVA workspace

The `main` branch now contains the unified platform source:

- `portal/index.html` — NOVA landing page and app launcher.
- `portal/assets/` — shared visual design system, color themes, background presets, button styles and motion controls.
- `portal/pages/Cloudflare/`, `AI/`, `Workers/`, and `CAP/` — direct first-party section pages.
- `scripts/prepare-nova-platform.mjs` — assembles the final Pages artifact with NOVA FILE under `/OpenFile/` and SQLIME under `/SQLIME/`.

The deployment workflow checks out the SQLIME source, builds its static app, preserves its license and attribution files, and publishes the combined `dist/` artifact to the `gh-pages` branch. Cloudflare account operations and backend-only services are documented honestly and are not simulated by static pages.


## Kumo UI foundation

The React application integrates the official `@cloudflare/kumo` component library (v2.22.0) under its MIT license. NOVA does not rebrand or redistribute Cloudflare logos; it keeps the upstream component source and license notices intact while applying QUBERA/NOVA semantic theme tokens and product composition.

- Design lab: `/design-system`
- Public upstream design skill: https://kumo-ui.com/skill/
- NOVA-adapted agent prompt: `design/KUMO-DESIGN-AGENT-PROMPT.md`
- Install the upstream Kumo design skill in an agent workspace: `npx skills add cloudflare/kumo@kumo-design`
- Theme tokens: `src/index.css`
- Integration: `src/main.tsx`
- Upstream: https://github.com/cloudflare/kumo
- Docs: https://kumo-ui.com/
- License notice: `licenses/KUMO-NOTICE.md`

The dependency lockfile is refreshed and the production build is checked by the dedicated GitHub Actions workflow added with this integration.
