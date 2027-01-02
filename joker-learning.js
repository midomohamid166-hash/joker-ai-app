(function(root){
  "use strict";
  if(typeof module!=="undefined"&&module.exports&&!root.JokerLegacyBookCatalog){try{require("./knowledge/books/catalog.js");}catch(_){}}
  if(typeof module!=="undefined"&&module.exports&&!root.JokerKnowledgeIndex){try{require("./joker-knowledge.js");}catch(_){}}
  const CURRICULUM = [
    {id:"reasoning",name:"فهم المشكلة والتفكير المنظم",goal:"استخرج هدف المستخدم والقيود ومعايير النجاح قبل اقتراح الحل.",practice:"لخّص المطلوب، افصل الحقائق عن الافتراضات، وحدد السؤال الضروري الوحيد إن وجد."},
    {id:"engineering",name:"هندسة البرمجيات",goal:"ابنِ حلولًا قابلة للصيانة دون كسر الوظائف الموجودة.",practice:"افحص الملفات والعلاقات أولًا، نفّذ أصغر تغيير آمن، ثم اختبر المسار الأساسي والحالات الطرفية."},
    {id:"product",name:"صناعة المنتجات",goal:"حوّل وصف المستخدم إلى منتج حقيقي قابل للاستخدام.",practice:"حدد المستخدم والوظائف والتدفق والحالات الفارغة والتحميل والخطأ، ثم أنشئ نموذجًا يعمل لا واجهة شكلية."},
    {id:"games",name:"تصميم وتطوير الألعاب",goal:"اصنع حلقة لعب كاملة ومتوازنة تعمل باللمس ولوحة المفاتيح.",practice:"اختبر التحكم والتصادم والتقدم وإعادة اللعب والفوز والخسارة والأداء."},
    {id:"security",name:"الأمن الدفاعي",goal:"احمِ مشاريع المستخدم ضمن النطاق المصرح به.",practice:"راجع التحقق والصلاحيات والأسرار وXSS وCSRF وCORS وسجلات الأخطاء، ولا تختبر أنظمة الغير."},
    {id:"research",name:"البحث والتحقق",goal:"اتخذ قرارات مبنية على أدلة حديثة وموثوقة.",practice:"استخدم مصادر مناسبة، وقارنها، واكتب ما هو مؤكد وما لم يتم التحقق منه."},
    {id:"communication",name:"التواصل والتعليم",goal:"اشرح بوضوح وعلّم المستخدم دون تعقيد أو ادعاء.",practice:"قسّم الشرح إلى خطوات، وقدم مثالًا عمليًا، واذكر حدود الحل بصدق."}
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
  const LEGACY_BOOKS = Array.isArray(root.JokerLegacyBookCatalog) ? root.JokerLegacyBookCatalog : [];
  const LEGACY_STOPWORDS = new Set(["guide","the","and","for","with","by","of","to","in","on","from","using","a","an","ال","و","في","من","على","عن","الى","إلى","مع","دليل","كتاب","شرح","تعلم","تعليم","عام"]);
  function legacyNormalize(value){return String(value||"").toLowerCase().normalize("NFKC").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/[\u064B-\u065F\u0670]/g,"").replace(/[^\p{L}\p{N}\s]/gu," ").replace(/\s+/g," ").trim();}
  function legacyTokens(value){return legacyNormalize(value).split(/\s+/).filter(token=>token.length>1&&!LEGACY_STOPWORDS.has(token));}
  const LEGACY_DF = new Map();
  for(const book of LEGACY_BOOKS){for(const token of new Set([...legacyTokens(book.title),...legacyTokens(book.topic)]))LEGACY_DF.set(token,(LEGACY_DF.get(token)||0)+1);}
  function matchLegacyExactBook(value){
    const query=legacyNormalize(value);
    if(!query)return null;
    return LEGACY_BOOKS.find(book=>query===legacyNormalize(book.title)||query===legacyNormalize(book.topic))||null;
  }
  function matchLegacyBook(value){
    const query=legacyNormalize(value),terms=[...new Set(legacyTokens(value))];
    if(!terms.length)return null;
    const ranked=LEGACY_BOOKS.map(book=>{
      const title=legacyTokens(book.title),topic=legacyTokens(book.topic);let score=0;
      for(const term of terms){const idf=1+Math.log(166/((LEGACY_DF.get(term)||0)+1));if(title.includes(term))score+=3*idf;if(topic.includes(term))score+=2*idf;}
      if(query.length>=3&&(query===legacyNormalize(book.title)||query===legacyNormalize(book.topic)))score+=100;else if(query.length>=3&&(legacyNormalize(book.title).includes(query)||legacyNormalize(book.topic).includes(query)))score+=50;
      return {book,score};
    }).sort((a,b)=>b.score-a.score);
    if(!ranked[0]||ranked[0].score<=0)return null;
    if(ranked[1]&&Math.abs(ranked[0].score-ranked[1].score)<0.0001)return null;
    return ranked[0].book;
  }
  function normalizeBookDigits(value){return String(value||"").replace(/[٠-٩۰-۹]/g,c=>String("٠١٢٣٤٥٦٧٨٩".includes(c)?"٠١٢٣٤٥٦٧٨٩".indexOf(c):"۰۱۲۳۴۵۶۷۸۹".indexOf(c)));}
  function approvedBooks(){return LEGACY_BOOKS.filter(book=>Number.isInteger(book.id)&&book.id>=1&&book.id<=165);}
  function bookRequest(value){
    const text=String(value||"").trim(),normalized=normalizeBookDigits(text);
    const explicit=/(?:الكتاب|كتاب|\bbook\b)/i.test(normalized);
    const number=normalized.match(/(?:الكتاب|كتاب|\bbook\b)\s*(?:رقم\s*)?[:#-]?\s*(\d{1,4})(?!\d)/i);
    if(number){const id=Number(number[1]);return {explicit:true,id,book:approvedBooks().find(b=>b.id===id)||null,query:text};}
    const catalog=approvedBooks();
    const normalizedQuery=legacyNormalize(text);
    const actionQuery=normalizedQuery.replace(/^(?:(?:من فضلك|لو سمحت)\\s+)?(?:لخص|لخّص|اشرح|اقرا|اقرأ|راجع|اعرض|حدثني عن|كلمني عن)\\s+(?:لي\\s+)?/i,"").trim();
    const exact=catalog.find(book=>{
      const title=legacyNormalize(book.title),topic=legacyNormalize(book.topic);
      return normalizedQuery===title||normalizedQuery===topic||actionQuery===title||actionQuery===topic;
    });
    if(exact)return {explicit:true,id:exact.id,book:exact,query:text};
    // A title fragment inside an unrelated question must not hijack normal chat.
    // Substring matching is allowed only when the user explicitly says "book/كتاب".
    const named=explicit?catalog.find(book=>{
      const title=legacyNormalize(book.title);
      return title.length>3&&normalizedQuery.includes(title);
    }):null;
    if(named)return {explicit:true,id:named.id,book:named,query:text};
    return {explicit, id:null, book:null, query:text};
  }
  function bookFor(value){
    const request=bookRequest(value);
    return request.explicit&&request.book?request.book:null;
  }
  function suggestBooks(value,limit=3){
    const catalog=approvedBooks(),text=normalizeBookDigits(value),number=text.match(/(?:الكتاب|كتاب|book)\s*(?:رقم\s*)?[:#-]?\s*(\d{1,4})/i);
    if(number){const id=Number(number[1]);return catalog.slice().sort((a,b)=>Math.abs(a.id-id)-Math.abs(b.id-id)||a.id-b.id).slice(0,Math.max(1,Math.min(5,limit)));}
    const ranked=matchLegacyBook(value);
    if(ranked)return [ranked,...catalog.filter(b=>b.id!==ranked.id)].slice(0,Math.max(1,Math.min(5,limit)));
    return catalog.slice(0,Math.max(1,Math.min(5,limit)));
  }
  function retrieve(value,documentText){
    const book=bookFor(value);
    if(!book||typeof documentText!=="string"||!documentText.trim()) return null;
    const terms=String(value||"").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(x=>x.length>2);
    const section=String(value||"").match(/(?:القسم|الفصل|section)\s*([0-9٠-٩۰-۹]+)/i);
    let scoped=documentText;
    if(section){const n=Number(section[1].replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)-(c>='۰'?1776:1632))));const lines=documentText.split("\n");const start=lines.findIndex(l=>new RegExp("^#{1,6}\\s+"+n+"[.\\s]").test(l));if(start>=0){let end=start+1;while(end<lines.length&&!/^#{1,6}\s+/.test(lines[end]))end++;scoped=lines.slice(start,end).join("\n");}}
    const paragraphs=scoped.split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean);
    const ranked=paragraphs.map((paragraph,index)=>({paragraph,index,score:terms.reduce((n,term)=>n+(paragraph.toLowerCase().includes(term)?1:0),0)})).filter(x=>x.score>0||scoped!==documentText).sort((a,b)=>b.score-a.score||a.index-b.index).slice(0,8);
    return {book,summaryPath:book.summaryPath||"",evidence:ranked.map(x=>x.paragraph.slice(0,1800)),source:book.path};
  }
    function books(){return approvedBooks().map(book=>({...book,sections:book.sections.slice()}));}
  function contextFor(value){
    const item=select(value),book=bookFor(value);
    return "منهج Joker التعليمي — المسار الحالي: "+item.name+". الهدف: "+item.goal+" التدريب العملي: "+item.practice+(book?"\nالكتاب المرجعي: "+book.id+" — "+book.title+" — "+book.path+"\nملخص الكتاب: "+(book.summaryPath||"غير متوفر")+"\nأقسام الكتاب: "+book.sections.join("، "):"")+"\n"+UNIVERSAL.join("\n");
  }
  function curriculum(){return CURRICULUM.map(({id,name,goal})=>({id,name,goal}));}
  function knowledgeIndex(){return root.JokerKnowledgeIndex?.entries(books())||[];}
  root.JokerLearning=Object.freeze({select,contextFor,curriculum,bookFor,bookRequest,suggestBooks,books,retrieve,knowledgeIndex,version:4});
  if(typeof module!=="undefined"&&module.exports) module.exports=root.JokerLearning;
})(globalThis);
