# Book 195 — Advanced Backend Development & API Engineering

**المجال:** هندسة Backend وواجهات API للتطبيقات الكبيرة والمتكاملة.  
**الهدف:** بناء خدمات آمنة وقابلة للتوسع، بعقود واضحة ومعاملات موثوقة ومراقبة واختبارات.

## مخرجات التعلم
- تصميم طبقات backend وحالات الاستخدام.
- اختيار REST أو GraphQL أو RPC وفق طبيعة المنتج.
- بناء authentication وauthorization.
- التحقق من المدخلات والأخطاء والنسخ.
- إدارة المعاملات والتزامن وidempotency.
- استخدام queues وcaching وbackground jobs.
- حماية APIs واختبارها وتشغيلها.

## 1. Backend Architecture
افصل API layer عن application services وdomain rules وinfrastructure. اجعل قواعد العمل مستقلة عن إطار الويب، واستخدم dependency injection بحدود واضحة. لا تضع كل شيء في controller ولا تجعل controller ينفذ استعلامات متشعبة مباشرة.

ابدأ بتصميم modular قابل للاختبار، وافصل الخدمات عندما تبرر متطلبات الحمل أو الأمان أو دورة النشر ذلك.

## 2. REST وGraphQL وRPC
REST مناسب لموارد وعمليات HTTP واضحة، وGraphQL يسمح للعميل بطلب شكل بيانات محدد لكنه يحتاج حدودًا للعمق والتعقيد والـN+1. RPC مناسب لاستدعاءات داخلية ذات عقود دقيقة. لا تستخدم GraphQL لمجرد أنه أحدث؛ اختر ما يناسب الفريق والعميل.

عرّف versioning وسياسة deprecation والتوافق الخلفي. لا تكسر عميلًا قديمًا بتغيير نوع حقل دون خطة.

## 3. API Contracts
لكل endpoint وثّق method/path وauth requirements وschema وresponse وerror codes وpagination وrate limits وtimeouts. استخدم OpenAPI أو schema machine-readable. اجعل أخطاء validation قابلة للعرض، دون كشف stack traces.

## 4. Authentication
استخدم sessions أو tokens وفق نوع التطبيق. تحقق من issuer وaudience وexpiry والتوقيع. اجعل access token قصير العمر، ودوّر refresh token، وادعم revoke. لا تضع token في URL أو localStorage بلا تقييم للمخاطر.

## 5. Authorization
تحقق من الصلاحيات لكل resource وكل action. استخدم ownership وRBAC/ABAC حسب الحاجة. لا تعتمد على أن المستخدم وصل إلى الشاشة الصحيحة؛ الطلب المباشر قد يأتي من سكربت أو عميل معدل.

اختبر IDOR وتغيير معرفات الموارد، وتأكد من أن tenant/user context مشتق من جلسة موثوقة.

## 6. Input Validation وSerialization
تحقق من النوع والحجم والطول والمدى والتنسيق. استخدم allowlists للحقول، وارفض mass assignment. طبّق schema validation قبل domain logic. عند رفع ملفات تحقق من الحجم والتوقيع الفعلي للملف ونوعه، وخزّنها في مكان معزول.

لا تثق في MIME type أو امتداد الملف وحده، ولا تمرر مدخلات المستخدم إلى shell أو SQL مباشرة.

## 7. Database Transactions
ضع قواعد التغيير المتعدد في transaction واحدة عندما تتطلب الذرية. استخدم unique constraints وforeign keys وoptimistic locking أو row locking حسب حالة التزامن. لا تعتمد على فحص availability في الواجهة ثم كتابة لاحقة دون قيد خادمي.

استخدم idempotency للطلبات التي قد يعاد إرسالها بسبب timeout أو reconnect.

## 8. Caching
حدد cache key وTTL وinvalidation وسلوك stale data. تجنب cache poisoning، ولا تخزن استجابات مستخدم خاص في cache مشترك دون فصل المفتاح حسب الهوية. لا تجعل cache مصدر الحقيقة للأرصدة أو الملكية.

## 9. Queues وBackground Jobs
استخدم queue للمهام غير المتزامنة مثل البريد والمعالجة والتقارير. صمم job idempotent، وحدد retry policy وdead-letter queue وtimeout. احفظ حالة المهمة ومؤشر التقدم، ووفّر طريقة آمنة لإعادة التشغيل.

## 10. API Security
- TLS والتحقق من origin حيث يلزم.
- CORS allowlist محددة.
- CSRF protection حسب آلية الجلسة.
- Rate limiting وabuse detection.
- Parameterized SQL.
- حماية من XSS وSSRF وinjection.
- إدارة الأسرار خارج المستودع.
- سجل تدقيق للعمليات الحساسة.

لا تعتبر CORS نظام مصادقة، ولا تجعل API متاحًا بلا صلاحيات لمجرد أنه خلف واجهة.

## 11. Performance وScalability
راقب p95/p99 وزمن الاستعلامات وحجم payload وعدد الاتصالات. استخدم pagination وbatching وconnection pooling. تجنب N+1 وblocking I/O في المسار الحرج. ضع timeouts وbulkheads وحدودًا للطوابير.

## 12. Observability وOperations
استخدم structured logs وmetrics وtraces. اربط الطلب بمعرف correlation، مع عدم تسجيل كلمات المرور أو tokens. جهز health/readiness endpoints، وrunbooks، وrollback، ونسخًا احتياطية واختبارات restore.

## 13. Testing
اختبر unit وintegration وcontract وE2E. غطِ المصادقة والصلاحيات والـvalidation والمعاملات والتكرار والمهلات والفشل الجزئي. استخدم قاعدة اختبار منفصلة وبيانات اصطناعية، ولا تعتمد على mocks وحدها للضمانات الحرجة.

## تطبيق عملي: API إنشاء طلب
أنشئ endpoint لإنشاء طلب شراء. يتحقق من جلسة المستخدم والملكية والسعر والمخزون، وينفذ transaction، ويستخدم idempotency key، ويعيد response بعقد موثق. أرسل الطلب مرتين بنفس المفتاح وتأكد من عدم إنشاء طلبين.

## معايير القبول
- طبقات backend لها مسؤوليات واضحة.
- API contracts موثقة ومتوافقة.
- auth وauthorization منفصلان ومختبران.
- validation خادمي ورفض mass assignment.
- العمليات متعددة الخطوات ذرية.
- retries محمية بـidempotency.
- cache لا يتجاوز حدود الملكية.
- logs لا تكشف أسرارًا.
- اختبارات integration تغطي قاعدة بيانات حقيقية للاختبار.

## أسئلة تحقق ذاتي
1. متى تختار REST أو GraphQL أو RPC؟
2. لماذا لا تكفي authentication دون authorization؟
3. كيف تمنع IDOR؟
4. لماذا تحتاج idempotency مع timeout؟
5. ما الفرق بين readiness وliveness؟

**تنبيه نطاق:** هذا الكتاب مرجع Backend ولا يثبت أن كل API في Joker AI يطبق هذه المعايير بالفعل.
