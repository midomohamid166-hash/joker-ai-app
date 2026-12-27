# ملخص الكتاب 197 — Cross-Platform Development & Native Integration

**المسار:** docs/books/197-cross-platform-development-native-integration.md  
**الملخص:** docs/books/summaries/197-cross-platform-development-native-integration.summary.md

## الفكرة الأساسية
Cross-platform يشارك منطقًا وواجهة بين الأنظمة، لكنه يحتاج platform adapters للقدرات التي تختلف بين Android وiOS. لا يجب أن تخفي abstraction قيود النظام أو حالات الفشل.

## أهم النقاط
1. Native وFlutter وReact Native وCapacitor وPWA لها trade-offs مختلفة.
2. قارن الأداء وخبرة الفريق والـplugins والخلفية والـhardware وتكلفة الصيانة.
3. شارك domain logic وAPI contracts، وخصص permissions وstorage وbackground عند الحاجة.
4. افصل UI وdomain وrepositories وplatform adapters.
5. native bridge يحتاج schema وأنواعًا وأخطاء ومهلات وcancellation.
6. اطلب أقل permission وفي وقت استخدام الميزة.
7. استخدم scoped storage وsecure storage.
8. Background work يجب أن يستخدم آلية النظام ويكون resumable وidempotent.
9. push مجرد إشارة، وdeep links لا تتجاوز authorization.
10. قس startup وframe time وmemory وbridge latency.
11. راجع plugin support والترخيص والصيانة والأذونات.
12. اختبر كل منصة والأذونات والخلفية والملفات والروابط على أجهزة مناسبة.
13. signing credentials تبقى في secure CI secrets.

## قواعد عملية
- لا تفترض أن PWA تملك كل قدرات native.
- لا تمرر payloads ضخمة عبر bridge.
- لا تعتمد على timers في الخلفية.
- لا تطلب صلاحيات شاملة دون حاجة.
- لا تضع signing keys في المستودع.

## سؤال اختبار من محتوى الكتاب
**السؤال:** لماذا يجب أن تكون Native Bridge contracts محددة الأنواع والأخطاء والمهلات بدل استدعاءات عامة من كل شاشة؟

**الإجابة المرجعية:** لأن العقد الواضح يحدد شكل البيانات والسلوك عند الفشل والإلغاء وانتهاء العملية، ويسهل اختبار كل منصة وعزل تفاصيل native عن UI، ويمنع اختلافات غير متوقعة بين التطبيقات.

**المصدر:** الكتاب 197، القسم 4 (Native Bridges)، والقسم 3 (Architecture Layers).