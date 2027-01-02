const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.route('**/api/health',route=>route.fulfill({status:200,headers:{'cache-control':'no-store'},json:{ok:true,commitSha:'abcdef1234567890abcdef1234567890abcdef12',branch:'feature/joker-full-upgrade',deployment:{environment:'preview'}}}));
  await page.goto('http://127.0.0.1:8766/chat.html');
  await page.waitForFunction(()=>!!window.JokerProjectManager);
  await page.locator('#prompt').fill('أضف مهمة للمشروع: اختبار تنفيذ إدارة المهام من الشات');
  await page.locator('#sendBtn').click();
  await page.waitForFunction(()=>document.querySelector('#feed')?.innerText.includes('سجلت المهمة'));
  const first=await page.locator('#feed').innerText();
  const id=(first.match(/P-[A-Z0-9-]+/)||[])[0];assert.ok(id,'task ID should be returned in the real chat');
  await page.reload();await page.waitForFunction(()=>!!window.JokerProjectManager);
  await page.locator('#prompt').fill('اعرض مهام المشروع');await page.locator('#sendBtn').click();
  await page.waitForFunction(()=>document.querySelector('#feed')?.innerText.includes('اختبار تنفيذ إدارة المهام من الشات'));
  await page.locator('#prompt').fill('أولوية المهمة '+id+': عالية');await page.locator('#sendBtn').click();
  await page.waitForFunction(()=>document.querySelector('#feed')?.innerText.includes('تم تحديث أولوية'));
  await page.locator('#prompt').fill('أكمل مهمة المشروع: '+id);await page.locator('#sendBtn').click();
  await page.waitForFunction(()=>document.querySelector('#feed')?.innerText.includes('تم تعليم المهمة'));
  await page.locator('#prompt').fill('ملخص المشروع');await page.locator('#sendBtn').click();
  await page.waitForFunction(()=>document.querySelector('#feed')?.innerText.includes('مكتملة: 1'));
  console.log('PASS: Joker chat project-management commands create, persist, prioritize, complete, and summarize a task');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
