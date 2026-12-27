# Book 194 — Advanced Frontend Engineering & UI Systems

**المجال:** هندسة الواجهات الأمامية وأنظمة المكونات والتصميم والحالة والأداء.  
**الهدف:** بناء واجهات كبيرة متماسكة وقابلة للوصول والصيانة، مع فصل العرض عن منطق الأعمال وحماية البيانات.

## مخرجات التعلم
- تصميم frontend architecture وfeature boundaries.
- بناء design system ومكونات قابلة لإعادة الاستخدام.
- إدارة الحالة المحلية والعامة وحالة الخادم.
- تصميم routing وloading/error states.
- تحسين الأداء والوصولية والاستجابة.
- حماية الواجهة من XSS وتسريب البيانات.
- اختبار المكونات والتدفقات بصريًا وسلوكيًا.

## 1. هندسة الواجهة
قسّم الواجهة حسب feature أو domain بدل مجلد ضخم من المكونات العامة. اجعل لكل ميزة components وstate وAPI adapters واختبارات. شارك primitives عامة مثل Button وDialog وInput، لكن لا تضع قواعد المتجر داخل مكون UI عام.

استخدم حدودًا واضحة بين page shell وfeature modules وdesign system.

## 2. Design System
عرّف tokens للألوان والمسافات والخطوط والحواف والظلال والحركة. اربط المكونات بهذه القيم بدل أرقام عشوائية في كل صفحة. وثق حالات المكون: default وhover وfocus وdisabled وloading وerror.

احرص على تباين الألوان ودعم dark/light وRTL، واجعل theme قابلًا للتغيير دون تكرار CSS.

## 3. Component Architecture
المكون الجيد له مسؤولية واحدة وعقد props واضح. تجنب prop drilling العميق، لكن لا تستخدم global state لكل قيمة صغيرة. افصل container logic عن presentation عندما يزداد التعقيد.

اجعل المكونات قابلة للتركيب، واحتفظ بمعايير تسمية ثابتة، ولا تغيّر IDs أو selectors تعتمد عليها اختبارات أو integrations دون خطة توافق.

## 4. State Management
فرّق بين:
- UI state مثل فتح dialog.
- Domain state مثل عناصر السلة.
- Server state مثل نتائج API.
- URL state مثل البحث والصفحة والفلاتر.
- Persistent local state مثل theme أو draft.

لا تكرر نسخة متعارضة من نفس البيانات في أكثر من store. حدد من يملك الحقيقة وكيف تتم المزامنة والتحديث والتراجع.

## 5. Data Fetching
استخدم loading/error/empty/success states. ألغِ الطلبات القديمة عند تغير البحث، وتعامل مع race conditions. استخدم caching وstale-while-revalidate عند ملاءمته، لكن تحقق من الحساب والملكية عند تبديل المستخدم.

لا تعرض بيانات mock على أنها بيانات حقيقية. اعرض مصدر البيانات وحالة الاتصال عند الحاجة.

## 6. Routing وNavigation
اجعل المسارات قابلة للروابط العميقة، مع حماية الصفحات الخاصة على الخادم وليس الواجهة فقط. تعامل مع back navigation وحفظ موضع الصفحة وفتح الروابط الخارجية بأمان.

استخدم lazy loading للميزات الثقيلة، واحتفظ بتجربة رجوع مفهومة عند فشل تحميل route.

## 7. Responsive وMobile UX
استخدم mobile-first breakpoints وfluid layouts وcontainer queries عند الحاجة. تجنب الاعتماد على hover وحده، واجعل عناصر اللمس بحجم مناسب. اختبر portrait/landscape وkeyboard open وsafe areas وtext zoom.

لا تجعل الجداول الكبيرة تنكسر أفقيًا؛ استخدم عرضًا متكيفًا أو بطاقات.

## 8. Accessibility
استخدم semantic HTML وlabels وkeyboard navigation وfocus management وARIA عند الحاجة فقط. اختبر screen readers وcontrast وreduced motion. اجعل رسائل الأخطاء مرتبطة بالحقول، وحالة التحميل معلنة.

لا تستخدم div clickable بدل button/link دون سلوك لوحة مفاتيح صحيح.

## 9. Performance
قِس Core Web Vitals وbundle size وlong tasks. استخدم code splitting وlazy loading وimage sizing وvirtualization للقوائم الطويلة. تجنب re-render غير الضروري، لكن لا تضف memoization عشوائيًا دون قياس.

قلل third-party scripts وراقب memory leaks وevent listeners.

## 10. Security
احمِ من XSS باستخدام text rendering وsanitization موثوق عند السماح بـHTML. لا تستخدم innerHTML مع مدخلات المستخدم. احمِ CSRF حسب نمط الجلسة، واضبط CORS على الخادم، ولا تضع أسرارًا في bundle.

تحقق من الروابط والملفات، ولا تعتبر route guard بديلًا عن authorization server-side.

## 11. Forms وValidation
استخدم schema موحدًا أو قواعد واضحة للتحقق. تحقق في الواجهة لتحسين UX، ثم تحقق مرة أخرى على الخادم. اعرض الأخطاء بجوار الحقول، واحتفظ بالقيم عند فشل مؤقت. امنع double submit للعمليات الحساسة مع idempotency على الخادم.

## 12. Internationalization
افصل النصوص عن الكود، وراعِ الجمع والتواريخ والأرقام والعملات واتجاه RTL. لا تبنِ تخطيطًا يفترض أن النص الإنجليزي هو المرجع دائمًا. اختبر نصوصًا طويلة وترجمات مختلفة.

## 13. Frontend Testing
استخدم unit tests للمنطق، component tests للتفاعل، integration tests للتدفقات، E2E للمسارات الأساسية، وvisual regression للمكونات الحساسة. اختبر keyboard navigation وmobile viewport وloading/error/empty.

لا تجعل الاختبارات تعتمد على selectors هشة أو أوقات ثابتة. استخدم fixtures واضحة وبيانات اختبار معروفة.

## تطبيق عملي: Design System صغير
أنشئ tokens ومكونات Button وInput وDialog وCard. اختبر dark/light وRTL وkeyboard focus وdisabled/loading/error. أنشئ صفحة showcase توضح الحالات المختلفة دون ربطها ببيانات وهمية على أنها حقيقية.

## معايير القبول
- كل feature لها حدود واضحة.
- Design tokens موحدة.
- state لها مالك ومصدر حقيقة.
- حالات التحميل والخطأ والفراغ موجودة.
- responsive وRTL وaccessibility مختبرة.
- لا توجد أسرار في frontend bundle.
- XSS/CSRF/CORS تعالج في طبقاتها الصحيحة.
- الأداء مقاس وليس مفترضًا.
- اختبارات المكونات والتدفقات قابلة للتكرار.

## أسئلة تحقق ذاتي
1. ما الفرق بين UI state وserver state؟
2. لماذا لا يجب استخدام global state لكل شيء؟
3. ما الفرق بين validation في الواجهة والتحقق الخادمي؟
4. كيف تمنع XSS في عرض محتوى المستخدم؟
5. ما الحالات التي يجب توثيقها في Design System؟

**تنبيه نطاق:** هذا مرجع هندسي ولا يثبت أن كل صفحات Joker AI تستخدم Design System موحدًا أو اجتازت اختبارات وصولية.
