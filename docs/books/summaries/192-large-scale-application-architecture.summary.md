# ملخص الكتاب 192 — Large-Scale Application Architecture

**المسار:** docs/books/192-large-scale-application-architecture.md  
**الملخص:** docs/books/summaries/192-large-scale-application-architecture.summary.md

## الفكرة الأساسية
البنية الكبيرة الجيدة تبدأ بمتطلبات وخصائص جودة وحدود مجالات واضحة. modular monolith غالبًا نقطة بداية عملية، والخدمات المستقلة تُفصل عندما توجد حاجة تشغيلية مثبتة.

## أهم النقاط
1. حوّل الأداء والتوفر والأمان والتكلفة إلى سيناريوهات قياس.
2. قسّم المجالات حسب قواعد العمل وحدود الملكية (bounded contexts).
3. modular monolith يوفر حدودًا داخلية دون كلفة شبكة ونشر متعددة.
4. افصل خدمة عند وجود حمل مستقل أو عزل أو فريق أو دورة إصدار مستقلة.
5. افصل Presentation وApplication وDomain وInfrastructure.
6. لكل كيان مصدر حقيقة واحد، ولا تعدل خدمة جداول خدمة أخرى مباشرة.
7. APIs تحتاج عقودًا وإصدارات وpagination وrate limits وidempotency.
8. caching يحتاج TTL وinvalidation ولا يكون مصدر الحقيقة للأصول.
9. resilience يحتاج timeouts وretry budgets وcircuit breakers وgraceful degradation.
10. security by design يشمل least privilege والتحقق والأسرار والتدقيق.
11. observability يشمل metrics وlogs وtraces دون تسجيل أسرار.
12. ADRs توثق السياق والقرار والبدائل والمخاطر.
13. الهجرة التدريجية أكثر أمانًا من big-bang rewrite.

## قواعد عملية
- لا تستخدم microservices لمجرد توقع حمل مستقبلي غير مثبت.
- لا تحسن الأداء دون profiling.
- لا تجعل فشل ميزة غير حرجة يوقف المسار الأساسي.
- لا تكسر العملاء عند تغيير schema أو API.
- وثّق مصدر الحقيقة لكل مجال.

## سؤال اختبار من محتوى الكتاب
**السؤال:** متى يكون Modular Monolith اختيارًا أفضل من Microservices؟

**الإجابة المرجعية:** عندما يكون الفريق صغيرًا أو الحدود التشغيلية لا تبرر خدمات مستقلة؛ فهو يسمح بفصل الوحدات وواجهاتها مع تقليل تعقيد الشبكة والنشر والمراقبة، مع إبقاء إمكانية الفصل مستقبلًا.

**المصدر:** الكتاب 192، القسمان 3 و4.