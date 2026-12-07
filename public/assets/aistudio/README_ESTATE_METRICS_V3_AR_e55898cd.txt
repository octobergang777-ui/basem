Estate Metrics V3
=================

الجديد:
1) Residential Module: مشاريع ووحدات سكنية وحقول غرف/حمامات/أرض/جاردن/تشطيب/استلام/Club Fees.
2) Excel Inventory Import: رفع XLSX/XLS/CSV مع Preview وتحديث تلقائي عند تطابق اسم المشروع + كود الوحدة.
3) نموذج جاهز للوحدات من زر "تحميل نموذج Excel/CSV".
4) Client CRM: شاشة مستقلة للعملاء، Pipeline، ميزانية، مقدم، قسط، احتياج، متابعة، سيلز مسؤول وملاحظات.
5) صلاحيات مستقلة للمخزون والعملاء.

التركيب:
- شغّل RUN_ONCE_ESTATE_METRICS_V3.sql مرة واحدة في Supabase SQL Editor.
- بعدها ارفع كل ملفات هذا المجلد إلى Cloudflare Worker static deployment.
- اعمل Ctrl+Shift+R بعد فتح البرنامج.

ملاحظة Excel:
- XLSX/XLS يستخدم مكتبة SheetJS من CDN، لذلك يحتاج اتصال إنترنت عند تحميل الصفحة.
- CSV يعمل مباشرة، ويمكن فتح/حفظ النموذج من Excel.
