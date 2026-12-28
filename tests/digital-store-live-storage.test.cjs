const assert = require("node:assert/strict");
const fs = require("node:fs");

const clientSource = fs.readFileSync("supabase/client.js", "utf8");
const config = clientSource.match(/const defaults = \{ url: "([^"]+)", anonKey: "([^"]+)" \}/);
assert.ok(config, "development Supabase config not found");
const BASE = config[1];
const KEY = config[2];
const BUCKET = "joker-digital-apps";
const bytes = Buffer.from("JOKER_LIVE_STORAGE_PACKAGE_V1");

async function call(path, { method = "GET", token = KEY, body, contentType = "application/json", headers = {} } = {}) {
  const response = await fetch(BASE + path, {
    method,
    headers: { apikey: KEY, Authorization: "Bearer " + token, ...(contentType ? { "Content-Type": contentType } : {}), ...headers },
    ...(body === undefined ? {} : { body })
  });
  const raw = await response.text();
  let data = raw;
  try { data = raw ? JSON.parse(raw) : null; } catch (_) {}
  return { response, data, raw };
}

async function emailUser(email, password, label) {
  assert.ok(email && password, label + " test email/password secrets are required");
  const { response, data, raw } = await call("/auth/v1/token?grant_type=password", {
    method: "POST",
    body: JSON.stringify({ email, password })
  });
  assert.equal(response.ok, true, label + " email/password sign-in failed: HTTP " + response.status + " " + raw);
  assert.ok(data && data.access_token && data.user && data.user.id, label + " sign-in returned no session");
  assert.ok(data.user.email_confirmed_at || data.user.confirmed_at, label + " test email must be confirmed");
  return { id: data.user.id, token: data.access_token };
}

