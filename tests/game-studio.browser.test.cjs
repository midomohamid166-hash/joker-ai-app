const { chromium } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true
  });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (message.type() !== "error") return;
    // The deliberately simulated 503 is expected; retain all other errors.
    const url = message.location().url || "";
    if (url.endsWith("/api/chat") && /503/.test(message.text())) return;
    errors.push(message.text());
  });
  // Keep the local fallback's star positions deterministic in every frame.
  await page.addInitScript(() => { Math.random = () => 0.5; });

  // Simulate a cloud outage; the studio must route the request to its local builder.
  await page.route("**/api/chat", route => route.fulfill({
    status: 503,
    contentType: "application/json",
    body: JSON.stringify({ error: "simulated provider outage" })
  }));

  try {
    const response = await page.goto("http://127.0.0.1:8765/game-studio.html", {
      waitUntil: "domcontentloaded"
    });
    assert.ok(response?.ok(), "game studio must load");
    await page.locator("#idea").fill("لعبة استكشاف فضائي وجمع النجوم");
    await page.locator("#build").click();

    await page.waitForFunction(
      () => document.querySelector("#status")?.textContent.includes("تم إنشاء لعبة محلية أساسية"),
      null,
      { timeout: 20000 }
    );

    const game = page.frameLocator("#frame");
    await game.locator("#game").waitFor({ state: "visible" });
    await game.locator("#start").click();
    assert.equal(await game.locator("#score").innerText(), "0",
      "starting a fresh game must reset the score");

    await game.locator("#game").evaluate(canvas => {
      const rect = canvas.getBoundingClientRect();
      canvas.dispatchEvent(new PointerEvent("pointerdown", {
        bubbles: true,
        clientX: rect.left + rect.width / 2,
        clientY: rect.top + rect.height / 2,
        pointerId: 1,
        pointerType: "touch"
      }));
    });

    await game.locator("#score").filter({ hasText: /[1-9]/ }).waitFor({ timeout: 8000 });
    const score = Number(await game.locator("#score").innerText());
    assert.ok(score > 0, "collecting the generated star must increase the score");
    assert.deepEqual(errors, [], "game studio and game frame must not emit uncaught errors");
    console.log("PASS game studio mobile E2E: cloud outage -> local fallback -> game start -> touch input -> score progression");
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
