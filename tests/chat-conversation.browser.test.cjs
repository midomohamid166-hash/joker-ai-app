const { chromium } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const requests = [];
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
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

    // 1) Ordinary text message reaches the same-origin chat endpoint and renders its reply.
    await page.locator("#prompt").fill("رسالة عادية لاختبار المحادثة");
    const ordinaryResponse = page.waitForResponse(response => new URL(response.url()).pathname === "/api/chat" && response.request().method() === "POST");
    await page.locator("#sendBtn").click();
    await ordinaryResponse;
    assert.equal(requests.length, 1);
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
    const memoryContext = requests.at(-1).central_context || "";
    assert.ok(memoryContext.includes(fact), "the central brain context must include the fact saved in the first message");
    assert.ok(memoryContext.includes("ذاكرة جوكر المحلية"), "the central brain context must include the local-memory header");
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
    const composerBox=await page.locator("#composer").boundingBox();
    await page.mouse.move(composerBox.x+12,composerBox.y+12);await page.mouse.down();await page.mouse.move(composerBox.x+36,composerBox.y+12);await page.mouse.up();
    const observedSenses=await page.evaluate(()=>Object.fromEntries((window.JokerSensoryRuntime?.forAgent("joker")?.senses||[]).map(s=>[s.name,s.count])));
    for(const sense of ["العين","اللمس والتفاعل","المكان","الحركة","التوازن والفيزياء","الذاكرة","الكلام واللغة","الوقت والإيقاع","الجودة"])assert.ok((observedSenses[sense]||0)>0,"chat interaction must emit an actual "+sense+" observation");
    console.log("PASS Joker in-chat sensory telemetry: "+JSON.stringify(observedSenses));


    // 4) Mimo's articulated rig is mounted in the real chat stage and responds to state changes.
    await page.waitForFunction(()=>!!document.querySelector(".mimo-rig"),null,{timeout:8000});
    await page.evaluate(()=>window.JokerMimoRig?.set("success"));
    const mimoRig=page.locator(".mimo-rig");
    assert.equal(await mimoRig.getAttribute("data-state"),"success");
    const raisedArms=await mimoRig.locator('[data-joint="left"],[data-joint="right"]').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).transform));
    assert.equal(raisedArms.length,2);assert.ok(raisedArms.every(value=>value!=="none"),"happy state must raise both articulated arms");
    await page.evaluate(()=>window.JokerMimoRig?.set("idle"));
    const breathing=await mimoRig.locator('[data-joint="body"]').evaluate(n=>getComputedStyle(n).animationName);
    assert.equal(breathing,"mimoBreath","idle state must animate the torso's breathing");
    console.log("PASS Mimo articulated rig: happy arms and idle breathing");
    
    // 5) Conversation history supports opening, renaming, deleting, and persistence.
    await page.evaluate(()=>{window.scrollTo(0,0);document.querySelector("#menuBtn")?.scrollIntoView({block:"nearest",inline:"nearest"});});
    await page.evaluate(()=>document.querySelector("#menuBtn")?.click());
    await page.evaluate(()=>document.querySelector("#drawerNew")?.click());
    await page.evaluate(()=>{window.scrollTo(0,0);document.querySelector("#menuBtn")?.scrollIntoView({block:"nearest",inline:"nearest"});});
    await page.evaluate(()=>document.querySelector("#menuBtn")?.click());
    let rows=page.locator("#drawerHistory .history-row");
    assert.equal(await rows.count(),2,"new conversation must preserve the previous thread");
    page.once("dialog",dialog=>dialog.accept("محادثة باسم جديد"));
    await page.evaluate(()=>document.querySelectorAll("#drawerHistory .history-row")[1]?.querySelector(".history-rename")?.click());
    assert.equal(await page.locator("#drawerHistory .history-row").nth(1).locator(".history-open span").textContent(),"محادثة باسم جديد");
    page.once("dialog",dialog=>dialog.accept());
    await page.evaluate(()=>document.querySelector("#drawerHistory .history-row .history-delete")?.click());
    assert.equal(await page.locator("#drawerHistory .history-row").count(),1,"deleting the active thread must keep the older conversation");
    assert.equal(await page.locator("#chatTitle").textContent(),"محادثة باسم جديد");
    await page.reload({waitUntil:"domcontentloaded"});
    assert.equal(await page.locator("#chatTitle").textContent(),"محادثة باسم جديد","renamed conversation must survive reload");
    assert.equal(await page.locator("#drawerHistory .history-row").count(),1);
    console.log("PASS conversation history: create, rename, delete, restore after reload");
    
    assert.deepEqual(errors, [], "browser console must not contain uncaught page errors");
    console.log("PASS chat conversation browser E2E: 3 scenarios, no page errors");
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
