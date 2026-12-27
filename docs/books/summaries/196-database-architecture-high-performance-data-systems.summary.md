# ملخص الكتاب 196 — Database Architecture & High-Performance Data Systems

**المسار:** docs/books/196-database-architecture-high-performance-data-systems.md  
**الملخص:** docs/books/summaries/196-database-architecture-high-performance-data-systems.summary.md

## الفكرة الأساسية
قاعدة البيانات الصحيحة تجمع بين نموذج بيانات يعكس قواعد العمل وقيود ومعاملات تحافظ على الصحة، واستعلامات محسنة بالقياس، وخطة نسخ واستعادة مختبرة.

## أهم النقاط
1. اختر relational/document/key-value/search وفق consistency وquery patterns والتكلفة.
2. صمم entities والعلاقات والقيود من قواعد العمل.
3. indexes تسرع القراءة وتزيد كلفة الكتابة؛ استخدم EXPLAIN/ANALYZE.
4. حسّن N+1 وSELECT * وpagination والاستعلامات وفق القياس.
5. ACID يحمي المعاملات؛ اجمع تحديث الرصيد والledger في transaction.
6. افهم isolation anomalies واستخدم locks أو version columns.
7. unique constraint هو ضمان دائم ضد تكرار idempotency keys.
8. partitioning يقسم البيانات داخل البنية، وsharding يوزعها على عقد متعددة ويزيد التعقيد.
9. replica قد تتأخر؛ راعِ read-your-writes.
10. cache يحتاج TTL وinvalidation ولا يكون مصدر الحقيقة للأصول.
11. backups يجب أن تدعم restore وPITR وفق RPO/RTO.
12. راقب slow queries وlocks وdeadlocks وreplication lag وdisk IOPS.

## قواعد عملية
- لا تعتمد على SELECT ثم INSERT وحدهما لمنع التكرار.
- لا تبدأ sharding قبل قياس الحاجة.
- لا تقرأ من replica متأخرة بعد كتابة حساسة دون ضمان.
- لا تجعل cache مصدر ملكية أو رصيد.
- اختبر restore بانتظام.

## سؤال اختبار من محتوى الكتاب
**السؤال:** لماذا لا يكفي تنفيذ SELECT للتحقق من عدم وجود idempotency key ثم INSERT لمنع الطلب المكرر؟

**الإجابة المرجعية:** لأن طلبين متزامنين قد ينفذان SELECT قبل أن ينفذ أي منهما INSERT، فيرى كلاهما أن المفتاح غير موجود. القيد الفريد داخل قاعدة البيانات مع transaction هو الضمان النهائي.

**المصدر:** الكتاب 196، القسم 7 (Constraints وIdempotency)، والقسم 6 (Isolation وConcurrency).