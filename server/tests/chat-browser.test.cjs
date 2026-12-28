const test = require("node:test");
const assert = require("node:assert/strict");
let chromium = null;
try { ({ chromium } = require("playwright")); } catch {}
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "../..");
const assetPath = name => path.join(root, name);
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8" };

test("real browser loads chat brain, falls back on Groq 429, and calculates both examples", { skip: !chromium && "Playwright is not installed" }, async t => {
  const server = http.createServer((req, res) => {
    if (req.url.startsWith("/api/chat")) {
      res.writeHead(429, { "content-type": "application/json", "retry-after": "0" });
      return res.end(JSON.stringify({ error: "AI provider rate limit reached.", retryAfter: 0 }));
    }
    if (req.url.startsWith("/api/health")) {
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify({ ok: true }));
    }
    const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    const relative = pathname.startsWith("/") ? pathname.slice(1) : pathname;
    const file = path.resolve(root, relative);
    if (!file.startsWith(root + path.sep) && file !== path.join(root, "chat.html")) {
      res.writeHead(403); return res.end("Forbidden");
    }
    fs.readFile(file, (error, data) => {
      if (error) { res.writeHead(404); return res.end("Not found"); }
      res.writeHead(200, { "content-type": mime[path.extname(file)] || "application/octet-stream", "cache-control": "no-store" });
      res.end(data);
    });
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));

  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage({ serviceWorkers: "block", viewport: { width: 360, height: 800 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const pageErrors = [];
  let chatRequests = 0;
  const assetResponses = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  page.on("request", request => { if (request.url().includes("/api/chat")) chatRequests++; });
  page.on("response", response => { if (/\/(chat\.html|joker-local-brain\.js|joker-brain-router\.js)$/.test(new URL(response.url()).pathname)) assetResponses.push({url:response.url(),status:response.status()}); });

  await page.goto("http://127.0.0.1:" + server.address().port + "/chat.html?chat=1", { waitUntil: "load" });
  const mobileLayout = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth
  }));
  assert.ok(mobileLayout.document <= mobileLayout.viewport + 1,
    "chat page must not overflow horizontally on a 360px mobile viewport: " + JSON.stringify(mobileLayout));
  assert.ok(mobileLayout.body <= mobileLayout.viewport + 1,
    "chat body must not overflow horizontally on mobile: " + JSON.stringify(mobileLayout));
  await page.waitForFunction(() =>
    window.JOKER_LOCAL_BRAIN_BUILD === "local-brain-regex-fix-20261226" &&
    typeof window.JokerLocalBrain?.generate === "function" &&
    typeof window.localGenerate === "function" &&
    typeof window.JokerBrainRouter?.create === "function",
    undefined,
    { timeout: 10000 }
  ).catch(async error => {
    const diagnostic = await page.evaluate(() => ({
      build: window.JOKER_LOCAL_BRAIN_BUILD || null,
      brain: typeof window.JokerLocalBrain?.generate,
      localGenerate: typeof window.localGenerate,
      router: typeof window.JokerBrainRouter?.create,
      scripts: [...document.scripts].map(script => script.src || "inline"),
      location: location.href,
      pageErrors: window.__jokerTestErrors || []
    }));
    throw new Error("Browser bootstrap diagnostic: " + JSON.stringify(diagnostic) + "; assets=" + JSON.stringify(assetResponses) + "; root=" + root + "; " + error.message);
  });
  const loaded = await page.evaluate(() => ({
    brain: typeof window.JokerLocalBrain?.generate,
    localGenerate: typeof window.localGenerate,
    router: typeof window.JokerBrainRouter?.create
  }));
  assert.deepEqual(loaded, { brain: "function", localGenerate: "function", router: "function" });

  await page.locator("#prompt").fill("احسب ٧٥ ÷ ٣");
  await page.locator("#sendBtn").click();
  await page.getByText("الناتج: 25", { exact: true }).waitFor({ timeout: 10000 }).catch(async error => {
    const diagnostic = await page.evaluate(() => ({
      status: document.querySelector("#statusText")?.textContent || "",
      feed: document.querySelector("#feed")?.innerText?.slice(-1200) || "",
      typing: !!document.querySelector("#typing"),
      brain: typeof window.JokerLocalBrain?.generate,
      localGenerate: typeof window.localGenerate,
      router: typeof window.JokerBrainRouter?.create,
      routerStatus: typeof brainRouter !== "undefined" ? brainRouter.status() : null
    }));
    throw new Error("Local arithmetic browser diagnostic: " + JSON.stringify(diagnostic) + "; " + error.message);
  });
  await page.locator("#prompt").fill("12 × (3 + 2)");
  await page.locator("#sendBtn").click();
  await page.getByText("الناتج: 60", { exact: true }).waitFor({ timeout: 10000 });

  const feed = await page.locator("#feed").innerText();
  assert.match(feed, /الناتج: 25/);
  assert.match(feed, /الناتج: 60/);
  assert.match(await page.locator("body").innerText(), /العقل: Joker Local/);
  assert.ok(chatRequests >= 1, "the browser must exercise the simulated Groq 429 endpoint");
  assert.deepEqual(pageErrors, [], "the chat page must have no uncaught browser errors");
});
