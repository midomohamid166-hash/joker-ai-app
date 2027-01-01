(function(root){
"use strict";
const personas=root.JokerPersonas || (typeof require==="function"?require("./joker-personas.js"):null);
const creator=root.JokerCreator || (typeof require==="function"?require("./joker-creator.js"):null);
function escapeHTML(s){return String(s||"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}
function lastUser(messages){
 for(let i=(messages||[]).length-1;i>=0;i--){
  if(messages[i]?.role!=="user")continue;
  let content=String(messages[i].content||"");
  const injectedMarkers=["\n\nملاحظات من ذاكرة جوكر المحلية، حفظها المستخدم صراحةً.","\n\nملاحظات من ذاكرة جوكر المحلية، حفظها المستخدم صراحةً:","\n\nتوجيه مهارة جوكر الحالية:","\n\nتعليمات أسلوب الحوار:"];
  for(const marker of injectedMarkers){const at=content.indexOf(marker);if(at>=0)content=content.slice(0,at);}
  return content.trim();
 }
 return "";
}
function calculate(input){
 const normalized=String(input||"").replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/٫/g,".").replace(/[×x]/gi,"*").replace(/÷/g,"/");
 const expression=normalized.replace(/^(?:احسب(?:لي)?|كم يساوي|ما ناتج|calculate|what is)\s*/i,"").replace(/=\s*\?$/," ").trim();
 if(!expression||!/^[0-9+*/%^().\s-]+$/.test(expression))return null;
 const tokens=expression.match(/(?:\d+(?:\.\d*)?|\.\d+)|[-+*\/%^()]/g)||[];
 if(tokens.join("").replace(/\s/g,"")!==expression.replace(/\s/g,""))return null;
 let i=0;
 function primary(){
  const t=tokens[i++];
  if(t==="("){const v=add();if(tokens[i++]!==")")throw Error("parenthesis");return v;}
  if(t===undefined||!/^\d/.test(t)&&!/^\.\d/.test(t))throw Error("number");
  const n=Number(t);if(!Number.isFinite(n))throw Error("number");return n;
 }
 function power(){let v=primary();if(tokens[i]==="^"){i++;v=Math.pow(v,unary());}return v;}
 function unary(){if(tokens[i]==="+"){i++;return unary();}if(tokens[i]==="-"){i++;return -unary();}return power();}
 function product(){let v=unary();while(["*","/","%"].includes(tokens[i])){const op=tokens[i++],r=unary();if((op==="/"||op==="%")&&r===0)throw Error("zero");v=op==="*"?v*r:op==="/"?v/r:v%r;}return v;}
 function add(){let v=product();while(tokens[i]==="+"||tokens[i]==="-"){const op=tokens[i++],r=product();v=op==="+"?v+r:v-r;}return v;}
 try{const value=add();if(i!==tokens.length||!Number.isFinite(value)||Math.abs(value)>1e15)return null;return Number(value.toPrecision(12));}catch(_){return null;}
}
function cleanQuestion(value){return String(value||"").trim().replace(/[؟?!.،,]/g,"").replace(/\s+/g," ");}
function explicitCreatorRequest(value){const t=cleanQuestion(value);return /^(?:اصنع|أنشئ|انشئ|ابن[يِ]|نفذ|صمم)\s+(?:لي\s+)?(?:تطبيق|برنامج|موقع|لعبة|game|app|application)(?:\b|$)/i.test(t)||/^(?:اصنع|أنشئ|انشئ)\s+(?:لي\s+)?(?:تطبيق|برنامج|موقع|لعبة)/i.test(t);}
const SENSES=["العين","الودن","اللمس والتفاعل","المكان","الحركة","التوازن والفيزياء","الذاكرة","الكلام واللغة","الوقت والإيقاع","الجودة"];
function localFacts(user,input){
 const t=cleanQuestion(user);
 const reg=root.JokerSensoryRegistry?.getData?.()||null;
 if(/(?:كام|كم|عدد).*(?:حاسة|حواس)|(?:حاسة|حواس).*(?:استخدمت|مستخدمة|شغالة|مفعلة|مخططة)/i.test(t)){
  const a=reg?.agents?.find(x=>x.id==="joker");
  const senses=a?.senses||SENSES.map(name=>({name,status:"planned_not_tested"}));
  const ok=senses.filter(x=>x.status==="verified"&&x.evidence);
  return "أنا جوكر، عندي 10 حواس: "+senses.map(x=>x.name).join("، ")+". المثبتة بدليل: "+(ok.length?ok.map(x=>x.name).join("، "):"صفر؛ كلها مخططة وغير مختبرة حتى الآن.");
 }
 if(/ميمو.*(?:ظاهر|مخفي)|(?:هل|هو).*(?:ميمو).*(?:ظاهر|مخفي)|ميمو فين/i.test(t)){
  const u=input?.uiState||root.JokerUIState?.snapshot?.();
  return typeof u?.memoVisible==="boolean"?"ميمو "+(u.memoVisible?"ظاهر":"مخفي")+" حسب uiState الحالي.":"حالة ميمو غير متاحة محليًا الآن، ولن أخمن.";
 }
 if(/(?:فهرس|قائمة).*(?:الكتب|الكتاب)|(?:الكتب|الكتاب).*(?:المعتمدة|المكتبة)|(?:ايه|إيه|ما).*(?:الكتب).*(?:المتاحة|عندك)/i.test(t)){
  const books=root.JokerLearning?.books?.()||[],list=books.filter(b=>Number(b.id)>=1&&Number(b.id)<=165).sort((a,b)=>Number(a.id)-Number(b.id));
  if(list.length!==165)return "الفهرس المعتمد نطاقه 1–165، والمتاح محليًا "+list.length+" سجلًا فقط؛ لن أخترع بقية القائمة.";
  return "الكتب المتاحة في المكتبة المحلية:\\n"+list.map(b=>b.id+". "+(b.title||b.topic||"عنوان غير مسجل")).join("\\n");
 }
 if(/اختبار انقطاع الشبكة|اختبر انقطاع الشبكة|اختبار الشبكة/i.test(t))return "أنا شغال محليًا. اختبار انقطاع الشبكة: عند HTTP 0 أسجل NETWORK_ERROR محليًا مع Commit والوقت فقط، ولا أمنع إجابة محلية موثوقة. حالة السحابة تُعرض منفصلة عن عمل العقل المحلي."
 if(/(?:انت مين|مين انت|من أنت|من انت)/i.test(t))return "أنا جوكر، المساعد الأساسي والمدير في Joker AI. ميمو شخصية مرافقة مستقلة، وعين حورس مسؤولة عن الإحساس والحماية.";
 return null;
}
function buildProject(){
 throw new Error("محرك البناء المحلي غير قادر على إنتاج تطبيق أو لعبة كاملة؛ لن أستبدل طلبك بنموذج صغير.");
}
async function generate(input){
 const messages=input?.messages||[], user=lastUser(messages), task=input?.task||"general";
 const facts=localFacts(user,input);
 if(facts)return {provider:"Joker Local",model:"offline-project-facts-v1",reply:facts};
 if(messages.some(m=>m?.image)&&task==="vision")return {provider:"Joker Local",model:"offline-rules-v1",reply:"وصلتني الصورة، لكن إصدار العقل المحلي الحالي لا يحتوي على نموذج رؤية يعمل دون إنترنت؛ أقدر أساعدك في النصوص والإنشاء المحلي، أما تحليل محتوى الصورة فيحتاج نموذج رؤية مثبتًا على الجهاز."};
 if(task==="program-spec"){
  const match=user.match(/(?:فكرة التطبيق المطلوب تنفيذها|فكرة التطبيق|الفكرة|التعديل المطلوب|التعديل):\s*([^\n]+)/i);
  const idea=(match?.[1]||user).trim().slice(0,100);
  const has=(re)=>re.test(user);
  let pages=["الرئيسية","لوحة التحكم","إدارة البيانات"],fields=[{name:"العنوان",type:"text"},{name:"الوصف",type:"textarea"},{name:"الحالة",type:"text"},{name:"تاريخ الإنشاء",type:"date"}];
  if(has(/مخزون|مستودع|منتج|بضاعة|inventory|stock/)){pages=["الرئيسية","لوحة التحكم","المنتجات","حركة المخزون","الموردون","التقارير"];fields=[{name:"اسم المنتج",type:"text"},{name:"رمز المنتج",type:"text"},{name:"الكمية المتاحة",type:"number"},{name:"حد إعادة الطلب",type:"number"},{name:"سعر الوحدة",type:"number"},{name:"المورد",type:"text"},{name:"تاريخ التحديث",type:"date"}];}
  else if(has(/متجر|مبيعات|طلبات|بيع|تجارة|shop|store|sales/)){pages=["الرئيسية","لوحة التحكم","المنتجات","الطلبات","العملاء","التقارير"];fields=[{name:"رقم الطلب",type:"text"},{name:"اسم العميل",type:"text"},{name:"المنتج",type:"text"},{name:"الكمية",type:"number"},{name:"الإجمالي",type:"number"},{name:"حالة الطلب",type:"text"},{name:"تاريخ الطلب",type:"date"}];}
  else if(has(/مدرسة|طلاب|طالب|تعليم|دروس|school|student/)){pages=["الرئيسية","لوحة التحكم","الطلاب","الحضور","الدرجات","الفصول"];fields=[{name:"اسم الطالب",type:"text"},{name:"رقم الطالب",type:"text"},{name:"الفصل",type:"text"},{name:"الحضور",type:"text"},{name:"الدرجة",type:"number"},{name:"تاريخ التسجيل",type:"date"}];}
  else if(has(/عيادة|مرضى|مريض|طبيب|حجز|clinic|patient/)){pages=["الرئيسية","لوحة التحكم","المرضى","المواعيد","الزيارات","التقارير"];fields=[{name:"اسم المريض",type:"text"},{name:"رقم الملف",type:"text"},{name:"موعد الزيارة",type:"date"},{name:"سبب الزيارة",type:"textarea"},{name:"الطبيب",type:"text"},{name:"حالة الموعد",type:"text"}];}
  else if(has(/مهام|مشروع|فريق|task|project|team/)){pages=["الرئيسية","لوحة التحكم","المشروعات","المهام","أعضاء الفريق","التقارير"];fields=[{name:"اسم المهمة",type:"text"},{name:"المشروع",type:"text"},{name:"المسؤول",type:"text"},{name:"الأولوية",type:"text"},{name:"الحالة",type:"text"},{name:"موعد التسليم",type:"date"},{name:"التفاصيل",type:"textarea"}];}
  else if(has(/مصروف|ميزانية|حسابات|مالية|ماليات|finance|budget/)){pages=["الرئيسية","لوحة التحكم","الإيرادات","المصروفات","التصنيفات","التقارير"];fields=[{name:"البيان",type:"text"},{name:"نوع الحركة",type:"text"},{name:"التصنيف",type:"text"},{name:"المبلغ",type:"number"},{name:"تاريخ الحركة",type:"date"},{name:"ملاحظات",type:"textarea"}];}
  const spec={name:idea||"تطبيقي",pages,fields,login:false};
  return {provider:"Joker Local Builder",model:"local-spec-v2",reply:JSON.stringify(spec)};
 }
 if(explicitCreatorRequest(user)&&(task==="creator"||task==="game-html"||task==="general")){
  return {provider:"Joker Local",model:"offline-builder-unavailable",reply:"محرك البناء المحلي لا يستطيع تنفيذ تطبيق أو لعبة كاملة بمواصفاتك. لن أنشئ نموذجًا صغيرًا بديلًا. أعد المحاولة عند توفر مولّد متصل قادر على تنفيذ النطاق المتفق عليه."};
 }
 const t=user.trim();
 // No personal profile data is exposed by the offline engine.
 const identity=t.replace(/[؟?!.،,]/g,"").trim().replace(/\s+/g," ");
 if(/^(?:مين ميمو|ميمو مين|من هو ميمو|من هي ميمو|من ميمو)$/.test(identity))return {provider:"Joker Local",model:"identity-card",reply:personas.joker+" "+personas.mimo};
 if(/^(?:مين صانعك|من صانعك|من هو صانعك|مين صنعك|مين عملك|من صنعك|مين مالكك)$/.test(identity))return {provider:"Joker Local",model:"identity-card",reply:creator ? creator.jokerReply : "هوية المنشئ غير متاحة محليًا."};
 const math=calculate(t);
 if(math!==null)return {provider:"Joker Local",model:"offline-math-v1",reply:"الناتج: "+math};
 if(!t)return {provider:"Joker Local",model:"offline-rules-v1",reply:"أنا جوكر المحلي. اكتب طلبك وسأساعدك بالوظائف المتاحة دون اتصال."};
 if(/اعرض.*ذاكرة|ذاكرة جوكر/.test(t))return {provider:"Joker Local",model:"offline-rules-v1",reply:"الذاكرة المحلية تُدار داخل التطبيق وتظل مستقلة عن مزود الذكاء. استخدم: احفظ في ذاكرة جوكر: ثم المعلومة، أو اعرض ذاكرة جوكر."};
 if(/مرحبا|السلام عليكم|اهلا|أهلا|هاي|hello/i.test(t))return {provider:"Joker Local",model:"offline-rules-v1",reply:"أهلًا بيك! أنا جوكر في وضع التشغيل المحلي. أقدر أكمل المهام الأساسية وأحفظ محادثتك على الجهاز، لكن قدراتي هنا أبسط من نموذج لغوي كبير."};
 if(/من أنت|انت مين|مين انت/.test(t))return {provider:"Joker Local",model:"identity-card",reply:"أنا جوكر، المساعد الذكي الأساسي في Joker AI. ميمو رفيقتي المستقلة وتظهر في فقاعة منفصلة. أنا صاحب الرد الأساسي، وميمو لا تحل محلي."};
 return {provider:"Joker Local",model:"offline-rules-v1",reply:"أنا شغال محليًا من غير مفتاح أو إنترنت. لا أملك إجابة محلية موثوقة عن السؤال ده في الملفات المتاحة؛ لو المعلومة تحتاج السحابة فهي غير متاحة حاليًا."};
}
root.JokerLocalBrain=Object.freeze({generate,buildProject,canAnswer(input){return !!localFacts(lastUser(input?.messages||[]),input||{});},version:2});
})(globalThis);
