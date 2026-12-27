# ملخص الكتاب 180 — Game Networking & Netcode Engineering

**المسار:** docs/books/180-game-networking-netcode-engineering.md  
**الملخص:** docs/books/summaries/180-game-networking-netcode-engineering.summary.md

## الفكرة الأساسية
Netcode هو هندسة تبادل مدخلات وحالات اللعبة عبر شبكة غير مثالية. الهدف استجابة سلسة للاعب مع الحفاظ على سلطة الخادم على النتائج.

## المفاهيم المحورية
1. جودة الشبكة تقاس بـ latency وjitter وpacket loss وthroughput وتوزيعات p95/p99، وليس Ping المتوسط فقط.
2. بروتوكول اللعب يستخدم رسائل محددة الإصدار والحجم والتسلسل: InputCommand وStateSnapshot وReliableEvent وAcknowledgement.
3. TCP موثوق ومرتب لكنه قد يتأثر بـ head-of-line blocking؛ UDP مرن لكنه يحتاج طبقة تطبيق للموثوقية؛ QUIC خيار حديث حسب البيئة.
4. Snapshots تمثل الحالة؛ deltas ترسل الفروق عن baseline، وعند فقد baseline يلزم resync.
5. Interpolation يعرض حركة الكيانات البعيدة بين snapshots لتقليل الاهتزاز مع تأخير عرض مقصود.
6. Client-side prediction يطبق مدخلات اللاعب محليًا، وreconciliation يقارنها بحالة الخادم ثم يعيد تشغيل المدخلات غير المؤكدة.
7. Lag compensation أو server rewind يعيد تقييم الفعل في تاريخ قريب بحدود صارمة.
8. Rollback يعيد المحاكاة بعد وصول مدخل متأخر، ويحتاج حتمية وسجل مدخلات وحدودًا واضحة للآثار الخارجية.
9. Interest management يقلل البيانات المرسلة حسب الرؤية والمسافة والأهمية، مع احترام قواعد المعلومات المخفية.
10. الأمان يتطلب تحققًا خادميًا من السرعة ومعدل الإطلاق والتسلسل والجلسة وحجم الرسائل.
11. اختبارات الشبكة تشمل التأخير والتذبذب والفقد وإعادة الترتيب والتكرار وانقطاع الاتصال واختلاف الساعة.
12. وثّق ظروف الاختبار؛ loopback لا يثبت أداء Wi‑Fi أو شبكة الجوال.

## قواعد مهمة
- Interpolation للكيانات البعيدة، وprediction لاستجابة اللاعب المحلي؛ لا تخلط الهدفين.
- التنبؤ لا يقرر النتيجة أو الاقتصاد.
- lag compensation محدود زمنيًا، وrollback لا يكرر الآثار الخارجية.
- اجعل الخادم authoritative.

## سؤال اختبار من محتوى الكتاب
**السؤال:** ما الفرق بين interpolation وclient-side prediction، ولماذا يحتاج prediction إلى reconciliation؟

**الإجابة المرجعية:** interpolation يعرض حركة الكيانات الأخرى بين snapshots لتخفيف jitter ويضيف تأخير عرض؛ أما prediction فيطبق مدخلات اللاعب المحلي فورًا قبل وصول رد الخادم. يحتاج reconciliation إلى مقارنة الحالة المحلية بالحالة authoritative ثم إعادة تطبيق المدخلات التي لم يؤكدها الخادم لتصحيح الانحراف.

**المصدر:** الكتاب 180، القسمان 5 و6.