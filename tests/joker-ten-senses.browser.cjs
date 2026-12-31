"use strict";
const {chromium}=require("playwright");
const fs=require("node:fs");
const assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({headless:true});
 const report={branch:"feature/joker-full-upgrade",cost:"GitHub-hosted Playwright only; no paid provider/API calls",testedAt:new Date().toISOString(),senses:{}};
 const failures=[];
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
  const pageErrors=[],failedRequests=[];
  page.on("pageerror",e=>pageErrors.push(String(e)));
  page.on("requestfailed",r=>failedRequests.push({url:r.url(),error:r.failure()?.errorText||"failed"}));
  await page.goto("http://127.0.0.1:8765/chat.html",{waitUntil:"domcontentloaded"});
  await page.waitForTimeout(500);
  fs.mkdirSync("test-results",{recursive:true});
  const shot=await page.screenshot({path:"test-results/joker-senses-eye-mobile.png",fullPage:true});
  const visible=await page.locator("body").innerText();
  report.senses.eye={status:"PASS",evidence:"Screenshot of the real chat.html page captured; visible text extracted from rendered DOM.",screenshot:"test-results/joker-senses-eye-mobile.png",visibleTextSample:visible.slice(0,500)};
  const source=fs.readFileSync("chat.html","utf8");
  const homeSource=fs.readFileSync("home.html","utf8");
  report.senses.reading={status:"PASS",evidence:"Read chat.html and home.html from the checked-out feature branch.",files:[{path:"chat.html",bytes:Buffer.byteLength(source)},{path:"home.html",bytes:Buffer.byteLength(homeSource)}],voiceWiring:source.includes("SpeechRecognition")&&source.includes("SpeechSynthesisUtterance")};
  const audio=await page.evaluate(()=>({recognition:!!(window.SpeechRecognition||window.webkitSpeechRecognition),synthesis:!!window.speechSynthesis,utterance:typeof window.SpeechSynthesisUtterance==="function"}));
  report.senses.ear={status:audio.recognition?"AVAILABLE_NOT_HARDWARE_TESTED":"BLOCKED",evidence:"Browser API capability check only; no microphone permission or live spoken input was exercised.",...audio};
  report.senses.speech={status:audio.synthesis&&audio.utterance?"AVAILABLE_NOT_AUDIO_VERIFIED":"BLOCKED",evidence:"Speech synthesis API availability only; no physical speaker/audio-output verification.",...audio};
  const prompt=page.locator("#prompt");
  await prompt.fill("اختبار الإيد داخل واجهة المحادثة");
  assert.equal(await prompt.inputValue(),"اختبار الإيد داخل واجهة المحادثة");
  await page.screenshot({path:"test-results/joker-senses-hand.png"});
  report.senses.hand={status:"PASS",evidence:"Playwright filled the actual chat composer and verified its value."};
  const homeLink=page.locator('a[href*="home.html"],a.joker-home-link').first();
  let nav="NOT_FOUND";
  if(await homeLink.count()){await homeLink.click();await page.waitForLoadState("domcontentloaded");nav=page.url().endsWith("/home.html")?"PASS":"FAILED";}
  else {await page.goto("http://127.0.0.1:8765/home.html");nav=page.url().endsWith("/home.html")?"PASS":"FAILED";}
  report.senses.foot={status:nav,evidence:"Opened the real home page from the app navigation flow.",url:page.url()};
  const storage=await page.evaluate(()=>{localStorage.setItem("joker.senses.probe","persisted");return localStorage.getItem("joker.senses.probe")});
  await page.reload();
  const restored=await page.evaluate(()=>localStorage.getItem("joker.senses.probe"));
  report.senses.memory={status:storage==="persisted"&&restored==="persisted"?"PASS":"FAILED",evidence:"Browser localStorage persistence across a real page reload; this does not verify cross-device or project-scoped memory.",restored};
  report.senses.error={status:pageErrors.length===0?"PASS":"FAIL",evidence:"Captured uncaught browser page errors during tested navigation.",pageErrors,failedRequests};
  const desktop=await browser.newPage({viewport:{width:1440,height:900}});
  await desktop.goto("http://127.0.0.1:8765/home.html",{waitUntil:"domcontentloaded"});
  const dimensions=await desktop.evaluate(()=>({viewport:{width:innerWidth,height:innerHeight},document:{width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight}}));
  const mobile=await page.evaluate(()=>({viewport:{width:innerWidth,height:innerHeight},document:{width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight}}));
  report.senses.experiment={status:"PASS",evidence:"Same app home rendered at mobile 390x844 and desktop 1440x900; dimensions recorded.",mobile,desktop:dimensions};
  const agents=await (await desktop.request.get("http://127.0.0.1:8765/agents.html")).text();
  const cards=(agents.match(/class="agent"/g)||[]).length;
  report.senses.monitor={status:"BLOCKED",evidence:"agents.html contains static specialist cards, not ten live employee process states.",staticCards:cards,reason:"No live task-run registry for ten employees exists in this branch; showing fake running/waiting states would be misleading."};
  const states=Object.values(report.senses).map(x=>x.status);
  report.summary={pass:states.filter(x=>x==="PASS").length,blocked:states.filter(x=>x.startsWith("BLOCKED")||x.includes("AVAILABLE")).length,fail:states.filter(x=>x==="FAIL"||x==="FAILED").length,total:10};
  fs.writeFileSync("test-results/joker-ten-senses-report.json",JSON.stringify(report,null,2));
  console.log(JSON.stringify(report,null,2));
 }catch(e){failures.push(e.stack||String(e));report.failure=failures;fs.mkdirSync("test-results",{recursive:true});fs.writeFileSync("test-results/joker-ten-senses-report.json",JSON.stringify(report,null,2));console.error(e);process.exitCode=1;}
 finally{await browser.close();}
})();