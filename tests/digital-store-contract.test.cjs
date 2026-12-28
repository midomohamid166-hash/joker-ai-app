const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const migration = fs.readFileSync(path.join(root, "supabase/digital-store-migration.sql"), "utf8");
const libraryMigration = fs.readFileSync(path.join(root, "supabase/digital-purchases-library-migration.sql"), "utf8");
const storagePolicyFix = fs.readFileSync(path.join(root, "supabase/fix-digital-storage-read-policies.sql"), "utf8");
const disableLegacyCheckout = fs.readFileSync(path.join(root, "supabase/disable-legacy-physical-checkout.sql"), "utf8");
const bridge = fs.readFileSync(path.join(root, "supabase/client.js"), "utf8");
const page = fs.readFileSync(path.join(root, "store-digital.html"), "utf8");
const liveStorageTest = fs.readFileSync(path.join(root, "tests/digital-store-live-storage.test.cjs"), "utf8");

test("digital store schema validates semantic versions and caps package size", () => {
  assert.match(migration, /version text not null check\s*\(version ~ '\^\[0-9\]\+\[\.\]\[0-9\]\+\[\.\]\[0-9\]\+\$'\)/);
  assert.match(migration, /size_bytes bigint not null check\s*\(size_bytes\s*>\s*0 and size_bytes\s*<=\s*104857600\)/);
});

test("digital packages use a private bucket and owner-scoped upload/delete policies", () => {
  assert.match(migration, /values\s*\('joker-digital-apps','joker-digital-apps',false,104857600,null\)/);
  assert.match(migration, /storage\.foldername\(name\)\)\[1\]\s*=\s*\(select auth\.uid\(\)\)::text/);
  assert.match(migration, /alter table public\.digital_apps enable row level security/);
  assert.match(migration, /alter table public\.digital_app_versions enable row level security/);
});

test("digital purchase migration creates account library ownership through purchase trigger", () => {
  assert.match(libraryMigration, /create table if not exists public\.user_library/);
  assert.match(libraryMigration, /unique \(owner_id, product_id\)/);
  assert.match(libraryMigration, /create trigger order_item_add_to_library/);
  assert.match(libraryMigration, /private\.add_purchased_item_to_library/);
  assert.match(libraryMigration, /purchase_digital_product/);
  assert.doesNotMatch(libraryMigration, /v_product\.stock|stock\s*=\s*stock\s*-\s*1|نفد المخزون/);
  assert.match(libraryMigration, /update public\.products p set stock = 0/);
  assert.match(libraryMigration, /for select to authenticated using \(owner_id = \(select auth\.uid\(\)\)\)/);
});

test("private package reads require owner or library ownership and deny anonymous file access", () => {
  assert.match(storagePolicyFix, /create policy "digital files owner or library read"/);
  assert.match(storagePolicyFix, /archived_at is null/);
  assert.match(storagePolicyFix, /join public\.user_library ul/);
  assert.match(storagePolicyFix, /ul\.owner_id = auth\.uid\(\)/);
  assert.match(storagePolicyFix, /ul\.product_id = a\.product_id/);
  assert.doesNotMatch(storagePolicyFix, /for select to anon/i);
  assert.match(storagePolicyFix, /drop policy if exists "digital files published read"/);
});

test("legacy cart and physical checkout bridge actions are removed", () => {
  assert.doesNotMatch(bridge, /cart_items|loadCart|saveCart|createOrder/);
});

test("legacy physical checkout SQL cannot be called by application roles", () => {
  assert.match(disableLegacyCheckout, /revoke all on function public\.create_store_order\(jsonb, jsonb\) from public, anon, authenticated/);
  assert.match(disableLegacyCheckout, /revoke all on function private\.create_store_order_impl\(jsonb, jsonb\) from public, anon, authenticated/);
});

