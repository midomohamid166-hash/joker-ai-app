# Book 196 — Database Architecture & High-Performance Data Systems

**المجال:** تصميم قواعد البيانات وتحسين الأداء والاتساق والتوسع.  
**الهدف:** اختيار نموذج تخزين مناسب، وضمان صحة البيانات تحت التزامن، وتحسين الاستعلامات بناءً على القياس.

## مخرجات التعلم
- اختيار relational أو document أو key-value أو search store.
- تصميم schema وnormalization وconstraints.
- استخدام indexes وquery plans.
- فهم transactions وisolation levels.
- التعامل مع locking وconcurrency.
- تصميم partitioning وreplication وcaching.
- تنفيذ backups وrestore وsecurity.

## 1. اختيار نوع قاعدة البيانات
Relational databases مناسبة للعلاقات والمعاملات والقيود. Document stores تناسب وثائق مرنة ذات حدود وصول واضحة. Key-value stores مناسبة للوصول السريع بمفتاح. Search engines مناسبة للفهرسة النصية والتحليل، وليست بديلًا تلقائيًا عن قاعدة المعاملات.

اختر وفق consistency وquery patterns وحجم البيانات والمهارات والتكلفة. لا تستخدم أكثر من نوع دون حاجة تبرر كلفة التشغيل والمزامنة.

## 2. Data Modeling
ابدأ من access patterns وقواعد العمل. حدد entities وrelationships وcardinality والقيود. استخدم normalization لتقليل التكرار والتناقض، واستخدم denormalization عندما يوجد سبب أداء مقاس.

أضف unique constraints وforeign keys وcheck constraints بدل الاعتماد على الواجهة. حدد nullability وdefault values بدقة.

## 3. Indexes
الفهرس يسرع القراءة لكنه يزيد مساحة التخزين وكلفة الكتابة. أنشئ indexes بناءً على WHERE وJOIN وORDER BY وselectivity. استخدم composite indexes مع ترتيب أعمدة يناسب الاستعلامات. تجنب الفهارس المكررة أو غير المستخدمة.

افحص EXPLAIN/ANALYZE، وقارن rows scanned مع rows returned، ولا تضع index لكل عمود.

## 4. Query Optimization
تجنب SELECT * في المسارات الثقيلة، وقلل N+1، واستخدم pagination مستقرة. راقب joins وsorts وtemporary tables. افهم تأثير parameter skew وstatistics. لا تغير الاستعلام دون قياس قبل وبعد.

## 5. Transactions وACID
Atomicity وConsistency وIsolation وDurability تصف خصائص المعاملة. اجمع تحديثات الرصيد والسجل في transaction واحدة. استخدم constraints لمنع حالات غير قانونية حتى مع تزامن الطلبات.

لا تنفذ معاملة طويلة أثناء انتظار خدمة خارجية. افصل الخطوات الخارجية باستخدام outbox أو saga.

## 6. Isolation وConcurrency
Read Committed وRepeatable Read وSerializable تختلف في anomalies التي تسمح بها. افهم dirty reads وnon-repeatable reads وphantom reads وwrite skew. استخدم optimistic concurrency version columns أو row locks وفق نمط التحديث.

عند ظهور deadlock، اجعل المعاملات قصيرة وبترتيب ثابت، واسمح بإعادة المحاولة المحدودة للمعاملات القابلة للتكرار.

## 7. Constraints وIdempotency
قيد unique على externalId أو idempotencyKey قد يكون الضمان النهائي لمنع التكرار. لا تعتمد على SELECT ثم INSERT دون قيد أو معاملة؛ قد يسبق طلب آخر الكتابة بين الخطوتين.

استخدم foreign keys لحماية العلاقات، وcheck constraints للقيم، وtransaction للعمليات متعددة الجداول.

## 8. Partitioning وSharding
Partitioning يقسم جدولًا داخل قاعدة أو cluster وفق مفتاح مثل التاريخ أو tenant. Sharding يوزع البيانات على قواعد أو عقد متعددة. يزيد ذلك التعقيد في joins والمعاملات والتوزيع وإعادة التوازن.

اختر shard key يتجنب hot partitions، ووثق كيفية نقل tenant أو إعادة توزيع البيانات. لا تبدأ sharding قبل قياس أن قاعدة واحدة لا تكفي.

## 9. Replication وRead Scaling
Replication توفر نسخًا للقراءة أو التعافي. قد تكون replica متأخرة؛ لذلك لا تقرأ منها مباشرة بعد كتابة يتوقع المستخدم رؤيتها فورًا دون ضمان read-your-writes.

راقب replication lag وfailover behavior، واختبر ما يحدث عند فقد leader أو تعذر quorum.

## 10. Caching
حدد cache-aside أو write-through أو write-behind وفق متطلبات الاتساق. استخدم TTL وversioning وinvalidation. احذر cache stampede وcache poisoning وتسريب بيانات المستخدم بين مفاتيح مشتركة.

لا تجعل cache مصدر الحقيقة للرصيد أو ملكية العنصر. صمم fallback عند توقف cache.

## 11. Backups وRecovery
حدد full/incremental backups وWAL/point-in-time recovery وفق المنتج. شفّر النسخ واحفظها منفصلة عن المنطقة الأساسية. اختبر restore دوريًا، وقس RPO/RTO.

تأكد من أن migrations وextensions وsecrets/configuration اللازمة متاحة في خطة الاستعادة.

## 12. Security وGovernance
استخدم least privilege، وحسابات خدمة منفصلة، وتشفير النقل والتخزين، وrotation للأسرار. استخدم parameterized queries، وحدد retention وحذف البيانات. راقب محاولات الوصول غير المصرح بها دون تسجيل بيانات حساسة.

## 13. Observability وCapacity
راقب query latency وslow queries وconnections وlocks وdeadlocks وcache hit ratio وreplication lag وdisk IOPS. خطط للسعة بناءً على نمو البيانات والنسخ الاحتياطي والـindexes والـWAL.

## 14. الاختبار
اختبر migrations من إصدار سابق، والقيود، والتزامن، والdeadlocks، والrestore، والـreplica lag، وquery plans. استخدم بيانات ممثلة للحجم الحقيقي، لكن اصطناعية وخالية من بيانات المستخدم.

## تطبيق عملي: منع خصم رصيد مزدوج
أنشئ جدول ledger وجدول idempotency. نفذ خصمًا داخل transaction مع قيد فريد على المفتاح، وتحقق من كفاية الرصيد بقفل أو تحديث شرطي. أرسل نفس الطلب مرتين بالتزامن. يجب أن يظهر خصم واحد فقط وسجل واحد.

## معايير القبول
- schema تعكس قواعد العمل بقيود خادمية.
- الاستعلامات الثقيلة لها query plan وقياس.
- المعاملات قصيرة ومحددة.
- التزامن لا يكسر invariants.
- idempotency يعتمد على قيد دائم.
- replica lag وcache invalidation معروفان.
- restore جرى اختباره.
- صلاحيات قاعدة البيانات أقل ما يمكن.

## أسئلة تحقق ذاتي
1. لماذا لا نضيف index لكل عمود؟
2. ما الفرق بين partitioning وsharding؟
3. كيف يمنع unique constraint سباق SELECT ثم INSERT؟
4. ما تأثير replica lag على تجربة المستخدم؟
5. لماذا لا تكفي backup دون restore test؟

**تنبيه نطاق:** هذا مرجع قواعد بيانات ولا يثبت أن جميع قواعد Joker AI أو migrations الفعلية قد اختبرت تحت حمل إنتاجي.
