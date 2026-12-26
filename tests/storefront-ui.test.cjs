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
  assert.equal(errors.length, 0, errors.join("; "));
  const actions = await page.evaluate(() => window.__storeCalls.map(call => call.action));
  assert.ok(actions.includes("updateProduct"), "seller product edit action missing");
  assert.ok(actions.includes("listSellerOrders"), "seller orders did not load");
  assert.ok(actions.includes("updateSellerOrderItem"), "seller fulfillment update missing");
  assert.ok(actions.includes("listOrders"), "buyer order history did not load");
  console.log("PASS Joker Store mobile UI: product edit, seller order fulfillment, and buyer shipment tracking.");
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
