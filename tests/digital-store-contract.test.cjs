const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const migration = fs.readFileSync(path.join(root, "supabase/digital-store-migration.sql"), "utf8");
const bridge = fs.readFileSync(path.join(root, "supabase/client.js"), "utf8");
const page = fs.readFileSync(path.join(root, "store-digital.html"), "utf8");

test("digital store schema validates semantic versions and caps package size", () => {
  assert.match(migration, /version text not null check \(version ~ '\^\[0-9\]\+\[\.\]\[0-9\]\+\[\.\]\[0-9\]\+\$'\)/);
  assert.match(migration, /size_bytes bigint not null check \(size_bytes > 0 and size_bytes <= 104857600\)/);
  assert.equal((migration.match(/create table if not exists public\.digital_apps/g) || []).length, 1);
  assert.doesNotMatch(migration, /\n\),\n\s+storage_path text not null unique/);
});

test("digital library is account-scoped and protected by row-level security", () => {
  assert.match(migration, /create table if not exists public\.digital_library/);
  assert.match(migration, /primary key \(owner_id, app_id\)/);
  assert.match(migration, /alter table public\.digital_library enable row level security/);
  assert.doesNotMatch(migration, /create policy "digital library owner manage"/);
  assert.match(migration, /create policy "digital library owner read" on public\.digital_library for select/);
  assert.match(migration, /create policy "digital library published insert" on public\.digital_library for insert/);
  assert.match(migration, /create policy "digital library owner delete" on public\.digital_library for delete to authenticated\s+using \(owner_id = auth\.uid\(\)\)/);
  assert.match(bridge, /case "digitalListLibrary"/);
  assert.match(bridge, /case "digitalAddToLibrary"/);
  assert.match(bridge, /case "digitalRemoveFromLibrary"/);
  assert.match(page, /هذا التطبيق لم يعد منشورًا/);
  assert.match(page, /digitalRemoveFromLibrary/);
});

test("digital packages stay in a private bucket with owner-scoped file policies", () => {
  assert.match(migration, /values \('joker-digital-apps','joker-digital-apps',false,104857600,null\)/);
  assert.match(migration, /storage\.foldername\(name\)\)\[1\] = auth\.uid\(\)::text/);
  assert.match(migration, /alter table public\.digital_apps enable row level security/);
  assert.match(migration, /alter table public\.digital_app_versions enable row level security/);
});

test("uploads are owner checked, use the signed-in session, and roll back orphaned files", () => {
  assert.match(bridge, /digital_apps\?id=eq\." \+ encodeURIComponent\(p\.appId\) \+ "&owner_id=eq\." \+ encodeURIComponent\(userId\)/);
  assert.match(bridge, /storage\/v1\/object\/joker-digital-apps/);
  assert.match(bridge, /Authorization:"Bearer "\+current\.access_token/);
  assert.match(bridge, /method:"DELETE"/);
  assert.match(bridge, /let insertedVersionId = null/);
  assert.ok(bridge.includes('"/rest/v1/digital_app_versions?id=eq."+encodeURIComponent(insertedVersionId)'));
  assert.ok(bridge.includes("if(insertedVersionId)"));
  assert.ok(bridge.includes('{method:"DELETE"}).catch(()=>{});'));
  assert.match(bridge, /104857600/);
  assert.doesNotMatch(bridge, /service_role/i);
});

test("downloads use short-lived signed storage URLs and create a real browser file download", () => {
  assert.ok(bridge.includes("storage/v1/object/sign/joker-digital-apps/"));
  assert.ok(bridge.includes("expiresIn:120"));
  assert.ok(bridge.includes("a.download=String(item.file_name"));
  assert.doesNotMatch(bridge, /response\.blob\(\)/);
});

test("digital store loads the shared authenticated bridge without an extra SDK dependency", () => {
  const client = page.indexOf("./supabase/client.js");
  assert.ok(client >= 0);
  assert.doesNotMatch(page, /supabase-js@2/);
  assert.match(page, /digitalUploadVersion/);
  assert.match(page, /digitalDownloadVersion/);
  assert.match(page, /uploadUpdate/);
});
