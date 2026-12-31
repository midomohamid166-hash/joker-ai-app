"use strict";
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
(async () => {
  const base = String(process.env.JOKER_PREVIEW_URL || "").replace(/\/$/, "");
  const expected = String(process.env.GITHUB_SHA || "");
  assert.ok(base.startsWith("https://"), "Preview URL must be HTTPS");
  assert.match(expected, /^[0-9a-f]{40}$/i, "Expected real GitHub commit SHA");
  const browser = await chromium.launch({ headless: true });
  const failures = [];
  try {
    const request = await browser.newContext();
    let health;
    for (let attempt = 0; attempt < 60; attempt++) {
      try {
        const response = await request.request.get(base + "/api/health", { timeout: 5000 });
        if (response.ok()) {
          const data = await response.json();
          if (data.commitSha === expected) { health = data; break; }
        }
      } catch {}
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
    assert.ok(health, "Branch Preview did not report the exact deployed VERCEL_GIT_COMMIT_SHA");
    assert.equal(health.branch, "feature/joker-full-upgrade");
    const check = async (path, method, body, status) => {
      const response = await request.request.fetch(base + path, {
        method, data: body, headers: body ? { "content-type": "application/json" } : {}
      });
      assert.equal(response.status(), status, path + " unexpected HTTP status");
      return response;
    };
    const statusGet = await check("/api/status", "GET", null, 200);
    assert.equal((await statusGet.json()).ok, true);
    await check("/api/status", "POST", {}, 401);
    await check("/api/mimo-status", "POST", {}, 401);
    await check("/api/dev-task", "POST", { task: "unauthenticated test", files: [{ path: "index.html", content: "x" }] }, 401);
    await check("/api/self-development", "POST", { action: "propose", task: "test" }, 400);
    await check("/api/evolution", "POST", { action: "invent", task: "test" }, 400);
    await check("/api/cartoon-tts", "GET", null, 405);
    await check("/api/discovery-search", "GET", null, 405);
    const runway = await check("/api/runway", "GET", null, 503);
    const runwayBody = await runway.json();
    assert.equal(runwayBody.disabled, true);
    assert.equal(runwayBody.configured, false);
    assert.match(runwayBody.error, /مدفوع متوقف/);
    const browserPage = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const pageErrors = [];
    browserPage.on("pageerror", error => pageErrors.push(error.message));
    await browserPage.goto(base + "/home.html", { waitUntil: "domcontentloaded" });
    await browserPage.locator("#settingsBtn").click();
    const stamp = browserPage.locator('[data-testid="commit-sha"]');
    await stamp.waitFor({ state: "visible" });
    await browserPage.waitForFunction(value => document.querySelector('[data-testid="commit-sha"]')?.textContent.trim() === "Commit: " + value, expected, { timeout: 15000 });
    assert.equal((await stamp.innerText()).trim(), "Commit: " + expected);
    fs.mkdirSync("test-results", { recursive: true });
    await browserPage.screenshot({ path: "test-results/phase1-preview-commit.png", fullPage: true });
    await browserPage.goto(base + "/chat.html", { waitUntil: "domcontentloaded" });
    await browserPage.locator("#prompt").fill("اختبار تحميل واجهة المحادثة");
    assert.equal(await browserPage.locator("#prompt").inputValue(), "اختبار تحميل واجهة المحادثة");
    await browserPage.goto(base + "/store.html", { waitUntil: "domcontentloaded" });
    await browserPage.locator("#products").waitFor({ state: "attached" });
    await browserPage.goto(base + "/library.html", { waitUntil: "domcontentloaded" });
    assert.ok((await browserPage.locator("body").innerText()).length > 0);
    assert.deepEqual(pageErrors, []);
    console.log(JSON.stringify({ ok: true, branch: "feature/joker-full-upgrade", commitSha: expected, legacyRoutes: "8 checked", authDenials: "5 checked", runway: "disabled/503 verified", chat: "composer loaded", store: "page loaded", library: "page loaded", screenshot: "test-results/phase1-preview-commit.png" }));
    await request.close();
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
