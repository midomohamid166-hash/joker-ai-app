const assert=require("node:assert/strict");
const {chromium}=require("playwright");
(async()=>{
 const browser=await chromium.launch({headless:true});
 const orders=[
  {id:"11111111-1111-4111-8111-111111111111",status:"pending",total:120},
  {id:"22222222-2222-4222-8222-222222222222",status:"processing",total:245},
  {id:"33333333-3333-4333-8333-333333333333",status:"shipped",total:380},
  {id:"44444444-4444-4444-8444-444444444444",status:"completed",total:510}
 ];
 const setup=async(role,viewport)=>{
  const context=await browser.newContext({viewport,isMobile:viewport.width<600,hasTouch:viewport.width<600,deviceScaleFactor:1});
  const page=await context.newPage(),calls=[];
  await page.route("**/supabase/client.js",route=>route.fulfill({status:200,contentType:"application/javascript",body:`
  window.__adminCalls=[];
  window.JokerSupabase={async execute(action,payload){
   window.__adminCalls.push({action,payload});
   if(action==="status")return{signedIn:true,userId:"evidence-${role}"};
   if(action==="getAdminDashboard")return{role:"${role}",permissions:{canManageOrders:${role==="manager"},canViewSales:${role==="manager"},canViewAudit:${role==="admin"}},metrics:{ordersTotal:4,pendingOrders:1,productsTotal:12,salesTotal:${role==="manager"?1255:0}},recentOrders:${JSON.stringify(orders)}};
   if(action==="adminUpdateOrderStatus")return{id:payload.orderId,status:payload.status,previousStatus:"processing"};
   if(action==="getAdminAudit")throw Error("ROLE_REQUIRED");
   throw Error("Unexpected action "+action);
  }};`}));
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  const res=await page.goto("http://127.0.0.1:8765/admin-dashboard.html");assert.ok(res&&res.ok(),"dashboard must load");
  await page.locator("#loadDashboard").click();await page.locator("#ordersPanel").waitFor({state:"visible"});
  await page.waitForFunction(()=>document.querySelectorAll("#orders tr").length===4);
  assert.match(await page.locator("#orders").innerText(),/جديد[\s\S]*قيد التحضير[\s\S]*تم الشحن[\s\S]*تم التوصيل/);
  return{context,page,calls,errors};
 };
 const managerMobile=await setup("manager",{width:390,height:844});
 await managerMobile.page.screenshot({path:"test-results/admin-manager-mobile.png",fullPage:true});
 assert.equal(await managerMobile.page.locator("#orders select").count(),3);
 await managerMobile.context.close();
 const managerDesktop=await setup("manager",{width:1440,height:960});
 await managerDesktop.page.screenshot({path:"test-results/admin-manager-desktop.png",fullPage:true});
 assert.equal(await managerDesktop.page.locator("#orders select").count(),3);
 await managerDesktop.context.close();
 const employee=await setup("support",{width:390,height:844});
 await employee.page.screenshot({path:"test-results/admin-employee-mobile.png",fullPage:true});
 assert.equal(await employee.page.locator("#orders select").count(),0);
 assert.equal(await employee.page.locator("#orders button").count(),0);
 assert.match(await employee.page.locator("#permission").innerText(),/قراءة فقط/);
 assert.equal(await employee.page.evaluate(()=>window.__adminCalls.some(x=>x.action==="adminUpdateOrderStatus")),false);
 for(const error of employee.errors)throw Error(error);
 await employee.context.close();await browser.close();
 console.log("PASS admin evidence screenshots: mobile manager, desktop manager, support employee; 4 order states; manager actions vs employee read-only.");
})().catch(e=>{console.error(e);process.exit(1)});
