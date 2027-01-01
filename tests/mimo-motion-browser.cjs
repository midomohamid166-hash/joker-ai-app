const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'no-preference'});
 fs.mkdirSync('test-results/mimo-motion',{recursive:true});
 let release, hit=false;
 await page.route('**/api/health*',r=>r.fulfill({json:{ok:true,providers:{groq:true}}}));
 await page.route('**/api/chat*',async r=>{if(r.request().method()!=='POST')return r.continue();hit=true;await new Promise(resolve=>release=resolve);await r.fulfill({json:{ok:true,provider:'Groq',reply:'اختبار حركة ميمو'}});});
 try{
 await page.goto('http://127.0.0.1:8766/chat.html?chat=1');
 const stage=page.locator('.chat-character-stage');
 await stage.waitFor();
 const rig=stage.locator('.mimo-rig');
 await rig.waitFor();
 assert.equal(await rig.locator('[data-joint]').count(),5);
 const capture=async(name,state)=>{
  await page.waitForFunction(s=>document.querySelector('.chat-character-stage .mimo-rig')?.dataset.state===s,state,{timeout:10000});
  await stage.screenshot({path:'test-results/mimo-motion/'+name+'.png',animations:'allow'});
 };
 const pose=async()=>rig.locator('[data-joint="head"]').evaluate(e=>getComputedStyle(e).transform);
 await capture('01-idle','idle');
 await page.locator('#prompt').fill('اختبار حركة ميمو');
 await page.locator('#sendBtn').click();
 await page.waitForFunction(()=>document.querySelector('.chat-character-stage .mimo-rig')?.dataset.state==='think');
 await capture('02-think','think');
 await page.waitForFunction(()=>getComputedStyle(document.querySelector('.chat-character-stage .mimo-rig [data-joint="head"]')).transform!=='none');
 const headThink=await pose();
 assert.notEqual(headThink,'none','head joint must actually transform');
 await page.waitForFunction(()=>document.querySelector('#sendBtn')?.disabled);
 for(let i=0;i<100&&!hit;i++)await page.waitForTimeout(50);
 assert.ok(hit,'actual chat request intercepted');
 release();
 await capture('03-talk','talk');
 await page.waitForTimeout(250);
 await capture('04-talk','talk');
 await capture('05-success','success');
 await page.waitForFunction(()=>getComputedStyle(document.querySelector('.chat-character-stage .mimo-rig [data-joint="left"]')).transform!=='none');
 const arm=await rig.locator('[data-joint="left"]').evaluate(e=>getComputedStyle(e).transform);
 assert.notEqual(arm,'none','arm joint must transform on success');
 await capture('06-idle','idle');
 console.log('PASS: real chat request; rig joint transforms; state sequence and screenshots');
 }finally{if(release)release();await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
