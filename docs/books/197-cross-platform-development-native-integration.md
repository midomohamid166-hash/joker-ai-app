# Book 197 — Cross-Platform Development & Native Integration

**المجال:** تطوير تطبيقات متعددة المنصات وربط واجهات مشتركة بقدرات Android وiOS الأصلية.  
**الهدف:** اختيار استراتيجية cross-platform مناسبة، وبناء تكامل native آمن ومستقر دون إخفاء الفروق بين المنصات.

## مخرجات التعلم
- مقارنة native وFlutter وReact Native وCapacitor/PWA.
- اختيار shared code مقابل platform-specific code.
- تصميم native bridges وplugins.
- التعامل مع permissions وstorage وbackground tasks.
- إدارة lifecycle والروابط العميقة والإشعارات.
- اختبار الأداء والتوافق بين المنصات.
- بناء release pipeline لكل منصة.

## 1. استراتيجيات Cross-Platform
Native يمنح تحكمًا مباشرًا وأفضل تكامل مع المنصة، لكنه يتطلب قواعد كود منفصلة. Flutter يقدم rendering موحدًا وDart. React Native يستخدم JavaScript/TypeScript مع native views. Capacitor يغلّف web app ويتيح plugins للقدرات الأصلية. PWA تبقى ضمن قدرات المتصفح وحدوده.

لا توجد تقنية واحدة أفضل دائمًا. قارن خبرة الفريق، الأداء، حجم التطبيق، plugins، الوصول إلى hardware، دعم الخلفية، وتكلفة الصيانة.

## 2. ما الذي يُشارك وما الذي يُخصص؟
شارك domain logic وvalidation وAPI contracts والتصميم العام حيث يكون ذلك عمليًا. خصص navigation وpermissions وfile access وbackground execution وpush notifications عندما تختلف قواعد النظام.

لا تفرض abstraction تخفي سلوكًا مهمًا. واجهة موحدة يجب أن توضح capability unsupported أو permission denied بدل إرجاع نجاح شكلي.

## 3. Architecture Layers
استخدم طبقة UI، وdomain/use cases، وdata repositories، وplatform adapters. اجعل استدعاء native capability خلف interface واضح، مع implementation لكل منصة. لا تستدعِ native APIs مباشرة من كل شاشة.

## 4. Native Bridges
bridge ينقل بيانات وأوامر بين runtime المشترك والمنصة الأصلية. عرّف schema وtypes وأخطاء ومهلات. تحقق من حجم payload، وتجنب تمرير كائنات كبيرة أو دورات مرجعية. لا تثق في بيانات native event دون تحقق.

اجعل bridge calls asynchronous عندما تتطلب العملية ذلك، وحدد سلوك cancellation وprocess death.

## 5. Permissions
Android وiOS يختلفان في أنواع الأذونات وتوقيت الطلب وسلوك الرفض. اطلب الإذن عند استخدام الميزة، واشرح الغرض، وتعامل مع limited access وdenied وpermanently denied. لا تفترض أن granted سابقًا يعني أنه ما زال granted.

لا تطلب صلاحيات شاملة للصور أو الموقع أو الملفات عندما يكفي picker أو permission أضيق.

## 6. Files وStorage
استخدم platform storage APIs المناسبة، وراعِ scoped storage وsandboxing. تحقق من الملفات المستوردة بالحجم والتوقيع والنوع. لا تعتمد على path ثابت أو امتداد فقط. احفظ الأسرار في Keychain/Keystore أو secure storage موثوق.

## 7. Background Execution
قد يوقف النظام التطبيق ويؤجل المهام. استخدم WorkManager أو BackgroundTasks أو آلية المنصة الملائمة للمهام المؤجلة. لا تعتمد على WebView أو JavaScript timer كعامل دائم في الخلفية. اجعل العمليات resumable وidempotent مع checkpoint محلي.

## 8. Push Notifications وDeep Links
الإشعار قد يصل متأخرًا أو مكررًا أو لا يصل. اعتبره إشارة لجلب حالة من الخادم، لا مصدر حقيقة. تحقق من deep link والهوية والصلاحية قبل فتح محتوى خاص. لا تضع access token في رابط.

## 9. UI وPlatform Conventions
حافظ على هوية المنتج المشتركة مع احترام أنماط التنقل والإيماءات ولوحات المفاتيح ومناطق الأمان. اختبر RTL وfont scaling وdark mode وreduced motion. لا تجعل واجهة واحدة تتصرف بشكل غريب لمجرد مشاركة الكود.

## 10. Performance
قِس startup وframe time وmemory وbridge latency. تجنب serializing payloads كبيرة عبر bridge. استخدم native modules للمهام الثقيلة إذا كان ذلك ضروريًا، مع توثيق سبب عدم استخدام shared code.

## 11. Compatibility وPlugin Governance
تحقق من دعم plugin لإصدارات OS والأجهزة المطلوبة. راجع الصيانة والترخيص والأذونات والاعتماديات قبل إضافته. ضع abstraction بديلة عند عدم دعم capability على منصة معينة.

## 12. Testing
اختبر كل منصة على محاكي وجهاز حقيقي عند الإمكان. غطِ permission states وbackground/resume وfile picker وpush/deep links وrotation وoffline. اختبر bridge contract ونسخ plugin وOS version.

## 13. Release Engineering
لكل منصة signing وbundle identifiers وversioning ومتطلبات متجر. خزّن signing credentials في secure CI secrets. اختبر staged rollout وcrash reports وrollback أو hotfix strategy. لا تشارك مفاتيح التوقيع في Git.

## تطبيق عملي: Native File Picker
أنشئ interface موحدًا لاختيار صورة. نفّذها عبر plugin/native API، وتعامل مع cancel وpermission denial وfile too large وunsupported type. اختبرها على Android وiOS، وتأكد أن التطبيق لا يحتاج broad storage permission.

## معايير القبول
- قرار التقنية موثق وفق متطلبات حقيقية.
- shared logic منفصل عن platform adapters.
- bridge contracts typed ومختبرة.
- permissions أقل صلاحية وبوقت الطلب.
- background work قابل للاستئناف.
- deep links لا تتجاوز authorization.
- الأداء مقاس على أجهزة فعلية.
- release signing آمن لكل منصة.

## أسئلة تحقق ذاتي
1. متى تختار native بدل cross-platform؟
2. ما البيانات التي ينبغي ألا تمر عبر bridge؟
3. لماذا لا يمكن الاعتماد على background timers؟
4. كيف تتعامل مع permission denial في منصة واحدة؟
5. لماذا يجب اختبار plugin على إصدار OS فعلي؟

**تنبيه نطاق:** هذا الكتاب لا يثبت أن Joker AI يمتلك تطبيقًا منشورًا على Android وiOS أو أن كل plugin متاح في بيئة المستخدم.
