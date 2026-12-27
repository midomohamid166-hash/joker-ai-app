# Book 205 — High-Availability & Fault-Tolerant Systems

**المجال:** تصميم أنظمة عالية التوفر ومقاومة للأعطال والتعافي من الكوارث.  
**الهدف:** تقليل أثر الفشل الجزئي والكامل، واستعادة الخدمة والبيانات ضمن أهداف زمنية واقعية.

## مخرجات التعلم
- تعريف availability وreliability وdurability.
- تحديد failure domains ونقاط الفشل المفردة.
- تصميم redundancy وhealth checks وfailover.
- استخدام timeouts وretries وcircuit breakers.
- بناء graceful degradation وbulkheads.
- تحديد RTO وRPO وخطة disaster recovery.
- اختبار الفشل والتحقق من الاستعادة.

## 1. Availability مقابل Reliability
Availability تقيس نسبة الوقت الذي تكون فيه الخدمة قابلة للاستخدام. Reliability تقيس استمرار أداء الخدمة دون فشل خلال فترة. Durability تقيس بقاء البيانات بعد تأكيد حفظها. قد تكون الخدمة online لكن بياناتها غير متاحة أو غير متسقة.

حدد ما يعنيه «متاح» من منظور المستخدم؛ نجاح HTTP 200 لا يكفي إذا لم يتمكن المستخدم من إكمال المهمة.

## 2. Failure Domains
قد يقع الفشل في process أو host أو rack أو availability zone أو region أو مزود خارجي. صمم بحيث لا يؤدي فشل نطاق واحد إلى إسقاط كل النسخ. النسخ داخل نفس الجهاز لا تحمي من فقد الجهاز، والنسخ في منطقة واحدة لا تحمي من انقطاع المنطقة.

وثق الاعتماديات ونقاط الفشل المفردة، وحدد أثر كل منها.

## 3. Redundancy
يمكن تكرار instances أو zones أو database replicas أو queues. لكن التكرار يزيد التعقيد وقد يخلق split-brain أو تناقضات. حدد من يملك القيادة وكيف يتم انتخابه، وما شروط قبول الكتابة، وكيف تتعامل مع replica lag.

لا تخلط active-active وactive-passive؛ لكل منهما trade-offs في الاتساق والتكلفة والتشغيل.

## 4. Health Checks
Readiness تحدد هل تستقبل instance طلبات جديدة. Liveness تكشف process متوقفًا أو عالقًا. Startup probe تمنح التطبيق وقت الإقلاع. لا تجعل health check يعتمد على كل خدمة خارجية بحيث يؤدي فشل dependency غير حرجة إلى إعادة تشغيل كل instances.

استخدم فحوصًا تعكس القدرة الفعلية، لا مجرد أن المنفذ مفتوح.

## 5. Failover
Failover ينقل الحمل إلى نسخة سليمة. يجب تحديد trigger وtimeout وhealth signal وrouting update وrollback. Failover تلقائي سريع قد يسبب flapping إذا كانت الإشارة noisy. استخدم hysteresis وcooldown وmanual approval للقرارات عالية المخاطر عند الحاجة.

اختبر العودة إلى النسخة الأصلية، ولا تفترض أن failback آمن تلقائيًا.

## 6. Timeouts وRetries
كل اتصال خارجي يحتاج timeout. retries تستخدم للأخطاء المؤقتة فقط، مع exponential backoff وjitter وretry budget. العمليات غير idempotent تحتاج مفتاحًا أو حماية قبل إعادة المحاولة.

لا تجعل عدة طبقات تعيد المحاولة بلا تنسيق؛ قد يتضاعف عدد الطلبات ويزيد العطل.

## 7. Circuit Breakers وBulkheads
Circuit breaker يوقف استدعاء خدمة فاشلة مؤقتًا، ثم يجرب half-open بعد مهلة. Bulkhead يقسم الموارد حتى لا يستهلك مكون واحد كل threads أو connections. استخدمهما مع metrics وسياسة fallback واضحة.

## 8. Graceful Degradation
عند فشل توصيات أو لوحة ترتيب أو تحليلات، يمكن تأخيرها أو عرض cache. لكن لا تعرض بيانات قديمة على أنها نهائية، ولا تتجاوز قواعد الأمان لتبقى الواجهة تعمل. حدد الوظائف الأساسية والثانوية لكل رحلة مستخدم.

## 9. Data Durability
استخدم transactions وreplication وbackups وwrite-ahead logs وفق قاعدة البيانات. لا تعتبر replication بديلًا عن backup؛ الحذف أو الفساد قد ينتقل إلى النسخ. اختبر point-in-time recovery واستعادة مفاتيح التشفير.

## 10. RTO وRPO
RTO هو الزمن المستهدف لاستعادة الخدمة. RPO هو مقدار البيانات المقبول فقده زمنيًا. تختلف الأهداف حسب النظام: دردشة مؤقتة قد تقبل RPO مختلفًا عن رصيد مدفوع. اربط الأهداف بكلفة التنفيذ.

## 11. Disaster Recovery
حدد region failover، وإجراءات DNS/routing، واستعادة قاعدة البيانات، وتدوير الأسرار، والتحقق من consistency. احتفظ runbooks offline أو في موقع مستقل. اختبر DR drills بانتظام وسجل الزمن الفعلي.

## 12. Chaos وFailure Injection
في staging، أوقف worker أو queue أو replica، وأدخل latency أو packet loss، وراقب هل يكتشف النظام العطل ويتعافى. حدد blast radius وstop conditions. لا تنفذ chaos في Production دون موافقات وخطة واضحة.

## 13. Observability
راقب availability وerror budget وlatency وqueue backlog وreplica lag وfailover events وrestore duration. اربط التنبيه بأثر المستخدم وrunbook. لا تكثر التنبيهات التي لا تتطلب إجراءً.

## تطبيق عملي: Circuit Breaker
أنشئ خدمة اختبار تتعطل مؤقتًا. أضف timeout وretry budget وcircuit breaker. تحقق من انتقال CLOSED إلى OPEN ثم HALF-OPEN، ومن عدم تضاعف الطلبات، ومن رجوع الخدمة بعد التعافي.

## معايير القبول
- failure domains معروفة.
- لا توجد نقطة فشل مفردة غير موثقة.
- health checks تفرق readiness وliveness وstartup.
- retries محدودة وidempotent.
- circuit breaker وbulkheads لها حدود.
- RTO/RPO محددان ومختبران.
- DR restore جرى تنفيذه.
- chaos tests محصورة في نطاق آمن.
- failback لا يحدث دون تحقق.

## أسئلة تحقق ذاتي
1. ما الفرق بين availability وreliability وdurability؟
2. لماذا لا تكفي replicas لحماية البيانات؟
3. متى يجب فتح circuit breaker؟
4. ما الفرق بين RTO وRPO؟
5. لماذا قد يكون failover السريع خطرًا؟

**تنبيه نطاق:** هذا الكتاب لا يثبت أن Joker AI يملك multi-region HA أو خطة DR منفذة؛ يلزم اختبار فعلي موثق.
