const assert = require("node:assert/strict");
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const calls = [];
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/supabase/client.js", route => route.fulfill({
    status: 200,
    contentType: "application/javascript",
    body: `
      window.JokerSupabase = {
        async execute(action, payload) {
          window.__storeCalls = window.__storeCalls || [];
          window.__storeCalls.push({ action, payload });
          if (action === "status") return { configured: true, signedIn: true, userId: "user-demo" };
          if (action === "loadCart") return [];
          if (action === "saveCart") return [];
          if (action === "listProducts") return [{ id: "product-demo", name: "منتج تجريبي", description: "اختبار المتجر", price: 125, stock: 8, is_published: true }];
          if (action === "listMyProducts") return [{ id: "product-demo", name: "منتج تجريبي", description: "اختبار المتجر", price: 125, stock: 8, image_url: null, is_published: true }];
          if (action === "updateProduct") return { id: payload.id, ...payload.product };
          if (action === "createOrder") return { id: "order-sandbox", status: "pending", total: 125 };
          if (action === "listOrders") return [{ id: "order-buyer", status: "pending", total: 125, order_items: [{ item_data: { name: "منتج تجريبي" }, quantity: 1, fulfillment_status: "shipped" }] }];
          if (action === "listSellerOrders") return [{ order_id: "order-seller", order_status: "pending", created_at: "2026-12-25T12:00:00Z", customer_data: { name: "عميل تجريبي", phone: "01000000000", address: "عنوان تجريبي" }, items: [{ id: "item-demo", item_data: { name: "منتج تجريبي" }, quantity: 1, unit_price: 125, fulfillment_status: "pending" }] }];
          if (action === "updateSellerOrderItem") return { id: payload.id, fulfillment_status: payload.status };
          throw new Error("Unexpected store action: " + action);
        }
      };
    `
  }));
  await page.goto("http://127.0.0.1:8765/store.html");
  await page.locator("#refresh").click();
  await page.locator("#products").getByText("منتج تجريبي").waitFor();
  const target = page.locator("#myProducts").first();
  console.log("DIAG count", await page.locator("#myProducts").count());
  console.log("DIAG playwright boundingBox", JSON.stringify(await target.boundingBox()));
  console.log("DIAG browser", JSON.stringify(await page.evaluate(() => {
    const els = [...document.querySelectorAll("#myProducts")];
    const rect = e => e.getBoundingClientRect().toJSON();
    const desc = e => e ? e.outerHTML.slice(0, 500) : null;
    const overflowElements = [...document.querySelectorAll('*')].filter(el => { const r = el.getBoundingClientRect(); return r.right > 390.5 || r.left < -0.5 || el.scrollWidth > 390; }).slice(0, 15).map(el => { const s = getComputedStyle(el), r = el.getBoundingClientRect(); return { tag: el.tagName, id: el.id, class: el.className, left: r.left, right: r.right, width: r.width, scrollWidth: el.scrollWidth, display: s.display, position: s.position, whiteSpace: s.whiteSpace, minWidth: s.minWidth }; });
    return {overflowElements, devicePixelRatio, viewport: {width: innerWidth, height: innerHeight, clientWidth: document.documentElement.clientWidth, clientHeight: document.documentElement.clientHeight, visual: window.visualViewport ? {width: visualViewport.width,height: visualViewport.height,scale:visualViewport.scale} : null}, elements: els.map(e => {
      const r = e.getBoundingClientRect(), points = [[.5,.5],[.1,.1],[.9,.1],[.1,.9],[.9,.9]];
      const chain = []; for(let n=e;n;n=n.parentElement){const s=getComputedStyle(n);chain.push({tag:n.tagName,id:n.id,class:n.className,transform:s.transform,scale:s.scale,zoom:s.zoom});}
      return {rect:rect(e),visible:!!(e.getClientRects().length && getComputedStyle(e).visibility !== "hidden" && getComputedStyle(e).display !== "none"),points:points.map(([a,b])=>{const x=r.left+r.width*a,y=r.top+r.height*b;return {x,y,hit:desc(document.elementFromPoint(x,y))};}),chain};
    })};
  })));
  await page.locator("#myProducts").click();
  await page.locator("#sellerProducts").getByText("منتج تجريبي").waitFor();
  await page.locator("#sellerProducts").getByRole("button", { name: "تعديل المنتج" }).click();
  await page.locator("#productName").fill("منتج بعد التعديل");
  await page.locator("#saveProduct").click();
  await page.waitForFunction(() => window.__storeCalls?.some(call => call.action === "updateProduct" && call.payload.product.name === "منتج بعد التعديل"));
  await page.locator("#sellerOrders").click();
  await page.locator("#sellerOrdersList").getByText("عميل تجريبي").waitFor();
  const status = page.locator("#sellerOrdersList select").first();
  await status.selectOption("shipped");
  await page.locator("#sellerOrdersList").getByRole("button", { name: "تحديث الحالة" }).click();
  await page.waitForFunction(() => window.__storeCalls?.some(call => call.action === "updateSellerOrderItem" && call.payload.status === "shipped"));
  await page.locator("#myOrders").click();
  await page.locator("#orders").getByText(/تم الشحن/).waitFor();

  // Sandbox-only checkout: rejected and cancelled simulations never create an order.
  await page.locator("#refresh").click();
  await page.locator("#products").getByRole("button", { name: "أضف للسلة" }).click();
  await page.locator("#checkout").click();
  await page.locator("#customerName").fill("عميل Sandbox");
  await page.locator("#customerPhone").fill("01000000000");
  await page.locator("#customerAddress").fill("عنوان اختبار غير حقيقي");
  await page.locator("#sandboxPaymentOutcome").selectOption("declined");
  await page.locator("#submitOrder").click();
  await page.waitForFunction(() => document.querySelector("#sandboxPaymentStatus")?.textContent.includes("رفض العملية تجريبيًا"));
  assert.equal(await page.evaluate(() => window.__storeCalls.filter(call => call.action === "createOrder").length), 0);
  assert.equal(await page.locator("#cartCount").innerText(), "1 منتجات");

  await page.locator("#sandboxPaymentOutcome").selectOption("cancelled");
  await page.locator("#submitOrder").click();
  await page.waitForFunction(() => document.querySelector("#sandboxPaymentStatus")?.textContent.includes("أُلغيت المحاكاة"));
  assert.equal(await page.evaluate(() => window.__storeCalls.filter(call => call.action === "createOrder").length), 0);
  assert.equal(await page.locator("#cartCount").innerText(), "1 منتجات");

  await page.locator("#sandboxPaymentOutcome").selectOption("approved");
  await page.locator("#submitOrder").click();
  await page.waitForFunction(() => document.querySelector("#sandboxPaymentStatus")?.textContent.includes("سُجّل الطلب للاختبار فقط"));
  assert.equal(await page.evaluate(() => window.__storeCalls.filter(call => call.action === "createOrder").length), 1);
  assert.equal(await page.locator("#cartCount").innerText(), "0 منتجات");
  assert.equal(errors.length, 0, errors.join("; "));
  const actions = await page.evaluate(() => window.__storeCalls.map(call => call.action));
  assert.ok(actions.includes("updateProduct"), "seller product edit action missing");
  assert.ok(actions.includes("listSellerOrders"), "seller orders did not load");
  assert.ok(actions.includes("updateSellerOrderItem"), "seller fulfillment update missing");
  assert.ok(actions.includes("listOrders"), "buyer order history did not load");
  assert.equal(actions.filter(action => action === "createOrder").length, 1, "Sandbox approval must create exactly one test order");
  console.log("PASS Joker Store mobile UI: product edit, seller order fulfillment, and buyer shipment tracking.");
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
