# Book 209 — Large-Scale Data Processing & Caching Systems

**المجال:** معالجة البيانات واسعة النطاق وتصميم طبقات التخزين المؤقت وتحسين القراءة والتحليلات.  
**الهدف:** اختيار batch أو stream processing، وبناء cache layers تمنح أداءً عاليًا دون فساد البيانات أو تسريبها.

## مخرجات التعلم
- التمييز بين OLTP وOLAP.
- تصميم batch وstream processing.
- بناء ETL/ELT pipelines.
- فهم partitioning وdata locality.
- اختيار cache patterns وTTL وinvalidation.
- معالجة hot keys وcache stampede.
- قياس freshness والتكلفة والخصوصية.

## 1. OLTP مقابل OLAP
OLTP يخدم معاملات صغيرة متكررة تحتاج اتساقًا وزمن استجابة منخفضًا. OLAP يحلل مجموعات بيانات كبيرة ويشغل aggregations وتقارير. لا تجعل تقارير ثقيلة تنافس عمليات شراء أو تحديث حساب في نفس قاعدة المعاملات دون فصل أو موارد مناسبة.

## 2. Batch Processing
Batch يعالج مجموعة بيانات على دفعات وفق جدول أو trigger. يناسب التقارير اليومية وإعادة بناء projections ومعالجة ملفات كبيرة. صمم job checkpointable وidempotent، وحدد حجم الدفعة ومعدل التوازي وإعادة المحاولة.

## 3. Stream Processing
Stream يعالج الأحداث المستمرة بزمن أقرب للحقيقي. حدد event time وprocessing time وwindowing وlate events وwatermarks. احتفظ بcheckpoint وتعامل مع duplicate events. لا تفترض أن كل الأحداث تصل في الترتيب.

## 4. ETL وELT
ETL يحول البيانات قبل تحميلها إلى الوجهة، وELT يحملها أولًا ثم يحولها داخل منصة البيانات. اختر وفق حجم البيانات وأدوات الفريق والحوكمة. وثق lineage ومصدر الحقول والتحويلات.

## 5. Data Lake وWarehouse
Data lake يخزن بيانات خام أو شبه خام بصيغ متنوعة، وwarehouse يوفر بيانات منظمة للتحليل. استخدم catalog وschema evolution وaccess controls. لا تجعل lake مستودعًا عشوائيًا بلا ملكية أو retention.

## 6. Partitioning وData Locality
قسّم البيانات حسب تاريخ أو tenant أو نطاق مناسب للاستعلامات. Partition pruning يقلل القراءة، لكن key سيئ يخلق skew أو hot partitions. راقب حجم partition وتوازنها، ووثق إعادة التوزيع.

## 7. Cache Fundamentals
Cache يخزن نتيجة أو object لفترة لتقليل latency والحمل. أنواع cache تشمل browser cache وCDN وapplication cache وdistributed cache. حدد أي طبقة تملك البيانات، ومتى تصبح stale.

## 8. Cache Patterns
- Cache-aside: التطبيق يقرأ cache ثم المصدر عند miss.
- Read-through: cache layer تجلب البيانات من المصدر.
- Write-through: الكتابة تحدث إلى cache والمصدر وفق تصميمها.
- Write-behind: تؤجل الكتابة للمصدر، وتتطلب حماية قوية من فقد البيانات.

اختر النمط وفق consistency وwrite volume، ولا تستخدم write-behind للأصول المالية دون ضمانات مناسبة.

## 9. TTL وInvalidation
TTL يحدد عمر العنصر، لكنه لا يحل كل حالات stale data. invalidation عند التغيير قد يكون event-based أو versioned key أو explicit delete. اجعل invalidation موثوقة، وراقب cache hit وstale reads.

## 10. Cache Stampede وHot Keys
عند انتهاء cache key شائع، قد يطلب آلاف المستخدمين المصدر في الوقت نفسه. استخدم request coalescing أو locking محدودًا أو early refresh أو stale-while-revalidate. hot key قد يحتاج sharding أو replication أو توزيعًا.

لا تستخدم lock بلا lease أو fencing؛ قد يكتب عامل قديم بعد انتهاء القفل.

## 11. Cache Consistency وPrivacy
افصل cache keys حسب tenant/user عندما تكون البيانات خاصة. لا تخزن response شخصيًا في cache عام. استخدم versioning أو authorization check قبل إرجاع المحتوى. لا تجعل cache مصدر حقيقة للملكية أو الرصيد.

## 12. Large-Scale Analytics
استخدم aggregations وmaterialized views أو warehouse حسب الاستعلام. حدّد freshness SLA ومصدر البيانات وتاريخ آخر تحديث. لا تعرض نتائج متأخرة كأنها live.

## 13. Data Quality وGovernance
تحقق من schema والnulls والduplicates والoutliers. وثق lineage وowners وretention وdeletion. قلل PII واستخدم access controls. اختبر pipeline مع schema changes وفشل المصدر.

## 14. Monitoring وCost
راقب throughput وprocessing lag وjob duration وcache hit ratio وmisses وevictions وstale reads وstorage growth وegress. راقب تكلفة compute والـqueries والـegress والتخزين.

## تطبيق عملي: Cache-aside مع invalidation
أنشئ endpoint لقراءة ملف مستخدم. عند cache miss اقرأ قاعدة الاختبار وخزن النتيجة بمفتاح يحتوي userId وversion. عند تحديث الملف زد version أو احذف المفتاح. تحقق أن مستخدمًا آخر لا يحصل على البيانات، وأن التحديث يظهر ضمن حد freshness محدد.

## معايير القبول
- OLTP منفصل عن التحليلات الثقيلة عند الحاجة.
- batch/stream jobs قابلة للاستئناف وidempotent.
- lineage وschema موثقان.
- partitions متوازنة وقابلة للإدارة.
- cache pattern وTTL وinvalidation محددة.
- لا يحدث cache leakage بين المستخدمين.
- hot keys وstampede لها معالجة.
- freshness والتكلفة مراقبتان.

## أسئلة تحقق ذاتي
1. ما الفرق بين OLTP وOLAP؟
2. متى تستخدم batch ومتى stream؟
3. ما مخاطر write-behind؟
4. كيف تمنع cache stampede؟
5. كيف تمنع cache key من تسريب بيانات مستخدم؟

**تنبيه نطاق:** هذا الكتاب لا يثبت أن Joker AI يحتاج data lake أو نظامًا موزعًا للبيانات؛ الاختيار يعتمد على حمل واحتياج مقاس.
