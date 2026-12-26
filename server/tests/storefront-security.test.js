import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const root = new URL("../../", import.meta.url);
const client = readFileSync(new URL("../../supabase/client.js", import.meta.url), "utf8");
const schema = readFileSync(new URL("../../supabase/schema.sql", import.meta.url), "utf8");
const migration = readFileSync(new URL("../../supabase/storefront-migration.sql", import.meta.url), "utf8");
const hardening = readFileSync(new URL("../../supabase/security-hardening.sql", import.meta.url), "utf8");
const sellerMigration = readFileSync(new URL("../../supabase/store-seller-orders-migration.sql", import.meta.url), "utf8");
const storePage = readFileSync(new URL("../../store.html", import.meta.url), "utf8");

test("Supabase bridge JavaScript parses and validates IDs and quantities", () => {
  assert.doesNotThrow(() => new vm.Script(client));
  assert.match(client, /const isUuid = value =>/);
  assert.match(client, /Number\.isSafeInteger\(x\.quantity\)/);
  assert.match(client, /بيانات السلة غير صحيحة/);
  assert.match(client, /const row = \{ owner_id: userId, name, description:/);
  assert.ok(client.includes('case "updateProduct"'));
  assert.ok(client.includes('&owner_id=eq." + encodeURIComponent(userId)'));
  assert.ok(client.includes('method: "PATCH"'));
});

for (const [name, sql] of [["schema", schema], ["storefront migration", migration]]) {
  test(name + " validates checkout inputs server-side", () => {
    assert.match(sql, /security definer/i);
    assert.match(sql, /jsonb_array_length\(p_items\) > 50/);
    assert.match(sql, /!~\* '\^\[0-9a-f\]/);
    assert.match(sql, /!~ '\^\[1-9\]\[0-9\]\?\$'/);
    assert.match(sql, /v_customer := jsonb_build_object/);
    assert.match(sql, /revoke all on function public\.create_store_order\(jsonb, jsonb\) from public, anon/i);
    assert.match(sql, /grant execute on function public\.create_store_order\(jsonb, jsonb\) to authenticated/i);
  });
}

test("order policies are read-only for customers", () => {
  for (const sql of [schema, migration, hardening]) {
    assert.match(sql, /create policy "orders owner read"[\s\S]*?for select to authenticated/i);
    assert.match(sql, /create policy "order items owner read"[\s\S]*?for select to authenticated/i);
    assert.doesNotMatch(sql, /create policy "orders owner access"[\s\S]*?for all/i);
    assert.doesNotMatch(sql, /create policy "order items owner access"[\s\S]*?for all/i);
  }
});

test("checkout validates JSON array type before jsonb_array_length", () => {
  for (const sql of [schema, migration]) {
    const nullGuard = sql.indexOf("if p_items is null then");
    const typeGuard = sql.indexOf("if jsonb_typeof(p_items) is distinct from 'array' then");
    const lengthRead = sql.indexOf("if jsonb_array_length(p_items) = 0 then");
    assert.ok(nullGuard >= 0 && nullGuard < typeGuard && typeGuard < lengthRead);
  }
});

test("seller orders are scoped to the seller's own products and expose only fulfillment data", () => {
  assert.ok(sellerMigration.includes("create or replace function public.list_seller_orders()"));
  assert.ok(sellerMigration.includes("security definer"));
  assert.ok(sellerMigration.includes("p.owner_id = v_user"));
  assert.ok(sellerMigration.includes('create policy "protect products with order history"'));
  assert.ok(sellerMigration.includes("as restrictive for delete to authenticated"));
  assert.ok(sellerMigration.includes("grant execute on function public.list_seller_orders() to authenticated"));
  assert.ok(sellerMigration.includes('create policy "seller can read own order items"'));
  assert.ok(sellerMigration.includes('create policy "seller can update own order item fulfillment"'));
  assert.ok(sellerMigration.includes("grant update (fulfillment_status) on table public.order_items to authenticated"));
  assert.equal(sellerMigration.includes("grant update on table public.order_items to authenticated"), false);
  assert.ok(storePage.includes("listSellerOrders"));
  assert.ok(storePage.includes("updateSellerOrderItem"));
  assert.ok(storePage.includes("تعديل المنتج"));
  assert.ok(storePage.includes('priceText=$("productPrice").value.trim()'));
  assert.ok(storePage.includes('execute("updateProduct"'));
});

test("seller fulfillment updates cannot change price, quantity, or product ownership", () => {
  assert.ok(sellerMigration.includes("revoke update on table public.order_items from authenticated"));
  assert.ok(sellerMigration.includes("grant update (fulfillment_status)"));
  assert.ok(sellerMigration.includes("with check"));
  assert.ok(sellerMigration.includes("p.owner_id = auth.uid()"));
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


test("security hardening defines server-managed roles, private rate counters, and admin-only audit access", () => {
  assert.match(hardening, /add column if not exists role text not null default 'user'/i);
  assert.match(hardening, /grant update \(display_name\) on public\.profiles to authenticated/i);
  assert.doesNotMatch(hardening, /grant update on public\.profiles to authenticated/i);
  assert.match(hardening, /create table if not exists public\.api_rate_limits/i);
  assert.match(hardening, /alter table public\.api_rate_limits enable row level security/i);
  assert.match(hardening, /revoke all on public\.api_rate_limits from public, anon, authenticated/i);
  assert.match(hardening, /create or replace function public\.consume_api_rate_limit/i);
  assert.match(hardening, /on conflict \(user_id, endpoint, window_start\)/i);
  assert.match(hardening, /return v_count <= p_limit/i);
  assert.match(hardening, /create table if not exists public\.security_audit_events/i);
  assert.match(hardening, /create policy "security audit admin read"[\s\S]*?p\.role = 'admin'/i);
  assert.match(hardening, /create or replace function public\.record_security_event/i);
  assert.match(hardening, /octet_length\(coalesce\(p_details, '\{\}'::jsonb\)::text\) > 2048/i);
});
