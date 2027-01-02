const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const pageErrors=[];page.on('pageerror',error=>pageErrors.push(error.message));
  await page.route('**/api/health',route=>route.fulfill({status:200,headers:{'cache-control':'no-store'},json:{
   ok:true,commitSha:'abcdef1234567890abcdef1234567890abcdef12',branch:'feature/joker-full-upgrade',
   deployment:{environment:'preview',developmentPreview:true},provider:'Groq',
   keyCounts:{groq:{configured:1,slots:13},gemini:{configured:0,slots:16},openrouter:{configured:0,slots:5},total:{configured:1,slots:34}},
   providers:{groq:true,gemini:false,openrouter:false,local:false,localOllama:false}
  }}));
  await page.goto('http://127.0.0.1:8766/horus-eye.html?agent=horus');
  await page.locator('#horusWarning').waitFor();
  await page.waitForFunction(()=>document.querySelector('#runHorusSenses')&&!document.querySelector('#runHorusSenses').disabled);
  assert.match(await page.locator('#horusWarning').innerText(),/preview.*feature\/joker-full-upgrade.*abcdef1/i);
  await page.locator('#runHorusSenses').click();
  await page.waitForFunction(()=>document.querySelector('#senseLog')?.innerText.includes('انتهى الفحص'),{timeout:20000});
  const identity=await page.locator('[id="check-horus:2"]').evaluate(el=>el.textContent);
  assert.match(identity,/جزئية|نجاح فحص غير معتمد/,'Horus identity card must be functionally checked and reported as a candidate');
  const all=await page.locator('#senseTests [id^="check-horus:"]').evaluateAll(nodes=>nodes.map(node=>node.textContent||''));
  assert.equal(all.length,10,'all ten Horus checks must execute');
  assert.ok(all.some(x=>x.includes('نجاح فحص غير معتمد')||x.includes('جزئية')),'functional candidates must be reported honestly');
  assert.ok(!all.some(x=>x.includes('متعطلة')&&x.includes('هوية')),'Horus identity check must no longer be hard-coded blocked');
  assert.ok(pageErrors.every(message=>message.includes('horus-controlled-error-')),'only the deliberately generated Horus error may reach pageerror');
  console.log('PASS: Horus Preview gate, ten real page checks, and rendered identity card verification');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
