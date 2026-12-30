const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),{chromium}=require("playwright");
(async()=>{
 const browser=await chromium.launch({headless:true});
 fs.mkdirSync("test-results",{recursive:true});
 // Owner decision: video, photo and cartoon studios are independent programs, deferred for now.
 // Their pages are intentionally excluded from this shared-identity test; joker-royal.css is not required there yet.
 const deferredStudios=["video-studio.html","photo-studio.html","cartoon-studio.html"];
 const cases=[
  ["chat.html",["feed","prompt","sendBtn","voiceBtn","imageBtn"]],
  ["program-studio.html",["idea","build","save","open","export"]],
  ["game-studio.html",["idea","build","saved-projects","save","export","testGame"]],
  ["store.html",["catalogSearch","products","cart","checkout","submitOrder"]],
  ["projects.html",["programs","games","refresh","newProgram","newGame"]],
  ["cyber-lab.html",["password","makePassword","makeHash","checkUrl","auditChecks"]],
 ];
 assert.ok(cases.every(([file])=>!deferredStudios.includes(file)),"deferred studios must stay excluded");
 for(const [file,ids] of cases){
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const cssLoads=[];page.on("response",r=>{if(r.url().endsWith("/joker-royal.css"))cssLoads.push(r.status())});
  const response=await page.goto("http://127.0.0.1:8765/"+file+(file==="chat.html"?"?chat=1":""),{waitUntil:"domcontentloaded"});
  assert.ok(response&&response.ok(),file+" must load");
  assert.ok(await page.locator('link[href="./joker-royal.css"]').count(),file+" must share Joker identity stylesheet");
  await page.waitForTimeout(100);
  assert.ok(cssLoads.includes(200),file+" shared stylesheet must load");
  for(const id of ids)assert.ok(await page.locator("#"+id).count(),file+" missing working control #"+id);
  if(file==="chat.html"){const source=await page.locator("html").evaluate(el=>el.innerHTML);assert.ok(!source.includes("mimo-3d.html")&&!source.includes("syncMimoRig"));assert.match(source,/animation:none!important/);}
  await page.screenshot({path:path.join("test-results","section-"+file.replace(".html","")+".png"),fullPage:true});
  await page.close();
 }
 console.log("PASS section screens: all active section pages load, share Joker Royal CSS, and expose their core controls.");
 await browser.close();
})().catch(error=>{console.error(error);process.exit(1);});
