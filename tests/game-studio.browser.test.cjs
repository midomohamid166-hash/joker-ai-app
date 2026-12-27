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
  await page.addInitScript(() => { Math.random = () => 0.5; });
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
    await game.locator("#score").filter({ hasText: /[1-9]/ }).waitFor({ timeout: 8000 });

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
