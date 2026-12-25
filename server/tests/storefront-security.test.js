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
  assert.match(sellerMigration, /create or replace function public\\.list_seller_orders\\(\\)/i);
  assert.match(sellerMigration, /security definer[\\s\\S]*?auth\\.uid\\(\\)/i);
  assert.match(sellerMigration, /p\\.owner_id = v_user/i);
  assert.match(sellerMigration, /grant execute on function public\\.list_seller_orders\\(\\) to authenticated/i);
  assert.match(sellerMigration, /create policy "seller can read own order items"[\\s\\S]*?for select to authenticated/i);
  assert.match(sellerMigration, /create policy "seller can update own order item fulfillment"[\\s\\S]*?for update to authenticated/i);
  assert.match(sellerMigration, /grant update \\(fulfillment_status\\) on table public\\.order_items to authenticated/i);
  assert.doesNotMatch(sellerMigration, /grant update on table public\\.order_items to authenticated/i);
  assert.match(storePage, /listSellerOrders/);
  assert.match(storePage, /updateSellerOrderItem/);
});

test("seller fulfillment updates cannot change price, quantity, or product ownership", () => {
  assert.match(sellerMigration, /revoke update on table public\\.order_items from authenticated/i);
  assert.match(sellerMigration, /grant update \\(fulfillment_status\\)/i);
  assert.match(sellerMigration, /with check \\([\\s\\S]*?p\\.owner_id = auth\\.uid\\(\\)/i);
});
