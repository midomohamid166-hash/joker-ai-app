(function(root){
"use strict";
function escapeHTML(s){return String(s||"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}
function lastUser(messages){
 for(let i=(messages||[]).length-1;i>=0;i--){
  if(messages[i]?.role!=="user")continue;
  let content=String(messages[i].content||"");
  const injectedMarkers=["\n\nملاحظات من ذاكرة جوكر المحلية، حفظها المستخدم صراحةً:","\n\nتوجيه مهارة جوكر الحالية:","\n\nتوجيه مهارات جوكر للمهمة الحالية:"];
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
  if(t==="+")return primary();
  if(t==="-")return -primary();
  if(t==="("){const v=add();if(tokens[i++]!==")")throw Error("parenthesis");return v;}
  if(t===undefined||!/^\d/.test(t)&&!/^\.\d/.test(t))throw Error("number");
  const n=Number(t);if(!Number.isFinite(n))throw Error("number");return n;
 }
 function power(){let v=primary();if(tokens[i]==="^"){i++;v=Math.pow(v,power());}return v;}
 function product(){let v=power();while(["*","/","%"].includes(tokens[i])){const op=tokens[i++],r=power();if((op==="/"||op==="%")&&r===0)throw Error("zero");v=op==="*"?v*r:op==="/"?v/r:v%r;}return v;}
 function add(){let v=product();while(tokens[i]==="+"||tokens[i]==="-"){const op=tokens[i++],r=product();v=op==="+"?v+r:v-r;}return v;}
 try{const value=add();if(i!==tokens.length||!Number.isFinite(value)||Math.abs(value)>1e15)return null;return Number(value.toPrecision(12));}catch(_){return null;}
}
function buildProject(prompt){
 const p=String(prompt||"").toLowerCase(), game=/لعبة|لعبه|game|سباق|سيارات|عربيات/.test(p);
 const title=game?"لعبة التحدي":"تطبيق جوكر المحلي";
 const safe=escapeHTML(title);
 if(game)return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${safe}</title><style>*{box-sizing:border-box}body{margin:0;background:#0b1020;color:#eef4ff;font-family:system-ui;text-align:center;padding:18px}main{max-width:720px;margin:auto}canvas{width:100%;max-width:560px;background:linear-gradient(#14294a,#07101d);border:1px solid #456;border-radius:18px;touch-action:none}button{padding:13px 24px;border:0;border-radius:12px;background:#08bde8;color:#00121b;font-weight:800;font-size:17px}p{color:#b9c8dd}</style></head><body><main><h1>${safe}</h1><p>حرّك اللاعب واجمع النجوم. تعمل دون إنترنت.</p><h2>النقاط: <b id="score">0</b></h2><canvas id="game" width="560" height="420"></canvas><p><button id="start">ابدأ / أعد اللعب</button></p><p>المس يمين أو يسار الشاشة لتحريك اللاعب.</p></main><script>
const c=document.getElementById('game'),x=c.getContext('2d'),scoreEl=document.getElementById('score');let px=280,items=[],score=0,running=false,last=0;
function reset(){px=280;items=[];score=0;scoreEl.textContent='0';running=true;last=0;requestAnimationFrame(loop)}
function loop(t){if(!running)return;if(t-last>650){items.push({x:20+Math.random()*520,y:-10});last=t}x.clearRect(0,0,560,420);x.fillStyle='#46d9ff';x.fillRect(px-18,365,36,30);for(const a of items){a.y+=3;x.fillStyle='#ffd45c';x.beginPath();x.arc(a.x,a.y,9,0,7);x.fill();if(Math.abs(a.x-px)<25&&Math.abs(a.y-380)<25){score++;scoreEl.textContent=score;a.y=500}}items=items.filter(a=>a.y<440);requestAnimationFrame(loop)}
c.addEventListener('pointerdown',e=>{const r=c.getBoundingClientRect();px=Math.max(18,Math.min(542,(e.clientX-r.left)/r.width*560))});document.getElementById('start').onclick=reset;reset();
</script></body></html>`;
 return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${safe}</title><style>*{box-sizing:border-box}body{margin:0;background:#0b1020;color:#eef4ff;font-family:system-ui;padding:22px}main{max-width:680px;margin:5vh auto;background:#151f33;padding:22px;border-radius:20px}input,button{font:inherit;padding:12px;border-radius:10px;border:1px solid #40516d}input{width:100%;margin:10px 0;background:#0b1425;color:white}button{background:#08bde8;color:#00121b;font-weight:800}li{padding:10px;border-bottom:1px solid #34435c}</style></head><body><main><h1>${safe}</h1><p>نموذج محلي قابل للتفاعل والحفظ على الجهاز.</p><form id="f"><input id="v" placeholder="اكتب عنصرًا جديدًا" required><button>إضافة</button></form><ul id="list"></ul><script>const f=document.getElementById('f'),v=document.getElementById('v'),l=document.getElementById('list');let data=[];try{data=JSON.parse(localStorage.getItem('joker-local-project')||'[]')}catch(e){}function draw(){l.replaceChildren();data.forEach((s,i)=>{const li=document.createElement('li'),b=document.createElement('button');li.append(document.createTextNode(s+' '));b.textContent='حذف';b.onclick=()=>{data.splice(i,1);save()};li.append(b);l.append(li)})}function save(){localStorage.setItem('joker-local-project',JSON.stringify(data));draw()}f.onsubmit=e=>{e.preventDefault();if(v.value.trim()){data.push(v.value.trim());v.value='';save()}};draw();</script></main></body></html>`;
}
async function generate(input){
 const messages=input?.messages||[], user=lastUser(messages), task=input?.task||"general";
 if(messages.some(m=>m?.image)&&task==="vision")return {provider:"Joker Local",model:"offline-rules-v1",reply:"وصلتني الصورة، لكن إصدار العقل المحلي الحالي لا يحتوي على نموذج رؤية يعمل دون إنترنت؛ أقدر أساعدك في النصوص والإنشاء المحلي، أما تحليل محتوى الصورة فيحتاج نموذج رؤية مثبتًا على الجهاز."};
 if(task==="program-spec"){
  const match=user.match(/(?:فكرة التطبيق المطلوب تنفيذها|فكرة التطبيق|الفكرة|التعديل المطلوب|التعديل):\s*([^\n]+)/i);
  const idea=(match?.[1]||user).trim().slice(0,100);
  const has=(re)=>re.test(user);
  let pages=["الرئيسية","لوحة التحكم","إدارة البيانات"],fields=[{name:"العنوان",type:"text"},{name:"الوصف",type:"textarea"},{name:"الحالة",type:"text"},{name:"تاريخ الإنشاء",type:"date"}];
  if(has(/مطعم|مطاعم|كافيه|كافيتريا|restaurant|cafe|cafeteria/)){pages=["الرئيسية","لوحة التحكم","قائمة الطعام","الطلبات","الطاولات والحجوزات","الموردون","التقارير"];fields=[{name:"اسم الصنف",type:"text"},{name:"القسم",type:"text"},{name:"السعر",type:"number"},{name:"متاح للبيع",type:"checkbox"},{name:"رقم الطلب",type:"text"},{name:"اسم العميل",type:"text"},{name:"رقم الطاولة",type:"number"},{name:"وقت الحجز",type:"time"},{name:"حالة الطلب",type:"text"}];}\n  else if(has(/مخزون|مستودع|منتج|بضاعة|inventory|stock/)){pages=["الرئيسية","لوحة التحكم","المنتجات","حركة المخزون","الموردون","التقارير"];fields=[{name:"اسم المنتج",type:"text"},{name:"رمز المنتج",type:"text"},{name:"الكمية المتاحة",type:"number"},{name:"حد إعادة الطلب",type:"number"},{name:"سعر الوحدة",type:"number"},{name:"المورد",type:"text"},{name:"تاريخ التحديث",type:"date"}];}
  else if(has(/متجر|مبيعات|طلبات|بيع|تجارة|shop|store|sales/)){pages=["الرئيسية","لوحة التحكم","المنتجات","الطلبات","العملاء","التقارير"];fields=[{name:"رقم الطلب",type:"text"},{name:"اسم العميل",type:"text"},{name:"المنتج",type:"text"},{name:"الكمية",type:"number"},{name:"الإجمالي",type:"number"},{name:"حالة الطلب",type:"text"},{name:"تاريخ الطلب",type:"date"}];}
  else if(has(/مدرسة|طلاب|طالب|تعليم|دروس|school|student/)){pages=["الرئيسية","لوحة التحكم","الطلاب","الحضور","الدرجات","الفصول"];fields=[{name:"اسم الطالب",type:"text"},{name:"رقم الطالب",type:"text"},{name:"الفصل",type:"text"},{name:"الحضور",type:"text"},{name:"الدرجة",type:"number"},{name:"تاريخ التسجيل",type:"date"}];}
  else if(has(/عيادة|مرضى|مريض|طبيب|حجز|clinic|patient/)){pages=["الرئيسية","لوحة التحكم","المرضى","المواعيد","الزيارات","التقارير"];fields=[{name:"اسم المريض",type:"text"},{name:"رقم الملف",type:"text"},{name:"موعد الزيارة",type:"date"},{name:"سبب الزيارة",type:"textarea"},{name:"الطبيب",type:"text"},{name:"حالة الموعد",type:"text"}];}
  else if(has(/مهام|مشروع|فريق|task|project|team/)){pages=["الرئيسية","لوحة التحكم","المشروعات","المهام","أعضاء الفريق","التقارير"];fields=[{name:"اسم المهمة",type:"text"},{name:"المشروع",type:"text"},{name:"المسؤول",type:"text"},{name:"الأولوية",type:"text"},{name:"الحالة",type:"text"},{name:"موعد التسليم",type:"date"},{name:"التفاصيل",type:"textarea"}];}
  else if(has(/مصروف|ميزانية|حسابات|مالية|ماليات|finance|budget/)){pages=["الرئيسية","لوحة التحكم","الإيرادات","المصروفات","التصنيفات","التقارير"];fields=[{name:"البيان",type:"text"},{name:"نوع الحركة",type:"text"},{name:"التصنيف",type:"text"},{name:"المبلغ",type:"number"},{name:"تاريخ الحركة",type:"date"},{name:"ملاحظات",type:"textarea"}];}
  else if(has(/فندق|فنادق|غرف|hotel|hospitality/)){pages=["الرئيسية","لوحة التحكم","الغرف","النزلاء","الحجوزات","خدمات الغرف","التقارير"];fields=[{name:"رقم الغرفة",type:"text"},{name:"نوع الغرفة",type:"text"},{name:"السعر لليلة",type:"number"},{name:"متاحة",type:"checkbox"},{name:"اسم النزيل",type:"text"},{name:"رقم الهاتف",type:"tel"},{name:"تاريخ الوصول",type:"date"},{name:"تاريخ المغادرة",type:"date"},{name:"حالة الحجز",type:"text"}];}
  else if(has(/جيم|جيمات|نادي رياضي|لياقة|اشتراكات رياضية|gym|fitness/)){pages=["الرئيسية","لوحة التحكم","الأعضاء","الاشتراكات","الحضور","المدربون","المدفوعات المسجلة","التقارير"];fields=[{name:"اسم العضو",type:"text"},{name:"رقم العضوية",type:"text"},{name:"رقم الهاتف",type:"tel"},{name:"نوع الاشتراك",type:"text"},{name:"تاريخ البداية",type:"date"},{name:"تاريخ الانتهاء",type:"date"},{name:"نشط",type:"checkbox"},{name:"المدرب",type:"text"}];}
  else if(has(/مكتبة|كتب|استعارة|library|books|borrow/)){pages=["الرئيسية","لوحة التحكم","الكتب","الأعضاء","الإعارات","الإرجاع","التقارير"];fields=[{name:"عنوان الكتاب",type:"text"},{name:"المؤلف",type:"text"},{name:"رقم ISBN",type:"text"},{name:"التصنيف",type:"text"},{name:"عدد النسخ",type:"number"},{name:"اسم المستعير",type:"text"},{name:"تاريخ الإعارة",type:"date"},{name:"موعد الإرجاع",type:"date"},{name:"تم الإرجاع",type:"checkbox"}];}
  else if(has(/موارد بشرية|شؤون عاملين|موظفين|موظف|hr management|human resources|employees/)){pages=["الرئيسية","لوحة التحكم","الموظفون","الأقسام","الحضور والانصراف","الإجازات","سجل الرواتب","التقارير"];fields=[{name:"اسم الموظف",type:"text"},{name:"الرقم الوظيفي",type:"text"},{name:"القسم",type:"text"},{name:"المسمى الوظيفي",type:"text"},{name:"رقم الهاتف",type:"tel"},{name:"تاريخ التعيين",type:"date"},{name:"حاضر اليوم",type:"checkbox"},{name:"نوع الإجازة",type:"text"},{name:"أيام الإجازة",type:"number"}];}
  else if(has(/صيانة|ورشة|إصلاح أجهزة|مركز صيانة|repair shop|workshop|maintenance/)){pages=["الرئيسية","لوحة التحكم","العملاء","الأجهزة","أوامر الصيانة","قطع الغيار","الفنيون","التقارير"];fields=[{name:"اسم العميل",type:"text"},{name:"رقم الهاتف",type:"tel"},{name:"نوع الجهاز",type:"text"},{name:"الرقم التسلسلي",type:"text"},{name:"وصف العطل",type:"textarea"},{name:"الفني المسؤول",type:"text"},{name:"تكلفة تقديرية",type:"number"},{name:"موعد التسليم",type:"date"},{name:"حالة الصيانة",type:"text"}];}
  else if(has(/توصيل|شحن|مندوب|طرود|delivery|shipping|courier/)){pages=["الرئيسية","لوحة التحكم","الشحنات","العملاء","المناديب","المناطق","تتبع التسليم","التقارير"];fields=[{name:"رقم الشحنة",type:"text"},{name:"اسم المستلم",type:"text"},{name:"رقم الهاتف",type:"tel"},{name:"عنوان التسليم",type:"textarea"},{name:"المندوب",type:"text"},{name:"منطقة التوصيل",type:"text"},{name:"رسوم التوصيل",type:"number"},{name:"موعد التسليم",type:"date"},{name:"حالة الشحنة",type:"text"}];}
  const spec={name:idea||"تطبيقي",pages,fields,login:false};
  return {provider:"Joker Local Builder",model:"local-spec-v2",reply:JSON.stringify(spec)};
 }
 if(task==="creator"||task==="game-html"||/<!doctype html|أنشئ.*(?:لعبة|تطبيق)|اصنع.*(?:لعبة|تطبيق)/i.test(user)){
  return {provider:"Joker Local Builder",model:"template-engine-v1",reply:buildProject(user)};
 }
 const t=user.trim();
 const math=calculate(t);
 if(math!==null)return {provider:"Joker Local",model:"offline-math-v1",reply:"الناتج: "+math};
 if(!t)return {provider:"Joker Local",model:"offline-rules-v1",reply:"أنا جوكر المحلي. اكتب طلبك وسأساعدك بالوظائف المتاحة دون اتصال."};
 if(/اعرض.*ذاكرة|ذاكرة جوكر/.test(t))return {provider:"Joker Local",model:"offline-rules-v1",reply:"الذاكرة المحلية تُدار داخل التطبيق وتظل مستقلة عن مزود الذكاء. استخدم: احفظ في ذاكرة جوكر: ثم المعلومة، أو اعرض ذاكرة جوكر."};
 if(/مرحبا|السلام عليكم|اهلا|أهلا|هاي|hello/i.test(t))return {provider:"Joker Local",model:"offline-rules-v1",reply:"أهلًا بيك! أنا جوكر في وضع التشغيل المحلي. أقدر أكمل المهام الأساسية وأحفظ محادثتك على الجهاز، لكن قدراتي هنا أبسط من نموذج لغوي كبير."};
 if(/من أنت|انت مين|مين انت/.test(t))return {provider:"Joker Local",model:"offline-rules-v1",reply:"أنا Joker Local، وضع احتياطي مدمج داخل التطبيق. أعمل دون مفاتيح أو إنترنت، وأوفر ردودًا أساسية وإنشاء نماذج تطبيقات وألعاب بسيطة. لست نموذجًا لغويًا كبيرًا."};
 return {provider:"Joker Local",model:"offline-rules-v1",reply:"أنا شغال محليًا من غير مفتاح أو إنترنت. أقدر أساعدك بالمهام الأساسية، وأبني نموذج تطبيق أو لعبة بسيطة من الاستوديو. لكن محركي المحلي الحالي محدود وليس بديلًا مكافئًا لعقل سحابي متقدم. طلبك: «"+t.slice(0,700)+"». لو عايز تنفيذًا، اكتب «اصنع تطبيق» أو «اصنع لعبة» وافتح الاستوديو."};
}
root.JokerLocalBrain=Object.freeze({generate,buildProject,version:1});
})(globalThis);
