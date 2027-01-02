"use strict";
const {test,before,after}=require("node:test");
const assert=require("node:assert/strict");
const http=require("node:http");
const fs=require("node:fs");
const path=require("node:path");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,"..");
let server,browser,base;
const health={ok:true,branch:"feature/joker-full-upgrade",commitSha:"abcdef1234567890abcdef1234567890abcdef12",deployment:{environment:"preview"},keyCounts:{groq:{configured:2},gemini:{configured:1},openrouter:{configured:0}},providers:{groq:{configured:true},gemini:{configured:true}}};
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".webp":"image/webp",".png":"image/png",".json":"application/json"};
before(async()=>{
 server=http.createServer((req,res)=>{
  const url=new URL(req.url,"http://127.0.0.1");
  if(url.pathname==="/api/health"){res.writeHead(200,{"content-type":"application/json","cache-control":"no-store"});res.end(JSON.stringify(health));return;}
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
 await page.goto(base+"/horus-eye.html",{waitUntil:"networkidle"});
 await page.waitForSelector("#agentBoard a[data-agent-id]");
 await page.waitForFunction(()=>document.querySelectorAll("#agentBoard a[data-agent-id]").length===25);
 return page;
}
async function runHorus(page,sense){
 const result=await page.evaluate(name=>window.JokerSensoryRuntime.runCheck("horus",name),sense);
 assert.equal(result.candidate,true,JSON.stringify(result));
 assert.equal(result.expected,result.actual);
 return result;
}
test("Browser / Horus / الأخطاء",async()=>{
 const p=await horus();try{const r=await runHorus(p,"الأخطاء");assert.match(r.source,/horus\.window\.error/);}finally{await p.close();}
});
test("Browser / Horus / الشبكة والمزود",async()=>{
 const p=await horus();try{const r=await runHorus(p,"الشبكة والمزود");assert.match(r.source,/horus\.health\.fetch-telemetry/);}finally{await p.close();}
});
test("Browser / Horus / الهوية",async()=>{
 const p=await horus();try{const r=await runHorus(p,"الهوية");assert.match(r.source,/rendered-agent-identity-card/);}finally{await p.close();}
});
test("Browser / Horus / التوجيه",async()=>{
 const p=await horus();try{const r=await runHorus(p,"التوجيه");assert.match(r.source,/horus\.route-and-panel/);}finally{await p.close();}
});
test("Browser / Horus / الواجهة",async()=>{
 const p=await horus();try{
  await p.waitForFunction(()=>document.querySelectorAll("#sensoryAgentLiveList .agent").length===25);
  assert.equal(await p.locator("#sensoryAgentsLive").innerText(),"25");
  assert.equal(await p.locator("#sensorySensesLive").innerText(),"250");
  const r=await runHorus(p,"الواجهة");assert.match(r.source,/dashboard\.rendered-live-board/);
 }finally{await p.close();}
});
test("Browser / Horus / الخصوصية",async()=>{
 const p=await horus();try{
  const secret="gsk_browser_probe_secret_123456789";
  await p.evaluate(value=>window.dispatchEvent(new ErrorEvent("error",{message:value,filename:"browser-probe.js",lineno:1})),secret);
  await p.waitForTimeout(50);
  const stored=await p.evaluate(()=>localStorage.getItem("joker.horus.incidents.v1")||"");
  assert.equal(stored.includes(secret),false);
  const r=await runHorus(p,"الخصوصية");assert.match(r.source,/privacy\.dom-storage-telemetry/);
 }finally{await p.close();}
});
test("Browser / Horus / المفاتيح",async()=>{
 const p=await horus();try{const r=await runHorus(p,"المفاتيح");assert.match(r.source,/provider-key-counts/);assert.equal(JSON.stringify(r).includes("abcdef1234567890"),false);}finally{await p.close();}
});
