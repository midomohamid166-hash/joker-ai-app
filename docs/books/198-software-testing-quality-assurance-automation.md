# Book 198 — Software Testing, Quality Assurance & Automation

**المجال:** هندسة الاختبارات وضمان الجودة وأتمتة التحقق من التطبيقات والخدمات.  
**الهدف:** بناء استراتيجية اختبار تكشف الأخطاء مبكرًا، وتثبت السلوك المطلوب، وتمنع تكرار العيوب دون إبطاء التطوير بلا داعٍ.

## مخرجات التعلم
- تحويل المتطلبات إلى acceptance criteria.
- تصميم test pyramid واستراتيجية تغطية.
- كتابة unit وintegration وcontract وE2E tests.
- اختبار واجهات الهاتف والأداء والأمان والوصولية.
- إدارة test data والبيئات والـfixtures.
- تقليل flaky tests وتحليل الفشل.
- دمج الاختبارات في CI وإصدار تقارير دقيقة.

## 1. استراتيجية الجودة
ابدأ بمعايير قبول واضحة لكل ميزة: السلوك المتوقع، الحالات الطرفية، الأخطاء، الصلاحيات، والأداء. حدد مستوى الخطر؛ عمليات الدفع والملكية والحذف تحتاج اختبارات أعمق من تغيير لون زر.

اربط كل requirement باختبار أو دليل تحقق. لا تستخدم نسبة code coverage وحدها كمقياس جودة.

## 2. Test Pyramid
القاعدة unit tests سريعة وكثيرة نسبيًا، ثم integration tests، ثم عدد أقل من E2E الأبطأ. لا يعني ذلك تقليل E2E للمسارات الحرجة؛ بل اختيارها بعناية لتثبت تدفقات المستخدم الحقيقية.

استخدم static analysis وtype checks كطبقات مساعدة، لا بديلًا عن اختبار السلوك.

## 3. Unit Tests
اختبر دوالًا وقواعد عمل مستقلة بمدخلات واضحة. غطِ happy path والحدود والأخطاء. اجعل الاختبار حتميًا، ولا تعتمد على وقت حقيقي أو شبكة أو ترتيب عشوائي دون تثبيت seed.

لا تختبر تفاصيل implementation الداخلية إذا كان عقد السلوك هو المهم.

## 4. Integration Tests
اختبر تكامل طبقات متعددة مثل API مع قاعدة اختبار أو queue مع consumer. استخدم قاعدة بيانات معزولة وschema migrations فعلية. لا تعتبر mock database إثباتًا لصحة SQL أو RLS.

نظف البيانات بعد الاختبار، واستخدم أسماء ومعرفات اختبار مميزة.

## 5. Contract Tests
تحقق من أن producer وconsumer يتفقان على schema وأنواع الحقول ورموز الأخطاء والتوافق. اختبر backward compatibility مع عميل قديم، ولا تعتمد على أن الطرفين يحدّثان في اللحظة نفسها.

## 6. End-to-End Tests
اختبر رحلة كاملة: تسجيل الدخول، إنشاء عنصر، حفظه، العودة إليه، ثم الخروج. اجعل selectors مستقرة عبر roles/labels/data-testid عند الحاجة. لا تعتمد على نصوص تتغير أو sleep ثابت.

استخدم حسابات اختبار وبيانات اصطناعية، ولا تلمس حسابات المستخدم الحقيقية.

## 7. UI وMobile Tests
اختبر viewport ضيقًا، RTL، تكبير النص، لوحة المفاتيح، safe areas، touch targets، loading/error/empty، navigation/back، orientation، وpermission denial. اختبر على أجهزة حقيقية عند الحاجة إلى hardware أو lifecycle.

## 8. Performance Tests
فرّق بين load وstress وsoak وspike tests. حدد baseline وp95/p99 وthroughput وerror rate. اختبر startup وAPI latency وdatabase queries وmemory وframe time. ضع حدودًا توقف الاختبار عند تجاوز budget.

