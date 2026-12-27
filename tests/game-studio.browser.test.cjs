const { chromium } = require("playwright");
const assert = require("node:assert/strict");

const required = ["033", "034", "036", "039", "043"];
const report = { mode: "library", required, read: required, missing: [] };
const fixture = `<!doctype html><html lang="ar"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>اختبار لعبة</title><style>body{background:#101827;color:white;text-align:center;font:20px system-ui}canvas{display:block;width:100%;max-width:560px;height:320px;background:#263b58;touch-action:none;margin:20px auto}button{padding:16px 30px;font-size:20px}</style></head><body><main><h1>لعبة جمع النجوم</h1><p>النقاط: <b id="score">0</b></p><canvas id="game" width="560" height="320" aria-label="لوحة اللعبة"></canvas><button id="start">ابدأ / أعد اللعب</button><p>المس اللوحة لجمع النجوم وتحريك اللاعب. اجمع أكبر عدد ممكن من النقاط. اختبر الحركة على الهاتف والكمبيوتر، وابدأ من جديد في أي وقت. هذه نسخة اختبار تفاعلية للتحقق من إطار المعاينة واستقبال اللمس وتحديث حالة اللعب والنقاط دون تحميل موارد خارجية. استخدم زر البدء لتصفير النتيجة ثم المس مساحة اللعب عدة مرات لمشاهدة تقدم النقاط مباشرة. يظل الاختبار معزولًا عن التطبيق الرئيسي ولا يحتاج إلى حساب أو اتصال بخدمة خارجية.</p></main><script>let score=0;const out=document.getElementById('score'),canvas=document.getElementById('game');document.getElementById('start').onclick=()=>{score=0;out.textContent='0'};canvas.addEventListener('pointerdown',()=>{score++;out.textContent=String(score)});<\/script></body></html>`;

async function openStudio(page) {
  const response = await page.goto("http://127.0.0.1:8765/game-studio.html", { waitUntil: "domcontentloaded" });
  assert.ok(response?.ok(), "game studio must load");
  await page.locator("#idea").fill("لعبة استكشاف وجمع النجوم تعمل باللمس");
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    // Positive path: a complete, book-backed cloud response produces playable mobile HTML.
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/api/chat", route => route.fulfill({
      status: 200, contentType: "application/json",
      body: JSON.stringify({ ok: true, reply: fixture, provider: "Groq", model: "test-fixture", gameBookReport: report })
    }));
    await openStudio(page);
    await page.locator("#build").click();
    await page.waitForFunction(() => document.querySelector("#status")?.textContent.includes("تم إنشاء اللعبة"));
    const game = page.frameLocator("#frame");
    await game.locator("#game").waitFor({ state: "visible" });
    await game.locator("#start").click();
    assert.equal(await game.locator("#score").innerText(), "0", "starting must reset the score");
    await game.locator("#game").evaluate(canvas => {
      const r = canvas.getBoundingClientRect();
      canvas.dispatchEvent(new PointerEvent("pointerdown", {
        bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2,
        pointerId: 1, pointerType: "touch"
      }));
    });
    await game.locator("#score").filter({ hasText: "1" }).waitFor({ timeout: 5000 });
    assert.deepEqual(errors, [], "the studio page must not emit uncaught errors");
    console.log("PASS: mocked cloud build -> book report validation -> isolated mobile preview -> start -> touch score");

    // Failure path: local template output without a real library report must never be accepted as a finished game.
    const offline = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await offline.route("**/api/chat", route => route.fulfill({
      status: 503, contentType: "application/json",
      body: JSON.stringify({ error: "simulated provider outage" })
    }));
    await openStudio(offline);
    await offline.locator("#build").click();
    await offline.waitForFunction(() => document.querySelector("#build")?.disabled === false && document.querySelector("#status")?.textContent.trim().length > 0);\n    assert.doesNotMatch(await offline.locator("#status").innerText(), /تم إنشاء اللعبة|نجح الفحص الأولي/);
    assert.equal(await offline.locator("#frame").isVisible(), false, "unverified local template must not be presented as a completed game");
    console.log("PASS: cloud outage -> unverified local fallback rejected without false success");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
