"use strict";
const http=require("node:http"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {chromium}=require("playwright");
process.env.GROQ_API_KEY="test-only-provider-key";
const originalFetch=global.fetch,root=path.resolve(__dirname,"..");
const runtime=require("../joker-sensory-runtime.js"),handler=require("../lib/api-handlers/dev-task.js");
const captures=[],report={schemaVersion:3,mode:"actual mobile workbench and dev-task handler; local auth/provider stubs only",tasks:[]};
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
  const cap=captures[captures.length-1];if(cap){cap.payload=payload;cap.code=code;cap.trace=runtime.recent().slice(traceStart).filter(e=>e.meta.agentId===cap.execution?.agentId);}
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
 {id:"game-development",task:"أنشئ لعبة منصات Phaser بمستويين؛ حركة لاعب وفيزياء الجاذبية والتصادم؛ تحكم لوحة المفاتيح واللمس؛ مؤثرات صوتية؛ عدو ذكي ونقاط وتوازن واختبارات لعب.",files:[{path:"src/game/MainScene.js",content:"class MainScene extends Phaser.Scene { create() { this.physics.add.collider(player, platforms); // collision\n this.input.keyboard.on('keydown', move); this.input.on('pointerdown', jump); this.sound.add('jump').play(); } update() { player.setVelocityX(5); player.anims.play('run'); } }"},{path:"src/game/level1.js",content:"level1 stage world1"},{path:"src/game/player.js",content:"animation velocity move movement"},{path:"src/game/enemy.js",content:"enemy behavior pathfinding npc"},{path:"tests/game.test.js",content:"test('scene',()=>assert.equal(1,1)); score health damage balance difficulty playtest regression"}],actuals:["matches:3","markers:3","matches:6","matches:1","markers:1","handlers:2","calls:3","matches:5","matches:5","matches:4"]},
 {id:"game-development",task:"راجع مشروع لعبة Godot موجودة، افحص المشاهد والمستويات والحركة والفيزياء والتصادم والتحكم والصوت وذكاء الأعداء والتوازن والجودة قبل اقتراح إصلاحات محدودة.",files:[{path:"game/WorldScene.gd",content:"Godot class WorldScene extends Node2D\nfunc create():\n  $Player.velocity = Vector2(1, 0)\n  $World.gravity = 9.8\n  $Enemy.pathfinding = true\n  $AudioStreamPlayer.play()\n  if $Player.collision_with($Wall): pass\n  Input.is_action_just_pressed('move_right')\n  gamepad"},{path:"levels/level2.json",content:"{\\"level\\":\\"world2\\",\\"stage\\":\\"boss\\",\\"score\\":10,\\"health\\":5,\\"difficulty\\":\\"hard\\"}"},{path:"scripts/physics.gd",content:"RigidBody2D collision overlap physics"},{path:"tests/gameplay.test.gd",content:"assert_true(true) regression test"}],actuals:["matches:1","markers:5","matches:2","matches:3","markers:3","handlers:1","calls:2","matches:2","matches:3","matches:3"]},
{"id":"game-development","task":"طوّر لعبة منصات ثنائية الأبعاد بمحرك Phaser، أضف مشهدًا ومستوى أولًا، حركة لاعب وقفزًا، فيزياء وتصادمًا، تحكم لوحة المفاتيح واللمس، مؤثرات صوتية، عدوًا ذكيًا ونظام نقاط وصحة وصعوبة متدرجة.","files":[{"path":"src/scenes/LevelOneScene.js","content":"export class LevelOneScene extends Phaser.Scene {\n create() {\n  this.add.sprite(0, 0, \"hero\");\n  this.physics.add.collider(player, enemy);\n  this.input.keyboard.on(\"keydown\", jump);\n  this.input.on(\"pointerdown\", move);\n  this.sound.add(\"jump\").play();\n  player.velocity = 10;\n  player.animation = \"run\";\n  enemy.ai = true;\n  enemy.behavior = \"patrol\";\n  player.score = 0;\n  player.health = 3;\n  player.damage = 1;\n  this.level = \"level-1\";\n }\n}"},{"path":"src/game/LevelManager.js","content":"export const stage = 1; export const world2 = {};"},{"path":"tests/game.test.js","content":"test('collision',()=>assert.equal(true,true));"}],"actuals":["matches:3","markers:5","matches:3","matches:1","markers:1","handlers:2","calls:2","matches:5","matches:3","matches:2"]},
{"id":"game-development","task":"راجع لعبة موجودة فيها مشهد واحد ومستوى غير مكتمل وحركة متقطعة وتصادم مفقود وتحكم محدود وصوت مفقود وعدو بلا سلوك وتوازن نقاط غير مضبوط، وجهز إصلاحات.","files":[{"path":"src/game/OldScene.js","content":"class OldScene {\n create() {\n  this.add.sprite(0,0,\"hero\");\n  player.move = \"slow\";\n  this.level = \"level-0\";\n }\n}"},{"path":"src/game/score.js","content":"export const score = 0;"},{"path":"README.md","content":"# Legacy game"}],"actuals":["matches:2","markers:2","matches:1","matches:0","markers:0","handlers:0","calls:0","matches:0","matches:1","matches:0"]},
{"id":"game-development","task":"طوّر لعبة منصات ثنائية الأبعاد بمحرك Phaser، أضف مشهدًا ومستوى أولًا، حركة لاعب وقفزًا، فيزياء وتصادمًا، تحكم لوحة المفاتيح واللمس، مؤثرات صوتية، عدوًا ذكيًا ونظام نقاط وصحة وصعوبة متدرجة.","files":[{"path":"src/scenes/LevelOneScene.js","content":"export class LevelOneScene extends Phaser.Scene {\n create() {\n  this.add.sprite(0, 0, \"hero\");\n  this.physics.add.collider(player, enemy);\n  this.input.keyboard.on(\"keydown\", jump);\n  this.input.on(\"pointerdown\", move);\n  this.sound.add(\"jump\").play();\n  player.velocity = 10;\n  player.animation = \"run\";\n  enemy.ai = true;\n  enemy.behavior = \"patrol\";\n  player.score = 0;\n  player.health = 3;\n  player.damage = 1;\n  this.level = \"level-1\";\n }\n}"},{"path":"src/game/LevelManager.js","content":"export const stage = 1; export const world2 = {};"},{"path":"tests/game.test.js","content":"test('collision',()=>assert.equal(true,true));"}],"actuals":["matches:3","markers:5","matches:3","matches:1","markers:1","handlers:2","calls:2","matches:5","matches:3","matches:2"]},
{"id":"game-development","task":"راجع لعبة موجودة فيها مشهد واحد ومستوى غير مكتمل وحركة متقطعة وتصادم مفقود وتحكم محدود وصوت مفقود وعدو بلا سلوك وتوازن نقاط غير مضبوط، وجهز إصلاحات.","files":[{"path":"src/game/OldScene.js","content":"class OldScene {\n create() {\n  this.add.sprite(0,0,\"hero\");\n  player.move = \"slow\";\n  this.level = \"level-0\";\n }\n}"},{"path":"src/game/score.js","content":"export const score = 0;"},{"path":"README.md","content":"# Legacy game"}],"actuals":["matches:2","markers:2","matches:1","matches:0","markers:0","handlers:0","calls:0","matches:0","matches:1","matches:0"]}
];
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
   if(i===tasks.length-1){fs.mkdirSync(path.join(root,"test-results"),{recursive:true});await page.screenshot({path:path.join(root,"test-results","specialist-workbench-mobile.png"),fullPage:true});}
   report.tasks.push({agentId:item.id,actuals:item.actuals,trace:cap.trace.map(e=>({source:e.meta.source,actual:e.meta.actual})),status:"PASS",applied:false,deployed:false});
   await page.close();
  }
  report.summary={tasks:report.tasks.length,agents:[...new Set(report.tasks.map(x=>x.agentId))],senseExecutions:tasks.length*10,traceEvents:report.tasks.reduce((n,t)=>n+t.trace.length,0),failures:0};
  fs.mkdirSync(path.join(root,"test-results"),{recursive:true});fs.writeFileSync(path.join(root,"test-results","specialist-workbench-browser-evidence.json"),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report,null,2));
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));global.fetch=originalFetch;}
}
main().catch(error=>{report.failure=String(error.stack||error);fs.mkdirSync(path.join(root,"test-results"),{recursive:true});fs.writeFileSync(path.join(root,"test-results","specialist-workbench-browser-evidence.json"),JSON.stringify(report,null,2));console.error(error);process.exitCode=1;});
