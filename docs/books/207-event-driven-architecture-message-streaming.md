# Book 207 — Event-Driven Architecture & Message Streaming

**المجال:** تصميم الأنظمة المعتمدة على الأحداث والطوابير وتدفقات الرسائل.  
**الهدف:** بناء تدفق أحداث موثوق يفصل الخدمات، ويتحمل التكرار والتأخير والفشل وإعادة المعالجة.

## مخرجات التعلم
- التمييز بين event وcommand وmessage.
- اختيار queue أو pub/sub أو event log.
- تصميم event schemas وإصداراتها.
- فهم delivery semantics وordering وpartitioning.
- تطبيق Outbox وidempotent consumers.
- إدارة retries وdead-letter queues.
- مراقبة lag والـthroughput والتكلفة.

## 1. Event-Driven Fundamentals
Event يصف حقيقة حدثت مثل OrderPlaced أو MatchCompleted. Command يطلب تنفيذ فعل مثل CreateOrder. Message هو غلاف نقل قد يحمل event أو command. لا تصمم event على هيئة طلب موجه إلى مستهلك واحد إذا كان المطلوب نشر حقيقة يمكن لعدة خدمات الاستفادة منها.

اجعل أسماء الأحداث بصيغة الماضي، واحفظ ما حدث لا ما تتمنى حدوثه.

## 2. Queue وPub/Sub وEvent Log
Queue توزع الرسائل على consumers بحيث يعالج كل عنصر غالبًا مستهلك واحد ضمن مجموعة. Pub/Sub يبث الحدث إلى عدة subscribers. Event log يحتفظ بتسلسل قابل للقراءة أو replay حسب المنتج.

اختر وفق الحاجة: task distribution، broadcast، أو history/replay. لا تفترض أن كل broker يوفر نفس semantics.

## 3. Event Schema
كل event يحتاج eventId وeventType وschemaVersion وoccurredAt وproducer وcorrelationId وpayload. لا تضع secrets أو بيانات شخصية غير ضرورية. وثق معنى الحقول والوحدات والاختيارية.

استخدم schema registry أو contract tests عند وجود عدة منتجين ومستهلكين.

## 4. Delivery Semantics
At-most-once قد يفقد الرسالة لكنه لا يعيدها. At-least-once يعيد التسليم عند الفشل وقد ينتج تكرارًا. Exactly-once عادة ضمان ضمن نطاق broker أو transaction محددة، ولا يعني تلقائيًا أثرًا واحدًا عبر كل الخدمات وقواعد البيانات.

صمم consumers على أساس احتمال التكرار، واحفظ processed event IDs مع الأثر داخل transaction واحدة.

## 5. Ordering وPartitioning
الترتيب قد يكون مضمونًا داخل partition أو key وليس عالميًا. اختر partition key يحافظ على ترتيب الأحداث التي تحتاج ذلك، مثل accountId أو orderId، مع تجنب hot partitions.

إذا وصل حدث version 5 قبل version 4، لا تطبق القديم فوق الجديد. استخدم sequence/version checks أو buffer محدودًا حسب المنتج.

## 6. Outbox Pattern
تكتب الخدمة تغيير قاعدة البيانات وسجل outbox في transaction واحدة. عامل مستقل يقرأ outbox وينشر event. بعد النشر يحدث status. إذا تعطل العامل بعد النشر وقبل التحديث، قد يعيد النشر؛ لذلك consumer idempotent.

راقب backlog والرسائل القديمة، وضع retention للصفوف المنشورة.

## 7. Consumers وIdempotency
كل consumer يتحقق من eventId وschemaVersion وdomain invariants. احفظ processed marker مع التغيير في transaction. إذا كانت المعالجة خارجية، استخدم idempotency key لدى المزود أو سجل حالة workflow.

لا تعتمد على ذاكرة process لمنع التكرار؛ إعادة التشغيل تمحوها.

## 8. Retries وDead-Letter
أعد المحاولة للأخطاء المؤقتة مع exponential backoff وjitter. لا تعِد أخطاء schema الدائمة بلا نهاية. بعد عدد محدد انقل الرسالة إلى dead-letter queue مع سبب الفشل ووقت المحاولات.

وفر replay tool بصلاحيات محدودة، ويجب أن يتحقق من schema ويمنع تكرار الأثر.

## 9. Event Sourcing
Event sourcing يحفظ أحداث المجال كمصدر للحالة ويعيد بناء projections. يوفر history وإمكانية replay، لكنه يزيد كلفة schema evolution والاحتفاظ والتصحيح والقراءة. لا تستخدمه لكل جدول. قد يكون audit log منفصلًا كافيًا.

## 10. Stream Processing
Stream processor يقرأ أحداثًا مستمرة ويحسب aggregates أو windows أو enrichments. حدد event time مقابل processing time، وسياسة late events، وwatermarks، وcheckpointing. لا تفترض أن الأحداث تصل بالترتيب أو في الوقت المتوقع.

## 11. Backpressure وFlow Control
عندما ينتج producer أسرع مما يستهلك consumer، يتراكم backlog. استخدم bounded queues وconsumer scaling وrate limits وload shedding. راقب lag وage of oldest message، لا عدد الرسائل وحده.

لا تستهلك كل موارد قاعدة البيانات لمعالجة backlog بعد عودة الخدمة؛ أعد المعالجة تدريجيًا.

## 12. Security وGovernance
استخدم TLS وbroker ACLs وservice identities. لا تسمح لأي خدمة بالنشر على كل topics. حدد data classification وretention وschema ownership. راقب الرسائل المرفوضة ومحاولات الوصول غير المصرح.

## 13. Testing وOperations
اختبر duplicate delivery وout-of-order وconsumer crash وbroker outage وschema incompatibility وreplay. وثق lag thresholds وrunbooks وownership. استخدم test topics منفصلة.

## تطبيق عملي: نشر حدث طلب
عند إنشاء Order، اكتب order row وoutbox event في transaction واحدة. consumer للمخزون وآخر للإشعار يقرآن الحدث. أوقف consumer بعد تطبيق الأثر وقبل ACK، ثم أعد تشغيله. يجب ألا يتكرر خصم المخزون أو إرسال إشعار مكرر بلا سياسة dedupe.

## معايير القبول
- event schemas موثقة ومحددة الإصدار.
- delivery semantics معروفة لكل topic.
- ordering key مناسب.
- outbox يحمي بين commit وpublish.
- consumers idempotent.
- retries محدودة وdead-letter مراقبة.
- backpressure لا يسبب انهيارًا.
- ACLs تحدد المنتجين والمستهلكين.

## أسئلة تحقق ذاتي
1. ما الفرق بين event وcommand؟
2. لماذا لا يضمن at-least-once أثرًا واحدًا؟
3. كيف يمنع Outbox فقد الحدث؟
4. لماذا لا يوجد ترتيب عالمي دائمًا؟
5. ما الفرق بين event sourcing وaudit log؟

**تنبيه نطاق:** هذا الكتاب لا يثبت أن Joker AI يستخدم broker أو event sourcing حاليًا.
