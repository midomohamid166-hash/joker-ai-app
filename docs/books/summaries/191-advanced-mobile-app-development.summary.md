# ملخص الكتاب 191 — Advanced Mobile App Development

**المسار:** docs/books/191-advanced-mobile-app-development.md  
**الملخص:** docs/books/summaries/191-advanced-mobile-app-development.summary.md

## الفكرة الأساسية
تطبيق الهاتف يجب أن يتحمل lifecycle متغيرًا وموارد محدودة واتصالًا متقطعًا وأذونات متغيرة. البنية الجيدة تفصل UI عن منطق المجال والبيانات، وتحفظ الحالة قبل الاعتماد على الشبكة.

## أهم النقاط
1. ابدأ Mobile-First مع أصغر شاشة وأضعف اتصال.
2. افصل UI وdomain logic وdata layer واستخدم repositories/state holders.
3. احفظ state الضرورية لأن process قد يتوقف في الخلفية.
4. استخدم timeouts وretry محدودًا وidempotency للعمليات الحساسة.
5. Offline-first يحفظ محليًا ثم يزامن مع queue وconflict handling.
6. اطلب الأذونات عند الحاجة وبأقل صلاحية؛ استخدم scoped storage.
7. Background Work مؤجل وليس بديلًا عن اتصال لحظي دائم.
8. راقب startup/frame/memory/battery على جهاز متوسط.
9. دعم accessibility يشمل labels والتباين وتكبير النص وRTL.
10. خزّن tokens في secure storage، وتحقق من الملفات المستوردة.
11. اختبر process death وrotation وoffline وpermission denial وlow memory.
12. استخدم signing آمنًا وstaged rollout وcrash monitoring وrollback.

## قواعد عملية
- لا تفترض أن التطبيق يبقى حيًا في الخلفية.
- لا تطلب كل الأذونات عند أول تشغيل.
- لا تحفظ أسرارًا في تخزين عادي.
- لا تنفذ عملية مالية دون idempotency.
- لا تعتبر emulator واحدًا اختبار توافق كامل.

## سؤال اختبار من محتوى الكتاب
**السؤال:** لماذا يجب حفظ checkpoint محلي قبل بدء مزامنة سحابية لمهمة خلفية؟

**الإجابة المرجعية:** لأن نظام الهاتف قد يوقف العملية أو يفقد الاتصال في أي لحظة. حفظ checkpoint يجعل المهمة قابلة للاستئناف دون فقد التقدم أو تكرار الأثر عند إعادة المحاولة.

**المصدر:** الكتاب 191، القسمان 7 و5.