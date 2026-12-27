# ملخص الكتاب 206 — Microservices & Distributed Application Architecture

**المسار:** docs/books/206-microservices-distributed-application-architecture.md  
**الملخص:** docs/books/summaries/206-microservices-distributed-application-architecture.summary.md

## الفكرة الأساسية
Microservices تقسم النظام إلى خدمات مستقلة تملك بياناتها وتُنشر منفصلًا، لكنها تزيد تعقيد الاتصال والفشل والاتساق والتشغيل. لا تستخدمها إلا عندما تبرر الحدود والحمل والفرق ذلك.

## أهم النقاط
1. ابدأ modular monolith إذا لم توجد حاجة مثبتة للتوزيع.
2. service boundaries تتبع domain capabilities وملكية البيانات.
3. synchronous HTTP/gRPC يحتاج timeouts وdeadlines وretry budgets.
4. asynchronous messaging يحتاج eventId وschema versioning وidempotent consumers.
5. API Gateway للـrouting والسياسات العامة، لا لكل قواعد العمل.
6. service discovery يوجه إلى instances جاهزة ومتوافقة.
7. كل خدمة تملك بياناتها؛ لا كتابة مباشرة إلى قاعدة خدمة أخرى.
8. Saga تنسق خطوات محلية وتعويضات، وOutbox يحفظ الحدث مع التغيير.
9. service-to-service identity مستقلة وصلاحيات أقل.
10. distributed tracing وmetrics وlogs تكشف رحلة الطلب.
11. deployment يحتاج rolling/canary وتوافق schema/event.
12. strangler pattern ينقل capability تدريجيًا من monolith.
13. كل خدمة تضيف تكلفة تشغيل ومالكًا وSLO وon-call.

## قواعد عملية
- لا تحول كل endpoint إلى خدمة.
- لا تجعل سلسلة sync calls طويلة.
- لا تشارك secret واحدًا بين كل الخدمات.
- لا تنشر event قبل تثبيت التغيير دون outbox.
- لا تنفذ big-bang rewrite.

## سؤال اختبار من محتوى الكتاب
**السؤال:** كيف يمنع Outbox Pattern فقد حدث عند فشل broker بعد نجاح كتابة قاعدة البيانات؟

**الإجابة المرجعية:** تحفظ الخدمة سجل outbox داخل نفس transaction التي تحفظ التغيير، ثم ينشر worker الحدث لاحقًا. بذلك يبقى الحدث محفوظًا حتى لو تعطل broker، ويمكن إعادة المحاولة مع مستهلك idempotent.

**المصدر:** الكتاب 206، القسم 8 (Saga وOutbox)، والقسم 4 (Asynchronous Communication).