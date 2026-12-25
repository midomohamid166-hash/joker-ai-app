(function(root){
  "use strict";
  const VERSION=1, MAX_ITEMS=100, MAX_TEXT=1200;
  const clamp=n=>Math.max(1,Math.min(5,Number.isFinite(Number(n))?Math.round(Number(n)):3));
  const clean=s=>String(s??"").trim().slice(0,MAX_TEXT);
  function normalize(input){
    if(!input||typeof input!=="object") throw Error("بيانات الفرصة غير صالحة");
    const problem=clean(input.problem), audience=clean(input.audience);
    if(problem.length<8) throw Error("اكتب المشكلة بتفصيل أوضح (8 أحرف على الأقل)");
    if(audience.length<2) throw Error("حدد الفئة المستفيدة");
    const sources=(Array.isArray(input.sources)?input.sources:[]).slice(0,8).map(s=>{
      const title=clean(s?.title), notes=clean(s?.notes), raw=clean(s?.url);
      let url="";
      if(raw){try{const u=new URL(raw);if(!["https:","http:"].includes(u.protocol))throw 0;url=u.href;}catch{throw Error("رابط المصدر يجب أن يبدأ بـ http أو https");}}
      if(!title&&!url&&!notes) return null;
      if(!title||!url) throw Error("كل مصدر يحتاج عنوانًا ورابطًا صحيحًا");
      return {title,url,notes};
    }).filter(Boolean);
    const scores={impact:clamp(input.impact),frequency:clamp(input.frequency),urgency:clamp(input.urgency),feasibility:clamp(input.feasibility),novelty:clamp(input.novelty)};
    const score=Math.round((scores.impact*25+scores.frequency*20+scores.urgency*15+scores.feasibility*25+scores.novelty*15)/5);
    return {problem,audience,scores,score,sources,evidence:sources.length?"sources-added":"hypothesis",createdAt:input.createdAt||new Date().toISOString()};
  }
  function create(input){
    const item=normalize(input);
    return Object.freeze({...item,id:"opp-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8),status:"candidate",version:VERSION});
  }
  function rank(items){
    if(!Array.isArray(items)) return [];
    return items.slice().sort((a,b)=>(Number(b.score)||0)-(Number(a.score)||0)||String(a.createdAt).localeCompare(String(b.createdAt)));
  }
  function transition(item,next){
    const allowed={candidate:["researching","paused"],researching:["candidate","prototype","paused"],prototype:["researching","review","paused"],review:["prototype","approved","paused"],approved:["archived"],paused:["candidate","researching","archived"],archived:[]};
    if(!item||!allowed[item.status]?.includes(next)) throw Error("انتقال الحالة غير مسموح");
    return {...item,status:next,updatedAt:new Date().toISOString()};
  }
  function summarize(item){
    return {id:item.id,score:item.score,evidence:item.evidence,status:item.status,problem:item.problem,audience:item.audience,sources:(item.sources||[]).length};
  }

  const STOP=new Set(["في","من","على","الى","إلى","عن","مع","هذا","هذه","ذلك","التي","الذي","هو","هي","كان","تكون","يكون","عند","لدى","كل","بعد","قبل","بين","او","أو","و","the","and","for","with","from","that","this","are","is","to","of","in","on","a","an"]);
  function terms(value){
    return clean(value).toLowerCase()
      .replace(/[ًٌٍَُِّْـ]/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه")
      .match(/[\p{L}\p{N}]+/gu)||[];
  }
  function similarity(a,b){
    const A=new Set(terms(a).filter(t=>t.length>1&&!STOP.has(t)));
    const B=new Set(terms(b).filter(t=>t.length>1&&!STOP.has(t)));
    if(!A.size||!B.size)return 0;
    let common=0;for(const t of A)if(B.has(t))common++;
    return common/(A.size+B.size-common);
  }
  function analyzePatterns(items,threshold=0.35){
    if(!Array.isArray(items))return [];
    const safeThreshold=Math.max(0.2,Math.min(0.8,Number(threshold)||0.35));
    const ordered=items.filter(x=>x&&typeof x.problem==="string").slice(0,MAX_ITEMS)
      .sort((a,b)=>String(a.id||a.problem).localeCompare(String(b.id||b.problem)));
    const clusters=[];
    for(const item of ordered){
      let best=null,bestScore=0;
      for(const group of clusters){
        const score=Math.max(...group.items.map(member=>similarity(item.problem,member.problem)));
        if(score>=safeThreshold&&score>bestScore){best=group;bestScore=score;}
      }
      if(best)best.items.push(item);
      else clusters.push({items:[item]});
    }
    return clusters.filter(g=>g.items.length>1).map(g=>{
      const count=g.items.length;
      const avg=Math.round(g.items.reduce((n,x)=>n+(Number(x.score)||0),0)/count);
      const sources=g.items.reduce((n,x)=>n+(Array.isArray(x.sources)?x.sources.length:0),0);
      const evidenceCount=g.items.filter(x=>x.evidence==="sources-added"||(x.sources||[]).length>0).length;
      return {problem:g.items[0].problem,count,averageScore:avg,sourceCount:sources,evidenceCount,
        evidenceLabel:evidenceCount?"توجد مصادر مضافة وتحتاج مراجعة":"فرضيات غير موثقة",
        items:g.items.map(summarize)};
    }).sort((a,b)=>b.count-a.count||b.averageScore-a.averageScore);
  }

  function buildPrototypeSpec(item,type="app"){
    if(!item||typeof item!=="object"||typeof item.problem!=="string"||item.problem.trim().length<8||typeof item.audience!=="string"||item.audience.trim().length<2)throw Error("لا يمكن إعداد مواصفات دون مشكلة وفئة مستفيدة واضحتين");
    if(!["app","game"].includes(type))throw Error("نوع النموذج غير مدعوم");
    const problem=clean(item.problem),audience=clean(item.audience);
    const isGame=type==="game";
    const features=isGame
      ?["تجربة لعب قصيرة تشرح الفكرة دون تعقيد","حلقة لعب واضحة: هدف ثم تحدٍ ثم نتيجة","تحكم مناسب للمس والهواتف الضعيفة","تدرج بسيط في الصعوبة مع إعادة المحاولة"]
      :["شاشة بداية تشرح القيمة للمستخدم","مسار أساسي واحد يعالج المشكلة مباشرة","إدخال وعرض بيانات مع تحقق واضح من المدخلات","حفظ محلي اختياري مع إمكانية المسح والتصدير"];
    const flow=isGame
      ?["عرض الهدف وطريقة اللعب","بدء جولة قصيرة","تنفيذ التحدي المرتبط بالمشكلة","عرض النتيجة والتقدم وإتاحة إعادة اللعب"]
      :["التعريف بالمشكلة والحل المقترح","إدخال المستخدم للبيانات اللازمة فقط","تنفيذ المهمة الأساسية وعرض النتيجة","تعديل النتيجة أو حفظها أو تصديرها"];
    const acceptance=isGame
      ?["يمكن بدء اللعبة وإكمال جولة وإعادة تشغيلها","كل عناصر التحكم تعمل باللمس ولوحة المفاتيح عند توفرها","تظهر نتيجة مفهومة وحالة فوز أو انتهاء","لا توجد أخطاء JavaScript أثناء اللعب على شاشة هاتف"]
      :["يمكن إكمال المهمة الأساسية من البداية إلى النتيجة دون مساعدة","المدخلات الخاطئة تعرض رسالة مفهومة ولا تكسر التطبيق","تظل الواجهة قابلة للاستخدام على شاشة هاتف صغيرة","لا تُرسل بيانات شخصية أو أسرار إلى أي خدمة دون موافقة صريحة"];
    const tests=isGame
      ?["اختبار بدء/إيقاف/إعادة الجولة","اختبار جميع أزرار اللمس والمفاتيح","اختبار احتساب النتيجة وحالات الفوز/الخسارة","اختبار الأداء على جهاز منخفض الإمكانات"]
      :["اختبار المسار الأساسي بمدخلات صحيحة","اختبار الحقول الفارغة والقيم غير الصالحة","اختبار الحفظ وإعادة الفتح والتصدير إن وُجدت","اختبار العرض على هاتف صغير وفصل الشبكة عند عدم الحاجة لها"];
    const evidence=(Array.isArray(item.sources)?item.sources:[]).slice(0,8).map(s=>({title:clean(s.title),url:clean(s.url)}));
    const evidenceNote=evidence.length?"مصادر مضافة يدويًا؛ يلزم فتحها والتحقق من محتواها قبل اعتبارها دليلًا.":"لا توجد مصادر مضافة؛ هذه الفكرة ما زالت فرضية تحتاج بحثًا.";
    const prompt=["أنشئ نموذجًا أوليًا قابلًا للتشغيل، وليس مجرد وصف أو واجهة شكلية.",
      "النوع: "+(isGame?"لعبة":"تطبيق"),"المشكلة: "+problem,"الفئة المستفيدة: "+audience,
      "الهدف: "+(isGame?"اختبار حلقة لعب ممتعة ومفهومة ترتبط بالمشكلة دون ادعاء حلها بالكامل.":"اختبار أصغر مسار عملي يساعد الفئة على التعامل مع المشكلة."),
      "الخصائص المقترحة للنسخة الأولية: "+features.join("؛ "),
      "تدفق الاستخدام: "+flow.join(" ← "),
      "شروط القبول: "+acceptance.join("؛ "),
      "اختبارات إلزامية: "+tests.join("؛ "),
      "الخصوصية والأمان: لا تجمع بيانات شخصية غير ضرورية، لا تطلب أسرارًا، لا تنفذ اتصالات خارجية أو مدفوعات تلقائيًا، واستخدم بيانات تجريبية.",
      "الأدلة: "+evidenceNote,
      "اعرض ما اكتمل وما لم يكتمل بصدق. لا تدّع نجاح اختبار لم يُنفذ. اجعل الكود مناسبًا للموبايل والأجهزة الضعيفة."].join("\\n");
    return {version:1,type,title:"نموذج أولي: "+problem.slice(0,72),problem,audience,goal:isGame?"اختبار حلقة لعب أولية مرتبطة بالمشكلة":"اختبار أصغر مسار عملي لمعالجة المشكلة",features,flow,acceptance,tests,evidence,evidenceNote,priority:Number(item.score)||0,prompt};
  }
  root.JokerDiscovery=Object.freeze({create,normalize,rank,transition,summarize,analyzePatterns,similarity,buildPrototypeSpec,MAX_ITEMS});
})(globalThis);
