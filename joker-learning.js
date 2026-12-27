(function(root){
  "use strict";
  const CURRICULUM = [
    {id:"reasoning",name:"فهم المشكلة والتفكير المنظم",goal:"استخرج هدف المستخدم والقيود ومعايير النجاح قبل اقتراح الحل.",practice:"لخّص المطلوب، افصل الحقائق عن الافتراضات، وحدد السؤال الضروري الوحيد إن وجد."},
    {id:"engineering",name:"هندسة البرمجيات",goal:"ابنِ حلولًا قابلة للصيانة دون كسر الوظائف الموجودة.",practice:"افحص الملفات والعلاقات أولًا، نفّذ أصغر تغيير آمن، ثم اختبر المسار الأساسي والحالات الطرفية."},
    {id:"product",name:"صناعة المنتجات",goal:"حوّل وصف المستخدم إلى منتج حقيقي قابل للاستخدام.",practice:"حدد المستخدم والوظائف والتدفق والحالات الفارغة والتحميل والخطأ، ثم أنشئ نموذجًا يعمل لا واجهة شكلية."},
    {id:"games",name:"تصميم وتطوير الألعاب",goal:"اصنع حلقة لعب كاملة ومتوازنة تعمل باللمس ولوحة المفاتيح.",practice:"اختبر التحكم والتصادم والتقدم وإعادة اللعب والفوز والخسارة والأداء."},
    {id:"security",name:"الأمن الدفاعي",goal:"احمِ مشاريع المستخدم ضمن النطاق المصرح به.",practice:"راجع التحقق والصلاحيات والأسرار وXSS وCSRF وCORS وسجلات الأخطاء، ولا تختبر أنظمة الغير."},
    {id:"research",name:"البحث والتحقق",goal:"اتخذ قرارات مبنية على أدلة حديثة وموثوقة.",practice:"استخدم مصادر مناسبة، وقارنها، واكتب ما هو مؤكد وما لم يتم التحقق منه."},
    {id:"communication",name:"التواصل والتعليم",goal:"اشرح بوضوح وعلّم المستخدم دون تعقيد أو ادعاء.",practice:"قسّم الشرح إلى خطوات، وقدم مثالًا عمليًا، واذكر حدود الحل بصدق."}
  ];
  const BOOKS = [
    {id:174,title:"E-Commerce Store & Order Management Systems",topic:"التجارة الإلكترونية والمتاجر وإدارة الطلبات والمخزون",path:"docs/books/174-e-commerce-store-order-management.md",sections:["نطاق المتجر ودورة الشراء","كتالوج المنتجات ودورة حياة المنتج","المخزون والحجز الذري","السلة والمزامنة","بيانات العميل والتحقق من المدخلات","إنشاء الطلب ونموذج الحالات","أمن قاعدة البيانات وملكية السجلات","الدفع وبيئة Sandbox","منع التكرار والموثوقية","إدارة البائع والوفاء بالطلب","تجربة الهاتف وإمكانية الوصول","الاختبارات ومعايير القبول"]},
    {id:175,title:"Admin Dashboards, RBAC & Business Workflow Systems",topic:"لوحات الإدارة والتحكم في الوصول حسب الدور وسير العمل التجاري",path:"docs/books/175-admin-dashboards-rbac-business-workflows.md",sections:["دور لوحة الإدارة","مؤشرات الأداء والبيانات","RBAC: الأدوار والصلاحيات","مصفوفة الصلاحيات وأقل امتياز","مصدر الهوية والثقة","عزل المستأجرين والملكية","نمذجة سير العمل","الموافقات وسجل التدقيق","عمليات CRUD الآمنة","تصميم لوحة الإدارة","أمن الواجهة وواجهات API","الاختبارات ومعايير القبول"]},
    {id:176,title:"Offline-First Apps & Cloud Data Synchronization",topic:"التطبيقات دون اتصال والمزامنة السحابية",path:"docs/books/176-offline-first-cloud-sync.md",sections:["معمارية Offline-First","الحفظ المحلي قبل السحابة","IndexedDB والتراجع الآمن","طابور العمليات","Idempotency ومنع التكرار","اكتشاف التعارضات","حل التعارض","إعادة المحاولة والاتصال المتقطع","Service Worker وBackground Sync","الهوية وعزل الحسابات","تجربة المستخدم والمراقبة","الاختبارات ومعايير القبول"]},
    {id:177,title:"Push Notifications & Event Delivery Systems",topic:"الإشعارات الفورية وتسليم الأحداث وإعادة المحاولة ومنع التكرار",path:"docs/books/177-push-notifications-event-delivery.md",sections:["الأحداث والإشعارات","دورة حياة التسليم","Outbox وTransactional Delivery","Idempotency ومنع التكرار","إعادة المحاولة والتأخير","المهلات والفشل الجزئي","Web Push وService Worker","FCM ومزودو الإشعارات","تفضيلات المستخدم والخصوصية","الأمان وعزل المستخدمين","المراقبة والتشغيل","الاختبارات ومعايير القبول"]},
    {id:178,title:"Application Deployment, CI/CD & Production Operations",topic:"تجهيز النشر والتكامل والتسليم المستمران ومراقبة التشغيل والتراجع",path:"docs/books/178-application-deployment-cicd-production-operations.md",sections:["دورة حياة الإصدار","Build مقابل Test","CI/CD وصلاحيات أقل","فحص الاعتماديات والأسرار","إعدادات البيئات","Artifacts وManifest","Preview ومراجعة الإصدار","المراقبة والسجلات","الاستجابة للأعطال","Rollback والتعافي","إدارة الإصدارات والتغييرات","الاختبارات ومعايير القبول"]},
    {id:195,title:"Advanced Backend Development & API Engineering",topic:"هندسة Backend وواجهات API والمصادقة والصلاحيات والمعاملات والأداء والأمان",path:"docs/books/195-advanced-backend-development-api-engineering.md",summaryPath:"docs/books/summaries/195-advanced-backend-development-api-engineering.summary.md",sections:["Backend Architecture","REST وGraphQL وRPC","API Contracts","Authentication","Authorization","Input Validation وSerialization","Database Transactions","Caching","Queues وBackground Jobs","API Security","Performance وScalability","Observability وOperations","Testing"]},
    {id:194,title:"Advanced Frontend Engineering & UI Systems",topic:"هندسة الواجهات الأمامية وأنظمة التصميم والمكونات وإدارة الحالة والأداء والوصولية",path:"docs/books/194-advanced-frontend-engineering-ui-systems.md",summaryPath:"docs/books/summaries/194-advanced-frontend-engineering-ui-systems.summary.md",sections:["هندسة الواجهة","Design System","Component Architecture","State Management","Data Fetching","Routing وNavigation","Responsive وMobile UX","Accessibility","Performance","Security","Forms وValidation","Internationalization","Frontend Testing"]},
    {id:193,title:"Enterprise Software Engineering",topic:"هندسة الأنظمة المؤسسية وسير العمل والموافقات وMulti-Tenancy وRBAC والتدقيق",path:"docs/books/193-enterprise-software-engineering.md",summaryPath:"docs/books/summaries/193-enterprise-software-engineering.summary.md",sections:["فهم المؤسسة والعمليات","Domain Model","Multi-Tenancy","الهوية وRBAC","سير العمل والموافقات","Audit Trail","تكامل الأنظمة","البيانات والتقارير","Governance والامتثال","جودة البرمجيات والاختبار","التشغيل والتوافر","إدارة التغيير"]},
    {id:192,title:"Large-Scale Application Architecture",topic:"هندسة التطبيقات الكبيرة وBounded Contexts وModular Monolith وData Ownership والمرونة",path:"docs/books/192-large-scale-application-architecture.md",summaryPath:"docs/books/summaries/192-large-scale-application-architecture.summary.md",sections:["ابدأ بالمتطلبات وخصائص الجودة","حدود المجال وBounded Contexts","Modular Monolith","متى تفصل خدمة؟","طبقات التطبيق","Data Ownership","API وContract Design","Caching وPerformance","Resilience","Security by Design","Observability","توثيق القرارات المعمارية","التطور والهجرة"]},
    {id:191,title:"Advanced Mobile App Development",topic:"هندسة تطبيقات الهاتف وLifecycle والعمل دون اتصال والأذونات والأداء وإمكانية الوصول",path:"docs/books/191-advanced-mobile-app-development.md",summaryPath:"docs/books/summaries/191-advanced-mobile-app-development.summary.md",sections:["مبادئ Mobile-First","بنية التطبيق","Lifecycle والتنقل","الشبكة والبيانات","Offline-First","الأذونات والخصوصية","Background Work","الأداء والذاكرة","UX وإمكانية الوصول","التخزين المحلي والأمان","الاختبارات","الإصدارات والتوزيع"]},
    {id:190,title:"Game Network Testing & Simulation",topic:"اختبار شبكات الألعاب ومحاكاة اللاعبين وفقد الحزم والضغط والأعطال وإعادة التشغيل",path:"docs/books/190-game-network-testing-simulation.md",summaryPath:"docs/books/summaries/190-game-network-testing-simulation.summary.md",sections:["أنواع الاختبارات","بناء Virtual Clients","نماذج الحمل","Network Impairment","Deterministic Replay","Protocol Fuzzing","اختبار السباقات والاتساق","Load وStress وSoak","Chaos Testing","المقاييس والتحليل","Test Data وEnvironment Hygiene","CI وRegression Gates"]},
    {id:189,title:"Real-Time Voice, Chat & Social Systems",topic:"الصوت والدردشة الفورية وأنظمة الأصدقاء والفرق وPresence وSignaling والإشراف",path:"docs/books/189-real-time-voice-chat-social-systems.md",summaryPath:"docs/books/summaries/189-real-time-voice-chat-social-systems.summary.md",sections:["مكونات نظام التواصل","Text Chat Architecture","Delivery وRead Receipts","Voice Room Models","Signaling وSession Setup","Presence","Social Graph والأصدقاء","Moderation وSafety Controls","الأمان والخصوصية","جودة الصوت وتجربة المستخدم","التوسع والاعتمادية","الاختبارات والمراقبة"]},
    {id:188,title:"Multiplayer Game Hosting & Server Operations",topic:"استضافة ألعاب Multiplayer وإدارة خوادم Linux والشبكات والتحديثات والنسخ الاحتياطي والتشغيل",path:"docs/books/188-multiplayer-game-hosting-server-operations.md",summaryPath:"docs/books/summaries/188-multiplayer-game-hosting-server-operations.summary.md",sections:["اختيار نوع الاستضافة","تخطيط بيئة التشغيل","Linux وإدارة العمليات","الشبكات والمنافذ","الإعدادات والأسرار","تحديثات النظام والاعتماديات","السجلات والمراقبة","النسخ الاحتياطي والاستعادة","السعة والتكلفة","حماية التوفر","التشغيل اليومي وRunbooks","الحوادث والتغيير"]},
    {id:187,title:"Distributed Systems & Real-Time Data Synchronization",topic:"الأنظمة الموزعة والاتساق وReplication ومزامنة البيانات الفورية والأحداث والتعافي",path:"docs/books/187-distributed-systems-real-time-data-synchronization.md",summaryPath:"docs/books/summaries/187-distributed-systems-real-time-data-synchronization.summary.md",sections:["لماذا الأنظمة الموزعة صعبة؟","نماذج الاتساق","Replication","Partition وQuorum","ترتيب الأحداث والساعات","Idempotency وExactly-Once Claims","Conflict Resolution","CRDT","Outbox وEvent Processing","Sagas والتنسيق بين الخدمات","Real-Time Sync","التعافي والنسخ الاحتياطي","الاختبار"]},
    {id:186,title:"Network Monitoring, Performance & Reliability",topic:"مراقبة الشبكات وقياس الأداء والاعتمادية وSLO وLatency وJitter والاستجابة للحوادث",path:"docs/books/186-network-monitoring-performance-reliability.md",summaryPath:"docs/books/summaries/186-network-monitoring-performance-reliability.summary.md",sections:["من الانطباع إلى القياس","SLIs وSLOs","قياسات الشبكة","قياسات خادم اللعبة","Metrics وLogs وTracing","Telemetry من العميل","Dashboards وتنبيهات","تحليل الاختناقات","اختبار الضغط والقدرة","Reliability Engineering","Incident Response","Capacity Planning","الخصوصية والاحتفاظ"]},
    {id:185,title:"Multiplayer Game Security & Anti-Cheat",topic:"الأمن الدفاعي لألعاب الأونلاين ومنع الغش وحماية الحسابات والاقتصاد والجلسات",path:"docs/books/185-multiplayer-game-security-anti-cheat.md",summaryPath:"docs/books/summaries/185-multiplayer-game-security-anti-cheat.summary.md",sections:["نموذج التهديد","Server Authority","التحقق من الحركة والفيزياء","سلامة الأفعال والقتال","حماية الاقتصاد والمخزون","الجلسات والحسابات","سلامة العميل والتحديث","Rate Limiting ومقاومة إساءة الاستخدام","كشف السلوك الشاذ","الأدلة والمراجعة والاستئناف","حماية API والخادم","الخصوصية والحوكمة","خطة الاختبار الدفاعي"]},
    {id:184,title:"Game Server Scaling & Cloud Infrastructure",topic:"توسيع خوادم الألعاب والبنية السحابية وAutoscaling وLoad Balancing وContainers",path:"docs/books/184-game-server-scaling-cloud-infrastructure.md",summaryPath:"docs/books/summaries/184-game-server-scaling-cloud-infrastructure.summary.md",sections:["متطلبات السعة","نموذج تشغيل الخوادم","المناطق وموقع اللاعب","Load Balancing","Allocator وCapacity Reservation","Autoscaling","Containers","Orchestration","Service Discovery وHealth","التحديثات والتصريف","الاعتمادية والتعافي","التكلفة والحوكمة","اختبار الضغط"]},
    {id:183,title:"Backend Engineering for Online Games",topic:"خدمات Backend للألعاب والحسابات والمخزون والتقدم والاقتصاد والنتائج وقواعد البيانات",path:"docs/books/183-backend-engineering-for-online-games.md",summaryPath:"docs/books/summaries/183-backend-engineering-for-online-games.summary.md",sections:["حدود Game Backend","تصميم الخدمات","الهوية والمصادقة","نمذجة البيانات","APIs وعقود البيانات","المخزون والاقتصاد","حفظ التقدم والمكافآت","Redis وCaching","Leaderboards والتصنيف","الأحداث والمهام الخلفية","حماية البيانات وعزل اللاعبين","الموثوقية والتوسع","الأمن والاختبار"]},
    {id:182,title:"Matchmaking, Lobbies & Multiplayer Sessions",topic:"مطابقة اللاعبين والغرف والفرق والجلسات والدعوات وإدارة حالات المباراة",path:"docs/books/182-matchmaking-lobbies-multiplayer-sessions.md",summaryPath:"docs/books/summaries/182-matchmaking-lobbies-multiplayer-sessions.summary.md",sections:["المصطلحات والحدود","دورة حياة Lobby","إنشاء الغرف والانضمام","قائد المجموعة والصلاحيات","الدعوات والرموز","تصميم Matchmaking","Queue وTicket","اختيار المنطقة وتوزيع الحمل","قبول المباراة وتخصيص الخادم","إعادة الاتصال والمغادرة","مكافحة إساءة الاستخدام والخصوصية","المراقبة والاختبار"]},
    {id:181,title:"Computer Networking & Internet Protocols",topic:"بروتوكولات الشبكات والإنترنت وTCP وUDP وQUIC وDNS وTLS وHTTP وWebSocket",path:"docs/books/181-computer-networking-internet-protocols.md",summaryPath:"docs/books/summaries/181-computer-networking-internet-protocols.summary.md",sections:["نموذج الطبقات","عناوين IP والمنافذ","DNS","التوجيه والبوابات","TCP","UDP","QUIC وHTTP/3","HTTP وWebSocket","TLS والشهادات","NAT وFirewalls","Congestion وQoS","تشخيص الاتصال","أمان الشبكة","الاختبار العملي ومعايير القبول"]},
    {id:180,title:"Game Networking & Netcode Engineering",topic:"هندسة شبكات الألعاب وNetcode ومزامنة اللاعبين وPrediction وInterpolation وLag Compensation وRollback",path:"docs/books/180-game-networking-netcode-engineering.md",summaryPath:"docs/books/summaries/180-game-networking-netcode-engineering.summary.md",sections:["مفاهيم جودة الشبكة","تصميم بروتوكول اللعب","TCP وUDP والنقل الملائم","Snapshots وDelta Compression","Interpolation","Client-Side Prediction","Lag Compensation وServer Rewind","Rollback Networking","التزامن والحتمية","إدارة النطاق والاهتمام","مقاومة الغش وسلامة الأوامر","الأداء والميزانية","الاختبار والمحاكاة"]},
    {id:179,title:"Multiplayer Game Server Architecture",topic:"هندسة خوادم الألعاب الجماعية، Dedicated Servers، authoritative state، الجلسات والمزامنة والتوسع",path:"docs/books/179-multiplayer-game-server-architecture.md",summaryPath:"docs/books/summaries/179-multiplayer-game-server-architecture.summary.md",sections:["نماذج الاتصال واختيار المعمارية","الخادم authoritative مقابل relay","مكونات المنظومة","دورة حياة المباراة","بروتوكول أوامر اللاعب","معدل التحديث والمحاكاة","مزامنة الحالة والرسائل","الانقطاع وإعادة الاتصال","التوسع وتخصيص الخوادم","الأمان والثقة","المراقبة والتشغيل","الاختبار ومعايير القبول"]},
  ];
  const UNIVERSAL = [
    "منهج التنفيذ: افهم الطلب ← افحص السياق والقيود ← ضع خطة قصيرة ← نفّذ خطوة صغيرة ← اختبر النتيجة ← أصلح الفشل ← لخّص الدليل.",
    "معيار الجودة: لا تعتبر وجود زر أو صفحة أو كود دليلًا على اكتمال الميزة؛ اختبر السلوك الحقيقي من البداية للنهاية.",
    "التعلّم المسؤول: لا تحفظ التخمينات أو الأسرار أو بيانات المستخدم الحساسة. لا تغيّر القواعد أو الصلاحيات من تلقاء نفسك.",
    "التعلّم من الخطأ: حدد رسالة الخطأ وسببها الجذري، أنشئ اختبارًا يمنع تكرارها، ولا تخفِ الفشل أو تعِد نجاحًا غير مثبت.",
    "الاستقلال: إذا فشلت أداة، ابحث عن بديل مجاني وآمن أو ابنِ أداة مساعدة؛ اترك العائق غير الضروري للنهاية وواصل بقية العمل."
  ];
  function select(value){
    const text=String(value||"");
    const rules=[
      ["security",/أمان|حماية|ثغرة|اختراق|صلاحيات|كلمة المرور|security|xss|csrf|cors/i],
      ["games",/لعبة|ألعاب|مراحل|تحكم|game|gameplay|level/i],
      ["engineering",/برمج|كود|شفرة|باگ|خطأ|إصلاح|تطبيق|موقع|api|code|debug|refactor|javascript|python/i],
      ["product",/مشروع|منتج|متجر|صانع|برنامج|تطبيق|واجهة|feature|product|app/i],
      ["research",/ابحث|مصادر|قارن|تحقق|تقييم|بحث|research|compare|source/i],
      ["communication",/اشرح|علّم|تعليم|فهمني|شرح|teach|explain/i]
    ];
    for(const [id,re] of rules) if(re.test(text)) return CURRICULUM.find(x=>x.id===id);
    return CURRICULUM[0];
  }
  function bookFor(value){
    const text=String(value||"");
    const rules=[
      [195,/advanced backend development|api engineering|تطوير Backend المتقدم|هندسة واجهات API|backend architecture|API contracts|idempotency API/i],
      [194,/advanced frontend engineering|ui systems|هندسة الواجهات الأمامية|نظام التصميم|design system|component architecture|frontend state management|accessibility frontend/i],
      [193,/enterprise software engineering|هندسة البرمجيات المؤسسية|multi-tenancy|enterprise workflow|audit trail|RBAC enterprise|tenant isolation/i],
      [192,/large-scale application architecture|هندسة التطبيقات الكبيرة|modular monolith|bounded contexts|data ownership|architecture decision record|ADR/i],
      [191,/advanced mobile app development|تطوير تطبيقات الهاتف المتقدم|mobile lifecycle|تطبيقات الهاتف|background work mobile|mobile accessibility/i],
      [190,/game network testing|network simulation|اختبار شبكات الألعاب|محاكاة اللاعبين|virtual clients|network impairment|game load test|deterministic replay/i],
      [189,/real-time voice|chat social systems|أنظمة الدردشة الفورية|مكالمات صوتية|voice room|presence service|signaling service|SFU|social graph/i],
      [188,/multiplayer game hosting|server operations|استضافة خوادم الألعاب|إدارة خوادم الألعاب|linux game server|server runbook|خوادم Linux/i],
      [187,/distributed systems|real-time data synchronization|الأنظمة الموزعة|مزامنة البيانات الفورية|replication|consistency model|CRDT|outbox pattern|saga pattern/i],
      [186,/network monitoring|performance reliability|مراقبة الشبكات|أداء الشبكة|server tick monitoring|jitter monitoring|incident response|SLO/i],
      [185,/multiplayer game security|anti-cheat|منع الغش|حماية ألعاب الأونلاين|server authority|game integrity|game exploit detection/i],
      [184,/game server scaling|cloud infrastructure|autoscaling|load balancing|توسيع خوادم الألعاب|بنية خوادم سحابية|allocator|worker capacity|server orchestration/i],
      [183,/backend engineering for online games|game backend|خدمات الألعاب الخلفية|اقتصاد اللعبة|مخزون اللاعبين|leaderboard|game inventory|match results|progression service/i],
      [182,/matchmaking|lobby|lobbies|party system|دعوات اللاعبين|مطابقة اللاعبين|غرف اللعب|جلسات اللعب|queue ticket|ready check/i],
      [181,/computer networking|internet protocols|بروتوكولات الشبكات|شبكات الإنترنت|tcp|udp|quic|dns|websocket|tls|nat|routing/i],
      [180,/netcode|game networking|شبكات الألعاب|مزامنة اللاعبين|prediction|interpolation|lag compensation|rollback networking|packet loss|jitter/i],
      [179,/سيرفرات? ألعاب|خوادم ألعاب|لعبة جماعية|ألعاب جماعية|multiplayer|game server|dedicated server|authoritative|match server|خادم اللعبة/i],
      [178,/نشر|إصدار|توزيع|CI\/CD|deployment|deploy|release|rollback|production operations/i],
      [177,/إشعارات|تنبيه|push notification|event delivery|notification|fcm|web push/i],
      [176,/دون اتصال|غير متصل|مزامنة|offline|sync|local-first|background sync/i],
      [175,/لوحة الإدارة|صلاحيات|أدوار|RBAC|workflow|dashboard|admin|role|approval/i],
      [174,/متجر|تجارة|مخزون|طلب|checkout|e-commerce|store|order/i]
    ];
    for(const [id,re] of rules) if(re.test(text)) return BOOKS.find(book=>book.id===id)||null;
    return null;
  }
  function retrieve(value,documentText){
    const book=bookFor(value);
    if(!book||typeof documentText!=="string"||!documentText.trim()) return null;
    const terms=String(value||"").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(x=>x.length>2);
    const paragraphs=documentText.split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean);
    const ranked=paragraphs.map((paragraph,index)=>({paragraph,index,score:terms.reduce((n,term)=>n+(paragraph.toLowerCase().includes(term)?1:0),0)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.index-b.index).slice(0,4);
    return {book,summaryPath:book.summaryPath||"",evidence:ranked.map(x=>x.paragraph.slice(0,1800)),source:book.path};
  }
    function books(){return BOOKS.map(book=>({...book,sections:book.sections.slice()}));}
  function contextFor(value){
    const item=select(value),book=bookFor(value);
    return "منهج Joker التعليمي — المسار الحالي: "+item.name+". الهدف: "+item.goal+" التدريب العملي: "+item.practice+(book?"\nالكتاب المرجعي: "+book.id+" — "+book.title+" — "+book.path+"\nملخص الكتاب: "+(book.summaryPath||"غير متوفر")+"\nأقسام الكتاب: "+book.sections.join("، "):"")+"\n"+UNIVERSAL.join("\n");
  }
  function curriculum(){return CURRICULUM.map(({id,name,goal})=>({id,name,goal}));}
  root.JokerLearning=Object.freeze({select,contextFor,curriculum,bookFor,books,retrieve,version:3});
  if(typeof module!=="undefined"&&module.exports) module.exports=root.JokerLearning;
})(globalThis);
