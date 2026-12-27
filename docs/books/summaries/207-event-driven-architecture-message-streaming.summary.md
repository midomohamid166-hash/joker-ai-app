# ملخص الكتاب 207 — Event-Driven Architecture & Message Streaming

**المسار:** docs/books/207-event-driven-architecture-message-streaming.md  
**الملخص:** docs/books/summaries/207-event-driven-architecture-message-streaming.summary.md

## الفكرة الأساسية
Event-driven systems تفصل المنتجين عن المستهلكين عبر أحداث ورسائل. الموثوقية تتطلب فهم delivery semantics والترتيب والتكرار وbackpressure، وليس مجرد إرسال رسالة إلى broker.

## أهم النقاط
1. Event حقيقة حدثت، وCommand طلب تنفيذ فعل، وMessage غلاف نقل.
2. Queue توزع العمل، Pub/Sub يبث إلى subscribers، وEvent Log يحتفظ بتسلسل قابل للقراءة/replay.
3. event schema يتضمن eventId وtype وversion وproducer وcorrelationId وpayload.
4. at-most-once قد يفقد، at-least-once قد يكرر، وexactly-once لا يضمن أثرًا واحدًا عبر كل الأنظمة تلقائيًا.
5. ordering غالبًا داخل partition؛ اختر key يحافظ على ترتيب الكيان.
6. Outbox يحفظ التغيير والحدث في transaction واحدة.
7. consumers يسجلون processed eventId مع الأثر في transaction.
8. retries تحتاج backoff وjitter؛ الأخطاء الدائمة تذهب إلى DLQ.
9. Event sourcing يعيد بناء الحالة لكنه يزيد تعقيد schema والاحتفاظ والتصحيح.
10. Stream processing يحتاج event time وwatermarks وcheckpointing.
11. backpressure يعالج bounded queues وscaling وrate limits.
12. broker ACLs وTLS وservice identities تحمي topics.

## قواعد عملية
- لا تفترض ترتيبًا عالميًا للأحداث.
- لا تعتمد على ذاكرة process لمنع التكرار.
- لا تعِد replay دون صلاحية وخطة تمنع تكرار الأثر.
- راقب age of oldest message وlag.
- لا تستخدم event sourcing لكل جدول بلا مبرر.

## سؤال اختبار من محتوى الكتاب
**السؤال:** كيف يمنع Outbox Pattern فقد الحدث إذا فشل broker بعد نجاح معاملة الطلب؟

**الإجابة المرجعية:** يُحفظ سجل outbox مع الطلب داخل transaction واحدة، ثم ينشره عامل مستقل لاحقًا. إذا فشل النشر تبقى الرسالة محفوظة لإعادة المحاولة، ويمنع consumer التكرار باستخدام eventId وidempotency.

**المصدر:** الكتاب 207، القسم 6 (Outbox Pattern)، والقسم 7 (Consumers وIdempotency).