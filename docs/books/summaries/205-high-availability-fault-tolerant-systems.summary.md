# ملخص الكتاب 205 — High-Availability & Fault-Tolerant Systems

**المسار:** docs/books/205-high-availability-fault-tolerant-systems.md  
**الملخص:** docs/books/summaries/205-high-availability-fault-tolerant-systems.summary.md

## الفكرة الأساسية
التوفر ومقاومة الأعطال يتطلبان معرفة failure domains، وتكرارًا مناسبًا، وفحوص صحة دقيقة، وسياسات retries وfailover وتعافٍ واختبارات DR.

## أهم النقاط
1. Availability تعني قابلية الاستخدام، Reliability استمرار الخدمة، Durability بقاء البيانات.
2. حدد failure domains من process إلى region ومزود خارجي.
3. redundancy تحسن التوفر لكنها قد تسبب split-brain وتناقضات.
4. readiness تقرر استقبال طلبات جديدة، وliveness تكشف العملية العالقة، وstartup تمنح وقت الإقلاع.
5. failover يحتاج trigger وtimeout وhealth signal وcooldown وخطة failback.
6. retries تحتاج timeout وexponential backoff وjitter وbudget.
7. circuit breaker يوقف الاستدعاء مؤقتًا، وbulkhead يعزل الموارد.
8. graceful degradation يؤخر الخدمات غير الأساسية دون تجاوز الأمان.
9. replication ليست بديلًا عن backup لأن الفساد قد ينتقل.
10. RTO زمن الاستعادة المستهدف، وRPO مقدار فقد البيانات المقبول.
11. DR يتطلب استعادة region والبيانات والأسرار والتحقق من consistency.
12. chaos محصور في بيئة آمنة مع blast radius وstop conditions.

## قواعد عملية
- لا تجعل health check يعيد تشغيل كل instances بسبب dependency غير حرجة.
- لا تعِد محاولة عملية غير idempotent دون حماية.
- لا تعتبر replica backup.
- لا تنفذ failback دون تحقق.
- اختبر restore وDR فعليًا.

## سؤال اختبار من محتوى الكتاب
**السؤال:** ما الفرق بين RTO وRPO؟

**الإجابة المرجعية:** RTO هو الزمن المستهدف لاستعادة الخدمة بعد العطل، وRPO هو مقدار البيانات المقبول فقده زمنيًا. يحدد كل منهما متطلبات النسخ والاستعادة وتكلفتها.

**المصدر:** الكتاب 205، القسم 10 (RTO وRPO)، والقسم 11 (Disaster Recovery).