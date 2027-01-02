const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  let dialogs=0;page.on('dialog',async dialog=>{dialogs++;await dialog.dismiss();});
  await page.addInitScript(()=>{window.__xssAlertCount=0;window.alert=()=>{window.__xssAlertCount++;};});
  await page.route('**/api/health',route=>route.fulfill({status:200,headers:{'cache-control':'no-store'},json:{ok:true,commitSha:'abcdef1234567890abcdef1234567890abcdef12',branch:'feature/joker-full-upgrade',deployment:{environment:'preview'}}}));
  const payload='<img src=x onerror=alert(1)><script>window.__xssAlertCount++</script>';
  await page.route('**/api/chat',route=>route.fulfill({status:200,json:{ok:true,reply:payload,provider:'Groq',model:'security-test',fallback:false}}));
  await page.goto('http://127.0.0.1:8766/chat.html');
  await page.locator('#prompt').fill('اختبار أمان واجهة المحادثة');await page.locator('#sendBtn').click();
  await page.waitForFunction(()=>document.querySelector('#feed')?.innerText.includes('<img src=x onerror=alert(1)>'));
  assert.equal(await page.locator('#feed img[onerror], #feed img[src="x"]').count(),0,'untrusted HTML must remain text');
  assert.equal(await page.locator('#feed script').count(),0,'untrusted script tags must not enter the DOM');
  assert.equal(dialogs,0);assert.equal(await page.evaluate(()=>window.__xssAlertCount),0);
  console.log('PASS: malicious assistant reply is rendered as text with no script or image execution');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
