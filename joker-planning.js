(function(root,factory){
  "use strict";
  const api=factory();
  root.JokerPlanning=api;
  if(typeof module==="object"&&module.exports)module.exports=api;
})(globalThis,function(){
  "use strict";
  const VERSION="1.0.0";
  const LIMIT=5000;
  const RISK_RULES=[
    {id:"production",label:"تغيير Production أو بيئة الإنتاج",re:/(?:production|prod\b|بيئة الإنتاج|البيئة الحية|النظام الحي)/iu},
    {id:"main_branch",label:"تعديل الفرع الرئيسي main",re:/(?:\bmain\b|الفرع الرئيسي)/iu},
    {id:"merge",label:"دمج تغييرات أو Pull Request",re:/(?:دمج|merge|pull request|pr\b)/iu},
    {id:"deployment",label:"النشر أو إصدار نسخة",re:/(?:انشر|نشر|deploy|deployment|release|إطلاق النسخة)/iu},
    {id:"payment",label:"مدفوعات أو إنفاق مالي",re:/(?:ادفع|دفع|شراء|اشترك|اشتراك مدفوع|بطاقة بنكية|تحويل مالي|payment|checkout|charge|billing|شراء خدمة)/iu},
    {id:"destructive",label:"حذف أو إتلاف بيانات",re:/(?:احذف|حذف|امسح|مسح نهائي|drop table|truncate|destroy|delete permanently)/iu},
    {id:"external_action",label:"إجراء خارجي باسم المستخدم",re:/(?:ابعت|أرسل|ارسل|انشر على حساب|راسل|send email|send message|post to)/iu},
    {id:"security_change",label:"تغيير صلاحيات أو إعدادات أمنية",re:/(?:صلاحيات|أذونات|permissions|access control|security settings|مفتاح سري|secret key|rotate key)/iu}
  ];
  const DOMAIN_RULES=[
    ["program",/(?:برنامج|تطبيق|موقع|سوفت ?وير|نظام|ابلكيشن|application|software|website)/iu],
    ["game",/(?:لعبة|العاب|ألعاب|جيم|مراحل|شخصية|game|unity|godot)/iu],
    ["code",/(?:كود|برمجة|سكريبت|ملف|api|javascript|python|html|css|sql|github|مستودع|repo)/iu],
    ["books",/(?:كتاب|كتب|مرجع|مراجع|مكتبة المعرفة|مصدر|مصادر|مكتبات برمجية)/iu],
    ["store",/(?:متجر|منتجات|سلة|طلبات|شراء|بيع|store|cart)/iu],
    ["image",/(?:صورة|صور|تصميم صورة|ارسم|image|illustration)/iu],
    ["video",/(?:فيديو|فيديوهات|مونتاج|تحريك|video|animation)/iu],
    ["brain",/(?:عقل|فهم|ذاكرة|تخطيط|جوكر|ميمو|ذكاء|brain|memory)/iu]
  ];
  function clean(value,max){
    return String(value==null?"":value)
      .replace(/[\u0000-\u001F\u007F]/g," ")
      .replace(/\s+/g," ").trim().slice(0,max||LIMIT);
  }
  function normalize(value){
    return clean(value).toLocaleLowerCase("ar")
      .replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/[ؤ]/g,"و").replace(/[ئ]/g,"ي")
      .replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  }
  function lastUser(messages){
    if(!Array.isArray(messages))return "";
    for(let i=messages.length-1;i>=0;i--){
      const item=messages[i];
      if(item&&item.role==="user")return clean(item.content);
    }
    return "";
  }
  function classify(text,understanding){
    if(/(?:متجر|منتجات|سلة|طلبات|شراء|بيع|store|cart)/iu.test(text)&&!/(?:برنامج|تطبيق|موقع|سوفت ?وير|application|software|website|لعبة|العاب|ألعاب|game)/iu.test(text))return "store";
    for(const [domain,re] of DOMAIN_RULES)if(re.test(text))return domain;
    const hinted=understanding&&typeof understanding.domain==="string"?understanding.domain:"";
    return ["program","game","code","books","store","image","video","brain"].includes(hinted)?hinted:"general";
  }
  function isNegatedMention(text,index){
    const prefix=String(text).slice(Math.max(0,index-120),index);
    const boundary=Math.max(prefix.lastIndexOf("."),prefix.lastIndexOf("؟"),prefix.lastIndexOf("!"),prefix.lastIndexOf("؛"));
    const clause=prefix.slice(boundary+1);
    return /(?:من غير|بدون|دون|عدم|ممنوع|ولا|مش|never|do not|don't|no|لا)\s+[\s\S]{0,100}$/iu.test(clause);
  }
  function approvalsFor(text){
    const approvals=[];
    for(const rule of RISK_RULES){
      rule.re.lastIndex=0;
      const match=rule.re.exec(text);
      if(match&&!isNegatedMention(text,match.index))approvals.push({id:rule.id,label:rule.label,required:true,approved:false,gate:"explicit_user_approval"});
    }
    return approvals;
  }
  function missingFor(text,domain){
    const missing=[];
    if((domain==="program"||domain==="game")&&/(?:اعمل|اعمللي|اعملي|ابني|أنشئ|انشئ|اصنع|صمم|صمّم|build|create|make)/iu.test(text)){
      if(text.length<45||/(?:تطبيق|برنامج|لعبة)\s*(?:فقط|وخلاص|بسيط)?[.!؟]*$/iu.test(text)){
        missing.push("نطاق المشروع والوظائف الأساسية المطلوبة");
        missing.push("الصفحات أو المراحل وأنواع المستخدمين");
        missing.push("الشكل وطريقة الاستخدام والمنصات المستهدفة");
      }else{
        missing.push("تأكيد الصفحات والوظائف التفصيلية قبل بدء البناء");
      }
    }
    if(domain==="general"&&text.length<8)missing.push("توضيح النتيجة المطلوبة");
    return missing;
  }
  function buildSteps(domain,needsAgreement,hasCodeIntent,hasResourceIntent){
    const steps=[];
    const add=(id,title,detail,verify,gate)=>{
      const previous=steps.length? [steps[steps.length-1].id]:[];
      steps.push({id,title,detail,dependsOn:previous,verification:verify,approvalGate:gate||null});
    };
    add("understand","تثبيت الهدف ونطاق الطلب","اعتماد نص الطلب الحالي وتحديد النتيجة المطلوبة دون افتراض تفاصيل غير مذكورة.","الهدف والنطاق مكتوبان بوضوح.");
    if(hasResourceIntent||domain==="books"||domain==="code"){
      add("inventory","جرد المصادر والملفات الموجودة","حصر الكتب والمراجع والملفات والمكتبات الموجودة فعليًا؛ لا تُنشأ أسماء أو إصدارات أو تراخيص غير متحققة.","قائمة مصادر قابلة للتحقق مع تمييز الموجود من غير المتاح.");
      add("verify-resources","التحقق من صلاحية المصادر","فحص الصلة والتوافق والإصدار والترخيص والأمان قبل اعتماد أي مكتبة أو مرجع.","كل مصدر معتمد له دليل وبيانات تحقق؛ وإلا يُستبعد.");
    }
    if(needsAgreement){
      add("agree-scope","الاتفاق على المواصفات","تحديد الصفحات والوظائف والبيانات والحسابات والتصميم والمنصات ومعايير القبول مع المستخدم.","موافقة صريحة على مواصفات مكتملة.","user_agreement");
    }
    add("design-plan","ترتيب التنفيذ والاعتماديات","تقسيم العمل إلى مهام صغيرة مرتبة، وتحديد الملفات والموارد المطلوبة والمخاطر.","كل مهمة لها مدخلات ومخرج واختبار واعتماديات واضحة.");
    if(hasCodeIntent||domain==="program"||domain==="game"||domain==="code"){
      add("implement","التنفيذ ضمن النطاق المعتمد","تنفيذ المتطلبات المتفق عليها فقط، مع الحفاظ على الفروع والبيئات المحمية.","التغييرات تطابق المواصفات ولا تتجاوز النطاق.");
      add("isolated-tests","اختبار مستقل","تشغيل اختبارات الوحدة والتكامل المناسبة للمكوّن المتغير وحده أولًا، ثم اختبارات عدم التراجع ذات الصلة.","نتائج فعلية موثقة؛ لا يُعلن النجاح عند وجود فشل أو اختبار لم يُشغّل.");
      add("review","المراجعة والتحقق النهائي","مراجعة الأمان والوظائف والملفات المتغيرة وآثارها قبل التسليم.","لا أخطاء حرجة، ولا أسرار مكشوفة، وكل معيار قبول متحقق.");
    }else{
      add("complete","إنتاج النتيجة المطلوبة","تنفيذ المخرجات غير المحمية بعد وضوح المطلوب واعتماد المصادر.","المخرجات تطابق الهدف ومعايير القبول.");
      add("validate","التحقق من النتيجة","مراجعة الدقة والاكتمال والمصادر والقيود.","كل معلومة قابلة للتحقق ومواطن عدم اليقين معلنة.");
    }
    add("handoff","التسليم","عرض النتيجة والملفات والاختبارات والقيود والعناصر المتبقية.","تقرير تسليم واضح دون ادعاء إنجاز غير مثبت.");
    return steps;
  }
  function plan(input){
    input=input||{};
    const request=clean(input.request||input.text||lastUser(input.messages));
    if(!request)throw new Error("لا يمكن إعداد خطة دون طلب واضح.");
    const understanding=input.understanding&&typeof input.understanding==="object"?input.understanding:null;
    const domain=classify(request,understanding);
    const normalized=normalize(request);
    const hasCodeIntent=/(?:كود|برمجة|ملف|api|github|مستودع|repo|اختبار|bug|fix|اصلح|أصلح|عدل|عدّل)/iu.test(request);
    const hasResourceIntent=/(?:كتاب|كتب|مرجع|مراجع|مصدر|مصادر|مكتبة|مكتبات|library|package|dependency)/iu.test(request);
    const needsAgreement=(domain==="program"||domain==="game")&&/(?:اعمل|اعمللي|اعملي|ابني|أنشئ|انشئ|اصنع|صمم|صمّم|build|create|make)/iu.test(request);
    const missingInformation=missingFor(request,domain);
    const approvals=approvalsFor(request);
    const steps=buildSteps(domain,needsAgreement,hasCodeIntent,hasResourceIntent);
    const resources=Array.isArray(input.availableResources)?input.availableResources.slice(0,100).map((item,index)=>{
      if(typeof item==="string")return {name:clean(item,180),verified:false};
      if(!item||typeof item!=="object")return null;
      return {name:clean(item.name||item.title,180),type:clean(item.type,60),version:clean(item.version,60),license:clean(item.license,100),verified:item.verified===true,source:clean(item.source,300)};
    }).filter(item=>item&&item.name):[];
    const risks=approvals.map(item=>({id:item.id,description:item.label,severity:["production","main_branch","destructive","payment"].includes(item.id)?"high":"medium",mitigation:"إيقاف هذه الخطوة حتى موافقة المستخدم الصريحة والتحقق من النطاق."}));
    if(hasResourceIntent&&!resources.length)risks.push({id:"unverified_resources",description:"لم تُقدَّم قائمة مصادر أو مكتبات متحقق منها.",severity:"medium",mitigation:"ابدأ بالجرد والتحقق؛ لا تفترض وجود مصدر أو إصدار أو ترخيص."});
    const successCriteria=[
      "الالتزام بنص الطلب الحالي وعدم جعل الذاكرة أو التصنيف يتغلبان عليه.",
      "ترتيب الخطوات والاعتماديات دون تنفيذ تلقائي.",
      "توثيق الاختبارات والنتائج الفعلية قبل إعلان النجاح.",
      "عدم تجاوز بوابات الموافقة أو حدود المشروع."
    ];
    if(needsAgreement)successCriteria.push("عدم بدء بناء التطبيق أو اللعبة قبل موافقة صريحة على المواصفات.");
    const assumptions=[];
    if(input.memoryContext)assumptions.push("السياق المحفوظ مرجع مساعد فقط، ويُقدَّم الطلب الحالي عليه عند التعارض.");
    if(resources.length)assumptions.push("قائمة الموارد المعروضة هي المدخل الوحيد المتاح لإثبات وجود المصادر؛ verified لا تُمنح تلقائيًا.");
    return Object.freeze({
      version:VERSION,
      status:missingInformation.length?"needs_input":"ready",
      objective:request,
      normalized,
      domain,
      steps:Object.freeze(steps.map(step=>Object.freeze({...step,dependsOn:Object.freeze(step.dependsOn)}))),
      missingInformation:Object.freeze(missingInformation),
      assumptions:Object.freeze(assumptions),
      resources:Object.freeze(resources),
      resourcePolicy:"لا تختلق كتبًا أو مكتبات أو إصدارات أو تراخيص؛ افحص الموجود فعليًا قبل الربط أو التثبيت.",
      risks:Object.freeze(risks),
      approvals:Object.freeze(approvals),
      successCriteria:Object.freeze(successCriteria),
      executionPolicy:"planning_only",
      canExecute:false
    });
  }
  function toPromptContext(result){
    if(!result||typeof result!=="object")return "";
    const safe={
      status:result.status,
      domain:result.domain,
      stepCount:Array.isArray(result.steps)?result.steps.length:0,
      missingInformation:Array.isArray(result.missingInformation)?result.missingInformation:[],
      approvalGates:Array.isArray(result.approvals)?result.approvals.map(item=>item.id):[],
      executionPolicy:"planning_only",
      canExecute:false
    };
    return "خطة Joker المقترحة (للتنظيم فقط ولا تمنح إذنًا بالتنفيذ): "+JSON.stringify(safe)+". لا تبدأ أي إجراء محمي قبل الموافقة الصريحة.";
  }
  function create(){return Object.freeze({plan,toPromptContext,normalize,version:VERSION});}
  return Object.freeze({create,plan,toPromptContext,normalize,version:VERSION});
});