test("digital product CRUD never accepts or changes inventory values", () => {
  assert.doesNotMatch(bridge, /Number\(product\.stock\)/);
  assert.match(bridge, /stock:\s*0/);
  assert.doesNotMatch(page, /stock|مخزون|كمية/i);
});

test("new developer projects create a linked zero-price demo product", () => {
  assert.match(bridge, /price:\s*0/);
  assert.match(bridge, /product_id:\s*productRows\[0\]\.id/);
  assert.match(bridge, /تعذر إنشاء منتج المتجر المرتبط بالمشروع/);
});

test("publishing a developer app synchronizes its linked store product", () => {
  assert.match(bridge, /case "digitalSetPublished"/);
  assert.match(bridge, /products\?id=eq\./);
  assert.match(bridge, /is_published:\s*nextPublished/);
  assert.match(bridge, /المشروع غير مرتبط بمنتج متجر صالح/);
});

test("uploads are owner checked and roll back both version metadata and storage objects", () => {
  assert.match(bridge, /digital_apps\?id=eq\." \+ encodeURIComponent\(p\.appId\) \+ "&owner_id=eq\." \+ encodeURIComponent\(userId\)/);
  assert.match(bridge, /storage\/v1\/object\/joker-digital-apps/);
  assert.match(bridge, /Authorization:\s*"Bearer " \+ current\.access_token/);
  assert.match(bridge, /insertedVersionId/);
  assert.match(bridge, /digital_app_versions\?id=eq\." \+ encodeURIComponent\(insertedVersionId\)/);
  assert.match(bridge, /method:\s*"DELETE"/);
  assert.match(bridge, /104857600/);
  assert.doesNotMatch(bridge, /service_role/i);
});

test("downloads use a short-lived signed URL and a real browser file download", () => {
  assert.match(bridge, /storage\/v1\/object\/sign\/joker-digital-apps/);
  assert.match(bridge, /expiresIn\s*:\s*120/);
  assert.match(bridge, /signedURL/);
  assert.match(bridge, /a\.href\s*=\s*downloadURL/);
  assert.match(bridge, /a\.download\s*=\s*String\(item\.file_name/);
});

test("digital store loads the shared authenticated bridge without an extra SDK dependency", () => {
  assert.ok(page.indexOf("./supabase/client.js") >= 0);
  assert.doesNotMatch(page, /supabase-js@2/);
  assert.match(page, /digitalUploadVersion/);
  assert.match(page, /digitalDownloadVersion/);
  assert.match(page, /uploadUpdate/);
  assert.match(page, /digitalListUserLibrary/);
});


test("live storage rehearsal requires two real confirmed email accounts, never anonymous sign-in", () => {
  assert.match(liveStorageTest, /JOKER_TEST_OWNER_EMAIL/);
  assert.match(liveStorageTest, /JOKER_TEST_OWNER_PASSWORD/);
  assert.match(liveStorageTest, /JOKER_TEST_READER_EMAIL/);
  assert.match(liveStorageTest, /JOKER_TEST_READER_PASSWORD/);
  assert.match(liveStorageTest, /auth\/v1\/token\?grant_type=password/);
  assert.match(liveStorageTest, /email_confirmed_at/);
  assert.doesNotMatch(liveStorageTest, /auth\/v1\/signup/);
  assert.doesNotMatch(liveStorageTest, /anonymousUser/);
});
test("live storage rehearsal cleans every temporary purchase and package record", () => {
  assert.match(liveStorageTest, /user_library\?owner_id=eq\./);
  assert.match(liveStorageTest, /order_items\?order_id=eq\./);
  assert.match(liveStorageTest, /orders\?id=eq\./);
  assert.match(liveStorageTest, /digital_app_versions\?id=eq\./);
  assert.match(liveStorageTest, /storage\/v1\/object\//);
  assert.match(liveStorageTest, /digital_apps\?id=eq\./);
  assert.match(liveStorageTest, /products\?id=eq\./);
});
