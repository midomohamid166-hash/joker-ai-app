# ملخص الكتاب 210 — Production Observability, SRE & Incident Management

**المسار:** docs/books/210-production-observability-sre-incident-management.md  
**الملخص:** docs/books/summaries/210-production-observability-sre-incident-management.summary.md

## الفكرة الأساسية
SRE يقيس تجربة المستخدم ويوازن بين سرعة التغيير والموثوقية. observability والتنبيهات وإدارة الحوادث تساعد على اكتشاف الفشل وتخفيفه والتعلم منه.

## أهم النقاط
1. SLI مقياس جودة، SLO هدف داخلي، SLA التزام خارجي.
2. error budget يحدد مقدار الفشل المقبول ويوازن سرعة الإصدارات والاستقرار.
3. Metrics للاتجاهات، logs للأحداث، traces لرحلة الطلب.
4. Golden signals هي latency وtraffic وerrors وsaturation، مع مؤشرات المنتج.
5. alert actionable وله owner وrunbook؛ لا تنبه لكل log error.
6. on-call يحتاج جدولًا وتصعيدًا وتسليم مناوبة ومكافحة alert fatigue.
7. incident lifecycle: detect، triage، mitigate، resolve، verify، learn.
8. incident commander ينسق الأدوار والتواصل في الحوادث الكبيرة.
9. تحديثات الحادث تذكر الأثر والحالة والإجراء التالي دون تخمين.
10. postmortem بلا لوم يوضح timeline والسبب والعوامل والإجراءات بمالك وموعد.
11. release management يحتاج commit/build traceability وcanary وrollback criteria.
12. capacity/cost تشمل queues وsaturation وconnections وegress.
13. reliability reviews تشمل game days وrestore وfailover.
14. security operations تحمي logs وتراقب تغييرات الصلاحيات وتسريب الأسرار.

## قواعد عملية
- لا تساوِ بين uptime الجهاز ونجاح تجربة المستخدم.
- لا تستخدم error budget لمعاقبة الفريق.
- لا تجعل التنبيهات بلا مالك أو runbook.
- لا تخمن سبب الحادث قبل الدليل.
- لا تكتفِ في postmortem بعبارات عامة.

## سؤال اختبار من محتوى الكتاب
**السؤال:** ما الفرق بين SLI وSLO وSLA؟

**الإجابة المرجعية:** SLI هو القياس الفعلي لجودة الخدمة، وSLO هو الهدف الداخلي المطلوب لهذا القياس خلال نافذة زمنية، وSLA هو التزام خارجي رسمي قد يترتب عليه تعويض أو شرط تعاقدي.

**المصدر:** الكتاب 210، القسم 2 (SLI وSLO وSLA)، والقسم 3 (Error Budgets).