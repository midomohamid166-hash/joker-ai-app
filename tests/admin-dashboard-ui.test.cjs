const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {chromium}=require("playwright");
(async()=>{
 const browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const calls=[];
 page.on("pageerror",e=>{throw e;});
 await page.route("**/supabase/client.js",route=>route.fulfill({status:200,contentType:"application/javascript",body:`
 window.JokerSupabase={async execute(action,payload){
  window.__adminCalls=window.__adminCalls||[];window.__adminCalls.push({action,payload});
  if(action==="status")return {signedIn:true,userId:"manager-demo"};
  if(action==="getAdminDashboard")return {role:"manager",permissions:{canManageOrders:true,canViewSales:true,canViewAudit:false},metrics:{ordersTotal:7,pendingOrders:2,productsTotal:5,salesTotal:875},recentOrders:[{id:"11111111-1111-4111-8111-111111111111",status:"paid",total:125}]};
  if(action==="adminUpdateOrderStatus")return {id:payload.orderId,status:payload.status,previousStatus:"pending"};
  if(action==="getAdminAudit")throw Error("ROLE_REQUIRED");
  throw Error("Unexpected action "+action);
 }};
 `}));
 await page.goto("http://127.0.0.1:8765/admin-dashboard.html");
 await page.locator("#loadDashboard").click();
 await page.locator("#metricsPanel").waitFor({state:"visible"});
 fs.mkdirSync("test-results",{recursive:true});
 await page.screenshot({path:path.join("test-results","book-175-admin-dashboard-mobile.png"),fullPage:true});
 assert.match(await page.locator("#role").innerText(),/مدير|manager/i);
 assert.match(await page.locator("#metrics").innerText(),/875/);
 await page.locator("#orders select").selectOption("processing");
 await page.locator("#orders button").click();
 await page.waitForFunction(()=>window.__adminCalls?.some(x=>x.action==="adminUpdateOrderStatus"&&x.payload.status==="processing"));
 assert.match(await page.locator("#status").innerText(),/تم تحديث الطلب/);
 await page.locator("#loadAudit").click();
 await page.waitForFunction(()=>document.querySelector("#status").textContent.includes("ROLE_REQUIRED"));
 const actions=await page.evaluate(()=>window.__adminCalls.map(x=>x.action));
 assert.ok(actions.includes("getAdminDashboard"));
 assert.ok(actions.includes("adminUpdateOrderStatus"));
 assert.ok(actions.includes("getAdminAudit"));
 console.log("PASS admin dashboard: manager metrics, order workflow update, and admin-only audit denial.");
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
