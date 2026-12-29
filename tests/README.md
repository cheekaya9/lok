# شبكة أمان إعادة الهيكلة

قبل وبعد أي نقل للكود من `src/App.tsx`:

1. `npx tsc --noEmit` و `npm run build`
2. `npm run test:pure` — اختبارات الدوال الخالصة.
3. `npm run test:ui` — بصمات HTML لـ12 صفحة/نافذة ببيانات وهمية (يحتاج `npx vite --port 8769 --host 127.0.0.1` يعمل، و playwright).
   النقل الصحيح (بلا تغيير سلوك) يعطي `ALL SNAPSHOTS MATCH`.
   `node tests/ui-snapshots.mjs --update` لا يُستخدم إلا عند تغيير مقصود في الواجهة.
