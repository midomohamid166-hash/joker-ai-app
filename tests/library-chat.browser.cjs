const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.route('**/api/health',route=>route.fulfill({status:200,headers:{'cache-control':'no-store'},json:{ok:true,commitSha:'abcdef1234567890abcdef1234567890abcdef12',branch:'feature/joker-full-upgrade',deployment:{environment:'preview'}}}));
  await page.goto('http://127.0.0.1:8766/chat.html');await page.waitForFunction(()=>!!window.JokerLibrary);
  await page.locator('#prompt').fill('أضف إلى المكتبة: مرجع الاختبار | محتوى خاص بفهرسة المعرفة المحلية');
  await page.locator('#sendBtn').click();await page.waitForFunction(()=>document.querySelector('#feed')?.innerText.includes('أضفت المصدر'));
  await page.reload();await page.waitForFunction(()=>!!window.JokerLibrary);
  await page.locator('#prompt').fill('ابحث في المكتبة: فهرسة المعرفة');await page.locator('#sendBtn').click();
  await page.waitForFunction(()=>document.querySelector('#feed')?.innerText.includes('مرجع الاختبار'));
  await page.locator('#prompt').fill('ملخص المكتبة');await page.locator('#sendBtn').click();
  await page.waitForFunction(()=>document.querySelector('#feed')?.innerText.includes('غير متحقق: 1'));
  console.log('PASS: Joker chat library commands persist, retrieve, and report unverified sources');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
