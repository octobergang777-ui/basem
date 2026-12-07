نظام الصلاحيات الفردية - Market Intelligence Pro

1) مهم: افتح Supabase > SQL Editor وشغّل ملف supabase-schema.sql المحدّث مرة واحدة.
2) بعد نجاح SQL، ارفع الملفات الأربعة التالية معاً إلى تطبيق Cloudflare الثابت:
   index.html
   app.js
   config.js
   legacy-dashboard.html
3) سجل الدخول بحساب Super Admin.
4) افتح المستخدمون والصلاحيات > صلاحيات.
5) كل Checkbox أصبح قراراً مستقلاً: المحدد = مسموح، غير المحدد = ممنوع.
6) يوجد تحديد الكل / إلغاء الكل.
7) الدور (Admin / Sales Manager / Sales / Custom) يستخدم كقالب مبدئي فقط للمستخدم الجديد؛ بعد الحفظ قاعدة البيانات تعتمد الـCheckboxes نفسها.
8) Super Admin لديه كل الصلاحيات دائماً، ولا يمكن تعطيل حسابك أو تغيير دورك من شاشة حسابك، لتقليل خطر قفل الإدارة بالخطأ.

أمان:
- لا تضع Supabase Secret/Service Role Key داخل config.js أو ملفات الواجهة.
- المفتاح السري يبقى فقط داخل Cloudflare Worker Secret.
- الصلاحيات تُفرض أيضاً في Supabase RLS وليست مجرد إخفاء أزرار.
