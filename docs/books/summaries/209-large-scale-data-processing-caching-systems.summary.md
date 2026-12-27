# ملخص الكتاب 209 — Large-Scale Data Processing & Caching Systems

**المسار:** docs/books/209-large-scale-data-processing-caching-systems.md  
**الملخص:** docs/books/summaries/209-large-scale-data-processing-caching-systems.summary.md

## الفكرة الأساسية
معالجة البيانات الكبيرة تفصل معاملات OLTP عن التحليلات OLAP عند الحاجة، وتستخدم batch أو stream حسب زمن الوصول. Cache يسرع القراءة لكنه يحتاج TTL وinvalidation وعزلًا للبيانات.

## أهم النقاط
1. OLTP للمعاملات الصغيرة، وOLAP للتحليلات والتجميعات الكبيرة.
2. batch يعالج دفعات، وstream يعالج أحداثًا مستمرة مع event time وwindows وwatermarks.
3. ETL يحول قبل التحميل، وELT يحول بعد التحميل.
4. data lake للبيانات الخام المتنوعة، وwarehouse للبيانات المنظمة.
5. partitioning يحتاج key يناسب الاستعلامات ويمنع skew.
6. cache layers تشمل browser وCDN وapplication وdistributed cache.
7. cache-aside وread-through وwrite-through وwrite-behind لها ضمانات مختلفة.
8. TTL لا يكفي وحده؛ invalidation وversioning ضروريان.
9. cache stampede يعالج بـrequest coalescing أو early refresh أو stale-while-revalidate.
10. hot keys قد تحتاج sharding أو replication.
11. cache keys يجب أن تفصل بيانات المستخدمين والمؤسسات.
12. analytics تحتاج freshness SLA ومصدرًا واضحًا.
13. راقب lag وhit ratio وmisses وevictions وstale reads والتكلفة.

## قواعد عملية
- لا تستخدم write-behind للأصول الحساسة دون ضمانات قوية.
- لا تجعل cache مصدر الحقيقة للرصيد والملكية.
- لا تعرض بيانات stale كأنها live.
- لا تستخدم cache key مشتركًا للبيانات الخاصة.
- لا تنشئ data lake بلا owner وretention.

## سؤال اختبار من محتوى الكتاب
**السؤال:** كيف تمنع Cache Stampede عند انتهاء مفتاح يستخدمه عدد كبير من المستخدمين؟

**الإجابة المرجعية:** يمكن تجميع الطلبات المتزامنة (request coalescing)، أو استخدام قفل محدود بمهلة، أو تحديث مبكر، أو stale-while-revalidate حتى لا يضرب كل العملاء المصدر في اللحظة نفسها.

**المصدر:** الكتاب 209، القسم 10 (Cache Stampede وHot Keys).