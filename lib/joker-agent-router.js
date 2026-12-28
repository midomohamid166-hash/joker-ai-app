"use strict";
const AGENTS=Object.freeze({
 understanding:{id:"understanding",name:"وكيل الفهم",role:"حلّل نية المستخدم وسياق الرسالة الحالية فقط، وميّز الطلب عن الافتراضات."},
 memory:{id:"memory",name:"وكيل الذاكرة",role:"استرجع ونظّم سياق الذاكرة المتاح فقط، ولا تختلق ذكريات أو حقائق."},
 planning:{id:"planning",name:"وكيل التخطيط",role:"حوّل الهدف إلى خطة مرتبة واعتماديات ومعايير تحقق، ولا تنفذ إجراءً محميًا."},
 program:{id:"program",name:"وكيل صناعة البرامج",role:"متخصص في تصميم وبناء التطبيقات والمواقع والأنظمة متعددة الصفحات."},
 game:{id:"game",name:"وكيل صناعة الألعاب",role:"متخصص في تصميم وبناء الألعاب ومنطق اللعب والمراحل والتحكم."},
 image:{id:"image",name:"وكيل الصور والتصميم",role:"متخصص في تحليل الصور والتصميم وتحرير الصور عند توفر أداة فعلية."},
 video:{id:"video",name:"وكيل الفيديو",role:"متخصص في تخطيط الفيديو والمشاهد والتحرير عند توفر أداة فعلية."},
 research:{id:"research",name:"وكيل البحث",role:"متخصص في البحث وجمع الأدلة والمقارنة مع توضيح المصادر والقيود."},
 security:{id:"security",name:"وكيل الأمن",role:"متخصص في مراجعة أمان مشروع المستخدم المصرح به فقط، دون استهداف أنظمة خارج النطاق."},
 quality:{id:"quality",name:"وكيل الاختبار والجودة",role:"متخصص في الاختبارات وقياس الأداء واكتشاف التراجعات وتوثيق النتائج."},
 store:{id:"store",name:"وكيل المتجر والمشاريع",role:"متخصص في المتجر الرقمي وإدارة التطبيقات والألعاب والمشاريع."},
 knowledge:{id:"knowledge",name:"وكيل المعرفة والمراجع",role:"متخصص في فهرسة الكتب والملفات والمراجع والتحقق من وجودها ومحتواها."}
});
const RULES=[
 ["security",/(?:أمن|أمان|امان|اختراق|ثغرات|حماية|cyber|security|penetration test)/iu],
 ["quality",/(?:اختبر|اختبارات|اختبار|أداء|اداء|سرعة|بطء|benchmark|performance|qa|regression)/iu],
 ["game",/(?:لعبة|ألعاب|العاب|game|gaming|مراحل اللعبة)/iu],
 ["program",/(?:برنامج|تطبيق|موقع|سوفت ?وير|application|software|website|web app|\\bapi\\b|backend|frontend|database|programming|coding|\\bcode\\b|برمج|كود|قاعدة بيانات|تطوير تطبيق)/iu],
 ["image",/(?:صورة|صور|تصميم|ارسم|image|illustration|photo)/iu],
 ["video",/(?:فيديو|مونتاج|تحريك|مشاهد|video|animation|clip)/iu],
 ["store",/(?:متجر|سلة|منتجات|طلبات|نشر تطبيق|store|cart|marketplace)/iu],
 ["knowledge",/(?:كتاب|كتب|مرجع|مراجع|مكتبة المعرفة|catalog)/iu],
 ["research",/(?:ابحث|بحث|دور على|مصادر|قارن|تحقق من|research|search|latest)/iu],
 ["memory",/(?:ذاكرة|افتكر|تذكر|احفظ|استرجع|memory|remember)/iu],
 ["planning",/(?:خطط|خطة|رتب|جدول|مراحل التنفيذ|plan|roadmap)/iu],
 ["understanding",/(?:افهم|حلل|فسر|وضح المقصود|understand|analyze)/iu]
];
function route(input){
 const text=typeof input==="string"?input:String(input&&input.text||"");
 for(const [id,re] of RULES)if(re.test(text))return Object.freeze({...AGENTS[id],execution:"server",manager:"joker",parallelAgents:0});
 return Object.freeze({id:"joker-manager",name:"Joker المدير",role:"أدر الطلب بنفسك دون تشغيل وكيل متخصص غير مطلوب.",execution:"server",manager:"joker",parallelAgents:0});
}
function systemInstruction(selection){
 const agent=AGENTS[selection&&selection.id];
 const selected=agent||{name:"Joker المدير",role:"أدر الطلب بنفسك."};
 return "توجيه الوكيل النشط: "+selected.name+". "+selected.role+"\nقاعدة التوزيع: يعمل وكيل متخصص واحد فقط لهذا الطلب؛ لا تستدعِ أو تشغّل بقية الوكلاء بالتوازي. Joker المدير يظل مسؤولًا عن النتيجة ومراجعتها. المعالجة الذكية تتم على الخادم، ولا تنقل استدلال النموذج أو بناء المهام الثقيلة إلى جهاز المستخدم. لا تدّعِ تنفيذ أداة غير متاحة.";
}
module.exports=Object.freeze({AGENTS,route,systemInstruction});
