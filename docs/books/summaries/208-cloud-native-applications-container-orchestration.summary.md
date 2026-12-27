# ملخص الكتاب 208 — Cloud-Native Applications & Container Orchestration

**المسار:** docs/books/208-cloud-native-applications-container-orchestration.md  
**الملخص:** docs/books/summaries/208-cloud-native-applications-container-orchestration.summary.md

## الفكرة الأساسية
Cloud-native apps تفصل config عن image، وتعمل كعمليات قابلة للمراقبة والتوسع. Containers وorchestration أدوات تشغيل وليست هدفًا بحد ذاتها.

## أهم النقاط
1. لا يحتاج كل تطبيق Kubernetes.
2. image تحدد البيئة، وcontainer عملية تشغيل.
3. استخدم multi-stage builds وbase images محدثة وnon-root ونسخًا محددة.
4. افحص vulnerabilities وSBOM وprovenance ولا تضع secrets داخل image.
5. حدد CPU/memory requests وlimits وراقب OOM/throttling.
6. Pod workload، Deployment replicas/updates، Service discovery، ConfigMap config، Secret sensitive data، Ingress routing.
7. startup probe للإقلاع، readiness لقبول traffic، liveness لاكتشاف التعليق.
8. NetworkPolicies وRBAC تقللان سطح الهجوم.
9. Persistent storage خارج filesystem المؤقت للحاوية.
10. autoscaling يحتاج metrics مناسبة وmin/max وbudget.
11. Rolling/blue-green/canary تحتاج readiness وrollback وتوافق schema.
12. راقب restarts وOOM وpending pods وnode pressure والتكلفة.

## قواعد عملية
- لا تستخدم latest المتغير في production.
- لا تشارك service account بصلاحيات واسعة.
- لا تجعل فشل dependency غير أساسية يعيد تشغيل كل pods.
- لا تضع secrets في image أو manifest مكشوف.
- لا تستخدم Kubernetes قبل وجود سبب تشغيلي.

## سؤال اختبار من محتوى الكتاب
**السؤال:** ما الفرق بين readiness وliveness probes، وما الخطر من جعل فشل dependency غير أساسية يفشل الاثنين؟

**الإجابة المرجعية:** readiness تحدد هل تستقبل الخدمة traffic جديدًا، وliveness تكشف العملية العالقة وتقرر إعادة تشغيلها. جعل dependency غير أساسية تفشل الاثنين قد يخرج كل replicas أو يعيد تشغيلها رغم إمكانية استمرار الوظيفة الأساسية.

**المصدر:** الكتاب 208، القسم 7 (Health Probes).