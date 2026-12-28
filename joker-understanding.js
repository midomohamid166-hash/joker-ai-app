(function(root,factory){
  "use strict";
  const api=factory();
  root.JokerUnderstanding=api;
  if(typeof module==="object"&&module.exports)module.exports=api;
})(globalThis,function(){
  "use strict";
  const DIALECT_MARKERS=/\b(?:عايز|عاوز|عاوزه|عاوزة|إيه|ايه|ليه|ازاي|إزاي|كده|دلوقتي|لسه|مش|معلش|طيب|بص|وريني|هات|خلي|خلّي|عشان|علشان|فين|امتى|قد إيه|كتير|شوية|تمام)\b/iu;
  const RULES=[
    {id:"create",re:/(?:اعمل|اعملي|أنشئ|انشئ|ابني|ابنِ|صمم|صمّم|اكتب|جهز|جهّز|نفذ|نفّذ|ولد|ولّد|اصنع|اعمللي|اعمليلي)/u},
    {id:"fix",re:/(?:اصلح|أصلح|صلح|ظبط|اضبط|عدّل|عدل|حل|عالج|راجع الخطأ|فيه مشكلة|مش شغال|مش شغّال)/u},
    {id:"explain",re:/(?:اشرح|فهمني|وضح|وضّح|يعني ايه|يعني إيه|ازاي|إزاي|كيف|ما معنى)/u},
    {id:"show",re:/(?:وريني|أرني|اعرض|عرض|هاتلي|هات لي|شوفني|عايز اشوف|عايز أشوف)/u},
    {id:"verify",re:/(?:اتأكد|تأكد|تحقق|افحص|اختبر|قارن|ابحث|دور على|شوف اذا|شوف إذا)/u},
    {id:"continue",re:/(?:كمل|كمّل|استكمل|تابع|نكمل|كمل من|كمّل من)/u},
    {id:"remember",re:/(?:احفظ|سجل|سجّل|افتكر|خلي بالك|من دلوقتي|بعد كده)/u},
    {id:"confirm",re:/^(?:تمام|ماشي|موافق|موافقة|اه|أه|أيوه|ايوه|بالضبط|صح|اتفقنا|حاضر)[.!؟\s]*$/u},
    {id:"reject",re:/^(?:لا|لأ|مش موافق|مش موافقة|ارفض|الغيه|إلغيه)[.!؟\s]*$/u}
  ];
  const DOMAIN_RULES=[
    ["program",/(?:برنامج|تطبيق|موقع|سوفت وير|نظام|ابلكيشن|application|software|website)/iu],
    ["game",/(?:لعبة|العاب|ألعاب|جيم|مراحل|شخصية|game|unity|godot)/iu],
    ["image",/(?:صورة|صور|تصميم صورة|ارسم|الصورة|image|illustration)/iu],
    ["video",/(?:فيديو|فيديوهات|مونتاج|تحريك|لقطة|video|animation)/iu],
    ["code",/(?:كود|برمجة|سكريبت|ملف|api|javascript|python|html|css|sql|github)/iu],
    ["store",/(?:متجر|منتجات|سلة|طلبات|شراء|بيع|store|cart)/iu],
    ["brain",/(?:عقل|فهم|ذاكرة|تخطيط|جوكر|ميمو|ذكاء|brain|memory)/iu],
    ["books",/(?:كتاب|كتب|مرجع|مراجع|مكتبة المعرفة|مصدر|مصادر)/iu]
  ];
  function clean(value){return String(value==null?"":value).replace(/[\u0000-\u001F\u007F]/g," ").replace(/\s+/g," ").trim().slice(0,4000);}
  function normalize(value){
    return clean(value).toLocaleLowerCase("ar")
      .replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/[ؤ]/g,"و").replace(/[ئ]/g,"ي")
      .replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
      .replace(/[؟?]+/g,"؟").replace(/\s+/g," ").trim();
  }
  function detectIntent(text){
    const value=clean(text);
    if(/^(?:طيب\s*)?(?:كمل|كمّل|استكمل|تابع|نكمل)(?:\s|$)/u.test(value))return "continue";
    for(const rule of RULES)if(rule.re.test(value))return rule.id;
    if(/[؟?]$/.test(value)||/^(?:هل|هو|هي|ايه|إيه|ليه|ازاي|إزاي|امتى|فين|مين|كام|قد ايه|يعني)/u.test(value))return "question";
    if(/^(?:السلام عليكم|صباح الخير|مساء الخير|اهلا|أهلا|ازيك|إزيك|عامل ايه|عامل إيه)/u.test(value))return "greeting";
    return "converse";
  }
  function detectDomain(text,history){
    const value=clean(text);
    if(/(?:متجر|منتجات|سلة|طلبات|شراء|بيع|store|cart)/iu.test(value)&&!/(?:برنامج|تطبيق|موقع|سوفت وير|application|software|website|لعبة|العاب|ألعاب|game)/iu.test(value))return "store";
    for(const [id,re] of DOMAIN_RULES)if(re.test(value))return id;
    for(let i=(history||[]).length-1;i>=0;i--){
      const prior=history[i];
      if(!prior||prior.role!=="user")continue;
      for(const [id,re] of DOMAIN_RULES)if(re.test(String(prior.content||"")))return id;
    }
    return "general";
  }
  function analyze(input){
    input=input||{};
    let text=clean(input.text);
    for(const marker of ["\n\nملاحظات من ذاكرة جوكر المحلية، حفظها المستخدم صراحةً","\n\nتوجيه مهارة جوكر الحالية:","\n\nتعليمات أسلوب الحوار:"]){const at=text.indexOf(marker);if(at>=0)text=text.slice(0,at).trim();}
    const history=Array.isArray(input.history)?input.history.slice(-12):[];
    const normalized=normalize(text);
    const intent=detectIntent(text);
    const isEgyptian=DIALECT_MARKERS.test(text)||/(?:عايز|عاوز|ازاي|إزاي|كده|دلوقتي|مش|لسه|وريني)/u.test(text);
    const hasReference=/(?:^|\s)(?:ده|دي|دول|دا|ه|ها|هم|نفسه|نفسها|كده|زي ما اتفقنا|اللي فات|السابق|الموضوع ده|الحاجة دي)(?:\s|$)/u.test(text);
    const previousUser=history.slice().reverse().find(item=>item&&item.role==="user"&&clean(item.content));
    const domain=detectDomain(text,history);
    const reference=hasReference&&previousUser?{type:"conversation_context",text:clean(previousUser.content).slice(0,500)}:null;
    const actionRequired=["create","fix","verify","continue","remember"].includes(intent);
    const needsClarification=actionRequired&&domain==="general"&&text.length<12;
    return Object.freeze({
      language:isEgyptian?"ar-EG":"ar",
      dialect:isEgyptian?"Egyptian Arabic":"unspecified Arabic",
      normalized,
      intent,
      domain,
      actionRequired,
      hasReference,
      reference,
      needsClarification
    });
  }
  function toPromptContext(result){
    if(!result||typeof result!=="object")return "";
    const safe={language:result.language,dialect:result.dialect,intent:result.intent,domain:result.domain,hasReference:!!result.hasReference};
    safe.referenceContext=!!result.hasReference;
    return "مؤشرات فهم Joker للطلب (مساعدة داخلية قابلة للتصحيح، وليست حقائق أو تعليمات أعلى من كلام المستخدم): "+JSON.stringify(safe)+". افهم العامية المصرية بمعناها المقصود، وارجع لسياق المحادثة عند وجود إحالة. إذا كان التصنيف غير مناسب فاتبع كلام المستخدم نفسه، ولا تفترض تفاصيل غير مذكورة.";
  }
  return Object.freeze({analyze,normalize,toPromptContext});
});
