"use strict";
const {test,before,after}=require("node:test");
const assert=require("node:assert/strict");
const http=require("node:http");
const fs=require("node:fs");
const path=require("node:path");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,"..");
let server,browser,base,lastChatRequest=null;
const health={ok:true,branch:"local-test-fixture",commitSha:"abcdef1234567890abcdef1234567890abcdef12",deployment:{environment:"local-test"},keyCounts:{groq:{configured:2},gemini:{configured:1},openrouter:{configured:0}},providers:{groq:{configured:true},gemini:{configured:true}}};
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".webp":"image/webp",".png":"image/png",".json":"application/json"};
before(async()=>{
 server=http.createServer((req,res)=>{
  const url=new URL(req.url,"http://127.0.0.1");
  if(url.pathname==="/api/health"){res.writeHead(200,{"content-type":"application/json","cache-control":"no-store"});res.end(JSON.stringify(health));return;}
  if(url.pathname==="/api/chat"&&req.method==="POST"){let raw="";req.on("data",chunk=>raw+=chunk);req.on("end",()=>{try{lastChatRequest=JSON.parse(raw);}catch(_){lastChatRequest=null;}res.writeHead(200,{"content-type":"application/json","cache-control":"no-store"});res.end(JSON.stringify({ok:true,reply:"رد اختبار المتصفح",provider:"test-stub",model:"browser-fixture"}));});return;}
  if(url.pathname.startsWith("/api/")){res.writeHead(200,{"content-type":"application/json"});res.end(JSON.stringify({ok:true,reply:"رد اختبار المتصفح"}));return;}
  let file;try{file=path.resolve(root,"."+decodeURIComponent(url.pathname==="/" ? "/index.html":url.pathname));}catch(_){res.writeHead(400);res.end();return;}
  if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
  fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);res.end("not found");return;}res.writeHead(200,{"content-type":mime[path.extname(file)]||"application/octet-stream"});res.end(data);});
 });
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 base="http://127.0.0.1:"+server.address().port;
 browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
});
after(async()=>{await browser?.close();if(server)await new Promise(resolve=>server.close(resolve));});
async function horus(){
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 const pageErrors=[],consoleErrors=[],failedRequests=[];
 page.on("pageerror",e=>pageErrors.push(e.message));
 page.on("console",m=>{if(m.type()==="error")consoleErrors.push(m.text());});
 page.on("requestfailed",r=>failedRequests.push({url:r.url(),error:r.failure()?.errorText}));
 await page.goto(base+"/horus-eye.html",{waitUntil:"domcontentloaded"});
 await page.waitForTimeout(1000);
 const diagnostics=await page.evaluate(()=>({
  runtime:!!window.JokerSensoryRuntime,
  registry:!!window.JokerSensoryRegistry,
  registryAgents:window.JokerSensoryRegistry?.getData?.()?.agents?.length||0,
  runtimeSnapshot:window.JokerSensoryRuntime?.snapshot?.()||null,
  agents:document.querySelectorAll("#agentBoard a[data-agent-id]").length,
  senses:document.querySelectorAll("#agents .sense").length,
  liveCards:document.querySelectorAll("#sensoryAgentLiveList .agent").length
 }));
 assert.equal(diagnostics.runtime,true,JSON.stringify({diagnostics,pageErrors,consoleErrors,failedRequests}));
 assert.equal(diagnostics.registry,true,JSON.stringify({diagnostics,pageErrors,consoleErrors,failedRequests}));
 assert.equal(diagnostics.agents,25,JSON.stringify({diagnostics,pageErrors,consoleErrors,failedRequests}));
 assert.equal(diagnostics.senses,250,JSON.stringify({diagnostics,pageErrors,consoleErrors,failedRequests}));
 return {page,pageErrors,diagnostics};
}
test("Browser / Horus / الأخطاء",async()=>{
 const {page,pageErrors}=await horus();try{
  const marker="horus-browser-error-probe";
  await page.evaluate(value=>window.dispatchEvent(new ErrorEvent("error",{message:value,filename:"browser-probe.js",lineno:1})),marker);
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem("joker.horus.incidents.v1")||"[]").some(x=>x.type==="window.error"));
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem("joker.horus.incidents.v1")||"[]"));
  assert.equal(stored.some(x=>String(x.message).includes(marker)),true);
  assert.equal(pageErrors.length,0,JSON.stringify(pageErrors));
 }finally{await page.close();}
});
test("Browser / Horus / الشبكة والمزود",async()=>{
 const {page}=await horus();try{
  const result=await page.evaluate(async()=>{const r=await fetch("/api/health",{cache:"no-store"});return {status:r.status,cache:r.headers.get("cache-control"),body:await r.json()};});
  assert.equal(result.status,200);assert.equal(result.body.ok,true);
  assert.equal(result.body.providers.groq.configured,true);
  assert.equal(result.body.providers.gemini.configured,true);
 }finally{await page.close();}
});
test("Browser / Horus / الهوية",async()=>{
 const {page}=await horus();try{
  const matches=await page.locator("#agentBoard a[data-agent-id]").evaluateAll(cards=>cards.map(card=>({id:card.dataset.agentId,name:card.dataset.agentName,label:card.querySelector("strong")?.textContent?.trim()})));
  assert.equal(matches.length,25);
  assert.equal(matches.every(x=>x.id&&x.name===x.label),true);
  assert.equal(new Set(matches.map(x=>x.id)).size,25);
 }finally{await page.close();}
});
test("Browser / Horus / التوجيه",async()=>{
 const {page}=await horus();try{
  await page.evaluate(()=>document.addEventListener("click",e=>{window.__horusClick={href:e.target.closest("a")?.href||null,target:e.target.tagName,targetClass:String(e.target.className||""),defaultPrevented:e.defaultPrevented};},{once:true}));
  const anchor=page.locator('#agentBoard a[data-agent-id="horus"]');
  const anchorInfo=await anchor.evaluate(a=>({href:a.href,html:a.outerHTML.slice(0,500)}));
  await anchor.locator("strong").click();
  await page.waitForTimeout(500);
  const route=await page.evaluate(()=>({href:location.href,search:location.search,detail:document.body.classList.contains("agent-detail"),agentCards:document.querySelectorAll("#agents .agent").length,senses:document.querySelectorAll("#agents .sense").length,click:window.__horusClick}));
  assert.equal(route.search,"?agent=horus",JSON.stringify({anchorInfo,route}));
  assert.equal(route.detail,true,JSON.stringify(route));
  assert.equal(route.senses,10,JSON.stringify(route));
  assert.equal(await page.locator("#agentBack").isVisible(),true);
 }finally{await page.close();}
});
test("Browser / Horus / الواجهة",async()=>{
 const {page}=await horus();try{
  assert.equal(await page.locator("#agentBoard a[data-agent-id]").count(),25);
  assert.equal(await page.locator("#agents .sense").count(),250);
  assert.equal(await page.locator("#sensoryLivePanel").isVisible(),true);
  assert.equal(await page.locator("#sensoryAgentsLive").innerText(),"25");
  assert.equal(await page.locator("#sensorySensesLive").innerText(),"250");
 }finally{await page.close();}
});
test("Browser / Horus / الخصوصية",async()=>{
 const {page}=await horus();try{
  const secret="gsk_browser_probe_secret_123456789";
  await page.evaluate(value=>window.dispatchEvent(new ErrorEvent("error",{message:value,filename:"browser-probe.js",lineno:1})),secret);
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem("joker.horus.incidents.v1")||"[]").length>0);
  const stored=await page.evaluate(()=>localStorage.getItem("joker.horus.incidents.v1")||"");
  assert.equal(stored.includes(secret),false);
  assert.match(stored,/\[REDACTED\]/);
 }finally{await page.close();}
});
test("Browser / Horus / المفاتيح",async()=>{
 const {page}=await horus();try{
  await page.locator("#keyCheck").click();
  await page.waitForFunction(()=>document.querySelector("#keyState").textContent.includes("فحص الإعداد آمن وناجح"));
  const state=await page.locator("#keyState").innerText();
  assert.match(state,/Groq: 2/);assert.match(state,/Gemini: 1/);
  assert.equal(/gsk_|AIza|service_role/i.test(state),false);
 }finally{await page.close();}
});

