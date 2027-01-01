"use strict";
const {chromium}=require("playwright");
const http=require("node:http");
const fs=require("node:fs");
const path=require("node:path");
const assert=require("node:assert/strict");
const root=path.resolve(__dirname,"..");
let requests=0,firstClosed=false,server;
function send(res,event){if(!res.destroyed)res.write("data: "+JSON.stringify(event)+"\\n\\n");}
server=http.createServer((req,res)=>{
 const url=new URL(req.url,"http://127.0.0.1:8765");
 if(url.pathname==="/api/health"){res.writeHead(200,{"content-type":"application/json"});return res.end(JSON.stringify({ok:true,providers:{groq:true,gemini:true,openrouter:true}}));}
 if(url.pathname==="/api/chat"&&req.method==="POST"){
  let raw="";req.on("data",chunk=>raw+=chunk);req.on("end",()=>{
   requests++;const index=requests;
   res.writeHead(200,{"content-type":"text/event-stream; charset=utf-8","cache-control":"no-cache"});
   send(res,{type:"meta",provider:index===1?"Groq":"Gemini",model:"test-real-provider"});
   if(index===1){
    send(res,{type:"delta",text:"جزء من الرد المباشر"});
    res.on("close",()=>{firstClosed=true;});
    const timer=setTimeout(()=>{send(res,{type:"delta",text:" هذا الجزء كان يجب ألا يصل بعد الإيقاف"});send(res,{type:"done"});res.end();},4000);
    res.on("close",()=>clearTimeout(timer));
   }else{
    send(res,{type:"delta",text:"رد البديل السحابي بعد الإيقاف"});
    send(res,{type:"done"});res.end();
   }
  });return;
 }
 const file=path.resolve(root,"."+decodeURIComponent(url.pathname));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
 const type=({".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json",".svg":"image/svg+xml",".png":"image/png",".webp":"image/webp"})[path.extname(file)]||"application/octet-stream";
 res.writeHead(200,{"content-type":type});fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(resolve=>server.listen(8765,"127.0.0.1",resolve));
 const browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 try{
  const response=await page.goto("http://127.0.0.1:8765/chat.html?chat=stream-stop",{waitUntil:"domcontentloaded"});
  assert.ok(response&&response.ok());
  await page.locator("#prompt").waitFor();
  await page.locator("#prompt").fill("اختبر البث ثم أوقفه");
  await page.locator("#sendBtn").click();
  await page.waitForFunction(()=>document.querySelector("#typing .bubble")?.textContent.includes("جزء من الرد المباشر"),null,{timeout:10000});
  assert.equal(await page.locator("#stopBtn").isVisible(),true,"stop control must be visible while tokens are arriving");
  await page.locator("#stopBtn").click();
  await page.waitForFunction(()=>document.querySelector("#stopBtn")?.hidden===true,null,{timeout:10000});
  await page.waitForFunction(()=>window.__chatStoppedProof===true,{timeout:1000}).catch(()=>{});
  await page.waitForTimeout(150);
  assert.equal(firstClosed,true,"stopping must close the streaming response");
  assert.equal(await page.locator(".bubble-row.assistant .bubble").filter({hasText:"هذا الجزء كان يجب ألا يصل بعد الإيقاف"}).count(),0);
  await page.locator("#prompt").fill("جرّب مزودًا سحابيًا بديلًا");
  await page.locator("#sendBtn").click();
  await page.locator(".bubble-row.assistant .bubble").filter({hasText:"رد البديل السحابي بعد الإيقاف"}).waitFor({timeout:10000});
  assert.equal(requests,2,"one stopped request and one completed request; no duplicate retry");
  assert.equal(await page.locator(".bubble-row.assistant .bubble").filter({hasText:"رد البديل السحابي بعد الإيقاف"}).count(),1);
  assert.deepEqual(errors,[]);
  console.log("PASS live stream renders before completion; Stop aborts upstream response; next cloud-provider response renders once.");
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exit(1);});
