const { chromium } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const requests = [];
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") console.log("BROWSER CONSOLE ERROR:", message.text()); });
  await page.route(/.*\\/auth\\/v1\\/signup(?:\\?.*)?$/, route => route.fulfill({
    status: 200, contentType: "application/json",
    body: JSON.stringify({ access_token: "browser-test-access-token-1234567890", refresh_token: "browser-test-refresh-token", expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: "123e4567-e89b-42d3-a456-426614174099", is_anonymous: true } })
  }));
  await page.route(/.*\\/auth\\/v1\\/user(?:\\?.*)?$/, route => route.fulfill({
    status: 200, contentType: "application/json",
    body: JSON.stringify({ id: "123e4567-e89b-42d3-a456-426614174099", is_anonymous: true })
  }));
  await page.route(/.*\\/rest\\/v1\\/rpc\\/consume_api_rate_limit$/, route => route.fulfill({ status: 200, contentType: "application/json", body: "true" }));
  await page.route(/.*\\/rest\\/v1\\/rpc\\/record_security_event$/, route => route.fulfill({ status: 200, contentType: "application/json", body: "null" }));
  await page.route("**/api/health", route => route.fulfill({
    status: 200, contentType: "application/json",
    body: JSON.stringify({ ok: true, providers: { groq: true, gemini: false } })
  }));
  await page.route("**/api/chat", async route => {
    const payload = route.request().postDataJSON();
    requests.push(payload);
    const hasImage = payload.messages?.some(message => typeof message.image === "string");
    await route.fulfill({
      status: 200, contentType: "application/json",
      body: JSON.stringify({ ok: true, provider: "Browser test fixture", reply: hasImage ? "وصلت الصورة للاختبار" : "وصلت الرسالة للاختبار" })
    });
  });

  try {
    const response = await page.goto("http://127.0.0.1:8765/chat.html?chat=1", { waitUntil: "domcontentloaded" });
    assert.ok(response?.ok(), "chat page must load");
    await page.locator("#prompt").waitFor();
    const knowledgePreflight = await page.evaluate(async () => {
      if (!window.JokerKnowledge) return { available: false };
      const question = "ازاي اعمل شاشة اندرويد بكوتلن باستخدام ViewModel";
      const selected = window.JokerKnowledge.select(question, 2);
      try {
        const loaded = await window.JokerKnowledge.find(question, 2);
        return { available: true, selected: selected.map(book => book.id), loaded: loaded.map(book => book.id) };
      } catch (error) {
        return { available: true, selected: selected.map(book => book.id), error: error.message };
      }
    });
    console.log("KNOWLEDGE PREFLIGHT:", JSON.stringify(knowledgePreflight));
    assert.ok(knowledgePreflight.available, "knowledge engine script must load in the browser");
    assert.ok(knowledgePreflight.loaded?.includes("001"), "Kotlin book must load before chat attribution");

    // 1) Ordinary text message reaches the same-origin chat endpoint and renders its reply.
    await page.locator("#prompt").fill("رسالة عادية لاختبار المحادثة");
    const ordinaryResponse = page.waitForResponse(response => new URL(response.url()).pathname === "/api/chat" && response.request().method() === "POST");
    await page.locator("#sendBtn").click();
    await ordinaryResponse;
    assert.equal(requests.length, 1);
    assert.ok(requests[0].auth?.accessToken, "cloud chat request must carry a verified Supabase session");
    assert.ok(requests[0].auth?.url?.endsWith(".supabase.co"), "session context must identify the configured Supabase project");
    assert.ok(requests[0].messages.at(-1).content.startsWith("رسالة عادية لاختبار المحادثة"), "ordinary user text must remain at the start of the request");
    console.log("PASS ordinary message: POST payload and assistant reply verified");

    // 2) Save a fact in message one, then ask for it in message two.
    const fact = "رمز اختبار الذاكرة بين رسالتين: نسر-742";
    await page.locator("#prompt").fill("احفظ في ذاكرة جوكر: " + fact);
    await page.locator("#sendBtn").click();
    await page.waitForFunction(() => [...document.querySelectorAll(".bubble-row.assistant .bubble")].some(node => node.innerText.includes("حفظت المعلومة")));
    assert.equal(await page.locator("#prompt").inputValue(), "", "memory command must clear the composer");
    // Reload to prove both the explicit note and its storage survive a page restart.
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator("#prompt").waitFor();
    const beforeMemoryQuestion = requests.length;
    await page.locator("#prompt").fill("اسأل ذاكرتي: ما رمز اختبار الذاكرة؟");
    const memoryResponse = page.waitForResponse(response => new URL(response.url()).pathname === "/api/chat" && response.request().method() === "POST");
    await page.locator("#sendBtn").click();
    await memoryResponse;
    assert.equal(requests.length, beforeMemoryQuestion + 1);
    const memoryPayload = requests.at(-1).messages.at(-1).content;
    assert.ok(memoryPayload.startsWith("ما رمز اختبار الذاكرة؟"), "the request must send the actual memory question, not the command wrapper");
    assert.ok(memoryPayload.includes(fact), "the second message must include the fact saved in the first message");
    assert.ok(memoryPayload.includes("ذاكرة جوكر المحلية"), "memory context header must be sent with the second message");
    console.log("PASS memory across two messages: saved fact was injected into the second request");

    // 3) Select a real image file, verify browser-side conversion and upload payload.
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j8l8AAAAASUVORK5CYII=", "base64");
    await page.locator("#imageInput").setInputFiles({ name: "pixel.png", mimeType: "image/png", buffer: png });
    await page.locator("#imagePreview").waitFor({ state: "visible", timeout: 10000 });
    await page.locator("#prompt").fill("صف الصورة التجريبية");
    const imageResponse = page.waitForResponse(response => new URL(response.url()).pathname === "/api/chat" && response.request().method() === "POST");
    await page.locator("#sendBtn").click();
    await imageResponse;
    const imagePayload = requests.at(-1).messages.at(-1);
    assert.ok(imagePayload.content.startsWith("صف الصورة التجريبية"), "image question must remain at the start of the request");
    assert.match(imagePayload.image, /^data:image\/(png|jpeg|webp);base64,/);
    assert.ok(imagePayload.image.length > 100, "converted image data must be present");
    console.log("PASS image attachment: selected file converted and included in the chat request");

    // 4) Real browser persistence: source attribution survives a full page reload.
    console.log("JOKER KNOWLEDGE TYPE:", await page.evaluate(() => typeof window.JokerKnowledge));
    console.log("PAGE ERRORS BEFORE KNOWLEDGE:", errors);
    await page.locator("#prompt").fill("ازاي اعمل شاشة اندرويد بكوتلن باستخدام ViewModel");
    const sourceResponse = page.waitForResponse(response => new URL(response.url()).pathname === "/api/chat" && response.request().method() === "POST");
    await page.locator("#sendBtn").click();
    await sourceResponse;
    await page.locator(".knowledge-attribution").last().waitFor({ state: "visible", timeout: 10000 });
    const attributionBeforeReload = await page.locator(".knowledge-attribution").last().innerText();
    assert.ok(attributionBeforeReload.includes("001"), "source card must identify book 001");
    assert.ok(attributionBeforeReload.includes("Kotlin Programming Guide"), "source card must show the book title");
    assert.ok(attributionBeforeReload.includes("درس تطبيقي"), "source card must show the matched section");
    assert.ok(attributionBeforeReload.includes("نسبة التطابق: 100%"), "source card must show the relative match percentage");

    const storedBeforeReload = await page.evaluate(() => {
      const data = JSON.parse(localStorage.getItem("joker.local.v1") || "{}");
      const chat = data.chats?.find(item => item.id === data.activeId);
      return chat?.messages?.filter(message => message.role === "assistant").at(-1)?.source?.knowledge || null;
    });
    assert.ok(storedBeforeReload, "source metadata must be stored with the assistant message");
    assert.equal(storedBeforeReload.sources[0].id, "001");
    assert.equal(storedBeforeReload.sources[0].matchPercent, 100);

    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator("#prompt").waitFor();
    await page.locator(".knowledge-attribution").last().waitFor({ state: "visible", timeout: 10000 });
    const attributionAfterReload = await page.locator(".knowledge-attribution").last().innerText();
    assert.ok(attributionAfterReload.includes("001"));
    assert.ok(attributionAfterReload.includes("Kotlin Programming Guide"));
    assert.ok(attributionAfterReload.includes("درس تطبيقي"));
    assert.ok(attributionAfterReload.includes("نسبة التطابق: 100%"));
    const storedAfterReload = await page.evaluate(() => {
      const data = JSON.parse(localStorage.getItem("joker.local.v1") || "{}");
      const chat = data.chats?.find(item => item.id === data.activeId);
      return chat?.messages?.filter(message => message.role === "assistant").at(-1)?.source?.knowledge || null;
    });
    assert.deepEqual(storedAfterReload, storedBeforeReload);
    console.log("PASS source attribution after real browser reload: book, section and confidence metadata survived");

    assert.deepEqual(errors, [], "browser console must not contain uncaught page errors");
    console.log("PASS chat conversation browser E2E: 3 scenarios, no page errors");
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
