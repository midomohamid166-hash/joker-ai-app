"use strict";
const http=require("node:http"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {chromium}=require("playwright");
process.env.GROQ_API_KEY="test-only-provider-key";
process.env.JOKER_LOCAL_WORKBENCH_TESTS="1";
const originalFetch=global.fetch,root=path.resolve(__dirname,"..");
const runtime=require("../joker-sensory-runtime.js"),handler=require("../lib/api-handlers/dev-task.js");
const captures=[],analysisResults=[],report={schemaVersion:13,mode:"actual mobile workbench and dev-task handler; local auth/provider stubs only",tasks:[]};
function jsonResponse(content){return{ok:true,status:200,headers:{get:()=>null},json:async()=>({choices:[{message:{content}}]})};}
global.fetch=async(url,options={})=>{
 const u=String(url);
 if(u.endsWith("/auth/v1/user"))return{ok:true,status:200,json:async()=>({id:"browser-proof-user"})};
 if(u.includes("api.groq.com")){
  const body=JSON.parse(options.body),request=JSON.parse(body.messages[1].content);
  captures.push({request,execution:request.specialistExecution});
  return jsonResponse(JSON.stringify({summary:"مقترح محدود للمراجعة",plan:["فحص المهمة"],risks:["مراجعة بشرية"],tests:["تحقق من المخرجات"],changes:[{path:request.allowedFiles[0],content:"// browser evidence proposal"}]}));
 }
 throw new Error("External network blocked in proof test: "+u);
};
function send(res,status,data){res.statusCode=status;res.setHeader("content-type","application/json; charset=utf-8");res.end(JSON.stringify(data));}
function type(file){return({".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json",".svg":"image/svg+xml",".webp":"image/webp",".png":"image/png"})[path.extname(file).toLowerCase()]||"application/octet-stream";}
const server=http.createServer(async(req,res)=>{
 const u=new URL(req.url,"http://127.0.0.1");
 if(u.pathname==="/api/dev-task"&&req.method==="POST"){
  let raw="";for await(const chunk of req)raw+=chunk;
  let body;try{body=JSON.parse(raw);}catch(_){return send(res,400,{ok:false,error:"Invalid JSON"});}
  let code=200,payload=null;const traceStart=runtime.recent().length;
  const adapter={setHeader:(k,v)=>res.setHeader(k,v),status(n){code=n;return this;},json(v){payload=v;return this;}};
  try{await handler({method:"POST",body},adapter);}catch(e){code=500;payload={ok:false,error:String(e.message||e)};}
  const requestTrace=runtime.recent().slice(traceStart).filter(e=>e.meta.source?.startsWith("dev-workbench."));
  analysisResults.push({payload,code,trace:requestTrace});
  const cap=captures[captures.length-1];if(cap){cap.payload=payload;cap.code=code;cap.trace=runtime.recent().filter(e=>e.meta.agentId===cap.execution?.agentId&&e.meta.source?.startsWith("dev-workbench."+cap.execution?.agentId+".")).slice(-10);}
  return send(res,code,payload||{ok:false,error:"Empty response"});
 }
 const pathname=decodeURIComponent(u.pathname==="/"?"/index.html":u.pathname),file=path.resolve(root,"."+pathname);
 if(!file.startsWith(root+path.sep)&&file!==root)return send(res,403,{error:"forbidden"});
 fs.readFile(file,(err,bytes)=>{if(err)return send(res,404,{error:"not found"});res.statusCode=200;res.setHeader("content-type",type(file));res.end(bytes);});
});
const tasks=[
 {id:"software-engineering",task:"راجع كود JavaScript والاعتماديات ثم اقترح إضافة ميزة صغيرة\nالمطلوب: يجب الحفاظ على صحة ناتج الجمع",files:[{path:"index.html",content:"<main></main>"},{path:"src/index.js",content:"export function add(a,b){return a+b;}"},{path:"tests/agent.test.js",content:"test('add',()=>assert.equal(add(1,2),3));"}],actuals:["declarations:1","modules:3","requirements:1","resolved:0/0","diagnostics:0","recommendations:0","indexed:3","tests:1;assertions:2","snapshot-files:3","gate:passed"]},
 {id:"software-engineering",task:"راجع مشروعًا قائمًا وحدد سبب تعطل الحفظ، وافحص الملفات والاعتماديات ثم جهّز مقترح إصلاح محدود\nالمطلوب: يجب التحقق من المدخلات قبل الحفظ",files:[{path:"src/app.js",content:"import { save } from './missing.js';\n// TODO: validate data\nexport function run(){return save();}"},{path:"docs/requirements.md",content:"المطلوب: يجب التحقق من المدخلات قبل الحفظ"},{path:"README.md",content:"# Application"}],actuals:["declarations:1","modules:3","requirements:2","resolved:0/1","diagnostics:2","recommendations:3","indexed:3","tests:0;assertions:0","snapshot-files:3","gate:blocked"]},
 {id:"android-apps",task:"ابنِ تطبيق أندرويد يضم واجهة لمس وتنقل ودعم أجهزة مختلفة وحفظًا محليًا واتصالًا شبكيًا وأذونات النظام وقائمة مهام التحقق",files:[{path:"app/src/main/res/layout/main.xml",content:"<LinearLayout><Button/><EditText/></LinearLayout>"},{path:"app/src/main/res/layout/main.html",content:'<meta name="viewport" content="width=device-width"><style>@media(max-width:600px){}</style>'},{path:"app/src/main/MainActivity.kt",content:"view.setOnTouchListener { _, event -> true }; override fun onCreate(){}; val db=RoomDatabase(); val client=OkHttpClient(); RecyclerView(); navController.navigate('profile')"},{path:"app/src/main/AndroidManifest.xml",content:'<manifest><uses-permission android:name="android.permission.CAMERA"/></manifest>'},{path:"app/src/androidTest/MainTest.kt",content:"assertEquals(2, add(1,1))"}],actuals:["files:3;elements:2","events:ontouchlistener","targets:1","viewport:true;responsive:1","callbacks:1","apis:RoomDatabase","apis:OkHttpClient","declared:1","markers:1","files:1;assertions:1"]},
 {id:"android-apps",task:"راجع تطبيق أندرويد قائمًا يواجه مشاكل في شاشة الدخول والتنقل، وحدد ما هو موجود وما ينقص قبل اقتراح إصلاح محدود",files:[{path:"app/src/main/res/layout/login.xml",content:"<LinearLayout><Button/></LinearLayout>"},{path:"app/src/main/MainActivity.kt",content:'override fun onCreate(){}; navController.navigate("home")'},{path:"app/src/main/AndroidManifest.xml",content:"<manifest></manifest>"}],actuals:["files:2;elements:1","events:","targets:1","viewport:false;responsive:0","callbacks:1","apis:","apis:","declared:0","markers:0","files:0;assertions:0"]} ,
{"id":"game-development","task":"طوّر لعبة منصات ثنائية الأبعاد بمحرك Phaser، أضف مشهدًا ومستوى أولًا، حركة لاعب وقفزًا، فيزياء وتصادمًا، تحكم لوحة المفاتيح واللمس، مؤثرات صوتية، عدوًا ذكيًا ونظام نقاط وصحة وصعوبة متدرجة.","files":[{"path":"src/scenes/LevelOneScene.js","content":"export class LevelOneScene extends Phaser.Scene {\n create() {\n  this.add.sprite(0, 0, \"hero\");\n  this.physics.add.collider(player, enemy);\n  this.input.keyboard.on(\"keydown\", jump);\n  this.input.on(\"pointerdown\", move);\n  this.sound.add(\"jump\").play();\n  player.velocity = 10;\n  player.animation = \"run\";\n  enemy.ai = true;\n  enemy.behavior = \"patrol\";\n  player.score = 0;\n  player.health = 3;\n  player.damage = 1;\n  this.level = \"level-1\";\n }\n}"},{"path":"src/game/LevelManager.js","content":"export const stage = 1; export const world2 = {};"},{"path":"tests/game.test.js","content":"test('collision',()=>assert.equal(true,true));"}],"actuals":["locations:2","locations:2","matches:3","matches:1","locations:2","locations:2","locations:1","unavailable","unavailable","files:1"]},
{"id":"game-development","task":"راجع لعبة موجودة فيها مشهد واحد ومستوى غير مكتمل وحركة متقطعة وتصادم مفقود وتحكم محدود وصوت مفقود وعدو بلا سلوك وتوازن نقاط غير مضبوط، وجهز إصلاحات.","files":[{"path":"src/game/OldScene.js","content":"class OldScene {\n create() {\n  this.add.sprite(0,0,\"hero\");\n  player.move = \"slow\";\n  this.level = \"level-0\";\n }\n}"},{"path":"src/game/score.js","content":"export const score = 0;"},{"path":"README.md","content":"# Legacy game"}],"actuals":["locations:2","locations:1","matches:1","matches:0","locations:0","locations:0","locations:0","unavailable","unavailable","files:0"]},
{"id":"ui-design","task":"صمّم واجهة لوحة تحكم للهاتف تعرض المشاريع والإحصاءات مع ألوان واضحة وتخطيط مرن وعناصر قابلة للمس وإرشادات استخدام.","files":[{"path":"index.html","content":"<main><button aria-label=\"Save\">Save</button><input aria-label=\"Search\"><label for=\"name\">Name</label></main>"},{"path":"styles.css","content":":root{--primary:#336699;--surface:rgba(255,255,255,.9);--spacing:12px;--radius:8px;} .panel{display:grid;grid-template-columns:1fr 1fr;width:100%;height:200px;padding:12px;margin:8px;gap:10px;transition:opacity .2s;transform:translateY(0)} @media(max-width:600px){.panel{display:flex}}"},{"path":"tests/ui.test.js","content":"test('contrast',()=>assert.ok(true));"}],"actuals":["locations:1","tokens:2","rules:3","unavailable","locations:1","unavailable","locations:1","locations:1","unavailable","unavailable"]},
{"id":"ui-design","task":"راجع واجهة تسجيل دخول قديمة وحدد مشاكل الترتيب والأبعاد والألوان والتوافق وإمكانية الاستخدام قبل اقتراح تحديث محدود.","files":[{"path":"login.html","content":"<main><input><button>Go</button></main>"},{"path":"legacy.css","content":".panel{width:300px;height:400px;margin:4px;padding:8px;}"},{"path":"README.md","content":"# Legacy"}],"actuals":["locations:1","tokens:0","rules:2","unavailable","locations:1","unavailable","locations:0","locations:0","unavailable","unavailable"]},
{"id":"backend-services","task":"صمّم خدمة خلفية لإدارة عناصر المستخدمين عبر API، مع مصادقة وجلسات واستجابات JSON ومهلة اتصال ومعالجة أخطاء والتحقق من سلامة المدخلات.","files":[{"path":"src/backend/routes/items.js","content":"const express = require(\"express\");\nconst router = express.Router();\nconst cors = require(\"cors\");\nfunction authMiddleware(req,res,next) {\n const token = req.headers.authorization;\n if (!verifyToken(token)) return res.status(401).json({error:\"unauthorized\"});\n req.session = { userId: \"u1\" };\n next();\n}\nrouter.get(\"/items\", authMiddleware, async (req,res) => {\n const response = await fetch(\"https://service.example/api/items\");\n return res.status(200).json(await response.json());\n});\nrouter.post(\"/items\", authMiddleware, async (req,res) => {\n if (!validateItem(req.body)) throw new Error(\"invalid payload\");\n const transaction = await saveItem(req.body);\n return res.status(201).json(transaction);\n});\nmodule.exports=router;"},{"path":"src/backend/app.js","content":"const app=require(\"express\")();\napp.use(cors());\napp.use(express.json());\napp.use(\"/api\",router);\nconst signal=AbortSignal.timeout(5000);\napp.get(\"/health\",(req,res)=>res.status(200).json({ok:true}));"}],"actuals":["external:1;requests:1","routes:3","calls:4","markers:5","markers:1","integrations:2","markers:2","timeouts:1","markers:0","markers:1"]},
{"id":"backend-services","task":"افحص خدمة API قديمة تعمل كمعالج خلفي، وحدد نقاط ضعف الاستجابة والمهلة والذاكرة قبل اقتراح إصلاح.","files":[{"path":"src/backend/legacy.js","content":"async function handler(req,res){\n const response = await fetch(\"https://old.example\");\n res.status(500).json({error:\"failure\"});\n return res.json({ok:true});\n}"},{"path":"src/backend/cache.js","content":"const cache = new Map(); const timeout = setTimeout(()=>{},1000);"}],"actuals":["external:1;requests:1","routes:0","calls:2","markers:0","markers:0","integrations:0","markers:1","timeouts:1","markers:1","markers:0"]}
,{"id":"databases","task":"أنشئ مخطط قاعدة بيانات SQL لإدارة المستخدمين والطلبات، مع العلاقات والفهارس والقيود وسياسات RLS والمعاملات والنسخ الاحتياطي وخطة الأداء.","files":[{"path":"db/schema.sql","content":"CREATE TABLE users (\n id UUID PRIMARY KEY,\n email TEXT NOT NULL UNIQUE,\n created_at TIMESTAMP NOT NULL\n);\nCREATE TABLE orders (\n id UUID PRIMARY KEY,\n user_id UUID NOT NULL REFERENCES users(id),\n amount DECIMAL NOT NULL CHECK(amount >= 0)\n);\nCREATE INDEX idx_orders_user ON orders(user_id);\nALTER TABLE users ENABLE ROW LEVEL SECURITY;\nCREATE POLICY users_owner ON users USING (id = auth.uid());\nBEGIN;\nINSERT INTO users(id,email) VALUES ('1','a');\nCOMMIT;\n-- backup snapshot restore\nEXPLAIN ANALYZE SELECT * FROM orders;"}],"actuals":["files:1;tables:2","count:1","count:2","count:1","constraints:8","policies:2","transactions:2","markers:0","markers:2","checks:8"]},
{"id":"databases","task":"راجع قاعدة بيانات قديمة للمخزون، وحدد نقص العلاقات والفهارس والقيود والصلاحيات قبل اقتراح ترحيل آمن.","files":[{"path":"db/legacy.sql","content":"CREATE TABLE inventory (id TEXT, item_name TEXT, quantity INTEGER);\nINSERT INTO inventory VALUES ('1','part',2);\nSELECT * FROM inventory;\nUPDATE inventory SET quantity=3 WHERE id='1';"}],"actuals":["files:1;tables:1","count:0","count:3","count:0","constraints:0","policies:0","transactions:0","markers:0","markers:0","checks:0"]}
,
 {id:"artificial-intelligence",task:"راجع الذكاء الاصطناعي: حلل المدخلات، السياق، الذاكرة، التخطيط، الأدوات، تعدد الوسائط، قياس الدقة، تقييم الإجابات.\nتفضيل المستخدم: الرد مختصر",files:[
  {path:"src/ai/engine.js",content:"// الذكاء الاصطناعي المدخلات السياق التخطيط الأدوات تعدد الوسائط قياس الدقة تقييم الإجابات\nexport const systemInstruction='Joker';\nexport const promptContext='context';\nexport const availableTools=['search_files','read_file','validate_plan'];\nexport function runTool(name,args){return {name,args};}\nexport const image_url='metadata';\nexport const audio='metadata';\nexport const video='metadata';\nexport const response_format='json_schema';\nexport function evaluateAnswer(answer){return assert(answer);}\nexport const accuracy='source coverage';"},
  {path:"src/ai/memory.js",content:"// الذاكرة المحلية\nexport function retrieveMemory(memoryContext,query){return memoryContext;}"},
  {path:"assets/brief.png",content:"image metadata only"},
  {path:"assets/voice.wav",content:"audio metadata only"},
  {path:"assets/demo.mp4",content:"video metadata only"}
 ],actuals:[
  "intent:review;keywords:19;files:5",
  "selected:2;relevant:2",
  "claims:5;supported:5;unsupported:0",
  "hits:1;sources:1",
  "steps:4;dependencies:3",
  "executed:3;denied:0;results:3",
  "images:1;audio:1;video:1;metadata-only:true",
  "feedback:1;adapted:concise",
  "claims:5;supported:5;coverage:1.00",
  "score:7/7;passed:true"
 ]},{id:"data-analysis",task:"تحليل البيانات والإحصاء والأنماط والشذوذ والعلاقات والاتجاهات والتصور",files:[{path:"data/sales.csv",content:"time,value,other\n1,2,4\n2,4,8\n3,6,12\n4,8,16\n"},{path:"data/analytical-memory.json",content:'["تحليل البيانات السابق"]'}],actuals:["4","3","3","0","3","3","3","1","4","5"]}];
async function main(){
 const browser=await chromium.launch({headless:true});
 try{
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const base="http://127.0.0.1:"+server.address().port;
  for(let i=0;i<tasks.length;i++){
   const item=tasks[i],page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});page.setDefaultTimeout(10000);
   await page.goto(base+"/chat.html",{waitUntil:"domcontentloaded"});
   await page.waitForFunction(()=>!!window.JokerDevWorkbench);
   await page.evaluate(()=>{
    window.JokerSupabase={execute:async action=>{
     if(action==="status")return{signedIn:true,userId:"browser-proof-user"};
     if(action==="getAuthContext")return{url:"https://test.supabase.co",anonKey:"test-anon-key",accessToken:"test-access-token-long-enough-for-validation"};
     throw new Error("Unexpected Supabase action "+action);
    }};
    window.JokerDevWorkbench.open();
   });
   await page.locator("#jokerDevTask").fill(item.task);
   for(let n=0;n<item.files.length;n++)await page.getByRole("button",{name:"+ إضافة ملف"}).click();
   const cards=page.locator("#jokerDevFiles .dev-card");assert.equal(await cards.count(),item.files.length);
   for(let n=0;n<item.files.length;n++){await cards.nth(n).locator("input").fill(item.files[n].path);await cards.nth(n).locator("textarea").fill(item.files[n].content);}
   await page.getByRole("button",{name:"اطلب اقتراح جوكر"}).click();
   await page.waitForFunction(()=>document.querySelector("#jokerDevStatus")?.textContent.includes("وصل اقتراح جوكر"));
   const cap=captures[captures.length-1];assert.ok(cap);assert.equal(cap.code,200);assert.equal(cap.execution.agentId,item.id);
   assert.deepEqual(cap.execution.senses.map(s=>s.actual),item.actuals);
   assert.equal(cap.trace.length,10);assert.deepEqual(cap.trace.map(e=>e.meta.actual),item.actuals);
   assert.ok(cap.trace.every(e=>e.meta.source.startsWith("dev-workbench."+item.id+".")));
   assert.equal(cap.payload.applied,false);assert.equal(cap.payload.deployed,false);
   const rendered=await page.locator("#jokerDevOutput pre").first().innerText();
   for(const actual of item.actuals)assert.ok(rendered.includes(actual),item.id+" did not render "+actual);
   if(item.id==="data-analysis"){assert.equal(await page.locator("#jokerDevOutput meter").count(),12);assert.ok((await page.locator("#jokerDevOutput").innerText()).includes("تحليل البيانات السابق"));}
   if(item.id==="artificial-intelligence"||item.id==="data-analysis"){
    fs.mkdirSync(path.join(root,"test-results"),{recursive:true});
    await page.locator("#jokerDevPanel").evaluate(panel=>{
     panel.style.maxHeight="none";panel.style.height="auto";panel.style.overflow="visible";
     panel.querySelectorAll("pre").forEach(node=>{node.style.maxHeight="none";node.style.overflow="visible";});
     const overlay=panel.parentElement;overlay.style.position="absolute";overlay.style.inset="0";overlay.style.height="auto";overlay.style.minHeight="100%";overlay.style.alignItems="flex-start";overlay.style.overflow="visible";
     document.documentElement.style.height="auto";document.body.style.height="auto";
    });
    const bounds=await page.locator("#jokerDevPanel").boundingBox();assert.ok(bounds&&bounds.height>200,"AI workbench screenshot must include the full specialist report");
    await page.locator("#jokerDevPanel").screenshot({path:path.join(root,"test-results",item.id+"-specialist-workbench-mobile.png")});
   }
   if(i===tasks.length-1){fs.mkdirSync(path.join(root,"test-results"),{recursive:true});await page.screenshot({path:path.join(root,"test-results","specialist-workbench-mobile.png"),fullPage:true});}
   report.tasks.push({agentId:item.id,actuals:item.actuals,trace:cap.trace.map(e=>({source:e.meta.source,actual:e.meta.actual})),status:"PASS",applied:false,deployed:false});
   await page.close();
  }
  const localTasks=[
   {id:"backend-services",task:"اختبر خدمات Joker الخلفية فعليًا: HTTP والصحة والطلبات والاستجابات والمصادقة والجلسات والأخطاء والمهلة والذاكرة وسلامة البيانات",paths:["server/tests/backend-services-runtime.test.cjs","server/tests/backend-memory.test.cjs","lib/joker-backend-memory.js","lib/owner-auth.js","lib/joker-backend-runner.js"]},
   {id:"project-management",task:"نفّذ إدارة مشروع فعلية: إنشاء المهام وتحديثها وترتيب الأولويات والتقدير والتقدم والمالكين والمخاطر والاعتماديات والذاكرة والتنسيق والجودة",paths:["joker-project-manager.js","server/tests/project-manager.test.cjs"]},
   {id:"library-knowledge",task:"نفّذ مكتبة المعرفة المحلية: إضافة الملفات وفهرستها والبحث والاسترجاع والروابط والذاكرة والتحقق والخصوصية وجودة السياق",paths:["joker-library.js"]},
   {id:"quality-testing",task:"اختبر جودة Joker: فهم المتطلبات والأدلة والعيوب والتفاعل والمسارات والأخطاء والأداء والتوافق وإعادة الاختبار وبوابة الجودة",paths:["lib/joker-quality-runner.js","server/tests/project-manager.test.cjs","server/tests/library-knowledge.test.cjs","server/tests/backend-services-runtime.test.cjs","tests/specialist-workbench.browser.cjs"]},
   {id:"project-security",task:"راجع أمان مصادر Joker واختبر التهديدات والصلاحيات والمدخلات والأسرار والشبكة والتلاعب والتغييرات والاستجابة والخصوصية والتحقق",paths:["server/tests/backend-services-runtime.test.cjs","lib/owner-auth.js","lib/joker-backend-memory.js","lib/api-handlers/dev-task.js","lib/joker-security-runner.js"]}
  ];
  report.localAnalysis=[];
  for(const item of localTasks){
   const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});page.setDefaultTimeout(240000);
   await page.goto(base+"/chat.html",{waitUntil:"domcontentloaded"});
   await page.waitForFunction(()=>!!window.JokerDevWorkbench);
   await page.evaluate(()=>{
    window.JokerSupabase={execute:async action=>{
     if(action==="status")return{signedIn:true,userId:"browser-proof-user"};
     if(action==="getAuthContext")return{url:"https://test.supabase.co",anonKey:"test-anon-key",accessToken:"test-access-token-long-enough-for-validation"};
     throw new Error("Unexpected Supabase action "+action);
    }};
    window.JokerDevWorkbench.open();
   });
   await page.locator("#jokerDevTask").fill(item.task);
   for(let index=0;index<item.paths.length;index++){
    if(index>0)await page.getByRole("button",{name:"+ إضافة ملف"}).click();
    const filePath=item.paths[index],content=fs.readFileSync(path.join(root,filePath),"utf8");
    const card=page.locator("#jokerDevFiles .dev-card").nth(index);
    await card.locator("input").fill(filePath);
    await card.locator("textarea").fill(content);
   }
   const capturesBefore=captures.length,traceStart=runtime.recent().length,analysisStart=analysisResults.length;
   await page.getByRole("button",{name:"حلل محليًا دون نموذج"}).click();
   await page.waitForFunction(()=>document.querySelector("#jokerDevStatus")?.textContent.includes("اكتمل التحليل المحلي"),null,{timeout:240000});
   assert.equal(captures.length,capturesBefore,"analysis-only must not call Groq or Gemini");
   assert.equal(analysisResults.length,analysisStart+1,"one actual /api/dev-task result is captured");
   const result=analysisResults.at(-1),payload=result.payload,execution=payload?.specialistExecution;
   assert.equal(result.code,200,item.id+" analysis-only HTTP response");
   assert.equal(payload?.status,"analysis_only");
   assert.equal(execution?.agentId,item.id);
   assert.equal(execution?.senses?.length,10,item.id+" ten named senses");
   assert.ok(execution.evidence.executed>0,item.id+" at least one sense actually executed");
   assert.equal(execution.evidence.executed,execution.senses.filter(s=>s.executed===true).length,item.id+" evidence count matches per-sense states");
   assert.equal(payload.applied,false);assert.equal(payload.deployed,false);
   assert.match(execution.executionMode,/runtime|audit|workspace/i,item.id+" execution mode is explicit");
   if(item.id==="project-management"){assert.ok(execution.artifacts.tasks.length>=2);assert.equal(execution.artifacts.memoryRestored,true);}
   if(item.id==="library-knowledge"){assert.ok(execution.artifacts.sources.length>=1);assert.equal(execution.artifacts.memoryRestored,true);assert.equal(execution.artifacts.secretRejected,true);}
   if(item.id==="backend-services"){assert.ok(execution.artifacts.run?.executed);assert.ok(execution.artifacts.run.tests>0);}
   if(item.id==="quality-testing"){assert.ok(execution.artifacts.run?.executed);assert.ok(execution.artifacts.rerun?.executed);assert.equal(typeof execution.artifacts.repeatStable,"boolean");}
   if(item.id==="project-security"){assert.ok(execution.artifacts.run?.executed);assert.ok(execution.artifacts.run.tests>0);}
   const output=await page.locator("#jokerDevOutput").innerText();
   assert.match(output,/التحليل المحلي/);
   assert.match(output,/الحواس المنفذة/);
   const trace=runtime.recent().slice(traceStart).filter(e=>e.meta.agentId===item.id);
   assert.equal(trace.length,10,item.id+" emits ten per-sense runtime events");
   assert.ok(trace.every(e=>["executed","failed","inspected"].includes(e.meta.status)));
   assert.ok(trace.every(e=>e.meta.source.startsWith("dev-workbench."+item.id+".")));
   await page.locator("#jokerDevPanel").screenshot({path:path.join(root,"test-results",item.id+"-local-analysis-workbench.png")});
   report.localAnalysis.push({agentId:item.id,senses:trace.length,executed:execution.evidence.executed,passed:execution.evidence.passed,failed:execution.evidence.failed,providerCalls:captures.length-capturesBefore,mode:execution.executionMode,results:execution.senses.map(s=>({name:s.name,executed:s.executed,passed:s.passed,actual:s.actual,source:s.source})),run:execution.artifacts.run||null,repeatStable:execution.artifacts.repeatStable??null,approval:"candidate only; independent review and user approval still required"});
   await page.close();
  }
  report.summary={tasks:report.tasks.length,agents:[...new Set(report.tasks.map(x=>x.agentId))],senseExecutions:tasks.length*10,traceEvents:report.tasks.reduce((n,t)=>n+t.trace.length,0),failures:0,localAnalysisAgents:report.localAnalysis.length,localAnalysisSenseChecks:report.localAnalysis.reduce((n,x)=>n+x.senses,0),localAnalysisExecuted:report.localAnalysis.reduce((n,x)=>n+x.executed,0),localAnalysisPassed:report.localAnalysis.reduce((n,x)=>n+x.passed,0),localAnalysisFailed:report.localAnalysis.reduce((n,x)=>n+x.failed,0),localAnalysisProviderCalls:report.localAnalysis.reduce((n,x)=>n+x.providerCalls,0),localAnalysis:report.localAnalysis};
  fs.mkdirSync(path.join(root,"test-results"),{recursive:true});fs.writeFileSync(path.join(root,"test-results","specialist-workbench-browser-evidence.json"),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report,null,2));
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));global.fetch=originalFetch;}
}
main().catch(error=>{report.failure=String(error.stack||error);fs.mkdirSync(path.join(root,"test-results"),{recursive:true});fs.writeFileSync(path.join(root,"test-results","specialist-workbench-browser-evidence.json"),JSON.stringify(report,null,2));console.error(error);process.exitCode=1;});
