"use strict";
const {test,before,after}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const http=require("node:http");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,"..");
const manifest=require("../evidence/sensory-16-manifest.json");
const reportPath=path.resolve(root,"test-results/sensory-16-report.json");
let server,browser,base,lastChatRequest=null;
const results=[];
const health={ok:true,branch:"local-test-fixture",commitSha:"abcdef1234567890abcdef1234567890abcdef12",deployment:{environment:"local-test"},keyCounts:{groq:{configured:0},gemini:{configured:0},openrouter:{configured:0}},providers:{groq:{configured:false},gemini:{configured:false}}};
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".webp":"image/webp",".png":"image/png",".json":"application/json"};
before(async()=>{
 fs.mkdirSync(path.dirname(reportPath),{recursive:true});
 server=http.createServer((req,res)=>{
  const url=new URL(req.url,"http://127.0.0.1");
  if(url.pathname==="/api/health"){res.writeHead(200,{"content-type":"application/json","cache-control":"no-store"});res.end(JSON.stringify(health));return;}
  if(url.pathname==="/api/chat"&&req.method==="POST"){let raw="";req.on("data",c=>raw+=c);req.on("end",()=>{try{lastChatRequest=JSON.parse(raw);}catch(_){lastChatRequest=null;}setTimeout(()=>{res.writeHead(200,{"content-type":"application/json","cache-control":"no-store"});res.end(JSON.stringify({ok:true,reply:"رد اختبار المتصفح",provider:"local-stub",model:"fixture"}));},350);});return;}
  if(url.pathname.startsWith("/api/")){res.writeHead(200,{"content-type":"application/json"});res.end(JSON.stringify({ok:true}));return;}
  let file;try{file=path.resolve(root,"."+decodeURIComponent(url.pathname==="/" ? "/index.html":url.pathname));}catch(_){res.writeHead(400);res.end();return;}
  if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
  fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);res.end("not found");return;}res.writeHead(200,{"content-type":mime[path.extname(file)]||"application/octet-stream"});res.end(data);});
 });
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 base="http://127.0.0.1:"+server.address().port;
 browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
});
after(async()=>{
 fs.writeFileSync(reportPath,JSON.stringify({schemaVersion:2,commit:process.env.GITHUB_SHA||"local",branch:process.env.GITHUB_REF_NAME||"local",startedAt:process.env.SENSORY_BATCH_STARTED_AT||null,finishedAt:new Date().toISOString(),total:manifest.senses.length,passed:results.filter(x=>x.status==="PASS").length,failed:results.filter(x=>x.status==="FAIL").length,results},null,2)+"\n");
 await browser?.close();if(server)await new Promise(resolve=>server.close(resolve));
});
async function chatPage(){
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await page.route("https://**/*",route=>route.abort());
 await page.goto(base+"/chat.html",{waitUntil:"domcontentloaded"});
 await page.locator("#prompt").waitFor({state:"visible",timeout:15000});
 return page;
}
async function horusPage(){
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 await page.goto(base+"/horus-eye.html",{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>!!window.JokerSensoryRuntime&&!!window.JokerSensoryRegistry);
 return page;
}
async function sendChat(page,text){
 await page.locator("#prompt").fill(text);
 await page.locator("#sendBtn").click();
 await page.waitForFunction(()=>document.querySelector("#feed")?.innerText.includes("رد اختبار المتصفح"),undefined,{timeout:15000});
}
function addPass(senseId,testName,details,startedAt){results.push({senseId,testName,status:"PASS",details,startedAt:new Date(startedAt).toISOString(),finishedAt:new Date().toISOString(),durationMs:Date.now()-startedAt});}
const entries=manifest.senses;
assert.equal(entries.length,16,"manifest must contain exactly 16 senses");
assert.equal(new Set(entries.map(x=>x.senseId)).size,16,"senseId values must be unique");
for(const entry of entries){
 test("Sense "+entry.senseId+" / "+entry.testName,async()=>{
  const testStarted=Date.now();
  let details={};
  if(entry.senseId==="joker:العين"){
   const page=await chatPage();try{
    await page.locator("#imageInput").setInputFiles({name:"sense-eye.png",mimeType:"image/png",buffer:Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADUlEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC","base64")});
    await page.waitForFunction(()=>!document.querySelector("#imagePreview")?.hidden,undefined,{timeout:10000});
    await sendChat(page,"افحص الصورة المرفقة");
    const image=lastChatRequest?.messages?.find(m=>m.role==="user"&&typeof m.image==="string");
    assert.ok(image?.image?.startsWith("data:image/jpeg;base64,"));
    details={imagePayload:true,source:"chat.html #imageInput -> image preprocessing -> /api/chat local stub",requestCaptured:true};
   }finally{await page.close();}
  } else if(entry.senseId==="joker:الكلام واللغة"){
   const page=await chatPage();try{await sendChat(page,"اكتب جملة عربية قصيرة عن حماية البيانات");assert.match(await page.locator("#feed").innerText(),/رد اختبار المتصفح/);details={arabicPromptSent:true,visibleReply:true,source:"chat.html #prompt/#sendBtn -> /api/chat local stub",reply:"رد اختبار المتصفح"};}finally{await page.close();}
  } else if(entry.senseId==="joker:اللمس والتفاعل"){
   const page=await chatPage();try{
    await page.locator("#prompt").fill("اختبار لمس");
    const box=await page.locator("#sendBtn").boundingBox();assert.ok(box);
    await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
    await page.waitForFunction(()=>document.querySelector("#feed")?.innerText.includes("رد اختبار المتصفح"),undefined,{timeout:15000});
    details={trustedTouchTap:true,sendCompleted:true,source:"chat.html #sendBtn trusted pointerdown/touch -> request submit"};
   }finally{await page.close();}
  } else if(entry.senseId==="joker:المكان"){
   const page=await browser.newPage();try{
    await page.goto(base+"/home.html",{waitUntil:"domcontentloaded"});assert.equal(new URL(page.url()).pathname,"/home.html");
    await page.goto(base+"/chat.html",{waitUntil:"domcontentloaded"});await page.locator("#composer").waitFor();
    const routeEvents=await page.evaluate(()=>window.JokerSensoryRuntime?.recent?.().filter(e=>e.channel==="spatial"&&e.targets.some(t=>t.agentId==="joker"&&t.sense==="المكان")&&["joker.route.pathname","chat.route"].includes(e.meta?.source))||[]);
    assert.ok(routeEvents.length>0,"Joker place sense must observe the real active route");
    details={routes:["/home.html","/chat.html"],composerMounted:true,routeSenseEvents:routeEvents.map(e=>({source:e.meta.source,route:e.meta.route||e.meta.actual}))};
   }finally{await page.close();}
  } else if(entry.senseId==="joker:الحركة"){
   const page=await chatPage();try{
    const b=await page.locator("#composer").boundingBox();assert.ok(b&&b.width>50);
    await page.mouse.move(b.x+4,b.y+b.height/2);await page.mouse.down();await page.mouse.move(b.x+Math.min(90,b.width-2),b.y+b.height/2,{steps:8});await page.mouse.up();
    const moved=await page.evaluate(()=>window.JokerSensoryRuntime?.recent?.().some(e=>e.channel==="motion"&&e.meta?.source==="joker.composer.pointer.travel"));
    assert.equal(moved,true);details={pointerTravelObserved:true,source:"chat.html #composer trusted pointerdown/pointerup displacement"};
   }finally{await page.close();}
  } else if(entry.senseId==="joker:التوازن والفيزياء"){
   const page=await chatPage();try{
    const g=await page.evaluate(()=>{const e=document.querySelector("#composer"),r=e.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth};});
    assert.ok(g.left>=-1&&g.right<=g.viewport+1);assert.ok(g.scrollWidth<=g.viewport+1);
    const physics=await page.evaluate(()=>window.JokerSensoryRuntime?.recent?.().find(e=>e.channel==="physics"&&e.meta?.source==="joker.composer.viewport"&&e.targets.some(t=>t.agentId==="joker"&&t.sense==="التوازن والفيزياء")));
    assert.ok(physics,"Joker physics/balance sense must record measured composer geometry");assert.equal(physics.meta.actual,"inside");details={...g,runtimeEvidence:{source:physics.meta.source,expected:physics.meta.expected,actual:physics.meta.actual}};
   }finally{await page.close();}
  } else if(entry.senseId==="mimo:التعبير"){
   const page=await chatPage();try{
    await sendChat(page,"اختبار تسمية حالة ميمو");
    await page.waitForFunction(()=>document.querySelector("#mimoChip")?.dataset.state==="سعيد",undefined,{timeout:10000});
    const state=await page.locator("#mimoChip").getAttribute("data-state");assert.equal(state,"سعيد");
    const label=await page.locator("#mimoChip").getAttribute("aria-label");const visible=await page.locator("#mimoState").innerText();
    assert.equal(label,"ميمو — سعيد");assert.equal(visible,"ميمو · سعيد");
    details={state,label,visible,source:"mimo-chat-state.js -> chat.html onState -> #mimoChip/#mimoState"};
   }finally{await page.close();}
  } else if(entry.senseId==="mimo:الحالة"){
   const page=await chatPage();try{
    await page.evaluate(()=>{window.__mimoStateSequence=[];const chip=document.querySelector("#mimoChip");new MutationObserver(()=>window.__mimoStateSequence.push(chip.dataset.state)).observe(chip,{attributes:true,attributeFilter:["data-state"]});});
    await sendChat(page,"اختبار دورة حالة ميمو");
    await page.waitForFunction(()=>document.querySelector("#mimoChip")?.dataset.state==="سعيد",undefined,{timeout:10000});
    const sequence=await page.evaluate(()=>window.__mimoStateSequence);
    for(const expected of ["بيفكر","بيتكلم","سعيد"])assert.ok(sequence.includes(expected),"Missing rendered Mimo lifecycle state "+expected+": "+sequence.join(" -> "));
    details={sequence,source:"mimo-chat-state.js startRequest -> thinking -> reply/talk -> success timer",localChatStub:true};
   }finally{await page.close();}
  } else if(entry.senseId==="mimo:المشهد"){
   const page=await chatPage();try{
    const chip=page.locator("#mimoChip");await chip.waitFor({state:"visible"});
    const images=await chip.locator("img").evaluateAll(xs=>xs.map(x=>({src:x.getAttribute("src"),complete:x.complete,naturalWidth:x.naturalWidth,naturalHeight:x.naturalHeight})));assert.ok(images.length>=2,"Mimo and Joker portraits must be present");assert.ok(images.every(x=>x.complete&&x.naturalWidth>0&&x.naturalHeight>0),"Every portrait asset must load successfully");
    details={visible:true,mediaElements:images.length,images,source:"chat.html #mimoChip actual image assets loaded by Chromium"};
   }finally{await page.close();}
  } else {
   const page=await horusPage();try{
    if(entry.senseId==="horus:الأخطاء"){
     const marker="sense16-error-probe";await page.evaluate(v=>dispatchEvent(new ErrorEvent("error",{message:v,filename:"sense16.js",lineno:1})),marker);
     await page.waitForFunction(()=>JSON.parse(localStorage.getItem("joker.horus.incidents.v1")||"[]").length>0);
     const log=await page.evaluate(()=>localStorage.getItem("joker.horus.incidents.v1")||"");assert.ok(log.includes(marker));details={incidentCaptured:true,source:"horus-eye.html installErrorCapture -> recordHorusIncident -> localStorage joker.horus.incidents.v1",marker};
    } else if(entry.senseId==="horus:الشبكة والمزود"){
     const r=await page.evaluate(async()=>{const x=await fetch("/api/health",{cache:"no-store"});return {status:x.status,body:await x.json()};});
     assert.equal(r.status,200);assert.equal(r.body.ok,true);assert.equal(r.body.branch,"local-test-fixture");details={status:r.status,healthOk:r.body.ok,source:"horus-eye.html -> local /api/health test server",externalProviderCalled:false};
    } else if(entry.senseId==="horus:الهوية"){
     const cards=await page.locator("#agentBoard a[data-agent-id]").evaluateAll(a=>a.map(x=>({id:x.dataset.agentId,name:x.dataset.agentName,label:x.querySelector("strong")?.textContent?.trim()})));
     assert.equal(cards.length,25);assert.equal(new Set(cards.map(x=>x.id)).size,25);assert.ok(cards.every(x=>x.id&&x.name===x.label));
     const registry=await page.evaluate(()=>window.JokerSensoryRegistry.getData().agents.map(x=>({id:x.id,name:x.name})));assert.deepEqual(cards.map(x=>({id:x.id,name:x.name})),registry);details={agents:cards.length,uniqueIds:25,registryMatch:true,source:"horus-eye.html #agentBoard compared with 25 registry agents"};
    } else if(entry.senseId==="horus:التوجيه"){
     const href=await page.locator('#agentBoard a[data-agent-id="horus"]').getAttribute("href");assert.ok(href);
     await page.goto(new URL(href,base+"/horus-eye.html").toString(),{waitUntil:"domcontentloaded"});
     const route=await page.evaluate(()=>({search:location.search,detail:document.body.classList.contains("agent-detail"),senses:document.querySelectorAll("#agents .sense").length}));
     assert.equal(route.search,"?agent=horus");assert.equal(route.detail,true);assert.equal(route.senses,10);details={...route,source:"horus-eye.html #agentBoard -> ?agent=horus -> rendered 10 senses"};
    } else if(entry.senseId==="horus:الواجهة"){
     assert.equal(await page.locator("#agentBoard a[data-agent-id]").count(),25);assert.equal(await page.locator("#agents .sense").count(),250);
     assert.equal(await page.locator("#sensoryLivePanel").isVisible(),true);details={agents:25,senses:250,panelVisible:true,source:"horus-eye.html #agentBoard + #agents .sense + #sensoryLivePanel"};
    } else if(entry.senseId==="horus:الخصوصية"){
     const secret="gsk_sense16_secret_probe_123456";await page.evaluate(v=>dispatchEvent(new ErrorEvent("error",{message:v,filename:"sense16.js",lineno:1})),secret);
     await page.waitForFunction(()=>JSON.parse(localStorage.getItem("joker.horus.incidents.v1")||"[]").length>0);
     const log=await page.evaluate(()=>localStorage.getItem("joker.horus.incidents.v1")||"");assert.equal(log.includes(secret),false);assert.match(log,/\[REDACTED\]/);details={secretRedacted:true,source:"joker-horus-monitor.js redact -> recordHorusIncident localStorage",storedSecret:false};
    } else if(entry.senseId==="horus:المفاتيح"){
     await page.locator("#keyCheck").click();await page.waitForFunction(()=>document.querySelector("#keyState")?.textContent.includes("فحص الإعداد آمن وناجح"));
     const state=await page.locator("#keyState").innerText();assert.match(state,/Groq: 0/);assert.match(state,/Gemini: 0/);assert.equal(/gsk_|AIza|service_role/i.test(state),false);details={safeProjection:true,source:"horus-eye.html #keyCheck -> JokerHorusMonitor.health -> /api/health",providerRequests:0,secretValuesRead:0};
    } else {throw new Error("No test implementation for "+entry.senseId);}
   }finally{await page.close();}
  }
  addPass(entry.senseId,entry.testName,details,testStarted);
 });
}
