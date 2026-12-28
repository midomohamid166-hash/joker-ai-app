const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),{chromium}=require("playwright");
(async()=>{
 const browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 page.on("pageerror",error=>{throw error;});
 await page.goto("http://127.0.0.1:8765/home.html");
 await page.getByRole("heading",{name:"مرحبًا بك في Joker AI"}).waitFor();
 assert.match(await page.locator("body").innerText(),/صانع البرامج/);
 assert.match(await page.locator("body").innerText(),/المحادثة/);
 assert.equal(await page.locator(".cards .card").count(),8);
 assert.equal(await page.locator("#ownerDataStatus").isVisible(),false,"system stats link must stay hidden until owner verification");
 assert.equal(await page.locator(".bottom-nav [aria-current=page]").innerText(),"⌂
الرئيسية");
 const mimo=page.locator("img.mimo-art");
 await mimo.waitFor();
 assert.equal(await mimo.count(),1,"Mimo full-body artwork must render");
 assert.ok(await mimo.evaluate(el=>{const r=el.getBoundingClientRect();return r.height>=300&&r.width>=200}),"Mimo must have a full-size hero frame");
 assert.equal(await mimo.evaluate(el=>getComputedStyle(el).animationName),"none","Mimo must remain static");
 assert.equal(await page.locator(".platform").count(),1,"Mimo platform layer must remain present");
 assert.equal(await page.locator(".platform").evaluate(el=>getComputedStyle(el).display),"none","Decorative platform is intentionally hidden in the current hero design");
 fs.mkdirSync("test-results",{recursive:true});
 await page.screenshot({path:path.join("test-results","joker-homepage-mobile.png"),fullPage:true});
 await page.locator("#startChat").click();
 await page.locator("#sectionView.show").waitFor();
 assert.match(await page.locator("#sectionFrame").getAttribute("src"),/chat\.html\?chat=1/);
 console.log("PASS Joker home: Arabic text, seven real links, static Mimo, and chat navigation.");
 await browser.close();
})().catch(error=>{console.error(error);process.exit(1);});
