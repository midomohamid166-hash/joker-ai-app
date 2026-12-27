# Book 206 — Microservices & Distributed Application Architecture

**المجال:** تصميم الأنظمة متعددة الخدمات وتوزيع المسؤوليات والبيانات والاتصالات.  
**الهدف:** بناء خدمات مستقلة عند وجود مبرر، مع إدارة الاتساق والفشل والتشغيل والتعقيد الناتج عن التوزيع.

## مخرجات التعلم
- تحديد bounded contexts وحدود الخدمات.
- اختيار sync أو async communication.
- تصميم API Gateway وservice discovery.
- تطبيق data ownership وevent contracts.
- تنسيق العمليات عبر Saga وOutbox.
- تأمين الاتصالات والهوية بين الخدمات.
- مراقبة ونشر واختبار النظام الموزع.

## 1. متى تحتاج Microservices؟
Microservices مناسبة عندما تحتاج فرقًا مستقلة أو توسعًا منفصلًا أو عزلًا أمنيًا أو دورة إصدار مستقلة. لكنها تضيف network failures وdistributed tracing وversioning وdeployment complexity وdata consistency challenges.

إذا كان الفريق صغيرًا والحدود غير واضحة، ابدأ modular monolith. لا تحول كل جدول أو endpoint إلى خدمة.

## 2. Service Boundaries
قسّم الخدمات حسب domain capabilities وقواعد العمل وملكية البيانات. الخدمة تملك بياناتها وتوفر واجهات للتعامل معها. لا تسمح لخدمة أخرى بالكتابة مباشرة إلى قاعدة بياناتها.

استخدم bounded contexts وubiquitous language. حدود الخدمة السيئة تسبب chatty communication وتغييرات تتطلب نشر عدة خدمات معًا.

## 3. Synchronous Communication
HTTP/gRPC مناسب للطلبات التي تحتاج نتيجة فورية. ضع timeouts وdeadlines، وحدد retry policy. تجنب سلاسل استدعاء طويلة؛ إذا استدعت A خدمة B ثم C ثم D، فإن فشل واحدة قد يرفع latency ويقلل availability.

استخدم bulkheads وcircuit breakers وحدودًا للاتصالات.

## 4. Asynchronous Communication
Message broker يسمح بفصل producer عن consumer. استخدم event schema versioning وeventId وcorrelationId. صمم التسليم على أساس at-least-once غالبًا، واجعل consumers idempotent.

لا ترسل event قبل تثبيت التغيير المرتبط به دون outbox، وإلا قد تفقد الحدث أو ترسل حدثًا لتغيير لم يثبت.

## 5. API Gateway
Gateway يوفر نقطة دخول للـrouting وTLS وrate limits وبعض المصادقة. لا تضع كل قواعد العمل فيه. يجب أن تظل authorization والتحقق من الملكية في الخدمة التي تملك المورد.

تجنب gateway واحدًا يصبح single point of failure؛ خطط للتكرار والمراقبة.

## 6. Service Discovery
الخدمات تحتاج معرفة مواقع بعضها بشكل ديناميكي. استخدم DNS أو registry أو platform service discovery. لا تثبت عناوين IP متغيرة في الإعدادات. تحقق من health والنسخة والتوافق، ولا توجه traffic إلى instance غير جاهز.

## 7. Data Ownership
كل خدمة تملك schema وعملياتها. مشاركة البيانات تتم عبر API أو events أو read models. عند الحاجة إلى transaction بين خدمتين، لا تستخدم distributed transaction بلا ضرورة؛ صمم Saga أو عملية تجارية قابلة للتعويض.

## 8. Saga وOutbox
Saga تنسق خطوات محلية وتحدد تعويضًا عند الفشل. Outbox يضمن حفظ الحدث مع التغيير داخل transaction واحدة، ثم ينشره worker. المستهلك يسجل eventId ويعالج الحدث idempotently.

وثق الحالات العالقة والمهل وإعادة المحاولة والتعويض، ولا تفترض أن كل تعويض يعيد العالم كما كان.

## 9. Identity وService-to-Service Security
استخدم هوية خدمة مستقلة وصلاحيات أقل لكل اتصال. يمكن استخدام mTLS أو workload identity حسب المنصة. لا تشارك secret واحدًا بين كل الخدمات. دوّر المفاتيح، وراجع audience وscope، وسجل التدقيق.

لا تثق في headers مثل X-User-Id إذا كان يمكن للعميل إرسالها مباشرة؛ يجب أن تأتي من gateway موثوق أو token verified.

## 10. Observability
استخدم distributed tracing عبر traceId وspanId، وstructured logs، وmetrics لكل خدمة. راقب latency وerror rate وsaturation وqueue lag. لا تسجل tokens أو بيانات شخصية. اربط traces بإصدار الخدمة وcorrelationId.

## 11. Deployment وCompatibility
كل خدمة تحتاج image/version/configuration/health checks. استخدم canary أو rolling deployment، وcontract compatibility. طبق expand-and-contract لتغييرات schema وevents. لا تنشر producer يرسل field جديدًا قبل أن يستطيع consumer التعامل معه.

## 12. Testing
اختبر unit وintegration وcontract وE2E، وفشل الخدمات، وتأخر الرسائل، والتكرار، وتغيير الإصدار، وservice discovery. استخدم ephemeral test environment وبيانات اصطناعية.

## 13. Migration من Monolith
استخدم strangler pattern: حدد capability صغيرة، أنشئ واجهة، حوّل traffic تدريجيًا، قارن النتائج، ثم أزل المسار القديم بعد إثبات التوافق. تجنب big-bang rewrite ونقل كل البيانات دفعة واحدة.

## 14. Governance وCost
كل خدمة جديدة تضيف runtime وlogs وalerts وdeployments وownership. حدد service catalog وowner وSLO وon-call وbudget. احذف الخدمات غير المستخدمة بدل تراكمها.

## تطبيق عملي: فصل خدمة الإشعارات
ابدأ بوحدة notifications داخل monolith، ثم عرف event contract، وأضف outbox، وانقل consumer إلى خدمة مستقلة. اختبر duplicate delivery وفشل broker وتوافق event schema. لا تنقل user database إلى الخدمة الجديدة.

## معايير القبول
- لكل خدمة سبب وحدود ومالك واضح.
- لا توجد كتابة مباشرة إلى قاعدة خدمة أخرى.
- الاتصالات لها timeout وretry budget.
- consumers idempotent.
- outbox يحمي نشر الأحداث.
- هوية كل خدمة مستقلة ومحدودة.
- tracing يربط الطلبات عبر الخدمات.
- deployment متوافق وقابل للتراجع.
- تكلفة كل خدمة ومراقبتها معروفتان.

## أسئلة تحقق ذاتي
1. متى يكون Modular Monolith أفضل؟
2. لماذا لا تكتب خدمة في قاعدة خدمة أخرى؟
3. ما الفرق بين synchronous وasynchronous communication؟
4. كيف يمنع Outbox فقد الأحداث؟
5. ما المقصود بـStrangler Pattern؟

**تنبيه نطاق:** هذا الكتاب لا يثبت أن Joker AI يستخدم Microservices حاليًا أو أنه يحتاج إلى فصل الخدمات فورًا.