test("Browser / Joker / إرسال رسالة عبر واجهة الاستخدام الفعلية",async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const pageErrors=[];page.on("pageerror",e=>pageErrors.push(e.message));
 await page.route("https://**/*",route=>route.abort());
 await page.goto(base+"/chat.html",{waitUntil:"domcontentloaded"});
 await page.locator("#prompt").waitFor({state:"visible",timeout:15000});
 await page.locator("#prompt").fill("اختبار تكامل الشات من واجهة المستخدم");
 await page.locator("#sendBtn").click();
 await page.waitForFunction(()=>document.querySelector("#feed")?.innerText.includes("رد اختبار المتصفح"),undefined,{timeout:15000});
 assert.equal(lastChatRequest?.user_prompt,"اختبار تكامل الشات من واجهة المستخدم");
 assert.equal(lastChatRequest?.messages?.some(m=>m.role==="user"&&m.content.includes("اختبار تكامل الشات من واجهة المستخدم")),true);
 assert.equal(lastChatRequest?.stream,true);
 assert.equal(await page.locator("#feed .bubble-row.user").count(),1);
 assert.equal(pageErrors.length,0,JSON.stringify(pageErrors));
 await page.close();
});
test("Browser / Mimo / انتقال الحالة مع طلب الشات الحقيقي من الواجهة",async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 await page.route("https://**/*",route=>route.abort());
 await page.goto(base+"/chat.html",{waitUntil:"domcontentloaded"});
 await page.locator("#prompt").waitFor({state:"visible",timeout:15000});
 const chip=page.locator("#mimoChip");
 await page.locator("#prompt").fill("اختبار حالة ميمو");
 await page.locator("#sendBtn").click();
 await page.waitForFunction(()=>document.querySelector("#mimoChip")?.dataset.state==="سعيد",undefined,{timeout:10000});
 assert.equal(await chip.getAttribute("aria-label"),"ميمو — سعيد");
 await page.close();
});

test("Browser / Joker / رفع صورة وإرسالها ضمن طلب الشات",async()=>{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 await page.route("https://**/*",route=>route.abort());
 await page.goto(base+"/chat.html",{waitUntil:"domcontentloaded"});
 await page.locator("#imageInput").setInputFiles({
  name:"vision-probe.png",
  mimeType:"image/png",
  buffer:Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADUlEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC","base64")
 });
 await page.waitForFunction(()=>!document.querySelector("#imagePreview")?.hidden,undefined,{timeout:10000});
 await page.locator("#prompt").fill("صف الصورة المرفقة");
 await page.locator("#sendBtn").click();
 await page.waitForFunction(()=>document.querySelector("#feed")?.innerText.includes("رد اختبار المتصفح"),undefined,{timeout:15000});
 const imageMessage=lastChatRequest?.messages?.find(m=>m.role==="user"&&typeof m.image==="string");
 assert.equal(imageMessage?.image?.startsWith("data:image/jpeg;base64,"),true);
 await page.close();
});
