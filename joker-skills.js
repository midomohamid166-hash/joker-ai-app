(function(root){
  "use strict";
  const RULES = [
    {id:"security",label:"مراجع الأمن الدفاعي",patterns:[/\b(?:security|vulnerability|xss|cors|csp|csrf|auth|penetration|cyber)\b/i,/أمان|حماية|ثغرة|اختراق|صلاحيات|تسجيل الدخول|كلمة المرور|هكر|سيبراني/],guide:"راجع النطاق والتفويض أولًا، ثم حلل الإعدادات والثغرات دفاعيًا. لا تنفذ استغلالًا أو وصولًا غير مصرح به."},
    {id:"coding",label:"مهندس البرمجيات",patterns:[/\b(?:code|coding|debug|refactor|api|javascript|typescript|python|html|css|sql|git)\b/i,/برمج|كود|شفرة|خطأ|باگ|ديباج|إصلاح|اصلح|موقع|تطبيق|برنامج|api|قاعدة بيانات/],guide:"افحص الملفات والعلاقات قبل التعديل، وحافظ على السلوك القائم، ونفذ تغييرات صغيرة واختبارات قابلة للتشغيل."},
    {id:"game",label:"مصمم ومهندس الألعاب",patterns:[/\b(?:game|gameplay|level|unity|godot|unreal)\b/i,/لعبة|ألعاب|مراحل|شخصية|تحكم|جيم/],guide:"صمم حلقة لعب قابلة للاكتمال، واختبر التحكم والتقدم والفوز والخسارة وإعادة اللعب."},
    {id:"design",label:"مصمم تجربة وواجهة",patterns:[/\b(?:ui|ux|design|layout|responsive|accessibility)\b/i,/صمم|تصميم|شكل|ألوان|واجهة|تجربة المستخدم|موبايل|متجاوب/],guide:"راعِ وضوح التسلسل البصري والتباين وRTL واللمس وإمكانية الوصول وحالات التحميل والخطأ."},
    {id:"research",label:"باحث ومحلل",patterns:[/\b(?:research|compare|sources|latest|evaluate|investigate)\b/i,/ابحث|قارن|مصادر|آخر|حديث|حلل|حلّل|تقييم|دراسة/],guide:"افصل الحقائق عن الافتراضات، واستند إلى مصادر موثوقة وحديثة، ولا تختلق بيانات."},
    {id:"intelligence",label:"مركز الذكاء والسياق",patterns:[/ذاكرة|سياق|افتكر|تذكر|intelligence hub|context|memory/i],guide:"استرجع السياق المسموح والمناسب للمهمة، واحترم طلبات النسيان والخصوصية."},
    {id:"academy",label:"التعلم والتدريب",patterns:[/تعلم|اتعلم|درّب|درب|علمني|تدريب|academy|learn|training/i],guide:"حوّل المعرفة إلى درس وتمرين قابل للتحقق، ولا تدّع أن النموذج تدرب ذاتيًا."},
    {id:"offline",label:"العمل دون اتصال",patterns:[/بدون انترنت|دون اتصال|اوفلاين|offline|local model/i],guide:"حدد الوظائف المحلية المتاحة فعليًا، وأظهر بوضوح ما يحتاج اتصالًا أو نموذجًا مثبتًا."},
    {id:"experts",label:"تنسيق الخبراء",patterns:[/فريق خبراء|عدة وكلاء|وكلاء|expert team|multi.?agent/i],guide:"قسّم المهمة إلى أدوار متخصصة قابلة للمراجعة، ولا توحِ بوجود وكلاء مستقلين غير موصولين."},
    {id:"visual-builder",label:"البناء المرئي",patterns:[/بناء مرئي|اسحب وافلت|visual builder|drag.?and.?drop/i],guide:"اجعل التعديلات المرئية قابلة للمعاينة والتراجع والتصدير."},
    {id:"quality",label:"فحص الجودة",patterns:[/جودة|راجع الكود|quality|lint|review code/i],guide:"افحص الصحة والأمان وسهولة الاستخدام والأداء، واربط كل نتيجة بدليل."},
    {id:"project-management",label:"إدارة المشاريع",patterns:[/إدارة المشروع|خطة المشروع|مهام المشروع|project management|milestone/i],guide:"حوّل الهدف إلى مهام واعتماديات ومعايير قبول وحالة تنفيذ واضحة."},
    {id:"skills-store",label:"إدارة المهارات",patterns:[/مهارة جديدة|إضافة مهارة|skills store|install skill/i],guide:"تحقق من مصدر المهارة وصلاحياتها وتوافقها قبل تفعيلها."},
    {id:"voice",label:"التحكم الصوتي",patterns:[/صوت|بالصوت|اتكلم|voice|speech|microphone/i],guide:"اطلب إذن الميكروفون بوضوح، وأظهر حالة التسجيل ولا تسجل في الخلفية دون علم المستخدم."},
    {id:"automation",label:"الأتمتة",patterns:[/أتمتة|تلقائي|جدولة تنفيذ|automation|automate/i],guide:"اعرض خطة التنفيذ والصلاحيات، واطلب تأكيدًا قبل الأفعال الحساسة أو الخارجية."},
    {id:"backup",label:"النسخ والاستعادة",patterns:[/نسخة احتياطية|استعادة|باك اب|backup|restore/i],guide:"تحقق من سلامة النسخة وتاريخها وإمكانية الاستعادة قبل استبدال أي بيانات."},
    {id:"multi-device",label:"تعدد الأجهزة",patterns:[/مزامنة الأجهزة|أكثر من جهاز|multi.?device|sync devices/i],guide:"حل تعارضات المزامنة مع الحفاظ على ملكية البيانات وعزل الحسابات."},
    {id:"vision",label:"الرؤية وفهم الصور",patterns:[/صورة|صور|افهم الصورة|حلل الصورة|vision|image understanding/i],guide:"صف ما يظهر فقط، وميّز الملاحظة عن الاستنتاج، واحترم خصوصية الأشخاص."},
    {id:"debugger",label:"تصحيح الأخطاء",patterns:[/تصحيح الأخطاء|تتبع الخطأ|debugger|stack trace|runtime error/i],guide:"أعد إنتاج المشكلة، وحدد السبب الجذري، وأضف اختبار منع رجوعها."},
    {id:"analytics",label:"التحليلات",patterns:[/تحليلات|إحصائيات|مؤشرات الأداء|analytics|metrics|dashboard/i],guide:"اعرض مصدر البيانات والفترة وطريقة الحساب، ولا تعرض أرقامًا وهمية."},
    {id:"command-center",label:"مركز التحكم",patterns:[/مركز التحكم|لوحة التحكم|command center|control center/i],guide:"اعرض حالة الأنظمة والإجراءات المسموحة والتنبيهات دون إظهار أسرار."},
    {id:"device-lab",label:"مختبر الأجهزة",patterns:[/مختبر الأجهزة|اختبر الهاتف|مواصفات الجهاز|device lab|device test/i],guide:"اجمع أقل قدر لازم من معلومات الجهاز وبموافقة المستخدم، وراعِ قيود العتاد."},
    {id:"translator",label:"مترجم الشيفرات",patterns:[/ترجم الكود|تحويل لغة برمجة|code translator|port code/i],guide:"حافظ على السلوك والواجهات، واذكر الفروق والاعتماديات واختبارات التكافؤ."},
    {id:"inspiration",label:"تحويل الأفكار",patterns:[/عندي فكرة|حوّل الفكرة|حول الفكرة|inspiration|idea to app/i],guide:"استخرج المشكلة والجمهور والوظائف ومعايير القبول قبل توليد النموذج."},
    {id:"global",label:"الدعم العالمي",patterns:[/ترجمة|لغات متعددة|دعم اللغات|multilingual|i18n|localization/i],guide:"راعِ اللغة والاتجاه والتنسيق المحلي وإمكانية الوصول دون كسر RTL."},
    {id:"files",label:"إدارة الملفات",patterns:[/ملفات|مجلدات|إدارة الملفات|file manager|organize files/i],guide:"اعرض معاينة قبل النقل أو الحذف، وتحقق من المسارات والصلاحيات."},
    {id:"scheduler",label:"الجدولة",patterns:[/جدول|موعد|ذكّرني|تذكير|scheduler|schedule|reminder/i],guide:"أكد المنطقة الزمنية والموعد، وبيّن ما إذا كان التذكير قد تم إنشاؤه فعليًا."},
    {id:"accessibility",label:"إمكانية الوصول",patterns:[/إمكانية الوصول|قارئ الشاشة|تكبير الخط|accessibility|screen reader/i],guide:"تحقق من لوحة المفاتيح والتباين وتسميات العناصر وتقليل الحركة."},
    {id:"export",label:"التصدير",patterns:[/صدّر|تصدير|تحميل المشروع|export|download project/i],guide:"تحقق من وجود الملف وسلامته وامتداده قبل تقديم رابط تنزيل."},
    {id:"self-check",label:"الفحص الذاتي",patterns:[/افحص نفسك|اختبر نفسك|فحص ذاتي|self.?check|self.?test/i],guide:"شغّل اختبارات محددة وسجّل النتائج والفشل، ولا تمنح نفسك حالة نجاح بلا دليل."},
    {id:"store",label:"المتجر",patterns:[/المتجر|منتج|سلة|طلب شراء|store|cart|checkout/i],guide:"تحقق من السعر والمخزون وهوية المشتري وعزل بيانات البائعين قبل تسجيل الطلب."},
    {id:"media",label:"استوديو الوسائط",patterns:[/فيديو|صورة بالذكاء|توليد الصور|توليد الفيديو|video generation|image generation/i],guide:"تحقق من توفر المزود والمفتاح والتكلفة والحدود قبل بدء أي توليد."}
  ];
  const GENERAL={id:"general",label:"مساعد عام",guide:"افهم الهدف والقيود، وقسّم المهمة إلى خطوات قابلة للتحقق."};
  function matches(value){
    const text=String(value||"").trim();
    if(!text)return [];
    return RULES.map((rule,index)=>({rule,index,score:rule.patterns.reduce((n,p)=>n+(p.test(text)?1:0),0)}))
      .filter(x=>x.score>0).sort((a,b)=>{
        const boost=rule=>{
          if(rule.id==="security"&&/أمان|حماية|ثغرة|اختراق|صلاحيات|تسجيل الدخول|كلمة المرور|هكر|سيبراني|security|vulnerability|xss|cors|csp|csrf|auth|penetration|cyber/i.test(text))return 10;
          if(rule.id==="vision"&&/صورة|صور|الصورة|الصور|image|vision/i.test(text))return 10;
          return 0;
        };
        return (b.score+boost(b.rule))-(a.score+boost(a.rule))||a.index-b.index;
      }).map(x=>x.rule);
  }
  function classify(value){const found=matches(value);const rule=found[0]||GENERAL;return {id:rule.id,label:rule.label,guide:rule.guide};}
  function classifyAll(value){return matches(value).map(rule=>({id:rule.id,label:rule.label,guide:rule.guide}));}
  function get(id){const rule=RULES.find(item=>item.id===String(id));return rule?{id:rule.id,label:rule.label,guide:rule.guide}:null;}
  function list(){return RULES.map(({id,label})=>({id,label}));}
  function contextFor(value){
    const found=matches(value);
    const selected=found.length?found.slice(0,3):[GENERAL];
    return "توجيه مهارات جوكر للمهمة الحالية: "+selected.map(x=>x.label+" ("+x.id+"): "+x.guide).join(" | ")+" هذه إرشادات توجيه وليست ادعاءً بوجود وكلاء أو أدوات منفصلة مكتملة.";
  }
  root.JokerSkills=Object.freeze({classify,classifyAll,contextFor,get,list,count:RULES.length});
})(globalThis);
