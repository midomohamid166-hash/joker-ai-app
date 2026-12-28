import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const client = readFileSync(new URL("../../supabase/client.js", import.meta.url), "utf8");
const schema = readFileSync(new URL("../../supabase/schema.sql", import.meta.url), "utf8");
const migration = readFileSync(new URL("../../supabase/storefront-migration.sql", import.meta.url), "utf8");
const hardening = readFileSync(new URL("../../supabase/security-hardening.sql", import.meta.url), "utf8");
const sellerMigration = readFileSync(new URL("../../supabase/store-seller-orders-migration.sql", import.meta.url), "utf8");
const storePage = readFileSync(new URL("../../store.html", import.meta.url), "utf8");

test("Supabase bridge parses, validates UUIDs, and scopes seller product updates to the signed-in owner", () => {
  assert.doesNotThrow(() => new vm.Script(client));
  assert.match(client, /const isUuid = value =>/);
  assert.match(client, /if \(!isUuid\(p\.id\)\) throw new Error\("معرّف المنتج غير صحيح\."\)/);
  assert.match(client, /بيانات المنتج غير صحيحة/);
  assert.ok(client.includes('case "updateProduct"'));
  assert.ok(client.includes('&owner_id=eq." + encodeURIComponent(userId)'));
  assert.ok(client.includes('method: "PATCH"'));
});

test("base schema does not expose the removed physical cart checkout API", () => {
  assert.doesNotMatch(schema, /create or replace function public\.create_store_order/i);
  assert.match(schema, /Digital purchases are handled by the dedicated digital-store migration/i);
});

test("legacy storefront checkout migration validates all inputs server-side and is not granted to anon", () => {
  assert.match(migration, /security definer/i);
  assert.match(migration, /jsonb_array_length\(p_items\) > 50/);
  assert.match(migration, /!~\* '\^\[0-9a-f\]/);
  assert.match(migration, /!~ '\^\[1-9\]\[0-9\]\?\$'/);
  assert.match(migration, /v_customer := jsonb_build_object/);
  assert.match(migration, /if p_items is null then[\s\S]*?if jsonb_typeof\(p_items\) is distinct from 'array' then[\s\S]*?if jsonb_array_length\(p_items\) = 0 then/i);
  assert.match(migration, /revoke all on function public\.create_store_order\(jsonb, jsonb\) from public, anon/i);
  assert.match(migration, /grant execute on function public\.create_store_order\(jsonb, jsonb\) to authenticated/i);
});

test("customer order policies remain read-only", () => {
  for (const sql of [schema, migration, hardening]) {
    assert.match(sql, /create policy "orders owner read"[\s\S]*?for select to authenticated/i);
    assert.match(sql, /create policy "order items owner read"[\s\S]*?for select to authenticated/i);
    assert.doesNotMatch(sql, /create policy "orders owner access"[\s\S]*?for all/i);
    assert.doesNotMatch(sql, /create policy "order items owner access"[\s\S]*?for all/i);
  }
});

test("seller order listing is isolated to products owned by the authenticated seller", () => {
  assert.match(sellerMigration, /create or replace function private\.list_seller_orders_impl\(\)/);
  assert.match(sellerMigration, /security definer/);
  assert.match(sellerMigration, /join public\.products p on p\.id=oi\.product_id and p\.owner_id=v_user/);
  assert.match(sellerMigration, /create or replace function public\.list_seller_orders\(\)[\s\S]*?security invoker/);
  assert.match(sellerMigration, /create policy "buyer or seller can read order items"/);
  assert.match(sellerMigration, /grant execute on function public\.list_seller_orders\(\) to authenticated/);
  assert.match(sellerMigration, /create policy "seller can update own order item fulfillment"/);
  assert.match(sellerMigration, /grant update \(fulfillment_status\) on table public\.order_items to authenticated/);
  assert.doesNotMatch(sellerMigration, /grant update on table public\.order_items to authenticated/i);
  assert.ok(storePage.includes("listSellerOrders"));
  assert.ok(storePage.includes("updateSellerOrderItem"));
  assert.ok(storePage.includes("تعديل المنتج"));
  assert.ok(storePage.includes('priceText=$("productPrice").value.trim()'));
  assert.ok(storePage.includes('execute("updateProduct"'));
});

test("seller fulfillment updates can modify only fulfillment status for products they own", () => {
  assert.match(sellerMigration, /revoke update on table public\.order_items from authenticated/);
  assert.match(sellerMigration, /grant update \(fulfillment_status\)/);
  assert.match(sellerMigration, /with check \(product_id is not null and exists\(select 1 from public\.products p where p\.id=product_id and p\.owner_id=\(select auth\.uid\(\)\)\)\)/);
});

test("storefront seller order controls are syntactically valid and safely rendered", () => {
  const inlineScripts = [];
  let cursor = 0;
  while (true) {
    const open = storePage.indexOf("<script", cursor);
    if (open < 0) break;
    const contentStart = storePage.indexOf(">", open) + 1;
    const close = storePage.indexOf("</script>", contentStart);
    if (contentStart === 0 || close < 0) break;
    const source = storePage.slice(contentStart, close);
    if (source.trim()) inlineScripts.push(source);
    cursor = close + "</script>".length;
  }
  assert.ok(inlineScripts.length > 0, "expected inline store controller");
  for (const source of inlineScripts) assert.doesNotThrow(() => new vm.Script(source));
  assert.ok(storePage.includes('id="sellerOrdersList"'));
  assert.ok(storePage.includes('details.textContent="العميل: "'));
  assert.ok(storePage.includes('setAttribute("aria-label","حالة تجهيز المنتج")'));
  assert.ok(storePage.includes("item.fulfillment_status"));
});
