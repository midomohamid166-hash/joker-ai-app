# ملخص الكتاب 193 — Enterprise Software Engineering

**المسار:** docs/books/193-enterprise-software-engineering.md  
**الملخص:** docs/books/summaries/193-enterprise-software-engineering.summary.md

## الفكرة الأساسية
الأنظمة المؤسسية تتطلب نمذجة عمليات وموافقات وصلاحيات وعزل مؤسسات وتكاملات قابلة للتدقيق. يجب تطبيق القواعد في الخادم وتوثيق مصدر الحقيقة والمالك.

## أهم النقاط
1. افهم العملية والاستثناءات والمسؤوليات قبل بناء الواجهة.
2. نمذج Organization وTenant وUser وRole وWorkflow بوضوح.
3. اختر multi-tenancy حسب العزل والتكلفة والامتثال، مع tenant context موثوق.
4. اختبر IDOR وتغيير tenantId في الطلبات.
5. افصل role عن permission وطبق least privilege؛ قد يلزم ABAC.
6. workflow له حالات وانتقالات ومهلات وتدقيق، ولا يسمح بتغيير status مباشرة.
7. audit trail append-only يسجل actor/action/resource/time/outcome.
8. التكاملات الخارجية تحتاج adapters وtimeouts وretry وidempotency.
9. webhooks تحتاج توقيعًا وtimestamp ومنع replay.
10. افصل التقارير الثقيلة عن المعاملات وحدد freshness ومصدر الحقيقة.
11. governance يحدد تصنيف البيانات والغرض والاحتفاظ والصلاحيات.
12. اختبر tenant isolation وRBAC matrix والانتقالات والتدقيق.
13. استخدم feature flags ومigrations تدريجية وخطة rollback.

## قواعد عملية
- لا تدّعِ امتثالًا بلا تقييم وضوابط مثبتة.
- لا تجعل UI هو موضع الحماية الوحيد.
- لا تسمح لمنشئ الطلب باعتماده إذا كانت السياسة تمنع ذلك.
- لا تثق في webhook دون التحقق من توقيعه.
- لا تعرض تقارير تقريبية كبيانات نهائية.

## سؤال اختبار من محتوى الكتاب
**السؤال:** كيف تمنع نظام المؤسسة من قبول تغيير tenantId يرسله المستخدم للوصول إلى بيانات مؤسسة أخرى؟

**الإجابة المرجعية:** يستمد الخادم tenant context من جلسة موثقة وعضوية المؤسسة، ثم يفرض tenant filter server-side على كل query وعمليات التعديل. لا يعتمد على tenantId المرسل في body أو على فلترة الواجهة.

**المصدر:** الكتاب 193، القسم 3 (Multi-Tenancy)، والقسم 4 (الهوية وRBAC).