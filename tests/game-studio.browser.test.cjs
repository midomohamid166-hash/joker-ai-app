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
    if (message.type() === "error") errors.push(message.text());
  });

  // Force a provider outage so the real UI must use its local fallback.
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

    await page.waitForFunction(() =>
      document.querySelector("#status")?.textContent.includes("تم إنشاء لعبة محلية أساسية"),
      { timeout: 20000 }
    );
    await page.waitForFunction(() => {
      const frame = document.querySelector("#frame");
      return frame && !frame.hidden && frame.srcdoc.includes("<canvas");
    });

    const game = page.frameLocator("#frame");
    await game.locator("#game").waitFor({ state: "visible" });
    await game.locator("#start").click();
    const initialScore = await game.locator("#score").innerText();
    assert.equal(initialScore, "0", "starting a fresh game must reset the score");

    // The fallback game's star generator is deterministic in this browser test.
    await page.addInitScript(() => { Math.random = () => 0.5; });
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
    await page.waitForFunction(() => {
      const frame = document.querySelector("#frame");
      const doc = frame?.contentDocument;
      return doc && Number(doc.querySelector("#score")?.textContent || 0) > 0;
    }, { timeout: 8000 }).catch(async () => {
      // A sandboxed iframe has an opaque origin; use Playwright's frame locator
      // as the authoritative cross-origin-safe observation.
      await game.locator("#score").filter({ hasText: /[1-9]/ }).waitFor({ timeout: 8000 });
    });

    const score = Number(await game.locator("#score").innerText());
    assert.ok(score > 0, "collecting the generated star must increase the score");
    assert.deepEqual(errors, [], "game studio and game frame must not emit uncaught errors");
    console.log("PASS game studio mobile E2E: cloud outage -> local fallback -> game start -> touch control -> score progression");
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
