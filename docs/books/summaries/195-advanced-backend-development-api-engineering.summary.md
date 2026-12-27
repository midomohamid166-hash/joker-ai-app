# ملخص الكتاب 195 — Advanced Backend Development & API Engineering

**المسار:** docs/books/195-advanced-backend-development-api-engineering.md  
**الملخص:** docs/books/summaries/195-advanced-backend-development-api-engineering.summary.md

## الفكرة الأساسية
Backend متين يفصل قواعد العمل عن إطار الويب، ويوثق عقود API، ويطبق المصادقة والصلاحيات والتحقق الخادمي والمعاملات والموثوقية.

## أهم النقاط
1. افصل API وapplication وdomain وinfrastructure.
2. اختر REST أو GraphQL أو RPC حسب شكل الاستخدام وحدود التعقيد.
3. وثق schema وauth وerrors وpagination وrate limits وversioning.
4. Authentication يثبت الهوية، وAuthorization يحدد الوصول إلى المورد والفعل.
5. تحقق من الملكية على الخادم واختبر IDOR.
6. استخدم schema validation وallowlists وارفض mass assignment.
7. العمليات متعددة الخطوات تحتاج transactions وconstraints.
8. idempotency يمنع تكرار الأثر بعد timeout أو reconnect.
9. cache يحتاج TTL وinvalidation وفصلًا حسب الهوية.
10. queues تحتاج jobs idempotent وretry وdead-letter.
11. API security تشمل TLS وCORS وCSRF وrate limits وparameterized SQL.
12. راقب p95/p99 وN+1 وpayload وconnection pools.
13. اختبر unit وintegration وcontract وE2E ببيانات اصطناعية.

## قواعد عملية
- لا تعتبر CORS مصادقة.
- لا تعتمد على فحص الواجهة للملكية أو السعر.
- لا تخزن secrets في logs أو المستودع.
- لا تجعل cache مصدر الحقيقة للأصول.
- لا تكرر عملية إنشاء الطلب عند إعادة المحاولة.

## سؤال اختبار من محتوى الكتاب
**السؤال:** كيف تمنع API من إنشاء طلبين إذا أعاد العميل إرسال نفس طلب الشراء بعد انتهاء المهلة؟

**الإجابة المرجعية:** يرسل العميل idempotency key فريدًا، ويحفظ الخادم المفتاح ونتيجة العملية داخل معاملة ذرية مع قيد فريد. الطلب المكرر يعيد نتيجة العملية السابقة دون إنشاء طلب جديد.

**المصدر:** الكتاب 195، القسم 7 (Database Transactions)، والقسم 13 (Testing).