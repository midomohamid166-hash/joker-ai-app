const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});let passed=0;
try{for(const viewport of [{width:390,height:844},{width:844,height:390}]){
const page=await browser.newPage({viewport});await page.goto('http://127.0.0.1:8765/game-studio.html');await page.locator('#market-zoom').click();await page.locator('#city-canvas').waitFor();
const d=page.locator('#market-zoom-dialog');let box=await d.boundingBox();assert.ok(box.width>=viewport.width-2&&box.height>=viewport.height-2);passed++;
for(const key of ['up','down','left','right']){
 const result=await page.evaluate(k=>{const t=window.JokerCityTest;t.reset();const a=t.state().p;t.setKey(k,true);for(let i=0;i<20;i++)t.step(.05);t.setKey(k,false);return [a,t.state().p];},key);
 assert.notDeepEqual(result[0],result[1]);passed++;
}
await d.getByRole('button',{name:'جري',exact:true}).click();assert.equal(await d.getByRole('button',{name:'جري',exact:true}).getAttribute('aria-pressed'),'true');passed++;
await d.getByRole('button',{name:'المطر والصواعق'}).click();assert.equal(await page.evaluate(()=>JokerCityTest.state().weather),false);passed++;
await d.getByRole('button',{name:'الصوت',exact:true}).click();assert.equal(await d.getByRole('button',{name:'الصوت',exact:true}).getAttribute('aria-pressed'),'true');passed++;
assert.equal(await page.evaluate(()=>JokerCityTest.blocked(-1,0)),true);passed++;
const checks=await page.evaluate(()=>{const t=JokerCityTest;t.reset();t.place(700,610);t.step(.05);const crystal=t.state().found===1;t.place(850,800);t.step(.05);const coin=t.state().money===1;t.place(1120,620);t.interact();const quest=t.state().quest;t.place(1350,850);t.placeWolf(1350,850);t.trap();t.step(.05);const trap=t.state().stun>0;t.reset();const before=t.state().w;t.step(.05);const wolf=t.state().w;const chase=Math.hypot(wolf.x-1050,wolf.y-850)<Math.hypot(before.x-1050,before.y-850);t.lightning();t.step(.05);return {crystal,coin,quest,trap,chase,flash:t.state().flash>0,camera:!!t.camera()};});
for(const [name,ok] of Object.entries(checks)){assert.ok(ok,name);passed++;}
await d.getByRole('button',{name:'إغلاق المشهد'}).click();assert.equal(await d.isVisible(),false);passed++;await page.close();
}console.log('PASS mobile city assertions:',passed);
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});