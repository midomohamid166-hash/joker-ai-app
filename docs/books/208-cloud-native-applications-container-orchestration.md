# Book 208 — Cloud-Native Applications & Container Orchestration

**المجال:** تصميم التطبيقات السحابية وتشغيلها داخل الحاويات وإدارة الموارد والخدمات.  
**الهدف:** تجهيز تطبيقات قابلة للتكرار والتوسع والتحديث باستخدام containers وorchestration مع أمن وتشغيل منضبطين.

## مخرجات التعلم
- فهم cloud-native design و12-factor principles.
- بناء container images آمنة وقابلة للتكرار.
- إدارة workloads وdeployments وservices.
- فهم Kubernetes core objects.
- إدارة configuration وsecrets وstorage.
- تطبيق autoscaling وhealth probes.
- تأمين supply chain ومراقبة التشغيل.

## 1. Cloud-Native Concepts
Cloud-native يعني تصميم التطبيق ليعمل بمرونة في بيئات سحابية: config خارج image، عمليات stateless قدر الإمكان، logs كـstreams، health endpoints، ومراقبة تلقائية. لا يعني أن كل تطبيق يحتاج Kubernetes.

اختر مستوى الإدارة الذي يستطيع الفريق تشغيله وصيانته.

## 2. Container Fundamentals
الحاوية تعزل العملية وfilesystem وdependencies باستخدام آليات kernel. image immutable نسبيًا، وcontainer instance عملية تشغيل. لا تخلط container مع VM؛ لكل منهما حدود عزل مختلفة.

## 3. Container Images
استخدم multi-stage builds، base image صغيرة ومحدثة، non-root user، ونسخًا محددة لا latest المتغير. أزل أدوات build من runtime image، ولا تضع secrets أو بيانات اختبار داخلها.

افحص vulnerabilities وSBOM وimage provenance. أعد بناء الصورة عند تحديث base image.

## 4. Container Runtime وResources
حدد CPU/memory requests وlimits وفق قياس. راقب OOM kills وCPU throttling وephemeral storage. لا تضع limits صغيرة جدًا فتسبب restart loops، ولا تترك كل container بلا حدود.

## 5. Kubernetes Core Objects
Pod يمثل workload صغيرًا، Deployment يدير replicas والتحديثات، Service يوفر عنوانًا ثابتًا للوصول، ConfigMap للإعدادات غير السرية، Secret للبيانات الحساسة، وIngress أو Gateway لإدارة HTTP routing. افهم owner references وlabels وselectors.

لا تستخدم Pod واحدًا ثابتًا كخادم دائم؛ صمم workload lifecycle وreplicas.

## 6. Scheduling وAvailability
Scheduler يختار node وفق الموارد والقيود. استخدم topology spread وanti-affinity عند الحاجة لتجنب وضع كل replicas في failure domain واحد. استخدم PodDisruptionBudget لتقليل أثر الصيانة، لكنه لا يحمي من كل أنواع الأعطال.

## 7. Health Probes
Startup probe تنتظر إقلاع التطبيق. Readiness تحدد هل يستقبل traffic. Liveness تكشف العملية العالقة. صمم endpoints مناسبة، ولا تجعل فشل dependency غير أساسية يؤدي إلى قتل كل pods.

## 8. Services وNetworking
Service يوفر اكتشافًا داخليًا وتوجيهًا إلى pods. Ingress/Gateway يدير الدخول الخارجي وTLS وrouting. استخدم NetworkPolicies لتقليل الاتصال بين namespaces/workloads. لا تعرض database أو admin service للعالم دون سبب.

## 9. Configuration وSecrets
افصل config عن image، واستخدم secret manager أو آلية secrets محمية. حدّث الأسرار ودوّرها، ولا تضعها في manifest عام أو logs. راجع صلاحيات service accounts وRBAC.

## 10. Persistent Storage
Containers قد تكون ephemeral؛ البيانات الدائمة تحتاج volume أو database managed. افهم PersistentVolume وPersistentVolumeClaim وStorageClass وbackup policies. لا تخزن state دائمة داخل filesystem container دون خطة.

## 11. Autoscaling
Horizontal Pod Autoscaler يعتمد على metrics مثل CPU أو custom metrics، لكن CPU وحده قد لا يعكس backlog. استخدم queue depth أو request rate عند الحاجة. ضع min/max replicas وcooldown وbudget. Cluster autoscaler يضيف nodes عند نقص السعة لكنه لا يحل كل bottlenecks.

## 12. Deployment Strategies
Rolling update يستبدل replicas تدريجيًا، وblue-green يشغل نسختين ثم يحول traffic، وcanary يوجه جزءًا من الحمل للإصدار الجديد. استخدم readiness وmetrics للتحقق، وخطة rollback. راعِ توافق schema قبل نشر إصدار جديد.

## 13. Security
استخدم least privilege وnon-root وread-only filesystem حيث أمكن، وقيّد Linux capabilities، وافحص الصور، ووقع artifacts، وحدد egress. لا تشارك service account بصلاحيات cluster-admin. حدّث Kubernetes وoperators وbase images.

## 14. Observability وOperations
اجمع logs وmetrics وtraces، وراقب pod restarts وOOM وCPU throttling وpending pods وnode pressure وdeployment failures. جهز runbooks وresource quotas وcost reports.

## تطبيق عملي: نشر خدمة stateless
أنشئ container لخدمة تجريبية، وشغّلها non-root مع requests/limits وreadiness/liveness probes. أنشئ Deployment وService داخليًا، ثم نفذ rolling update وrollback. تحقق أن secrets غير موجودة في image layers.

## معايير القبول
- image reproducible وغير root.
- لا secrets داخل image أو Git.
- requests/limits واقعية.
- readiness/liveness/startup probes صحيحة.
- service لا تعرض منافذ غير لازمة.
- storage الدائم منفصل عن container filesystem.
- autoscaling له limits وmetrics.
- rollout وrollback مختبران.
- RBAC وnetwork policies بأقل صلاحيات.

## أسئلة تحقق ذاتي
1. ما الفرق بين image وcontainer؟
2. ما الفرق بين Deployment وService؟
3. كيف تختلف readiness عن liveness؟
4. لماذا لا تخزن بيانات دائمة داخل container filesystem؟
5. لماذا لا يكفي CPU وحده للتوسع الآلي؟

**تنبيه نطاق:** هذا الكتاب لا يثبت أن Joker AI يعمل على Kubernetes أو أن المستخدم يحتاج تثبيته؛ اختيار المنصة قرار تشغيلي منفصل.
