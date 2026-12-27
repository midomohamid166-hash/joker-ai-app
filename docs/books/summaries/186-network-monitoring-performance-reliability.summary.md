# ملخص الكتاب 186 — Network Monitoring, Performance & Reliability

**المسار:** docs/books/186-network-monitoring-performance-reliability.md  
**الملخص:** docs/books/summaries/186-network-monitoring-performance-reliability.summary.md

## الفكرة الأساسية
تحويل lag والانقطاع إلى تشخيص يتطلب قياس الشبكة والخادم والعميل كلًا على حدة، وربط metrics وlogs وtraces بأثر واضح على اللاعب.

## أهم النقاط
1. قس مراحل الإدخال والنقل والمعالجة والرسم بدل رقم واحد مبهم.
2. استخدم p50/p95/p99 ومعدل الأخطاء والانقطاع؛ المتوسط يخفي ذيل التوزيع.
3. عرّف SLI وSLO يعكسان تجربة اللاعب مثل زمن الدخول ونسبة بدء المباراة.
4. راقب RTT وjitter وpacket loss وreordering وthroughput وreconnect.
5. راقب tick duration وoverrun وqueue depth وserialization وCPU وRAM.
6. Metrics للاتجاهات والتنبيه، Logs للتحقيق، Traces لرحلة الطلب بين الخدمات.
7. Telemetry العميل غير موثوق بالكامل ولا يستخدم وحده للعقوبة.
8. Dashboards حسب المنطقة والإصدار والنمط، وتنبيهات مرتبطة بأثر اللاعب وrunbook.
9. اختبارات القدرة تشمل baseline وramp-up وburst وsoak وfailure injection.
10. Reliability تحتاج timeouts وretry budgets وcircuit breakers وbulkheads.
11. Incident response يبدأ بتحديد الأثر ثم التخفيف والتحقق وpostmortem.
12. راقب التكلفة والـcardinality والخصوصية ومدة الاحتفاظ.

## قواعد عملية
- افصل RTT عن server tick وframe time.
- لا تعِد المحاولة بلا حدود.
- لا تسجل tokens أو بيانات شخصية غير لازمة.
- لا تجعل leaderboard غير الأساسي يعطل اللعب.
- لا تحسن throughput على حساب صحة المحاكاة.

## سؤال اختبار من محتوى الكتاب
**السؤال:** إذا ارتفع RTT وpacket loss بينما ظل server tick duration طبيعيًا، أين تبدأ التشخيص ولماذا؟

**الإجابة المرجعية:** ابدأ بفحص المسار الشبكي والـgateway والمنطقة وjitter وفقد الحزم؛ لأن زمن معالجة الخادم لم يرتفع، فلا تدعم القياسات فرضية بطء المحاكاة. قارن القياس من العميل والخادم قبل تثبيت السبب.

**المصدر:** الكتاب 186، الأقسام 3 و4 و8.