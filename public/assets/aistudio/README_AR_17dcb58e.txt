MARKET INTELLIGENCE PRO — INSTALLATION
========================================
النسخة دي Web System حقيقي جاهز للتوصيل بقاعدة بيانات Supabase.

الملفات:
index.html                الواجهة الرئيسية + Login + Admin.
app.js                    منطق الحسابات والصلاحيات وربط البيانات.
config.js                 مكان Project URL و Publishable Key.
supabase-schema.sql       قاعدة البيانات + RLS + Roles + Permissions.
legacy-dashboard.html     البرنامج الأصلي كامل داخل Workspace.

التشغيل:
1) أنشئ Project في Supabase.
2) شغّل supabase-schema.sql في SQL Editor.
3) أنشئ أول User من Authentication.
4) نفّذ أمر INSERT الموجود آخر ملف SQL بعد وضع UUID للمستخدم، ليصبح Super Admin.
5) ضع Project URL و Publishable Key في config.js.
6) ارفع المجلد على أي HTTPS hosting.
7) سجل الدخول.

مهم:
- لا تضع Secret Key أو Service Role Key في config.js.
- إنشاء Auth users الجدد يحتاج Admin API على Server/Edge Function. لم يتم وضع Secret Key في الواجهة حفاظًا على الأمان.
- بيانات المشاريع والمنافسين أصبحت جاهزة للتخزين المركزي.
- RLS يفرض الصلاحيات على مستوى قاعدة البيانات.
