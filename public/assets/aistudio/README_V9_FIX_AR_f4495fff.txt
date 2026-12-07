Estate Metrics V9 — Permissions & Account Management Fix

1) worker-v5.js يجب نشره مكان Worker الحالي market-intelligence-admin-api مع الإبقاء على Secrets كما هي.
2) RUN_ONCE_PERMISSIONS_V9.sql اختياري لكنه موصى به مرة واحدة لمزامنة جدول permissions الحالي. Worker V5 يزامن مفاتيح الصلاحيات تلقائياً عند الحفظ أيضاً.
3) إدارة الحساب تعرض البريد الحالي وتسمح للمالك فقط بتغييره أو تعيين كلمة مرور جديدة.
4) البريد المكرر يُرفض قبل إنشاء المستخدم أو تغيير بريده.
5) كلمة المرور الحالية لا يتم عرضها أو قراءتها؛ حقل كلمة المرور الجديدة فقط.
6) حفظ الصلاحيات يتم عبر Admin API بعد مزامنة permission catalog لمنع خطأ foreign key القديم.
