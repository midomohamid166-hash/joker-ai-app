# ملخص الكتاب 198 — Software Testing, Quality Assurance & Automation

**المسار:** docs/books/198-software-testing-quality-assurance-automation.md  
**الملخص:** docs/books/summaries/198-software-testing-quality-assurance-automation.summary.md

## الفكرة الأساسية
الجودة تُثبت باختبارات مرتبطة بالمتطلبات وبمستويات مختلفة. تقرير الاختبار يجب أن يوضح ما نجح وما فشل وما تم تخطيه وما لم يُشغّل.

## أهم النقاط
1. حوّل كل requirement إلى acceptance criteria واختبارات.
2. Test pyramid: unit ثم integration ثم E2E للمسارات الحرجة.
3. Unit tests تختبر قواعد مستقلة وحتمية.
4. Integration tests تستخدم قواعد اختبار حقيقية عند التحقق من SQL/RLS.
5. Contract tests تثبت توافق producer وconsumer.
6. E2E تختبر رحلة مستخدم حقيقية ببيانات اصطناعية.
7. Mobile UI tests تشمل RTL وkeyboard وsafe areas وpermissions.
8. Performance tests تشمل load وstress وsoak وspike وp95/p99.
9. Security tests تشمل auth/authorization وIDOR وXSS وCSRF وinjection.
10. Accessibility وcompatibility لها matrix واقعية.
11. fixtures ثابتة وقابلة للتنظيف ولا تستخدم بيانات إنتاج شخصية.
12. flaky tests تحتاج تشخيص race/time/network ولا تخفيها بإعادة محاولات.
13. CI يفرق بين الفحوص والـdeployment ويحتفظ بأدلة آمنة.
14. التقرير يذكر commit SHA والبيئة والنتائج والفشل والمتخطى وغير المنفذ.

## قواعد عملية
- لا تعتبر coverage دليل جودة كافيًا.
- لا تعتبر mock database إثباتًا لصحة SQL/RLS.
- لا تستخدم sleep ثابتًا لإخفاء race conditions.
- لا تقل إن كل الاختبارات نجحت إذا لم تشغلها كلها.
- اربط كل نتيجة بcommit وبيئة.

## سؤال اختبار من محتوى الكتاب
**السؤال:** ما الذي يجب أن يتضمنه تقرير CI حتى يكون ادعاء نجاح الاختبارات قابلًا للتحقق؟

**الإجابة المرجعية:** commit SHA، البيئة وإصدارات الأدوات، الاختبارات التي شغلت، pass/fail، الفشل وتفاصيله، والاختبارات skipped/blocked/not run، مع artifacts تشخيصية لا تكشف أسرارًا.

**المصدر:** الكتاب 198، القسم 14 (تقارير الجودة)، والقسم 13 (CI Automation).