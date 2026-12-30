const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  let samplingTimer;
  try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, acceptDownloads: true });
  const errors = [];
  const userId = "123e4567-e89b-42d3-a456-426614174000";
  const appId = "123e4567-e89b-42d3-a456-426614174001";
  const productId = "123e4567-e89b-42d3-a456-426614174003";
  const versionId = "123e4567-e89b-42d3-a456-426614174002";
  const packageBytes = Buffer.from("JOKER_TEST_PACKAGE");
  let app = null, product = null;
  const versions = [], library = [], uploads = [], signedRequests = [], downloads = [], deletedUploads = [], deletedVersions = [];
  let failNextAppTouch = false;
  page.on("pageerror", error => errors.push(error.message));
  // Diagnostic evidence only; do not log credentials, headers or request bodies.
  const diagnostic = [];
  let publishClicked = false;
  const redact = value => String(value).replace(/Bearer\s+\S+/gi, "Bearer [redacted]").replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, "[redacted JWT]").replace(/(access_token|refresh_token|apikey|token|password)(["'\s:=]+)[^\s,"'&]+/gi, "$1$2[redacted]");
  const safeUrl = value => { try { const u = new URL(value); return u.origin + u.pathname; } catch (_) { return "[invalid URL]"; } };
  const record = (kind, data) => { if (publishClicked) { const entry = { kind, ...data }; diagnostic.push(entry); console.log("STORE_LIVE " + JSON.stringify(entry)); } };
  page.on("console", msg => record("console", { type: msg.type(), text: redact(msg.text()) }));
  page.on("pageerror", error => record("pageerror", { text: redact(error.message) }));
  page.on("request", req => record("request", { method: req.method(), url: safeUrl(req.url()) }));
  page.on("requestfailed", req => record("requestfailed", { method: req.method(), url: safeUrl(req.url()), error: redact(req.failure()?.errorText || "") }));
  page.on("response", res => { if (res.status() >= 400) record("failed-response", { method: res.request().method(), url: safeUrl(res.url()), status: res.status() }); });


  const json = (route, data, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(data) });
  const withVersions = () => app ? { ...app, digital_app_versions: [...versions] } : null;

  await page.route("https://rkhyfpbmqjtoplomsmgt.supabase.co/**", async route => {
    const request = route.request(), url = new URL(request.url()), method = request.method(), path = url.pathname;

    if (path === "/auth/v1/signup" && method === "POST") {
      return json(route, { access_token: "mock-access-token", refresh_token: "mock-refresh-token", token_type: "bearer", expires_in: 3600, user: { id: userId, is_anonymous: true } });
    }

    if (path === "/rest/v1/products") {
      if (method === "POST") {
        const data = request.postDataJSON();
        product = { id: productId, ...data };
        return json(route, [product]);
      }
      if (method === "PATCH") {
        product = { ...product, ...request.postDataJSON() };
        return json(route, [product]);
      }
      if (method === "DELETE") { product = null; return json(route, []); }
    }

    if (path === "/rest/v1/digital_apps") {
      if (method === "POST") {
        const data = request.postDataJSON();
        app = { id: appId, owner_id: userId, ...data, created_at: new Date().toISOString() };
        return json(route, [withVersions()]);
      }
      if (method === "PATCH") {
        const data = request.postDataJSON();
        if (failNextAppTouch && data.updated_at && data.is_published === undefined) {
          failNextAppTouch = false;
          return json(route, { message: "app metadata update failed" }, 500);
        }
        app = { ...app, ...data };
        return json(route, [withVersions()]);
      }
      if (method === "GET") {
        const wantsPublished = url.searchParams.get("is_published") === "eq.true";
        const visible = app && (!wantsPublished || app.is_published);
        return json(route, visible ? [withVersions()] : []);
      }
      if (method === "DELETE") { app = null; return json(route, []); }
    }

    if (path === "/rest/v1/digital_app_versions") {
      if (method === "POST") {
        const data = request.postDataJSON();
        const row = { id: versionId.replace(/.$/, String(versions.length + 1)), app_id: appId, owner_id: userId, ...data, created_at: new Date(Date.now() + versions.length * 1000).toISOString() };
        versions.push(row);
        return json(route, [row]);
      }
      if (method === "GET") {
        const id = url.searchParams.get("id")?.replace(/^eq\./, "");
        return json(route, versions.filter(v => !id || v.id === id).map(v => ({ ...v, digital_apps: { id: appId, owner_id: userId, product_id: productId } })));
      }
      if (method === "DELETE") {
        const id = url.searchParams.get("id")?.replace(/^eq\./, "");
        const before = versions.length;
        for (let i = versions.length - 1; i >= 0; i--) if (versions[i].id === id) { deletedVersions.push(versions[i]); versions.splice(i, 1); }
        return json(route, before === versions.length ? [] : [{ id }]);
      }
    }

    if (path === "/rest/v1/user_library") {
      if (method === "GET") return json(route, [...library]);
      if (method === "DELETE") {
        library.splice(0, library.length);
        return json(route, []);
      }
    }

    if (path === "/rest/v1/rpc/purchase_digital_product" && method === "POST") {
      library.push({ id: "123e4567-e89b-42d3-a456-426614174099", owner_id: userId, product_id: productId, digital_app_id: appId, digital_apps: withVersions() });
      return json(route, { order: { id: "123e4567-e89b-42d3-a456-426614174098" }, item: { id: "123e4567-e89b-42d3-a456-426614174097" } });
    }

    if (path.startsWith("/storage/v1/object/joker-digital-apps/")) {
      const objectPath = path.split("/").slice(5).map(decodeURIComponent).join("/");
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

    if (path.startsWith("/storage/v1/object/sign/joker-digital-apps/")) {
      if (method === "POST") {
        const body = request.postDataJSON();
        signedRequests.push({ path, body });
        if (!app || (!app.is_published && !path.includes("/" + userId + "/"))) return json(route, { message: "not authorized" }, 400);
        return json(route, { signedURL: "/object/sign/joker-digital-apps/" + path.split("/").slice(6).join("/") + "?token=mock&download=joker-app.zip" });
      }
      if (method === "GET") {
        downloads.push(path);
        return route.fulfill({ status: 200, contentType: "application/zip", headers: { "Content-Disposition": 'attachment; filename="joker-app.zip"' }, body: packageBytes });
      }
    }

    return json(route, { message: "Unexpected mocked Supabase request: " + method + " " + path }, 500);
  });

  await page.goto("http://127.0.0.1:8765/store-digital.html");
  await page.waitForFunction(() => !!window.JokerSupabase);
  const guest = await page.evaluate(() => window.JokerSupabase.execute("signInAnonymously"));
  assert.equal(guest.user?.id, userId, "mock guest user ID mismatch");
  assert.equal(guest.user?.is_anonymous, true, "mock session must be anonymous");
  await page.reload();
  await page.waitForFunction(async () => {
    if (!window.JokerSupabase) return false;
    const state = await window.JokerSupabase.execute("status");
    return state.signedIn === true && state.userId === "123e4567-e89b-42d3-a456-426614174000" && state.isAnonymous === true;
  });

  await page.locator('[data-tab="plans"]').click();
  await page.locator('[data-plan="developer"]').click();
  await page.getByRole("button", { name: "مساحة المطور", exact: true }).click();
  await page.locator("#appName").fill("حزمة اختبار حقيقية");
  await page.locator("#appDesc").fill("اختبار ربط المنتج ورفع الإصدار والتنزيل الآمن.");
  await page.locator("#appFile").setInputFiles({ name: "joker-app.zip", mimeType: "application/zip", buffer: Buffer.from("JOKER_UPLOAD_PACKAGE") });
  publishClicked = true;
  const snapshot = async () => {
    const state = await page.evaluate(() => ({ devStatus: document.querySelector("#devStatus")?.textContent ?? null, publishDisabled: document.querySelector("#publish")?.disabled ?? null })).catch(e => ({ evaluationError: String(e) }));
    console.log("STORE_STATE " + JSON.stringify(state));
  };
  await page.locator("#publish").click();
  let sampleCount = 0;
  const sampling = new Promise(resolve => {
    samplingTimer = setInterval(async () => {
      await snapshot();
      if (++sampleCount === 5) { clearInterval(samplingTimer); resolve(); }
    }, 2000);
  });
  try {
    await page.waitForFunction(() => document.querySelector("#devStatus")?.textContent.includes("تم رفع الإصدار ونشر المشروع"));
  } catch (error) {
    const state = await page.evaluate(() => ({
      devStatus: document.querySelector("#devStatus")?.textContent ?? null,
      publishDisabled: document.querySelector("#publish")?.disabled ?? null
    })).catch(e => ({ evaluationError: String(e) }));
    console.error("STORE_PUBLISH_DIAGNOSTIC " + JSON.stringify({ ...state, networkAndConsole: diagnostic }));
    await sampling;
    throw error;
  }
  await sampling;
  assert.ok(product, "developer project did not create its linked store product");
  assert.equal(product.price, 0, "demo product must be free");
  assert.equal(product.is_published, true, "publishing app did not publish its product");
  assert.equal(app.product_id, productId, "digital app is not linked to its store product");
  assert.equal(uploads.length, 1, "binary package was not uploaded");
  assert.ok(uploads[0].bytes > 0, "uploaded package was empty");
  assert.equal(versions.length, 1);
  assert.equal(versions[0].version, "1.0.0");

  await page.locator('[data-tab="plans"]').click();
  await page.locator('[data-plan="user"]').click();
  await page.getByRole('button', { name: 'المتجر', exact: true }).click();
  await page.locator("#catalogGrid").getByText("حزمة اختبار حقيقية").waitFor();
  await page.locator("#catalogGrid").getByRole("button", { name: "شراء تجريبي وإضافة للمكتبة" }).click();
  await page.waitForFunction(() => document.querySelector("#libraryList")?.innerText.includes("حزمة اختبار حقيقية") || document.querySelector("#catalogStatus")?.textContent.includes("تم الشراء"));
  await page.locator('nav.tabs [data-tab="library"]').click();
  const downloadPromise = page.waitForEvent("download");
  await page.locator("#libraryList").getByRole("button", { name: "تنزيل آخر إصدار" }).click();
  const download = await downloadPromise;
  assert.equal(download.suggestedFilename(), "joker-app.zip");
  const downloadedPath = await download.path();
  assert.equal(fs.readFileSync(downloadedPath).toString(), packageBytes.toString());
  assert.equal(signedRequests.length, 1, "short-lived signed URL was not requested");
  assert.equal(signedRequests[0].body.expiresIn, 120, "signed URL must expire after 120 seconds");
  assert.equal(downloads.length, 1, "signed file download was not requested");

  await page.getByRole("button", { name: "مساحة المطور", exact: true }).click();
  await page.locator("#appVersion").fill("1.1.0");
  await page.locator("#appFile").setInputFiles({ name: "joker-app-update.zip", mimeType: "application/zip", buffer: Buffer.from("JOKER_UPDATE_PACKAGE") });
  await page.locator("#uploadUpdate").click();
  await page.waitForFunction(() => document.querySelector("#devStatus")?.textContent.includes("تم رفع الإصدار الجديد"));
  assert.equal(uploads.length, 2, "updated package was not uploaded");
  assert.equal(versions.length, 2, "new version record was not created");
  assert.equal(versions[1].version, "1.1.0");

  failNextAppTouch = true;
  const rollbackError = await page.evaluate(async id => {
    try {
      await window.JokerSupabase.execute("digitalUploadVersion", { appId: id, version: "1.2.0", file: new File(["rollback"], "rollback-version.zip", { type: "application/zip" }) });
      return "";
    } catch (error) { return error.message; }
  }, appId);
  assert.ok(rollbackError === "تعذر إتمام العملية. حاول مرة أخرى.", "metadata finalization failure should surface cleanly");
  assert.equal(deletedVersions.length, 1, "inserted version metadata was not removed after finalization failure");
  assert.equal(deletedUploads.length, 1, "orphaned uploaded object was not removed after finalization failure");
  assert.equal(versions.length, 2, "failed finalization should not leave an orphaned database version");
  assert.equal(errors.length, 0, errors.join("; "));
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2), false, "digital store mobile layout overflowed");

  console.log("PASS digital store bridge: linked demo product, binary upload, library purchase, 120-second signed download, version update, metadata/file rollback, and mobile layout.");
  } finally {
    clearInterval(samplingTimer);
    await browser.close();
  }
})().then(() => process.exit(0), error => { console.error(error); process.exit(1); });
