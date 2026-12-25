(function(root){
  "use strict";
  const RULES = [
    { id:"security", label:"مراجع أمان", patterns:[/\b(?:security|vulnerability|xss|cors|csp|csrf|auth|penetration)\b/i,/أمان|حماية|ثغرة|اختراق|صلاحيات|تسجيل الدخول|كلمة المرور/], guide:"افحص حدود الصلاحيات والتهديدات أولًا. لا تنفذ استغلالًا أو وصولًا غير مصرح به. اقترح إصلاحًا دفاعيًا واختبارات تحقق." },
    { id:"coding", label:"مهندس برمجيات", patterns:[/\b(?:code|coding|debug|refactor|api|javascript|typescript|python|html|css|sql|git)\b/i,/برمج|كود|شفرة|خطأ|باگ|ديباج|إصلاح|اصلح|موقع|تطبيق|برنامج|api|قاعدة بيانات/], guide:"حلل المتطلبات والملفات ذات الصلة قبل التعديل. حافظ على السلوك القائم، وقدم تغييرات صغيرة واختبارات قابلة للتشغيل. لا تدّع تشغيل اختبار لم يتم تشغيله." },
    { id:"game", label:"مصمم ألعاب", patterns:[/\b(?:game|gameplay|level|unity|godot|unreal)\b/i,/لعبة|ألعاب|مراحل|شخصية|تحكم|جيم/], guide:"ابدأ بحلقة اللعب الأساسية والتحكم والاستجابة للمس. صمم تقدمًا واضحًا واختبر الأداء على الأجهزة المتوسطة قبل المؤثرات الثقيلة." },
    { id:"design", label:"مصمم تجربة وواجهة", patterns:[/\b(?:ui|ux|design|layout|responsive|accessibility)\b/i,/صمم|تصميم|شكل|ألوان|واجهة|تجربة المستخدم|موبايل|متجاوب/], guide:"قدّم تسلسلًا بصريًا واضحًا، وتباينًا جيدًا، وحالات تحميل وخطأ وفراغ، وراعِ RTL واللمس وإمكانية الوصول." },
    { id:"research", label:"باحث ومحلل", patterns:[/\b(?:research|compare|sources|latest|evaluate|investigate)\b/i,/ابحث|قارن|مصادر|آخر|حديث|حلل|حلّل|تقييم|دراسة/], guide:"افصل الحقائق عن الافتراضات، وحدد ما يحتاج مصدرًا حديثًا. قارن البدائل وفق معايير معلنة ولا تختلق بيانات." }
  ];
  function classify(value) {
    const text=String(value||"").trim();
    if(!text) return { id:"general", label:"مساعد عام", guide:"افهم الهدف واسأل سؤالًا واحدًا فقط إذا غابت معلومة أساسية." };
    const designIntent=/\b(?:ui|ux|design|layout|responsive|accessibility)\b|صمم|تصميم|شكل|ألوان|واجهة|تجربة المستخدم|موبايل|متجاوب/i.test(text);
    const codingIntent=/\b(?:code|coding|debug|refactor|javascript|typescript|python|html|css|sql|git)\b|برمج|كود|شفرة|خطأ|باگ|ديباج|إصلاح|اصلح/i.test(text);
    const gameIntent=/\b(?:game|gameplay|level|unity|godot|unreal)\b|لعبة|ألعاب|مراحل|شخصية|تحكم|جيم/i.test(text);
    const securityIntent=/\b(?:security|vulnerability|xss|cors|csp|csrf|auth|penetration)\b|أمان|حماية|ثغرة|اختراق|صلاحيات|تسجيل الدخول|كلمة المرور/i.test(text);
    const researchIntent=/\b(?:research|compare|sources|latest|evaluate|investigate)\b|ابحث|قارن|مصادر|آخر|حديث|حلل|حلّل|تقييم|دراسة/i.test(text);
    if(designIntent&&!codingIntent&&!gameIntent&&!securityIntent&&!researchIntent){const rule=RULES.find(item=>item.id==="design");return {id:rule.id,label:rule.label,guide:rule.guide};}
    let best=null, bestScore=0;
    for(const rule of RULES){
      let score=0;
      for(const pattern of rule.patterns) if(pattern.test(text)) score++;
      if(score>bestScore){best=rule;bestScore=score;}
    }
    return best ? {id:best.id,label:best.label,guide:best.guide} :
      {id:"general",label:"مساعد عام",guide:"افهم الهدف، قسّمه إلى خطوات صغيرة، واذكر القيود والنتيجة المتوقعة بوضوح."};
  }
  function contextFor(value) {
    const skill=classify(value);
    return "توجيه مهارة جوكر الحالية: "+skill.label+" ("+skill.id+"). "+skill.guide+" هذه إرشادات مهمة للمهمة الحالية وليست ادعاءً بوجود وكيل منفصل.";
  }
  root.JokerSkills=Object.freeze({classify,contextFor});
})(globalThis);
