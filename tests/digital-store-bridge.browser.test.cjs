const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    acceptDownloads: true
  });
  const errors = [];
  const userId = "123e4567-e89b-42d3-a456-426614174000";
  const appId = "123e4567-e89b-42d3-a456-426614174001";
  const versionId = "123e4567-e89b-42d3-a456-426614174002";
  const packageBytes = Buffer.from("JOKER_TEST_PACKAGE");
  let app = null;
  const versions = [];
  const library = [];
  const uploads = [];
  const downloads = [];
  const signedRequests = [];
  const deletedUploads = [];
  const deletedVersions = [];
  let failNextAppTouch = false;
  page.on("pageerror", error => errors.push(error.message));

  const json = (route, data, status = 200) => route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(data)
  });

  await page.route("https://ctwwrjpgijqtlcukhkde.supabase.co/**", async route => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    const path = url.pathname;

    if (path === "/auth/v1/signup" && method === "POST") {
      return json(route, {
        access_token: "mock-access-token",
        refresh_token: "mock-refresh-token",
        token_type: "bearer",
        expires_in: 3600,
        user: { id: userId, is_anonymous: true }
      });
    }

    if (path === "/rest/v1/digital_library") {
      if (method === "GET") return json(route, library.map(app_id => ({ app_id, added_at: new Date().toISOString() })));
      if (method === "POST") {
        const data = request.postDataJSON();
        if (!library.includes(data.app_id)) library.push(data.app_id);
        return json(route, [{ owner_id: data.owner_id, app_id: data.app_id }]);
      }
      if (method === "DELETE") {
        const app = url.searchParams.get("app_id")?.replace(/^eq\\./, "");
        const before = library.length;
        for (let i = library.length - 1; i >= 0; i--) if (library[i] === app) library.splice(i, 1);
        return json(route, before !== library.length ? [{ app_id: app }] : []);
      }
    }

    if (path === "/rest/v1/digital_apps") {
      if (method === "POST") {
        const data = request.postDataJSON();
        app = {
          id: appId,
          owner_id: userId,
          name: data.name,
          kind: data.kind,
          description: data.description,
          icon: data.icon,
          is_published: false,
          created_at: new Date().toISOString(),
          digital_app_versions: []
        };
        return json(route, [app]);
      }
      if (method === "PATCH") {
        const data = request.postDataJSON();
        if (data.updated_at && failNextAppTouch) { failNextAppTouch = false; return json(route, { message: "app metadata update failed" }, 500); }
        if (data.is_published !== undefined) app.is_published = data.is_published;
        return json(route, [app]);
      }
      if (method === "GET") {
        const visible = app && (!url.searchParams.has("is_published") || app.is_published);
        const rows = visible ? [{ ...app, digital_app_versions: [...versions] }] : [];
        return json(route, rows);
      }
    }

    if (path === "/rest/v1/digital_app_versions" && method === "POST") {
      const data = request.postDataJSON();
      const row = {
        id: versionId.replace(/.$/, String(versions.length + 1)),
        app_id: appId,
        owner_id: userId,
        version: data.version,
        storage_path: data.storage_path,
        file_name: data.file_name,
        content_type: data.content_type,
        size_bytes: data.size_bytes,
        notes: data.notes,
        created_at: new Date(Date.now() + versions.length * 1000).toISOString()
      };
      versions.push(row);
      return json(route, [row]);
    }

    if (path === "/rest/v1/digital_app_versions" && method === "DELETE") {
      const id = url.searchParams.get("id")?.replace(/^eq\./, "");
      const index = versions.findIndex(v => v.id === id);
      if (index >= 0) { deletedVersions.push(id); versions.splice(index, 1); }
      return json(route, []);
    }

    if (path === "/rest/v1/digital_app_versions" && method === "GET") {
      const id = url.searchParams.get("id")?.replace(/^eq\./, "");
      return json(route, versions.filter(v => !id || v.id === id));
    }

    if (path.startsWith("/storage/v1/object/joker-digital-apps/")) {
      const objectPath = decodeURIComponent(path.split("/").slice(5).join("/"));
      if (method === "POST") {
        const body = request.postDataBuffer() || Buffer.alloc(0);
        uploads.push({ objectPath, bytes: body.length });
        return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
      }
      if (method === "DELETE") {
        deletedUploads.push(objectPath);
        return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
      }
    }

    if (path.startsWith("/storage/v1/object/sign/joker-digital-apps/") && method === "POST") {
      signedRequests.push({ path, body: request.postDataJSON() });
      const objectPath = path.split("/").slice(6).join("/");
      return json(route, {
        signedURL: "/object/sign/joker-digital-apps/" + objectPath + "?token=mock&download=joker-app.zip"
      });
    }

    if (path.startsWith("/storage/v1/object/sign/joker-digital-apps/") && method === "GET") {
      downloads.push(path);
      return route.fulfill({
        status: 200,
        contentType: "application/zip",
        headers: { "content-disposition": 'attachment; filename="joker-app.zip"' },
        body: packageBytes
      });
    }

    return json(route, { message: "Unexpected mocked Supabase request: " + method + " " + path }, 500);
  });

  await page.goto("http://127.0.0.1:8765/store-digital.html");
  await page.waitForFunction(() => document.querySelector("#catalogStatus")?.textContent.includes("تعذر") ||
    document.querySelector("#catalogGrid")?.innerText.includes("مفيش تطبيقات منشورة"));
  await page.locator('[data-tab="plans"]').click();
  await page.locator('[data-plan="developer"]').click();
  await page.locator('[data-tab="developer"]').click();
  await page.locator("#appName").fill("حزمة اختبار حقيقية");
  await page.locator("#appDesc").fill("اختبار الرفع والتنزيل عبر جسر التخزين.");
  await page.locator("#appFile").setInputFiles({
    name: "joker-app.zip",
    mimeType: "application/zip",
    buffer: Buffer.from("JOKER_UPLOAD_PACKAGE")
  });
  await page.locator("#publish").click();
  await page.waitForFunction(() => document.querySelector("#devStatus")?.textContent.includes("تم رفع الإصدار ونشر المشروع"));
  assert.equal(uploads.length, 1, "binary package was not uploaded to storage");
  assert.ok(uploads[0].bytes > 0, "uploaded package was empty");
  assert.match(uploads[0].objectPath, new RegExp("^" + userId + "/" + appId + "/1.0.0/"));
  assert.equal(versions.length, 1);
  assert.equal(versions[0].version, "1.0.0");

  await page.locator('[data-tab="plans"]').click();
  await page.locator('[data-plan="user"]').click();
  await page.locator('[data-tab="catalog"]').click();
  await page.locator("#catalogGrid").getByText("حزمة اختبار حقيقية").waitFor();
  const downloadPromise = page.waitForEvent("download");
  await page.locator("#catalogGrid").getByRole("button", { name: "تنزيل 1.0.0" }).click();
  const download = await downloadPromise;
  assert.equal(download.suggestedFilename(), "joker-app.zip");
  const downloadedPath = await download.path();
  assert.equal(fs.readFileSync(downloadedPath).toString(), "JOKER_TEST_PACKAGE");
  assert.equal(signedRequests.length, 1, "signed storage URL was not requested");
  assert.equal(signedRequests[0].body.expiresIn, 120, "signed URL must expire after 120 seconds");
  assert.equal(downloads.length, 1, "signed storage download was not requested");

  await page.locator('[data-tab="developer"]').click();
  await page.locator("#appVersion").fill("1.1.0");
  await page.locator("#appFile").setInputFiles({
    name: "joker-app-update.zip",
    mimeType: "application/zip",
    buffer: Buffer.from("JOKER_UPDATE_PACKAGE")
  });
  await page.locator("#uploadUpdate").click();
  await page.waitForFunction(() => document.querySelector("#devStatus")?.textContent.includes("تم رفع الإصدار الجديد"));
  assert.equal(uploads.length, 2, "updated package was not uploaded");
  assert.equal(versions.length, 2, "new version record was not created");
  assert.equal(versions[1].version, "1.1.0");
  const libraryRoundTrip = await page.evaluate(async id => {
    const added = await window.JokerSupabase.execute("digitalAddToLibrary", { appId: id });
    const listed = await window.JokerSupabase.execute("digitalListLibrary");
    const removed = await window.JokerSupabase.execute("digitalRemoveFromLibrary", { appId: id });
    const after = await window.JokerSupabase.execute("digitalListLibrary");
    return { added, listed, removed, after };
  }, appId);
  assert.equal(libraryRoundTrip.added.added, true, "account library add failed");
  assert.equal(libraryRoundTrip.listed[0].app_id, appId, "account library list failed");
  assert.equal(libraryRoundTrip.removed.removed, true, "account library removal failed");
  assert.equal(libraryRoundTrip.after.length, 0, "removed item remained in account library");

  failNextAppTouch = true;
  const rollbackError = await page.evaluate(async id => {
    try {
      await window.JokerSupabase.execute("digitalUploadVersion", {
        appId: id,
        version: "1.1.0",
        file: new File(["duplicate"], "duplicate-version.zip", { type: "application/zip" })
      });
      return "";
    } catch (error) { return error.message; }
  }, appId);
  assert.ok(rollbackError.includes("app metadata update failed"), "metadata finalization failure should surface cleanly");
  assert.equal(deletedVersions.length, 1, "inserted version metadata was not removed after finalization failure");
  assert.equal(deletedUploads.length, 1, "orphaned uploaded object was not removed after finalization failure");
  assert.equal(versions.length, 2, "failed finalization should not leave an orphaned database version");
  assert.equal(errors.length, 0, errors.join("; "));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2);
  assert.equal(overflow, false, "digital store mobile layout overflowed");

  console.log("PASS digital store live bridge: anonymous session, binary upload, published package, short-lived signed file download, version update, and mobile layout.");
  await browser.close();
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
