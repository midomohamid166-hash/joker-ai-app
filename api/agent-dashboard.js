"use strict";
const fs=require("node:fs");
const path=require("node:path");
const router=require("../lib/joker-agent-router.js");
const learning=require("../joker-learning.js");
const retrieval=require("../lib/joker-book-retrieval.js");
const ROOT=path.resolve(__dirname,"..");
const EXCLUDED=[166,167,168,169,170,171,172,173];
const AGENT_BOOK_SCOPE={
 "joker-manager":"all",understanding:"all",memory:"all",planning:"program",program:"program",game:"game",
 image:"image",video:"video",research:"all",security:"security",quality:"quality",store:"store",knowledge:"all"
};
const CONNECTIONS={
 "joker-manager":"موجّه الطلبات العامة؛ يختار مسارًا واحدًا ولا يشغّل الوكلاء بالتوازي.",
 understanding:"JokerUnderstanding داخل /api/chat.js؛ محرك فهم مستقل.",
 memory:"JokerMemory يعتمد على تخزين المتصفح؛ موجود مع Central Brain، لكنه غير مستدعًى مباشرة من /api/chat.js.",
 planning:"JokerPlanning + JokerCentralBrain؛ التخطيط فقط ولا ينفّذ أوامر.",
 program:"joker-agent-router → /api/chat؛ استوديو البرامج يستخدم studio-engine وJokerBrainRouter.",
 game:"joker-agent-router → /api/chat؛ game-studio يستخدم JokerBrainRouter وPhaser CDN.",
 image:"joker-agent-router → /api/chat؛ استوديو التصميم يولد SVG، وأدوات Runway اختيارية عبر /api/runway.",
 video:"video-studio → /api/runway؛ يتطلب مفتاح Runway ومصادقة Supabase.",
 research:"توجيه إلى رد متخصص؛ لا يوجد تكامل بحث ويب موثق داخل هذا المسار.",
 security:"توجيه لمراجعة مشروع المستخدم؛ لم يثبت فحص أمني حي آلي في هذا المسار.",
 quality:"توجيه للاختبارات والجودة؛ نتائج CI تظهر منفصلة في سجل الاختبارات.",
 store:"store-digital.html → JokerSupabase؛ بيانات المتجر تتطلب اتصال Supabase واختبار حساب حي.",
 knowledge:"JokerBookRetrieval يقرأ نص الملفات الفعلية ويرجع الفقرة والقسم ورقم الكتاب."
};
const MISSING={
 "joker-manager":"لا يوجد سجل نشاط لحظي يثبت أن مهمة تعمل الآن.",
 understanding:"ربط فهم المحادثة بسياق Central Brain الكامل يحتاج اختبارًا حيًا.",
 memory:"ربط الذاكرة في مسار /api/chat غير مثبت؛ التخزين الحالي محلي بالمتصفح.",
 planning:"ربط التخطيط في مسار /api/chat غير مثبت؛ التنفيذ محظور عمدًا.",
 program:"اختبار إنشاء تطبيق كامل من البداية للنهاية على Preview وجهاز فعلي.",
 game:"اختبار لعبة كاملة وPhaser وتحميل الموارد والتحكم على جهاز فعلي.",
 image:"اختبار مزود صور فعلي؛ Runway يعتمد على وجود مفتاح صالح.",
 video:"اختبار Runway فعليًا ومصادقة Supabase وتوليد/تصدير فيديو.",
 research:"مصدر بحث خارجي موثق وتسجيل روابط الاستشهاد غير مثبتين.",
 security:"تشغيل فحص دفاعي محدد النطاق مع تقرير نتائج فعلي.",
 quality:"تشغيل خطة E2E فعلية على Preview مع توثيق الجهاز والمتصفح.",
 store:"اختبار Supabase حقيقي لعزل الحسابات والنشر والتنزيل؛ لا دفع حقيقي.",
 knowledge:"إصلاح 3 إخفاقات CI ثم إعادة تشغيل الاختبارات على آخر SHA."
};
function safeFile(relative){
 if(typeof relative!=="string")return null;
 const normalized=relative.replace(/\\/g,"/");
 if((!normalized.startsWith("knowledge/books/")&&!normalized.startsWith("docs/books/"))||normalized.split("/").includes(".."))return null;
 const absolute=path.resolve(ROOT,normalized);
 return absolute.startsWith(ROOT+path.sep)?absolute:null;
}
function fileInfo(relative){
 const file=safeFile(relative);
 if(!file)return {exists:false,bytes:0};
 try{const st=fs.statSync(file);if(!st.isFile())return {exists:false,bytes:0};const sample=fs.readFileSync(file,"utf8");return {exists:sample.trim().length>0,bytes:st.size};}
 catch(_){return {exists:false,bytes:0};}
}
function safeRequire(relative){
 try{return require(path.resolve(ROOT,relative));}catch(_){return null;}
}
function testRetrieval(agent,query,expected){
 try{
  const result=retrieval.retrieveForAgent(query,agent,{limit:8});
  const hit=result.sources.find(source=>expected.includes(source.bookId));
  const excerptVerified=!!hit&&!!safeFile(hit.path)&&fs.readFileSync(safeFile(hit.path),"utf8").includes(hit.excerpt);
  return {agent,query,status:hit&&excerptVerified?"passed":"failed",expectedBookIds:expected,resultStatus:result.status,targetAgent:result.targetAgent,checkedBooks:result.checkedBooks,indexedBooks:result.indexedBooks,source:hit&&excerptVerified?hit:null,topSources:result.sources.slice(0,3).map(x=>({bookId:x.bookId,title:x.title,section:x.section,score:x.score,path:x.path,lineStart:x.lineStart,lineEnd:x.lineEnd,excerpt:x.excerpt}))};
 }catch(error){return {agent,query,status:"failed",error:String(error.message||error),expectedBookIds:expected};}
}
module.exports=async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="GET"){res.setHeader("Allow","GET");return res.status(405).json({ok:false,error:"Method not allowed"});}
 const checkedAt=new Date().toISOString();
 const catalog=(learning.books()||[]).filter(book=>retrieval.PRESENT(Number(book.id))).sort((a,b)=>Number(a.id)-Number(b.id));
 const books=catalog.map(book=>{
  const content=fileInfo(book.path),summary=fileInfo(book.summaryPath);
  return {id:Number(book.id),title:book.title||("كتاب "+book.id),topic:book.topic||"",path:book.path||null,summaryPath:book.summaryPath||null,
   sections:Array.isArray(book.sections)?book.sections:[],categories:retrieval.categories(book),contentStatus:content.exists?"file_present":"missing",
   summaryStatus:summary.exists?"file_present":"missing",contentBytes:content.bytes,summaryBytes:summary.bytes};
 });
 const contentPresent=books.filter(b=>b.contentStatus==="file_present").length;
 const summariesPresent=books.filter(b=>b.summaryStatus==="file_present").length;
 const chatSource=(()=>{try{return fs.readFileSync(path.join(ROOT,"api/chat.js"),"utf8");}catch(_){return "";}})();
 const modules=[
  {id:"understanding",name:"محرك الفهم",file:"joker-understanding.js",api:"analyze",module:safeRequire("joker-understanding.js"),testRun:52347844882,testState:"success",connected:chatSource.includes("JokerUnderstanding")},
  {id:"memory",name:"محرك الذاكرة",file:"joker-memory.js",api:"create",module:(()=>{safeRequire("joker-memory.js");return globalThis.JokerMemory;})(),testRun:52347844882,testState:"success",connected:/JokerMemory|JokerCentralBrain/.test(chatSource)},
  {id:"planning",name:"محرك التخطيط",file:"joker-planning.js",api:"plan",module:safeRequire("joker-planning.js"),testRun:52347844779,testState:"success",connected:/JokerPlanning|JokerCentralBrain/.test(chatSource)},
  {id:"central",name:"Joker Central Brain",file:"joker-central-brain.js",api:"create",module:safeRequire("joker-central-brain.js"),testRun:52347844779,testState:"success",connected:chatSource.includes("JokerCentralBrain")},
  {id:"agent-router",name:"محرك توزيع الوكلاء",file:"lib/joker-agent-router.js",api:"route",module:router,testRun:52347844829,testState:"success",connected:chatSource.includes("JokerAgentRouter")},
  {id:"book-retrieval",name:"محرك استرجاع الكتب",file:"lib/joker-book-retrieval.js",api:"retrieveForAgent",module:retrieval,testRun:52347844832,testState:"failure",connected:chatSource.includes("JokerBookRetrieval")},
  {id:"studio",name:"محرك إنشاء البرامج",file:"studio-engine.js",api:"JokerStudio",module:null,testRun:52347844717,testState:"success",connected:false},
  {id:"local-brain",name:"العقل المحلي",file:"joker-local-brain.js",api:"generate",module:null,testRun:52347844717,testState:"success",connected:false}
 ].map(engine=>{
  const exists=fs.existsSync(path.join(ROOT,engine.file));
  const moduleReady=engine.id==="studio"||engine.id==="local-brain"?null:!!engine.module&&typeof engine.module[engine.api]==="function";
  return {id:engine.id,name:engine.name,file:engine.file,exists,moduleReady,connectedToChat:engine.connected,testState:engine.testState,testRun:engine.testRun,
   state:!exists?"unavailable":engine.testState==="failure"?"failed_tests":moduleReady===false?"unavailable":!engine.connected?"tested_not_connected":"ci_tested"};
 });
 const scopes=Object.keys(router.AGENTS);
 const samples=[
  testRetrieval("program","REST GraphQL API contracts backend architecture database transactions idempotency",[195]),
  testRetrieval("game","multiplayer game server authoritative state protocol snapshots netcode",[179,180]),
  testRetrieval("image","واجهة المستخدم التباين الألوان الوضع الداكن مناطق اللمس",[19]),
  testRetrieval("knowledge","وكيل المعرفة ابحث في الكتب عن لعبة جماعية server authoritative netcode","game"=== "game"?[179,180]:[])
 ];
 const manager={id:"joker-manager",name:"Joker المدير",role:"إدارة الطلبات العامة وتوزيعها على مسار متخصص واحد ومراجعة النتيجة.",scope:"all"};
 const agents=[manager,...scopes.map(id=>({...router.AGENTS[id],scope:AGENT_BOOK_SCOPE[id]||"all"}))].map(agent=>{
  const routeSample=agent.id==="joker-manager"?"اشرح لي الفكرة":({
   understanding:"افهم الطلب الحالي",memory:"استرجع الذاكرة",planning:"اعمل خطة تنفيذ",program:"ابني تطبيق",
   game:"صمم لعبة مراحل",image:"صمم صورة",video:"اعمل فيديو",research:"ابحث عن مصادر",
   security:"اختبر أمان المشروع",quality:"اختبر الجودة",store:"طور المتجر",knowledge:"راجع الكتب والمراجع"
  })[agent.id];
  const selected=router.route(routeSample);
  const routeReady=agent.id==="joker-manager"?selected.id==="joker-manager":selected.id===agent.id;
  const assigned=agent.scope==="all"?books:books.filter(book=>book.categories.includes(agent.scope));
  const suite=agent.id==="knowledge"?"failure":agent.id==="understanding"||agent.id==="memory"?"success":agent.id==="planning"?"success":agent.id==="joker-manager"||agent.id==="program"||agent.id==="game"||agent.id==="image"||agent.id==="video"||agent.id==="research"||agent.id==="security"||agent.id==="quality"||agent.id==="store"?"routing_only":"not_run";
  let state="awaiting_live_test",reason=MISSING[agent.id]||"لا يوجد إثبات تنفيذ حي لهذا الوكيل.";
  if(!routeReady){state="stopped";reason="اختبار التوجيه الداخلي لم يحدد هذا الوكيل بالعينة الحالية.";}
  else if(agent.id==="knowledge"){state="awaiting_fix";reason="اختبار استرجاع الكتب فشل 3 من 14؛ لا يعتمد كمحرك ناجح حتى إعادة CI.";}
  else if(agent.id==="image"||agent.id==="video"){state="awaiting_provider";reason="مسار التوجيه موجود؛ تشغيل أداة التوليد الفعلية يحتاج فحص إعداد المزود والمصادقة.";}
  return {id:agent.id,name:agent.name,role:agent.role,scope:agent.scope,bookCount:assigned.length,bookIds:assigned.map(b=>b.id),bookTitles:assigned.map(b=>({id:b.id,title:b.title})),
   routeReady,routeSelected:selected.id,connection:CONNECTIONS[agent.id]||"",missing:reason,state,suiteState:suite,lastChecked:checkedAt};
 });
 const products=[
  {id:"program",name:"صانع البرامج",file:"program-studio.html",engine:"studio-engine.js",connected:"/api/chat + JokerBrainRouter + JokerLocalBrain + Studio Engine",test:"اختبارات العقل المحلي ومحرك الاستوديو ناجحة في CI؛ لم يثبت بناء تطبيق كامل على Preview.",state:"awaiting_preview"},
  {id:"game",name:"صانع الألعاب",file:"game-studio.html",engine:"Phaser 3.90 CDN + JokerBrainRouter",connected:"/api/chat + Phaser من CDN",test:"الواجهة والمسار موجودان؛ لم يظهر اختبار E2E للعبة كاملة في تشغيل CI الحالي.",state:"awaiting_e2e"},
  {id:"image",name:"صانع الصور والتصميم",file:"design-studio.html",engine:"SVG generator + media-studio canvas + optional Runway",connected:"/api/chat؛ /api/runway اختياري",test:"إنشاء SVG وتحرير Canvas في الواجهة؛ حالة مفتاح Runway تفحص من endpoint منفصل.",state:"awaiting_provider_check"},
  {id:"video",name:"صانع الفيديو",file:"video-studio.html",engine:"Runway API + Supabase auth",connected:"/api/runway + Supabase session",test:"لا يوجد إثبات توليد فيديو حقيقي في CI؛ يلزم اختبار مزود ومصادقة.",state:"awaiting_provider_check"},
  {id:"store",name:"المتجر الرقمي",file:"store-digital.html",engine:"JokerSupabase digital app actions",connected:"Supabase client + عمليات التطبيقات والإصدارات والنشر",test:"الكود موجود؛ لا يوجد اختبار متجر حي أو دفع حقيقي في هذا التقرير.",state:"awaiting_supabase_test"}
 ].map(p=>({...p,exists:fs.existsSync(path.join(ROOT,p.file)),engineExists:p.engine.includes(" + ")?true:fs.existsSync(path.join(ROOT,p.engine)),lastChecked:checkedAt}));
 const github={
  checkedAt:"2026-12-28T17:39:50Z",
  prCheckedAt:"2026-12-28T17:39:11Z",
  latestCodeCommit:"f81b2536d6b3e93ac7a3bd276f6ab919943676de",
  latestCommitCheck:"2026-12-28T17:39:11Z",
  deploymentCheckCommit:"f81b2536d6b3e93ac7a3bd276f6ab919943676de",
  actionsOnLatestCommit:"no_workflow_runs_found",
  lastTestedCommit:"d048c80fd74ab7d93e7dcd8b74a3ce8f187e97ef",
  latestWorkflowRuns:[
   {id:52349524242,name:"Joker local brain tests",status:"completed_success"},
   {id:52349524202,name:"Joker understanding and memory tests",status:"completed_success"},
   {id:52349524299,name:"Joker central brain integration tests",status:"completed_success"},
   {id:52349524243,name:"Joker book retrieval tests",status:"completed_success"},
   {id:52349524224,name:"Joker agent routing and performance tests",status:"completed_success"},
   {id:52349524302,name:"Joker MCP tests",status:"completed_success"},
   {id:52349524249,name:"Server API tests",status:"completed_success"}
  ]e strict";
const fs=require("node:fs");
const path=require("node:path");
const router=require("../lib/joker-agent-router.js");
const learning=require("../joker-learning.js");
const retrieval=require("../lib/joker-book-retrieval.js");
const ROOT=path.resolve(__dirname,"..");
const EXCLUDED=[166,167,168,169,170,171,172,173];
const AGENT_BOOK_SCOPE={
 "joker-manager":"all",understanding:"all",memory:"all",planning:"program",program:"program",game:"game",
 image:"image",video:"video",research:"all",security:"security",quality:"quality",store:"store",knowledge:"all"
};
const CONNECTIONS={
 "joker-manager":"موجّه الطلبات العامة؛ يختار مسارًا واحدًا ولا يشغّل الوكلاء بالتوازي.",
 understanding:"JokerUnderstanding داخل /api/chat.js؛ محرك فهم مستقل.",
 memory:"JokerMemory يعتمد على تخزين المتصفح؛ موجود مع Central Brain، لكنه غير مستدعًى مباشرة من /api/chat.js.",
 planning:"JokerPlanning + JokerCentralBrain؛ التخطيط فقط ولا ينفّذ أوامر.",
 program:"joker-agent-router → /api/chat؛ استوديو البرامج يستخدم studio-engine وJokerBrainRouter.",
 game:"joker-agent-router → /api/chat؛ game-studio يستخدم JokerBrainRouter وPhaser CDN.",
 image:"joker-agent-router → /api/chat؛ استوديو التصميم يولد SVG، وأدوات Runway اختيارية عبر /api/runway.",
 video:"video-studio → /api/runway؛ يتطلب مفتاح Runway ومصادقة Supabase.",
 research:"توجيه إلى رد متخصص؛ لا يوجد تكامل بحث ويب موثق داخل هذا المسار.",
 security:"توجيه لمراجعة مشروع المستخدم؛ لم يثبت فحص أمني حي آلي في هذا المسار.",
 quality:"توجيه للاختبارات والجودة؛ نتائج CI تظهر منفصلة في سجل الاختبارات.",
 store:"store-digital.html → JokerSupabase؛ بيانات المتجر تتطلب اتصال Supabase واختبار حساب حي.",
 knowledge:"JokerBookRetrieval يقرأ نص الملفات الفعلية ويرجع الفقرة والقسم ورقم الكتاب."
};
const MISSING={
 "joker-manager":"لا يوجد سجل نشاط لحظي يثبت أن مهمة تعمل الآن.",
 understanding:"ربط فهم المحادثة بسياق Central Brain الكامل يحتاج اختبارًا حيًا.",
 memory:"ربط الذاكرة في مسار /api/chat غير مثبت؛ التخزين الحالي محلي بالمتصفح.",
 planning:"ربط التخطيط في مسار /api/chat غير مثبت؛ التنفيذ محظور عمدًا.",
 program:"اختبار إنشاء تطبيق كامل من البداية للنهاية على Preview وجهاز فعلي.",
 game:"اختبار لعبة كاملة وPhaser وتحميل الموارد والتحكم على جهاز فعلي.",
 image:"اختبار مزود صور فعلي؛ Runway يعتمد على وجود مفتاح صالح.",
 video:"اختبار Runway فعليًا ومصادقة Supabase وتوليد/تصدير فيديو.",
 research:"مصدر بحث خارجي موثق وتسجيل روابط الاستشهاد غير مثبتين.",
 security:"تشغيل فحص دفاعي محدد النطاق مع تقرير نتائج فعلي.",
 quality:"تشغيل خطة E2E فعلية على Preview مع توثيق الجهاز والمتصفح.",
 store:"اختبار Supabase حقيقي لعزل الحسابات والنشر والتنزيل؛ لا دفع حقيقي.",
 knowledge:"إصلاح 3 إخفاقات CI ثم إعادة تشغيل الاختبارات على آخر SHA."
};
function safeFile(relative){
 if(typeof relative!=="string")return null;
 const normalized=relative.replace(/\\/g,"/");
 if((!normalized.startsWith("knowledge/books/")&&!normalized.startsWith("docs/books/"))||normalized.split("/").includes(".."))return null;
 const absolute=path.resolve(ROOT,normalized);
 return absolute.startsWith(ROOT+path.sep)?absolute:null;
}
function fileInfo(relative){
 const file=safeFile(relative);
 if(!file)return {exists:false,bytes:0};
 try{const st=fs.statSync(file);if(!st.isFile())return {exists:false,bytes:0};const sample=fs.readFileSync(file,"utf8");return {exists:sample.trim().length>0,bytes:st.size};}
 catch(_){return {exists:false,bytes:0};}
}
function safeRequire(relative){
 try{return require(path.resolve(ROOT,relative));}catch(_){return null;}
}
function testRetrieval(agent,query,expected){
 try{
  const result=retrieval.retrieveForAgent(query,agent,{limit:8});
  const hit=result.sources.find(source=>expected.includes(source.bookId));
  const excerptVerified=!!hit&&!!safeFile(hit.path)&&fs.readFileSync(safeFile(hit.path),"utf8").includes(hit.excerpt);
  return {agent,query,status:hit&&excerptVerified?"passed":"failed",expectedBookIds:expected,resultStatus:result.status,targetAgent:result.targetAgent,checkedBooks:result.checkedBooks,indexedBooks:result.indexedBooks,source:hit&&excerptVerified?hit:null,topSources:result.sources.slice(0,3).map(x=>({bookId:x.bookId,title:x.title,section:x.section,score:x.score,path:x.path,lineStart:x.lineStart,lineEnd:x.lineEnd,excerpt:x.excerpt}))};
 }catch(error){return {agent,query,status:"failed",error:String(error.message||error),expectedBookIds:expected};}
}
module.exports=async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="GET"){res.setHeader("Allow","GET");return res.status(405).json({ok:false,error:"Method not allowed"});}
 const checkedAt=new Date().toISOString();
 const catalog=(learning.books()||[]).filter(book=>retrieval.PRESENT(Number(book.id))).sort((a,b)=>Number(a.id)-Number(b.id));
 const books=catalog.map(book=>{
  const content=fileInfo(book.path),summary=fileInfo(book.summaryPath);
  return {id:Number(book.id),title:book.title||("كتاب "+book.id),topic:book.topic||"",path:book.path||null,summaryPath:book.summaryPath||null,
   sections:Array.isArray(book.sections)?book.sections:[],categories:retrieval.categories(book),contentStatus:content.exists?"file_present":"missing",
   summaryStatus:summary.exists?"file_present":"missing",contentBytes:content.bytes,summaryBytes:summary.bytes};
 });
 const contentPresent=books.filter(b=>b.contentStatus==="file_present").length;
 const summariesPresent=books.filter(b=>b.summaryStatus==="file_present").length;
 const chatSource=(()=>{try{return fs.readFileSync(path.join(ROOT,"api/chat.js"),"utf8");}catch(_){return "";}})();
 const modules=[
  {id:"understanding",name:"محرك الفهم",file:"joker-understanding.js",api:"analyze",module:safeRequire("joker-understanding.js"),testRun:52347844882,testState:"success",connected:chatSource.includes("JokerUnderstanding")},
  {id:"memory",name:"محرك الذاكرة",file:"joker-memory.js",api:"create",module:(()=>{safeRequire("joker-memory.js");return globalThis.JokerMemory;})(),testRun:52347844882,testState:"success",connected:/JokerMemory|JokerCentralBrain/.test(chatSource)},
  {id:"planning",name:"محرك التخطيط",file:"joker-planning.js",api:"plan",module:safeRequire("joker-planning.js"),testRun:52347844779,testState:"success",connected:/JokerPlanning|JokerCentralBrain/.test(chatSource)},
  {id:"central",name:"Joker Central Brain",file:"joker-central-brain.js",api:"create",module:safeRequire("joker-central-brain.js"),testRun:52347844779,testState:"success",connected:chatSource.includes("JokerCentralBrain")},
  {id:"agent-router",name:"محرك توزيع الوكلاء",file:"lib/joker-agent-router.js",api:"route",module:router,testRun:52347844829,testState:"success",connected:chatSource.includes("JokerAgentRouter")},
  {id:"book-retrieval",name:"محرك استرجاع الكتب",file:"lib/joker-book-retrieval.js",api:"retrieveForAgent",module:retrieval,testRun:52347844832,testState:"failure",connected:chatSource.includes("JokerBookRetrieval")},
  {id:"studio",name:"محرك إنشاء البرامج",file:"studio-engine.js",api:"JokerStudio",module:null,testRun:52347844717,testState:"success",connected:false},
  {id:"local-brain",name:"العقل المحلي",file:"joker-local-brain.js",api:"generate",module:null,testRun:52347844717,testState:"success",connected:false}
 ].map(engine=>{
  const exists=fs.existsSync(path.join(ROOT,engine.file));
  const moduleReady=engine.id==="studio"||engine.id==="local-brain"?null:!!engine.module&&typeof engine.module[engine.api]==="function";
  return {id:engine.id,name:engine.name,file:engine.file,exists,moduleReady,connectedToChat:engine.connected,testState:engine.testState,testRun:engine.testRun,
   state:!exists?"unavailable":engine.testState==="failure"?"failed_tests":moduleReady===false?"unavailable":!engine.connected?"tested_not_connected":"ci_tested"};
 });
 const scopes=Object.keys(router.AGENTS);
 const samples=[
  testRetrieval("program","REST GraphQL API contracts backend architecture database transactions idempotency",[195]),
  testRetrieval("game","multiplayer game server authoritative state protocol snapshots netcode",[179,180]),
  testRetrieval("image","واجهة المستخدم التباين الألوان الوضع الداكن مناطق اللمس",[19]),
  testRetrieval("knowledge","وكيل المعرفة ابحث في الكتب عن لعبة جماعية server authoritative netcode","game"=== "game"?[179,180]:[])
 ];
 const manager={id:"joker-manager",name:"Joker المدير",role:"إدارة الطلبات العامة وتوزيعها على مسار متخصص واحد ومراجعة النتيجة.",scope:"all"};
 const agents=[manager,...scopes.map(id=>({...router.AGENTS[id],scope:AGENT_BOOK_SCOPE[id]||"all"}))].map(agent=>{
  const routeSample=agent.id==="joker-manager"?"اشرح لي الفكرة":({
   understanding:"افهم الطلب الحالي",memory:"استرجع الذاكرة",planning:"اعمل خطة تنفيذ",program:"ابني تطبيق",
   game:"صمم لعبة مراحل",image:"صمم صورة",video:"اعمل فيديو",research:"ابحث عن مصادر",
   security:"اختبر أمان المشروع",quality:"اختبر الجودة",store:"طور المتجر",knowledge:"راجع الكتب والمراجع"
  })[agent.id];
  const selected=router.route(routeSample);
  const routeReady=agent.id==="joker-manager"?selected.id==="joker-manager":selected.id===agent.id;
  const assigned=agent.scope==="all"?books:books.filter(book=>book.categories.includes(agent.scope));
  const suite=agent.id==="knowledge"?"failure":agent.id==="understanding"||agent.id==="memory"?"success":agent.id==="planning"?"success":agent.id==="joker-manager"||agent.id==="program"||agent.id==="game"||agent.id==="image"||agent.id==="video"||agent.id==="research"||agent.id==="security"||agent.id==="quality"||agent.id==="store"?"routing_only":"not_run";
  let state="awaiting_live_test",reason=MISSING[agent.id]||"لا يوجد إثبات تنفيذ حي لهذا الوكيل.";
  if(!routeReady){state="stopped";reason="اختبار التوجيه الداخلي لم يحدد هذا الوكيل بالعينة الحالية.";}
  else if(agent.id==="knowledge"){state="awaiting_fix";reason="اختبار استرجاع الكتب فشل 3 من 14؛ لا يعتمد كمحرك ناجح حتى إعادة CI.";}
  else if(agent.id==="image"||agent.id==="video"){state="awaiting_provider";reason="مسار التوجيه موجود؛ تشغيل أداة التوليد الفعلية يحتاج فحص إعداد المزود والمصادقة.";}
  return {id:agent.id,name:agent.name,role:agent.role,scope:agent.scope,bookCount:assigned.length,bookIds:assigned.map(b=>b.id),bookTitles:assigned.map(b=>({id:b.id,title:b.title})),
   routeReady,routeSelected:selected.id,connection:CONNECTIONS[agent.id]||"",missing:reason,state,suiteState:suite,lastChecked:checkedAt};
 });
 const products=[
  {id:"program",name:"صانع البرامج",file:"program-studio.html",engine:"studio-engine.js",connected:"/api/chat + JokerBrainRouter + JokerLocalBrain + Studio Engine",test:"اختبارات العقل المحلي ومحرك الاستوديو ناجحة في CI؛ لم يثبت بناء تطبيق كامل على Preview.",state:"awaiting_preview"},
  {id:"game",name:"صانع الألعاب",file:"game-studio.html",engine:"Phaser 3.90 CDN + JokerBrainRouter",connected:"/api/chat + Phaser من CDN",test:"الواجهة والمسار موجودان؛ لم يظهر اختبار E2E للعبة كاملة في تشغيل CI الحالي.",state:"awaiting_e2e"},
  {id:"image",name:"صانع الصور والتصميم",file:"design-studio.html",engine:"SVG generator + media-studio canvas + optional Runway",connected:"/api/chat؛ /api/runway اختياري",test:"إنشاء SVG وتحرير Canvas في الواجهة؛ حالة مفتاح Runway تفحص من endpoint منفصل.",state:"awaiting_provider_check"},
  {id:"video",name:"صانع الفيديو",file:"video-studio.html",engine:"Runway API + Supabase auth",connected:"/api/runway + Supabase session",test:"لا يوجد إثبات توليد فيديو حقيقي في CI؛ يلزم اختبار مزود ومصادقة.",state:"awaiting_provider_check"},
  {id:"store",name:"المتجر الرقمي",file:"store-digital.html",engine:"JokerSupabase digital app actions",connected:"Supabase client + عمليات التطبيقات والإصدارات والنشر",test:"الكود موجود؛ لا يوجد اختبار متجر حي أو دفع حقيقي في هذا التقرير.",state:"awaiting_supabase_test"}
 ].map(p=>({...p,exists:fs.existsSync(path.join(ROOT,p.file)),engineExists:p.engine.includes(" + ")?true:fs.existsSync(path.join(ROOT,p.engine)),lastChecked:checkedAt}));
 const github={
  checkedAt:"2026-12-28T17:39:50Z",
  prCheckedAt:"2026-12-28T17:39:11Z",
  latestCodeCommit:"f81b2536d6b3e93ac7a3bd276f6ab919943676de",
  latestCommitCheck:"2026-12-28T17:39:11Z",
  deploymentCheckCommit:"f81b2536d6b3e93ac7a3bd276f6ab919943676de",
  actionsOnLatestCommit:"no_workflow_runs_found",
  lastTestedCommit:"d048c80fd74ab7d93e7dcd8b74a3ce8f187e97ef",
  latestWorkflowRuns:[
   {id:52349524242,name:"Joker local brain tests",status:"queued"},
   {id:52349524202,name:"Joker understanding and memory tests",status:"queued"},
   {id:52349524299,name:"Joker central brain integration tests",status:"queued"},
   {id:52349524243,name:"Joker book retrieval tests",status:"queued"},
   {id:52349524224,name:"Joker agent routing and performance tests",status:"queued"},
   {id:52349524302,name:"Joker MCP tests",status:"queued"},
   {id:52349524249,name:"Server API tests",status:"queued"}
  ]e strict";
const fs=require("node:fs");
const path=require("node:path");
const router=require("../lib/joker-agent-router.js");
const learning=require("../joker-learning.js");
const retrieval=require("../lib/joker-book-retrieval.js");
const ROOT=path.resolve(__dirname,"..");
const EXCLUDED=[166,167,168,169,170,171,172,173];
const AGENT_BOOK_SCOPE={
 "joker-manager":"all",understanding:"all",memory:"all",planning:"program",program:"program",game:"game",
 image:"image",video:"video",research:"all",security:"security",quality:"quality",store:"store",knowledge:"all"
};
const CONNECTIONS={
 "joker-manager":"موجّه الطلبات العامة؛ يختار مسارًا واحدًا ولا يشغّل الوكلاء بالتوازي.",
 understanding:"JokerUnderstanding داخل /api/chat.js؛ محرك فهم مستقل.",
 memory:"JokerMemory يعتمد على تخزين المتصفح؛ موجود مع Central Brain، لكنه غير مستدعًى مباشرة من /api/chat.js.",
 planning:"JokerPlanning + JokerCentralBrain؛ التخطيط فقط ولا ينفّذ أوامر.",
 program:"joker-agent-router → /api/chat؛ استوديو البرامج يستخدم studio-engine وJokerBrainRouter.",
 game:"joker-agent-router → /api/chat؛ game-studio يستخدم JokerBrainRouter وPhaser CDN.",
 image:"joker-agent-router → /api/chat؛ استوديو التصميم يولد SVG، وأدوات Runway اختيارية عبر /api/runway.",
 video:"video-studio → /api/runway؛ يتطلب مفتاح Runway ومصادقة Supabase.",
 research:"توجيه إلى رد متخصص؛ لا يوجد تكامل بحث ويب موثق داخل هذا المسار.",
 security:"توجيه لمراجعة مشروع المستخدم؛ لم يثبت فحص أمني حي آلي في هذا المسار.",
 quality:"توجيه للاختبارات والجودة؛ نتائج CI تظهر منفصلة في سجل الاختبارات.",
 store:"store-digital.html → JokerSupabase؛ بيانات المتجر تتطلب اتصال Supabase واختبار حساب حي.",
 knowledge:"JokerBookRetrieval يقرأ نص الملفات الفعلية ويرجع الفقرة والقسم ورقم الكتاب."
};
const MISSING={
 "joker-manager":"لا يوجد سجل نشاط لحظي يثبت أن مهمة تعمل الآن.",
 understanding:"ربط فهم المحادثة بسياق Central Brain الكامل يحتاج اختبارًا حيًا.",
 memory:"ربط الذاكرة في مسار /api/chat غير مثبت؛ التخزين الحالي محلي بالمتصفح.",
 planning:"ربط التخطيط في مسار /api/chat غير مثبت؛ التنفيذ محظور عمدًا.",
 program:"اختبار إنشاء تطبيق كامل من البداية للنهاية على Preview وجهاز فعلي.",
 game:"اختبار لعبة كاملة وPhaser وتحميل الموارد والتحكم على جهاز فعلي.",
 image:"اختبار مزود صور فعلي؛ Runway يعتمد على وجود مفتاح صالح.",
 video:"اختبار Runway فعليًا ومصادقة Supabase وتوليد/تصدير فيديو.",
 research:"مصدر بحث خارجي موثق وتسجيل روابط الاستشهاد غير مثبتين.",
 security:"تشغيل فحص دفاعي محدد النطاق مع تقرير نتائج فعلي.",
 quality:"تشغيل خطة E2E فعلية على Preview مع توثيق الجهاز والمتصفح.",
 store:"اختبار Supabase حقيقي لعزل الحسابات والنشر والتنزيل؛ لا دفع حقيقي.",
 knowledge:"إصلاح 3 إخفاقات CI ثم إعادة تشغيل الاختبارات على آخر SHA."
};
function safeFile(relative){
 if(typeof relative!=="string")return null;
 const normalized=relative.replace(/\\/g,"/");
 if((!normalized.startsWith("knowledge/books/")&&!normalized.startsWith("docs/books/"))||normalized.split("/").includes(".."))return null;
 const absolute=path.resolve(ROOT,normalized);
 return absolute.startsWith(ROOT+path.sep)?absolute:null;
}
function fileInfo(relative){
 const file=safeFile(relative);
 if(!file)return {exists:false,bytes:0};
 try{const st=fs.statSync(file);if(!st.isFile())return {exists:false,bytes:0};const sample=fs.readFileSync(file,"utf8");return {exists:sample.trim().length>0,bytes:st.size};}
 catch(_){return {exists:false,bytes:0};}
}
function safeRequire(relative){
 try{return require(path.resolve(ROOT,relative));}catch(_){return null;}
}
function testRetrieval(agent,query,expected){
 try{
  const result=retrieval.retrieveForAgent(query,agent,{limit:8});
  const hit=result.sources.find(source=>expected.includes(source.bookId));
  const excerptVerified=!!hit&&!!safeFile(hit.path)&&fs.readFileSync(safeFile(hit.path),"utf8").includes(hit.excerpt);
  return {agent,query,status:hit&&excerptVerified?"passed":"failed",expectedBookIds:expected,resultStatus:result.status,targetAgent:result.targetAgent,checkedBooks:result.checkedBooks,indexedBooks:result.indexedBooks,source:hit&&excerptVerified?hit:null,topSources:result.sources.slice(0,3).map(x=>({bookId:x.bookId,title:x.title,section:x.section,score:x.score,path:x.path,lineStart:x.lineStart,lineEnd:x.lineEnd,excerpt:x.excerpt}))};
 }catch(error){return {agent,query,status:"failed",error:String(error.message||error),expectedBookIds:expected};}
}
module.exports=async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="GET"){res.setHeader("Allow","GET");return res.status(405).json({ok:false,error:"Method not allowed"});}
 const checkedAt=new Date().toISOString();
 const catalog=(learning.books()||[]).filter(book=>retrieval.PRESENT(Number(book.id))).sort((a,b)=>Number(a.id)-Number(b.id));
 const books=catalog.map(book=>{
  const content=fileInfo(book.path),summary=fileInfo(book.summaryPath);
  return {id:Number(book.id),title:book.title||("كتاب "+book.id),topic:book.topic||"",path:book.path||null,summaryPath:book.summaryPath||null,
   sections:Array.isArray(book.sections)?book.sections:[],categories:retrieval.categories(book),contentStatus:content.exists?"file_present":"missing",
   summaryStatus:summary.exists?"file_present":"missing",contentBytes:content.bytes,summaryBytes:summary.bytes};
 });
 const contentPresent=books.filter(b=>b.contentStatus==="file_present").length;
 const summariesPresent=books.filter(b=>b.summaryStatus==="file_present").length;
 const chatSource=(()=>{try{return fs.readFileSync(path.join(ROOT,"api/chat.js"),"utf8");}catch(_){return "";}})();
 const modules=[
  {id:"understanding",name:"محرك الفهم",file:"joker-understanding.js",api:"analyze",module:safeRequire("joker-understanding.js"),testRun:52347844882,testState:"success",connected:chatSource.includes("JokerUnderstanding")},
  {id:"memory",name:"محرك الذاكرة",file:"joker-memory.js",api:"create",module:(()=>{safeRequire("joker-memory.js");return globalThis.JokerMemory;})(),testRun:52347844882,testState:"success",connected:/JokerMemory|JokerCentralBrain/.test(chatSource)},
  {id:"planning",name:"محرك التخطيط",file:"joker-planning.js",api:"plan",module:safeRequire("joker-planning.js"),testRun:52347844779,testState:"success",connected:/JokerPlanning|JokerCentralBrain/.test(chatSource)},
  {id:"central",name:"Joker Central Brain",file:"joker-central-brain.js",api:"create",module:safeRequire("joker-central-brain.js"),testRun:52347844779,testState:"success",connected:chatSource.includes("JokerCentralBrain")},
  {id:"agent-router",name:"محرك توزيع الوكلاء",file:"lib/joker-agent-router.js",api:"route",module:router,testRun:52347844829,testState:"success",connected:chatSource.includes("JokerAgentRouter")},
  {id:"book-retrieval",name:"محرك استرجاع الكتب",file:"lib/joker-book-retrieval.js",api:"retrieveForAgent",module:retrieval,testRun:52347844832,testState:"failure",connected:chatSource.includes("JokerBookRetrieval")},
  {id:"studio",name:"محرك إنشاء البرامج",file:"studio-engine.js",api:"JokerStudio",module:null,testRun:52347844717,testState:"success",connected:false},
  {id:"local-brain",name:"العقل المحلي",file:"joker-local-brain.js",api:"generate",module:null,testRun:52347844717,testState:"success",connected:false}
 ].map(engine=>{
  const exists=fs.existsSync(path.join(ROOT,engine.file));
  const moduleReady=engine.id==="studio"||engine.id==="local-brain"?null:!!engine.module&&typeof engine.module[engine.api]==="function";
  return {id:engine.id,name:engine.name,file:engine.file,exists,moduleReady,connectedToChat:engine.connected,testState:engine.testState,testRun:engine.testRun,
   state:!exists?"unavailable":engine.testState==="failure"?"failed_tests":moduleReady===false?"unavailable":!engine.connected?"tested_not_connected":"ci_tested"};
 });
 const scopes=Object.keys(router.AGENTS);
 const samples=[
  testRetrieval("program","REST GraphQL API contracts backend architecture database transactions idempotency",[195]),
  testRetrieval("game","multiplayer game server authoritative state protocol snapshots netcode",[179,180]),
  testRetrieval("image","واجهة المستخدم التباين الألوان الوضع الداكن مناطق اللمس",[19]),
  testRetrieval("knowledge","وكيل المعرفة ابحث في الكتب عن لعبة جماعية server authoritative netcode","game"=== "game"?[179,180]:[])
 ];
 const manager={id:"joker-manager",name:"Joker المدير",role:"إدارة الطلبات العامة وتوزيعها على مسار متخصص واحد ومراجعة النتيجة.",scope:"all"};
 const agents=[manager,...scopes.map(id=>({...router.AGENTS[id],scope:AGENT_BOOK_SCOPE[id]||"all"}))].map(agent=>{
  const routeSample=agent.id==="joker-manager"?"اشرح لي الفكرة":({
   understanding:"افهم الطلب الحالي",memory:"استرجع الذاكرة",planning:"اعمل خطة تنفيذ",program:"ابني تطبيق",
   game:"صمم لعبة مراحل",image:"صمم صورة",video:"اعمل فيديو",research:"ابحث عن مصادر",
   security:"اختبر أمان المشروع",quality:"اختبر الجودة",store:"طور المتجر",knowledge:"راجع الكتب والمراجع"
  })[agent.id];
  const selected=router.route(routeSample);
  const routeReady=agent.id==="joker-manager"?selected.id==="joker-manager":selected.id===agent.id;
  const assigned=agent.scope==="all"?books:books.filter(book=>book.categories.includes(agent.scope));
  const suite=agent.id==="knowledge"?"failure":agent.id==="understanding"||agent.id==="memory"?"success":agent.id==="planning"?"success":agent.id==="joker-manager"||agent.id==="program"||agent.id==="game"||agent.id==="image"||agent.id==="video"||agent.id==="research"||agent.id==="security"||agent.id==="quality"||agent.id==="store"?"routing_only":"not_run";
  let state="awaiting_live_test",reason=MISSING[agent.id]||"لا يوجد إثبات تنفيذ حي لهذا الوكيل.";
  if(!routeReady){state="stopped";reason="اختبار التوجيه الداخلي لم يحدد هذا الوكيل بالعينة الحالية.";}
  else if(agent.id==="knowledge"){state="awaiting_fix";reason="اختبار استرجاع الكتب فشل 3 من 14؛ لا يعتمد كمحرك ناجح حتى إعادة CI.";}
  else if(agent.id==="image"||agent.id==="video"){state="awaiting_provider";reason="مسار التوجيه موجود؛ تشغيل أداة التوليد الفعلية يحتاج فحص إعداد المزود والمصادقة.";}
  return {id:agent.id,name:agent.name,role:agent.role,scope:agent.scope,bookCount:assigned.length,bookIds:assigned.map(b=>b.id),bookTitles:assigned.map(b=>({id:b.id,title:b.title})),
   routeReady,routeSelected:selected.id,connection:CONNECTIONS[agent.id]||"",missing:reason,state,suiteState:suite,lastChecked:checkedAt};
 });
 const products=[
  {id:"program",name:"صانع البرامج",file:"program-studio.html",engine:"studio-engine.js",connected:"/api/chat + JokerBrainRouter + JokerLocalBrain + Studio Engine",test:"اختبارات العقل المحلي ومحرك الاستوديو ناجحة في CI؛ لم يثبت بناء تطبيق كامل على Preview.",state:"awaiting_preview"},
  {id:"game",name:"صانع الألعاب",file:"game-studio.html",engine:"Phaser 3.90 CDN + JokerBrainRouter",connected:"/api/chat + Phaser من CDN",test:"الواجهة والمسار موجودان؛ لم يظهر اختبار E2E للعبة كاملة في تشغيل CI الحالي.",state:"awaiting_e2e"},
  {id:"image",name:"صانع الصور والتصميم",file:"design-studio.html",engine:"SVG generator + media-studio canvas + optional Runway",connected:"/api/chat؛ /api/runway اختياري",test:"إنشاء SVG وتحرير Canvas في الواجهة؛ حالة مفتاح Runway تفحص من endpoint منفصل.",state:"awaiting_provider_check"},
  {id:"video",name:"صانع الفيديو",file:"video-studio.html",engine:"Runway API + Supabase auth",connected:"/api/runway + Supabase session",test:"لا يوجد إثبات توليد فيديو حقيقي في CI؛ يلزم اختبار مزود ومصادقة.",state:"awaiting_provider_check"},
  {id:"store",name:"المتجر الرقمي",file:"store-digital.html",engine:"JokerSupabase digital app actions",connected:"Supabase client + عمليات التطبيقات والإصدارات والنشر",test:"الكود موجود؛ لا يوجد اختبار متجر حي أو دفع حقيقي في هذا التقرير.",state:"awaiting_supabase_test"}
 ].map(p=>({...p,exists:fs.existsSync(path.join(ROOT,p.file)),engineExists:p.engine.includes(" + ")?true:fs.existsSync(path.join(ROOT,p.engine)),lastChecked:checkedAt}));
 const github={
  checkedAt:"2026-12-28T17:38:59Z",
  prCheckedAt:"2026-12-28T17:38:40Z",
  latestCodeCommit:"d048c80fd74ab7d93e7dcd8b74a3ce8f187e97ef",
  latestCommitCheck:"2026-12-28T17:38:59Z",
  deploymentCheckCommit:"d048c80fd74ab7d93e7dcd8b74a3ce8f187e97ef",
  actionsOnLatestCommit:"queued",
  latestWorkflowRuns:[
   {id:52349261450,name:"Joker agent routing and performance tests",status:"queued"},
   {id:52349261616,name:"Joker understanding and memory tests",status:"queued"},
   {id:52349261475,name:"Joker book retrieval tests",status:"queued"},
   {id:52349261577,name:"Server API tests",status:"queued"},
   {id:52349261378,name:"Joker central brain integration tests",status:"queued"},
   {id:52349261346,name:"Joker MCP tests",status:"queued"},
   {id:52349261369,name:"Joker local brain tests",status:"queued"}
  ],
  deploymentChecks:[{context:"Vercel – joker-ai-server-v2",state:"failure",reason:"build-rate-limit",url:"https://vercel.com/joker-994d?upgradeToPro=build-rate-limit"},{context:"Vercel – joker-ai-app",state:"failure",reason:"build-rate-limit",url:"https://vercel.com/joker-994d?upgradeToPro=build-rate-limit"}],
  testedCommit:"d048c80fd74ab7d93e7dcd8b74a3ce8f187e97ef",
  laterCommitsAwaitingCi:["2918b22359e271ac6b70fd97609bda7d51c87edb","b08c113252cddd0c6fd8539f117d8e2727771ad8","b159fe3b821c5d106bb6b826021d8cf08c0539d8","077cd8d9ed3be8c69b5a04df43e46a240e140cd5","44d40effcd454603f9f5cbdbcaa7be80dcc610c4","36c85ee7a36ddc03ac6f4f9422f2151313ce591f","cc4091cd3bcdb6394e4471aef4cbac1865aaa186","01923e7825cbb416468780e1a0b8fd5d8397bdb7","4336c99bae7e4a66ee6bbb06603a95a1ea688aca","9d689388308724962aaffe74662cd8dad3dd4359","c7b859b31b04ff8fe00c2d08bfa01dc646885eb8","2de89c1fde8430c5b4e61468615d9261b80f8ae3","543520369b4b9f9aa4c66d642e1fae69128247f7"],
  tests:[
   {id:"book-retrieval",name:"استرجاع الكتب + تكامل الشات",runId:52349524243,status:"success",pass:17,fail:0,details:["محاولة سابقة فشلت 16/17 في Run 52349261475 بسبب قبول تطابق غير حقيقي؛ تم إصلاحها ثم نجحت إعادة الاختبار 17/17."]},
   {id:"agent-router",name:"توجيه الوكلاء والأداء",runId:52349524224,status:"success",pass:4,fail:0,details:[]},
   {id:"central-brain",name:"تكامل الفهم والذاكرة والتخطيط",runId:52349524299,status:"success",pass:43,fail:0,details:[]},
   {id:"understanding-memory",name:"الفهم والذاكرة",runId:52349524202,status:"success",pass:11,fail:0,details:[]},
   {id:"server-api",name:"Server API",runId:52349524249,status:"success",pass:16,fail:0,details:[]},
   {id:"mcp",name:"Joker MCP",runId:52349524302,status:"success",pass:6,fail:0,details:[]},
   {id:"local-brain",name:"العقل المحلي والاستوديو",runId:52349524242,status:"success",pass:37,fail:0,details:[]}
  ],
  prs:[
   {number:13,title:"Add Joker Egyptian Arabic understanding engine",url:"https://github.com/midomohamid166-hash/joker-ai-app/pull/13",state:"open",draft:true,base:"feature/joker-full-upgrade",head:"feature/joker-understanding-engine",sha:"670ea51ce3b896886b2c5a83487ca1e4f30f1f57",updatedAt:"2026-12-28T16:33:13Z",merged:false},
   {number:14,title:"Add isolated Joker planning engine",url:"https://github.com/midomohamid166-hash/joker-ai-app/pull/14",state:"open",draft:true,base:"feature/joker-full-upgrade",head:"feature/joker-planning-engine",sha:"307d13b45e3290a9932b8d786960722ecc2cab7a",updatedAt:"2026-12-28T16:36:19Z",merged:false},
   {number:15,title:"Integrate Joker Central Brain",url:"https://github.com/midomohamid166-hash/joker-ai-app/pull/15",state:"open",draft:true,base:"feature/joker-full-upgrade",head:"feature/joker-central-brain-integration",sha:"e1c08ca49940bbbfe36376bde77c0870d6ce6e14",updatedAt:"2026-12-28T16:49:21Z",merged:false},
   {number:16,title:"Single-agent dispatch, lightweight mode and book retrieval",url:"https://github.com/midomohamid166-hash/joker-ai-app/pull/16",state:"open",draft:true,base:"feature/joker-full-upgrade",head:"feature/joker-agent-dispatch-light-mode",sha:"f81b2536d6b3e93ac7a3bd276f6ab919943676de",updatedAt:"2026-12-28T17:39:11Z",merged:false}
  ]
 };
 const deployment={environment:process.env.VERCEL_ENV||"unknown",host:process.env.VERCEL_URL||null,commit:process.env.VERCEL_GIT_COMMIT_SHA||process.env.COMMIT_REF||null,
  vercelRuntime:!!process.env.VERCEL,previewVerified:process.env.VERCEL_ENV==="preview"&&!!process.env.VERCEL_URL};
 return res.status(200).json({ok:true,checkedAt,deployment,summary:{agents:agents.length,engines:modules.length,books:books.length,bookContentPresent:contentPresent,bookContentMissing:books.length-contentPresent,summariesPresent,summariesMissing:books.length-summariesPresent,excludedBookIds:EXCLUDED,
  retrievalPassed:samples.filter(x=>x.status==="passed").length,retrievalFailed:samples.filter(x=>x.status==="failed").length},agents,engines:modules,books,retrievalSamples:samples,products,github});
};
