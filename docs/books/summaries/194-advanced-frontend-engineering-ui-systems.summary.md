# ملخص الكتاب 194 — Advanced Frontend Engineering & UI Systems

**المسار:** docs/books/194-advanced-frontend-engineering-ui-systems.md  
**الملخص:** docs/books/summaries/194-advanced-frontend-engineering-ui-systems.summary.md

## الفكرة الأساسية
Frontend كبير يحتاج حدود ميزات واضحة ونظام تصميم وحالة منظمة واختبارات وأمان وأداء. الواجهة تحسن تجربة الاستخدام لكنها لا تستبدل التحقق والصلاحيات على الخادم.

## أهم النقاط
1. قسّم الواجهة حسب feature/domain، وافصل page shell عن الوحدات ونظام التصميم.
2. Design System يحدد tokens وحالات المكونات ويدعم RTL وdark/light.
3. المكونات لها مسؤولية وعقد props واضح، ولا تغيّر selectors المعتمدة دون توافق.
4. فرّق UI state وdomain state وserver state وURL state وpersistent state.
5. Data fetching يحتاج loading/error/empty/success وإلغاء الطلبات القديمة.
6. routing يدعم deep links وback navigation ويحمي الصفحات الخاصة خادميًا.
7. mobile UX يحتاج breakpoints وعناصر لمس وsafe areas وtext zoom.
8. accessibility تشمل semantic HTML وkeyboard وfocus وcontrast وreduced motion.
9. الأداء يقاس عبر Core Web Vitals وbundle وlong tasks.
10. XSS يمنع بعرض نص آمن وعدم تمرير مدخلات المستخدم إلى innerHTML.
11. validation في الواجهة UX فقط؛ الخادم يعيد التحقق.
12. i18n يدعم RTL والتواريخ والأرقام والنصوص الطويلة.
13. الاختبارات تشمل unit وcomponent وintegration وE2E وvisual regression.

## قواعد عملية
- لا تجعل hover الوسيلة الوحيدة للتفاعل.
- لا تعرض mock كبيانات حقيقية.
- لا تضع أسرارًا في bundle.
- لا تعتمد على route guard بدل authorization.
- لا تضف memoization دون قياس.

## سؤال اختبار من محتوى الكتاب
**السؤال:** ما الفرق بين UI state وserver state، ولماذا لا ينبغي وضعهما في مخزن عالمي واحد بلا تمييز؟

**الإجابة المرجعية:** UI state مثل فتح dialog محلية وقصيرة العمر، بينما server state بيانات مصدرها API ولها cache وstaleness وloading وerror وسياسة مزامنة. خلطهما يسبب نسخًا متعارضة وصعوبة في تحديد مصدر الحقيقة والتحديث.

**المصدر:** الكتاب 194، القسم 4 (State Management).