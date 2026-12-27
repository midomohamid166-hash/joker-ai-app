# ملخص الكتاب 187 — Distributed Systems & Real-Time Data Synchronization

**المسار:** docs/books/187-distributed-systems-real-time-data-synchronization.md  
**الملخص:** docs/books/summaries/187-distributed-systems-real-time-data-synchronization.summary.md

## الفكرة الأساسية
الأنظمة الموزعة تتعامل مع تأخير وفشل جزئي وتكرار وترتيب غير مضمون. يجب اختيار ضمان الاتساق حسب نوع البيانات، وبناء المستهلكين بحيث يتحملون إعادة التسليم.

## أهم النقاط
1. لا توجد ساعة مشتركة مثالية ولا اتصال مضمون بين الخدمات.
2. strong consistency للرصيد والملكية، وeventual consistency قد تناسب presence أو المقاييس.
3. replication تحسن التوفر والقراءة لكنها قد تسبب replication lag.
4. network partition يتطلب قرارًا واضحًا بين التوفر والاتساق حسب العملية.
5. استخدم sequence/version/cursor بدل الاعتماد على ساعة العميل.
6. exactly-once عبر خدمات متعددة ادعاء يحتاج تدقيقًا؛ غالبًا يُبنى أثره من at-least-once مع idempotent consumer وقيد فريد.
7. conflict resolution يختلف حسب نوع البيانات؛ server-wins للأصول الحساسة.
8. CRDT مناسب لبعض الهياكل التعاونية وليس للرصيد أو الملكية دون قواعد معاملات.
9. Outbox يحفظ الحدث مع التغيير في transaction واحدة، ثم ينشره عامل مستقل.
10. Saga تنسق خطوات محلية مع عمليات تعويض، وليست rollback سحريًا.
11. Real-time sync يستخدم cursor/delta أو snapshot، وpush مجرد إشارة وليس مصدر الحقيقة.
12. التعافي يتطلب backup قابلًا للاستعادة وschema version وRPO/RTO.
13. اختبر التكرار والفجوات وreplica lag وpartition وclock skew وreplay.

## قواعد عملية
- لا تستخدم timestamp العميل كترتيب موثوق.
- لا تجعل Redis أو push notification مصدر الحقيقة للأصول.
- اجعل event consumer idempotent.
- اختبر الاستعادة فعليًا لا إنشاء النسخة الاحتياطية فقط.
- لا تستخدم CRDT إذا كان الدمج يسمح بإنشاء قيمة مالية أو تجاوز ملكية.

## سؤال اختبار من محتوى الكتاب
**السؤال:** كيف تمنع فقد حدث إذا نجحت معاملة قاعدة البيانات وفشل نشر الرسالة بعدها؟

**الإجابة المرجعية:** تحفظ الخدمة سجل outbox داخل نفس transaction التي تحفظ التغيير، ثم ينشر عامل مستقل الحدث لاحقًا. يسجل المستهلك eventId بقيد فريد ويعالج الحدث idempotently، فيمكن إعادة المحاولة دون فقد أو تكرار الأثر.

**المصدر:** الكتاب 187، القسم 9 (Outbox وEvent Processing).