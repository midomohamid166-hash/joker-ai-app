const assert = require("node:assert/strict");
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = [];
  const calls = [];
  const appId = "123e4567-e89b-42d3-a456-426614174000";
  let app = null;
  let version = null;
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/supabase/client.js", route => route.fulfill({
    status: 200,
    contentType: "application/javascript",
    body: `
      (() => {
        let app = null, version = null, library = [];
        window.JokerSupabase = { async execute(action, p={}) {
          window.__calls = window.__calls || [];
          window.__calls.push({action, hasFile: !!p.file, version: p.version});
          if (action === "digitalEnsureSession") return {userId:"demo-user",isAnonymous:true};
          if (action === "digitalListLibrary") return library.map(app_id=>({app_id}));
          if (action === "digitalAddToLibrary") { if(!library.includes(p.appId)) library.push(p.appId); return {appId:p.appId,added:true}; }
          if (action === "digitalRemoveFromLibrary") { library=library.filter(id=>id!==p.appId); return {appId:p.appId,removed:true}; }
          if (action === "digitalListApps") return app && app.is_published ? [{...app,digital_app_versions:version?[version]:[]}] : [];
          if (action === "digitalListMyApps") return app ? [{...app,digital_app_versions:version?[version]:[]}] : [];
          if (action === "digitalCreateApp") { app={id:"${appId}",owner_id:"demo-user",name:p.app.name,kind:p.app.kind,description:p.app.description,icon:p.app.icon,is_published:false}; return app; }
          if (action === "digitalUploadVersion") { if(!p.file || p.file.size<1) throw Error("missing file"); version={id:"version-demo",version:p.version,file_name:p.file.name,size_bytes:p.file.size}; return version; }
          if (action === "digitalSetPublished") { app.is_published=p.published; return app; }
          if (action === "digitalDownloadVersion") return {ok:true,fileName:version.file_name,sizeBytes:version.size_bytes};
          throw Error("Unexpected action: "+action);
        }};
      })();
    `
  }));
  await page.goto("http://127.0.0.1:8765/store-digital.html");
  await page.waitForFunction(() => document.querySelector("#catalogGrid")?.innerText.includes("مفيش تطبيقات منشورة"));
  await page.locator('[data-tab="plans"]').click();
  await page.locator('[data-plan="developer"]').click();
  await page.locator('[data-tab="developer"]').click();
  await page.locator("#appName").fill("لعبة اختبار رقمية");
  await page.locator("#appDesc").fill("اختبار رفع ونشر إصدار وتحديثه.");
  await page.locator("#appFile").setInputFiles({name:"game-demo.zip",mimeType:"application/zip",buffer:Buffer.from("demo package")});
  await page.locator("#publish").click();
  await page.waitForFunction(() => document.querySelector("#devStatus")?.textContent.includes("تم رفع الإصدار ونشر المشروع"));
  await page.screenshot({path:"test-results/digital-store-developer-mobile.png",fullPage:true});
  await page.locator('[data-tab="plans"]').click();
  await page.locator('[data-plan="user"]').click();
  await page.locator('[data-tab="catalog"]').click();
  await page.locator("#catalogGrid").getByText("لعبة اختبار رقمية").waitFor();
  await page.screenshot({path:"test-results/digital-store-catalog-mobile.png",fullPage:true});
  await page.locator("#catalogGrid").getByRole("button",{name:"أضف إلى مكتبتي"}).click();
  await page.locator('[data-tab="library"]').click();
  await page.locator("#libraryList").getByText("لعبة اختبار رقمية").waitFor();
  await page.screenshot({path:"test-results/digital-store-library-mobile.png",fullPage:true});
  assert.ok((await page.evaluate(()=>window.__calls)).some(c=>c.action==="digitalAddToLibrary"),"library add was not saved to the account bridge");
  assert.ok((await page.evaluate(()=>window.__calls)).some(c=>c.action==="digitalListLibrary"),"account library was not loaded");
  await page.locator("#libraryList").getByRole("button",{name:"تنزيل آخر إصدار"}).click();
  await page.waitForFunction(() => window.__calls?.some(c=>c.action==="digitalDownloadVersion"));
  await page.locator("#libraryList").getByRole("button",{name:"إزالة من مكتبتي"}).click();
  await page.waitForFunction(() => document.querySelector("#libraryList")?.innerText.includes("مكتبتك فاضية"));
  assert.ok((await page.evaluate(()=>window.__calls)).some(c=>c.action==="digitalRemoveFromLibrary"),"library removal was not saved to the account bridge");
  await page.locator('[data-tab="developer"]').click();
  await page.locator("#appVersion").fill("1.1.0");
  await page.locator("#appFile").setInputFiles({name:"game-update.zip",mimeType:"application/zip",buffer:Buffer.from("updated package")});
  await page.locator("#uploadUpdate").click();
  await page.waitForFunction(() => window.__calls?.some(c=>c.action==="digitalUploadVersion" && c.version==="1.1.0"));
  await page.waitForFunction(() => document.querySelector("#devStatus")?.textContent.includes("تم رفع الإصدار الجديد"));
  await page.locator("#appVersion").fill("1.2.0");
  await page.locator("#appFile").setInputFiles({name:"game-update-2.zip",mimeType:"application/zip",buffer:Buffer.from("second update")});
  await page.locator("#uploadUpdate").click();
  await page.waitForFunction(() => window.__calls?.some(c=>c.action==="digitalUploadVersion" && c.version==="1.2.0"));
  assert.ok((await page.evaluate(()=>window.__calls)).some(c=>c.action==="digitalSetPublished"));
  assert.equal(errors.length,0,errors.join("; "));
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);
  assert.equal(overflow,false,"digital store mobile layout overflowed");
  console.log("PASS digital store mobile: developer demo membership, app publish, binary upload, version update, catalog and download action.");
  await browser.close();
})().catch(error=>{console.error(error);process.exitCode=1;});
