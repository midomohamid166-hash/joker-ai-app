const { chromium } = require("playwright");
const fs = require("node:fs");
const assert = require("node:assert/strict");

const API_BASE = (process.env.JOKER_LIVE_API_BASE || "https://joker-ai-app-git-feature-joker-full-upgrade-joker-994d.vercel.app").replace(/\/+$/, "");
const ALLOWED_ORIGIN = process.env.JOKER_FRONTEND_PREVIEW_ORIGIN || "https://joker-ai-app-git-feature-joker-full-upgrade-joker-994d.vercel.app";

async function readJson(response, label) {
  const text = await response.text();
  let data;
  try { data = JSON.parse(text); } catch { throw new Error(label + " returned non-JSON HTTP " + response.status + ": " + text.slice(0, 300)); }
  return data;
}

(async () => {
  const healthResponse = await fetch(API_BASE + "/api/health", { headers: { Origin: ALLOWED_ORIGIN }, cache: "no-store" });
  const health = await readJson(healthResponse, "API health");
  console.log("LIVE_API_HEALTH " + JSON.stringify({ status: healthResponse.status, ok: health.ok, commitSha: health.commitSha, provider: health.provider, keyCounts: health.keyCounts }));
  assert.equal(healthResponse.status, 200);
  assert.equal(health.ok, true);
  const expectedCommit = process.env.EXPECTED_COMMIT_SHA;
  if (expectedCommit && health.commitSha !== expectedCommit) {
    const notice = "NOT TESTED: Preview deployment commit mismatch — expected " + expectedCommit + "; found " + health.commitSha;
    console.log(notice);
    if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, "## NOT TESTED — Chat Live E2E\n\n" + notice + "\n\nPreview evidence debt remains open until the deployed commit matches and the live checks run.\n");
    return;
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const upstreamCalls = [];
  const requestStarts = [];
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));

  await page.route("**/api/health", async route => {
    const upstream = await fetch(API_BASE + "/api/health", { headers: { Origin: ALLOWED_ORIGIN }, cache: "no-store" });
    await route.fulfill({ status: upstream.status, headers: { "content-type": "application/json" }, body: await upstream.text() });
  });
  await page.route("**/api/chat", async route => {
    const request = route.request();
    const payload = request.postDataJSON();
    const hasImage = !!payload.messages?.some(message => !!message.image);
    requestStarts.push({ hasImage, imageChars: payload.messages?.findLast?.(message => !!message.image)?.image?.length || 0 });
    console.log("LIVE_CHAT_REQUEST " + JSON.stringify(requestStarts.at(-1)));
    let upstream, body;
    try {
      upstream = await fetch(API_BASE + "/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json", Origin: ALLOWED_ORIGIN },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(90000)
      });
      body = await upstream.text();
    } catch (error) {
      console.log("LIVE_CHAT_UPSTREAM_ERROR " + JSON.stringify({ hasImage, name: error.name, message: error.message }));
      await route.fulfill({ status: 504, headers: { "content-type": "application/json" }, body: JSON.stringify({ ok: false, error: "Live API request timed out." }) });
      return;
    }
    let data = {}, contentType = upstream.headers.get("content-type") || "application/json";
    if (contentType.includes("text/event-stream")) {
      let reply = "", meta = {};
      for (const line of body.split(/\\r?\\n/)) {
        if (!line.startsWith("data:")) continue;
        const raw = line.slice(5).trim();
        if (!raw || raw === "[DONE]") continue;
        try {
          const event = JSON.parse(raw);
          if (event.type === "meta") meta = event;
          if (event.type === "delta") reply += event.text || "";
          if (event.type === "error") data.error = event.message;
        } catch {}
      }
      data = { ...data, provider: meta.provider || null, model: meta.model || null, reply };
    } else {
      try { data = JSON.parse(body); } catch {}
    }
    upstreamCalls.push({ status: upstream.status, provider: data.provider || null, model: data.model || null, reply: data.reply || null, error: data.error || null, payload });
    console.log("LIVE_CHAT_UPSTREAM " + JSON.stringify({
      status: upstream.status, provider: data.provider || null, model: data.model || null,
      replyPresent: typeof data.reply === "string" && !!data.reply.trim(), error: data.error || null,
      imageAttached: !!payload.messages?.some(message => !!message.image),
      providerAttempts: data.diagnostics?.attempts || []
    }));
    await route.fulfill({ status: upstream.status, headers: { "content-type": contentType, "cache-control": "no-cache" }, body });
  });

  try {
    const pageResponse = await page.goto("http://127.0.0.1:8765/chat.html?chat=1", { waitUntil: "domcontentloaded", timeout: 30000 });
    assert.ok(pageResponse?.ok(), "local current-branch chat UI must load");
    await page.locator("#prompt").waitFor();

    // 1. Real ordinary chat request to the existing Vercel Preview API.
    await page.locator("#prompt").fill("اكتب كلمة حاضر فقط.");
    const ordinaryPromise = page.waitForResponse(r => new URL(r.url()).pathname === "/api/chat" && r.request().method() === "POST");
    await page.locator("#sendBtn").click();
    await ordinaryPromise;
    const ordinary = upstreamCalls.at(-1);
    if (ordinary.status === 500 && /No AI key worked/i.test(ordinary.error || "")) {
      throw new Error("The app Preview has no usable AI provider key; live chat cannot be accepted as passing.");
    }
    assert.equal(ordinary.status, 200);
    assert.ok(["Groq","Gemini","OpenRouter"].includes(ordinary.provider), "ordinary live chat must return from a cloud provider");
    assert.ok(ordinary.reply?.trim());
    assert.ok(ordinary.payload.messages.at(-1).content.startsWith("اكتب كلمة حاضر فقط."));
    console.log("PASS LIVE ordinary message: " + ordinary.provider + " HTTP 200 and non-empty reply");

    // 2. Save a local fact, reload the page, then ask for it in a second message.
    const marker = "نسر-742";
    await page.locator("#prompt").fill("احفظ في ذاكرة جوكر: رمز اختبار الذاكرة بين رسالتين هو " + marker);
    await page.locator("#sendBtn").click();
    await page.waitForFunction(() => [...document.querySelectorAll(".bubble-row.assistant .bubble")].some(node => node.innerText.includes("حفظت المعلومة")));
    assert.equal(await page.locator("#prompt").inputValue(), "", "memory command must clear composer");
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator("#prompt").waitFor();
    await page.locator("#prompt").fill("اسأل ذاكرتي: ما رمز اختبار الذاكرة؟ أجب بالرمز فقط.");
    const memoryPromise = page.waitForResponse(r => new URL(r.url()).pathname === "/api/chat" && r.request().method() === "POST");
    await page.locator("#sendBtn").click();
    await memoryPromise;
    const memory = upstreamCalls.at(-1);
    const memoryMessage = memory.payload.messages.at(-1).content;
    assert.ok(memoryMessage.startsWith("ما رمز اختبار الذاكرة؟ أجب بالرمز فقط."), "actual memory question must be sent to the API");
    assert.ok(memoryMessage.includes(marker), "saved local memory must be attached to the second live request");
    assert.equal(memory.status, 200);
    assert.ok(["Groq","Gemini","OpenRouter"].includes(memory.provider), "memory response must come from a cloud provider");
    assert.ok(memory.reply?.includes(marker), "live model should retrieve the saved marker from injected context");
    console.log("PASS LIVE memory across reload and two messages: marker injected and recalled by " + memory.provider);

    // 3. Attach a real browser-selected PNG; UI converts it to JPEG before sending.
    await page.locator("#sendBtn:not([disabled])").waitFor({ state: "visible", timeout: 15000 });
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAWUlEQVR42u3ZsQ0AMAgDQSZh/92o02eKIIjO+gWudpzlCwAAAAAAAAAAAACANkBlPg0AAAAAAAAAAAAAAAAAAAAAAAAAAAAAYB7AQwMAAAAAAAAAAADwDeACn2QSShnu35EAAAAASUVORK5CYII=", "base64");
    await page.locator("#imageInput").setInputFiles({ name: "red-square.png", mimeType: "image/png", buffer: png });
    await page.locator("#imagePreview").waitFor({ state: "visible", timeout: 10000 });
    await page.locator("#prompt").fill("ما لون المربع في منتصف الصورة؟ أجب بكلمة واحدة.");
    await page.locator("#sendBtn:not([disabled])").waitFor({ state: "visible", timeout: 15000 });
    const imageInputState = await page.locator("#imageInput").evaluate(el => ({ fileCount: el.files?.length || 0, size: el.files?.[0]?.size || 0 }));
    console.log("LIVE_IMAGE_PREPARED " + JSON.stringify({ sendEnabled: await page.locator("#sendBtn").isEnabled(), promptValue: await page.locator("#prompt").inputValue(), previewVisible: await page.locator("#imagePreview").isVisible(), imageInputState }));
    const imagePromise = page.waitForResponse(r => new URL(r.url()).pathname === "/api/chat" && r.request().method() === "POST", { timeout: 95000 });
    await page.locator("#sendBtn").click();
    try { await imagePromise; } catch (error) {
      console.log("LIVE_IMAGE_TIMEOUT " + JSON.stringify({ upstreamCalls: upstreamCalls.length, requestStarts, lastCall: upstreamCalls.at(-1) ? { status: upstreamCalls.at(-1).status, provider: upstreamCalls.at(-1).provider, error: upstreamCalls.at(-1).error, imageAttached: !!upstreamCalls.at(-1).payload.messages?.some(message => !!message.image) } : null, pageErrors }));
      throw error;
    }
    const image = upstreamCalls.at(-1);
    const imageMessage = image.payload.messages.at(-1);
    assert.equal(image.status, 200);
    assert.ok(["Groq","Gemini","OpenRouter"].includes(image.provider), "image request must be handled by a cloud vision provider, never the text-only local brain");
    assert.ok(imageMessage.image.startsWith("data:image/jpeg;base64,"), "browser should convert the selected image to JPEG data URL");
    assert.ok(image.reply?.trim());
    assert.match(image.reply, /(أحمر|red)/i, "vision model must identify the red square in the uploaded image");
    console.log("PASS LIVE image: browser file conversion + " + image.provider + " vision HTTP 200 + reply");

    assert.deepEqual(pageErrors, [], "no uncaught browser page errors");
    console.log("PASS LIVE chat suite: ordinary + memory + image; 3 real upstream calls; no browser page errors");
  } finally {
    await context.close();
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