(async () => {
  let owner, reader, productId, appId, versionId, objectPath, orderId;
  try {
    owner = await emailUser(process.env.JOKER_TEST_OWNER_EMAIL, process.env.JOKER_TEST_OWNER_PASSWORD, "Owner");
    reader = await emailUser(process.env.JOKER_TEST_READER_EMAIL, process.env.JOKER_TEST_READER_PASSWORD, "Reader");
    assert.notEqual(owner.id, reader.id, "owner and reader must be two distinct confirmed email accounts");
    const product = await call("/rest/v1/products?select=id,stock", {
      method: "POST", token: owner.token, headers: { Prefer: "return=representation" },
      body: JSON.stringify({ owner_id: owner.id, name: "CI Storage Product " + Date.now(), description: "Temporary integration test", price: 0, is_published: true })
    });
    assert.equal(product.response.ok, true, "test product insert failed: " + product.raw);
    productId = product.data?.[0]?.id;
    assert.ok(productId, "test product id missing");
    assert.equal(product.data[0].stock, 0, "digital products must not require inventory");

    const created = await call("/rest/v1/digital_apps?select=id", {
      method: "POST", token: owner.token, headers: { Prefer: "return=representation" },
      body: JSON.stringify({ owner_id: owner.id, product_id: productId, name: "CI Live Storage " + Date.now(), kind: "برنامج", description: "Temporary integration-test package", icon: "🧪", is_published: false })
    });
    assert.equal(created.response.ok, true, "digital app insert failed: " + created.raw);
    assert.ok(Array.isArray(created.data) && created.data[0]?.id, "digital app id missing");
    appId = created.data[0].id;

    const fileName = "joker-live-test.zip";
    objectPath = [owner.id, appId, "1.0.0", Date.now() + "-" + fileName].join("/");
    const encodedPath = objectPath.split("/").map(encodeURIComponent).join("/");
    const upload = await call("/storage/v1/object/" + BUCKET + "/" + encodedPath, {
      method: "POST", token: owner.token, contentType: "application/zip", headers: { "x-upsert": "false" }, body: bytes
    });
    assert.equal(upload.response.ok, true, "real Storage upload failed: HTTP " + upload.response.status + " " + upload.raw);

    const version = await call("/rest/v1/digital_app_versions?select=id", {
      method: "POST", token: owner.token, headers: { Prefer: "return=representation" },
      body: JSON.stringify({ app_id: appId, owner_id: owner.id, version: "1.0.0", storage_path: objectPath, file_name: fileName, content_type: "application/zip", size_bytes: bytes.length, notes: "CI live upload/download test" })
    });
    assert.equal(version.response.ok, true, "version metadata insert failed: " + version.raw);
    versionId = version.data?.[0]?.id;
    assert.ok(versionId, "version id missing");

    const privateRead = await call("/rest/v1/digital_app_versions?select=id&id=eq." + encodeURIComponent(versionId), { token: reader.token });
    assert.equal(privateRead.response.ok, true, "reader metadata query failed: " + privateRead.raw);
    assert.equal(privateRead.data?.length, 0, "unpublished version leaked to another account");

    const privateSign = await call("/storage/v1/object/sign/" + BUCKET + "/" + encodedPath, {
      method: "POST", token: reader.token, body: JSON.stringify({ expiresIn: 120, download: fileName })
    });
    assert.equal(privateSign.response.ok, false, "another account signed an unpublished private file");

    const directPrivateRead = await call("/storage/v1/object/" + BUCKET + "/" + encodedPath, { token: reader.token });
    assert.equal(directPrivateRead.response.ok, false, "another account directly read a private package without library ownership");

    const deniedDelete = await call("/storage/v1/object/" + BUCKET + "/" + encodedPath, { method: "DELETE", token: reader.token });
    assert.equal(deniedDelete.response.ok, false, "another account deleted the owner's package");

    const publish = await call("/rest/v1/digital_apps?id=eq." + encodeURIComponent(appId), {
      method: "PATCH", token: owner.token, headers: { Prefer: "return=representation" }, body: JSON.stringify({ is_published: true })
    });
    assert.equal(publish.response.ok, true, "publishing test package failed: " + publish.raw);

    const noLibrarySign = await call("/storage/v1/object/sign/" + BUCKET + "/" + encodedPath, {
      method: "POST", token: reader.token, body: JSON.stringify({ expiresIn: 120, download: fileName })
    });
    assert.equal(noLibrarySign.response.ok, false, "published file was downloadable before library ownership");

    const publishedDirectRead = await call("/storage/v1/object/" + BUCKET + "/" + encodedPath, { token: reader.token });
    assert.equal(publishedDirectRead.response.ok, false, "publishing an app exposed its package before purchase");

    const anonymousSign = await call("/storage/v1/object/sign/" + BUCKET + "/" + encodedPath, {
      method: "POST", token: KEY, body: JSON.stringify({ expiresIn: 120, download: fileName })
    });
    assert.equal(anonymousSign.response.ok, false, "unauthenticated visitor signed a private package");

    const purchase = await call("/rest/v1/rpc/purchase_digital_product", {
      method: "POST", token: reader.token, body: JSON.stringify({ p_product_id: productId })
    });
    assert.equal(purchase.response.ok, true, "zero-price demo purchase failed: " + purchase.raw);
    orderId = purchase.data?.order?.id;
    assert.ok(orderId, "purchase order id missing");
    const inventory = await call("/rest/v1/products?select=stock&id=eq." + encodeURIComponent(productId), { token: owner.token });
    assert.equal(inventory.data?.[0]?.stock, 0, "digital purchase changed inventory");

    const library = await call("/rest/v1/user_library?select=id&owner_id=eq." + encodeURIComponent(reader.id) + "&product_id=eq." + encodeURIComponent(productId), { token: reader.token });
    assert.equal(library.response.ok, true, "buyer library query failed: " + library.raw);
    assert.equal(library.data?.length, 1, "successful purchase did not create a library entry");

    const ownedDirectRead = await call("/storage/v1/object/" + BUCKET + "/" + encodedPath, { token: reader.token });
    assert.equal(ownedDirectRead.response.ok, true, "library owner could not read the private package");
    assert.deepEqual(Buffer.from(ownedDirectRead.raw), bytes, "directly downloaded bytes differ from uploaded package");

    const publicRead = await call("/rest/v1/digital_app_versions?select=id&id=eq." + encodeURIComponent(versionId), { token: reader.token });
    assert.equal(publicRead.response.ok, true, "published metadata read failed: " + publicRead.raw);
    assert.equal(publicRead.data?.length, 1, "published version is not visible to a second account");

    const signed = await call("/storage/v1/object/sign/" + BUCKET + "/" + encodedPath, {
      method: "POST", token: reader.token, body: JSON.stringify({ expiresIn: 120, download: fileName })
    });
    assert.equal(signed.response.ok, true, "second account could not sign published package: " + signed.raw);
    assert.ok(signed.data?.signedURL, "signed URL missing");
    const signedUrl = signed.data.signedURL.startsWith("http") ? signed.data.signedURL : BASE + "/storage/v1" + (signed.data.signedURL.startsWith("/") ? signed.data.signedURL : "/" + signed.data.signedURL);
    const download = await fetch(signedUrl);
    assert.equal(download.ok, true, "signed download failed: HTTP " + download.status);
    assert.deepEqual(Buffer.from(await download.arrayBuffer()), bytes, "downloaded bytes differ from uploaded package");

    console.log(JSON.stringify({ result: "PASS", checks: ["two confirmed email/password accounts", "real binary Storage upload", "private metadata isolation", "private signed-download denial", "direct file read denial before purchase", "cross-account delete denial", "zero-inventory purchase", "published metadata access", "120-second signed URL", "downloaded bytes match upload"], testUserIds: [owner.id, reader.id], testProductId: productId, testAppId: appId, testOrderId: orderId, storagePath: objectPath }));
  } finally {
    console.log("TEST_CONTEXT " + JSON.stringify({ testUserIds: [owner?.id, reader?.id], testProductId: productId, testAppId: appId, testOrderId: orderId, storagePath: objectPath }));
    if (reader && productId) await call("/rest/v1/user_library?owner_id=eq." + encodeURIComponent(reader.id) + "&product_id=eq." + encodeURIComponent(productId), { method: "DELETE", token: reader.token, headers: { Prefer: "return=minimal" } }).catch(() => {});
    if (reader && orderId) {
      await call("/rest/v1/order_items?order_id=eq." + encodeURIComponent(orderId), { method: "DELETE", token: reader.token, headers: { Prefer: "return=minimal" } }).catch(() => {});
      await call("/rest/v1/orders?id=eq." + encodeURIComponent(orderId), { method: "DELETE", token: reader.token, headers: { Prefer: "return=minimal" } }).catch(() => {});
    }
    if (owner && objectPath) await call("/storage/v1/object/" + BUCKET + "/" + objectPath.split("/").map(encodeURIComponent).join("/"), { method: "DELETE", token: owner.token }).catch(() => {});
    if (owner && versionId) await call("/rest/v1/digital_app_versions?id=eq." + encodeURIComponent(versionId), { method: "DELETE", token: owner.token, headers: { Prefer: "return=minimal" } }).catch(() => {});
    if (owner && appId) await call("/rest/v1/digital_apps?id=eq." + encodeURIComponent(appId), { method: "DELETE", token: owner.token, headers: { Prefer: "return=minimal" } }).catch(() => {});
    if (owner && productId) await call("/rest/v1/products?id=eq." + encodeURIComponent(productId), { method: "PATCH", token: owner.token, body: JSON.stringify({ is_published: false }) }).catch(() => {});
    if (owner && productId) await call("/rest/v1/products?id=eq." + encodeURIComponent(productId), { method: "DELETE", token: owner.token, headers: { Prefer: "return=minimal" } }).catch(() => {});
    console.log("CLEANUP: temporary library, order items, order, Storage object, version metadata, app, and product deletion attempted; SQL cleanup context printed above.");
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

// [live-storage-test] one-time verification against the development bucket.
