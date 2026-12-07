Estate Metrics V10 - Permissions & Account Fix

1) نفّذ RUN_ONCE_PERMISSIONS_V9.sql مرة واحدة فقط (إذا لم يكن تم تنفيذه بالفعل).
2) انشر worker-v6.js داخل Cloudflare Worker: market-intelligence-admin-api.
3) تأكد أن Preview يعرض version: owner-permissions-account-v6.
4) ارفع ملفات الواجهة بعد نجاح اختبار الصلاحيات.

الإصلاحات:
- دعم save_permissions في Admin API.
- مزامنة permission catalog قبل حفظ صلاحيات المستخدم.
- تعديل البريد الإلكتروني مع منع التكرار.
- تغيير كلمة المرور دون عرض القديمة.
- حماية عمليات الحسابات والصلاحيات بحساب Owner فقط.