## 9. Security Tests
اختبر authentication وauthorization وIDOR وXSS وCSRF وinjection وfile validation وrate limits وsecret exposure. الاختبارات الأمنية تكون على بيئات تملكها أو لديك تصريح عليها فقط.

لا تخلط بين فحص static وبين اختبار اختراق كامل، ووثق النطاق والأدوات والنتائج.

## 10. Accessibility وCompatibility
اختبر keyboard navigation وscreen readers وcontrast وfocus order وreduced motion. اختبر المتصفحات وإصدارات OS وأحجام الشاشات التي يدعمها المنتج. حدد matrix واقعية بدل الادعاء بدعم كل جهاز.

## 11. Test Data وFixtures
استخدم fixtures واضحة وقابلة لإعادة الاستخدام. أنشئ بيانات عشوائية ببذور ثابتة. لا تستخدم production dumps تحتوي بيانات شخصية. وفر cleanup idempotent، واحتفظ بحالات اختبار للملكية والتعارض والتكرار.

## 12. Flaky Tests
الاختبار المتذبذب قد ينتج من race conditions أو وقت أو شبكة أو اعتماد على ترتيب. لا تعالج ذلك بإعادة المحاولة إلى ما لا نهاية. اجمع traces وscreenshots وlogs وtimings، وحدد السبب، ثم أصلح مزامنة الاختبار أو اعزل الاعتماد الخارجي.

ضع quarantine مؤقتًا مع مالك وموعد إصلاح، ولا تخفِ flaky failure من تقرير الجودة.

## 13. CI Automation
شغل lint/type/unit سريعًا في كل تغيير. شغل integration وE2E للمسارات المهمة. شغل performance/security scans في مراحل مناسبة. خزّن artifacts للتشخيص دون تسريب أسرار. افصل نتائج test عن preview deployment.

اجعل branch protection تتطلب الفحوص اللازمة، ولا تضع status check وهميًا أو تتجاوز فشلًا.

## 14. تقارير الجودة
كل تقرير يذكر commit SHA والبيئة وإصدار Node/browser/OS والاختبارات التي شغلت والنتائج والفشل والاختبارات التي لم تعمل. فرّق بين pass وskipped وblocked وnot run.

لا تقل «كل الاختبارات ناجحة» إذا نجح جزء فقط. اربط كل ادعاء بالدليل.

## تطبيق عملي: Test Plan لميزة شراء
اكتب حالات شراء ناجح ومرفوض ومكرر ومخزون غير كافٍ ومستخدم غير مخول وانقطاع اتصال. نفذ unit وintegration وE2E، ثم تحقق من قاعدة البيانات والledger وعدم تكرار الطلب.

## معايير القبول
- لكل متطلب معيار قبول واختبار.
- unit وintegration وE2E موزعة حسب المخاطر.
- بيانات الاختبار معزولة وقابلة للتنظيف.
- اختبارات API تشمل صلاحيات وقيود قاعدة البيانات.
- UI tests تغطي الهاتف والوصولية.
- الأداء له baseline وthreshold.
- flaky tests موثقة ولها مالك.
- تقارير CI تذكر SHA والبيئة والنتائج والاختبارات غير المنفذة.

## أسئلة تحقق ذاتي
1. لماذا لا تكفي code coverage لقياس الجودة؟
2. ما الفرق بين unit وintegration وcontract tests؟
3. كيف تكتشف flaky test وتصلحها؟
4. لماذا يجب استخدام قاعدة بيانات اختبار حقيقية في بعض الاختبارات؟
5. ما الذي يجب أن يتضمنه تقرير CI صادق؟

**تنبيه نطاق:** هذا الكتاب لا يعني أن جميع الاختبارات أو الفحوص الأمنية قد نُفذت؛ كل نتيجة يجب أن ترتبط بتشغيل فعلي وcommit محدد.
