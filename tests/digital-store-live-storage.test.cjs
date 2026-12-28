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

async function anonymousUser() {
  const { response, data, raw } = await call("/auth/v1/signup", { method: "POST", body: JSON.stringify({ data: {} }) });
  assert.equal(response.ok, true, "anonymous signup failed: HTTP " + response.status + " " + raw);
  assert.ok(data && data.access_token && data.user && data.user.id, "anonymous signup returned no session");
  return { id: data.user.id, token: data.access_token };
}

(async () => {
  let owner, reader, appId, objectPath;
  try {
    owner = await anonymousUser();
    reader = await anonymousUser();
    const created = await call("/rest/v1/digital_apps?select=id", {
      method: "POST", token: owner.token, headers: { Prefer: "return=representation" },
      body: JSON.stringify({ owner_id: owner.id, name: "CI Live Storage " + Date.now(), kind: "برنامج", description: "Temporary integration-test package", icon: "🧪", is_published: false })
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
    const versionId = version.data?.[0]?.id;
    assert.ok(versionId, "version id missing");

    const privateRead = await call("/rest/v1/digital_app_versions?select=id&id=eq." + encodeURIComponent(versionId), { token: reader.token });
    assert.equal(privateRead.response.ok, true, "reader metadata query failed: " + privateRead.raw);
    assert.equal(privateRead.data?.length, 0, "unpublished version leaked to another account");

    const privateSign = await call("/storage/v1/object/sign/" + BUCKET + "/" + encodedPath, {
      method: "POST", token: reader.token, body: JSON.stringify({ expiresIn: 120, download: fileName })
    });
    assert.equal(privateSign.response.ok, false, "another account signed an unpublished private file");

    const deniedDelete = await call("/storage/v1/object/" + BUCKET + "/" + encodedPath, { method: "DELETE", token: reader.token });
    assert.equal(deniedDelete.response.ok, false, "another account deleted the owner's package");

    const publish = await call("/rest/v1/digital_apps?id=eq." + encodeURIComponent(appId), {
      method: "PATCH", token: owner.token, headers: { Prefer: "return=representation" }, body: JSON.stringify({ is_published: true })
    });
    assert.equal(publish.response.ok, true, "publishing test package failed: " + publish.raw);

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

    console.log(JSON.stringify({ result: "PASS", checks: ["anonymous auth", "real binary Storage upload", "private metadata isolation", "private signed-download denial", "cross-account delete denial", "published metadata access", "120-second signed URL", "downloaded bytes match upload"], testUserIds: [owner.id, reader.id], testAppId: appId, storagePath: objectPath }));
  } finally {
    if (owner && objectPath) await call("/storage/v1/object/" + BUCKET + "/" + objectPath.split("/").map(encodeURIComponent).join("/"), { method: "DELETE", token: owner.token }).catch(() => {});
    if (owner && appId) await call("/rest/v1/digital_apps?id=eq." + encodeURIComponent(appId), { method: "DELETE", token: owner.token }).catch(() => {});
    console.log("CLEANUP: temporary app and object deletion attempted; auth test user ids are logged for SQL cleanup.");
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
