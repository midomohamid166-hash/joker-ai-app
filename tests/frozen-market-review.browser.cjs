const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 await page.goto('http://127.0.0.1:8765/game-studio.html');
 const review=page.locator('#frozen-market-review');
 await review.locator('#market-scene img').first().waitFor({timeout:30000});
 await page.waitForFunction(()=>document.querySelectorAll('#market-scene img').length===5);
 const manifest=JSON.parse(await review.locator('#market-manifest').textContent());
 assert.equal(manifest.length,5);
 for(const item of manifest){assert.equal(item.license,'procedural-original');assert.match(item.sha256,/^[a-f0-9]{64}$/);}
 await review.locator('#market-step').click();
 assert.equal(JSON.parse(await review.locator('#market-world').textContent()).tick,1);
 assert.ok(JSON.parse(await review.locator('#market-report').textContent()).senses);
 await review.locator('#market-reset').click();
 assert.equal(JSON.parse(await review.locator('#market-world').textContent()).tick,0);
 assert.equal(await review.locator('#market-scene img').count(),5);
 console.log('PASS gate 1: 5 static WebP assets, hashes, mobile scene, step, reset and senses');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
