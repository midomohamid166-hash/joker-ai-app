const { chromium } = require("playwright");
const assert = require("node:assert/strict");

async function png(page, width, height, transparent) {
  const dataUrl = await page.evaluate(({ width, height, transparent }) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!transparent) {
      ctx.fillStyle = "#34234a";
      ctx.fillRect(0, 0, width, height);
    } else {
      ctx.fillStyle = "#edc66f";
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, width / 3, 0, Math.PI * 2);
      ctx.fill();
    }
    return canvas.toDataURL("image/png");
  }, { width, height, transparent });
  return Buffer.from(dataUrl.split(",")[1], "base64");
}

function files(buffers, prefix) {
  return buffers.map((buffer, i) => ({
    name: prefix + "-" + String(i + 1).padStart(2, "0") + ".png",
    mimeType: "image/png",
    buffer
  }));
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const response = await page.goto("http://127.0.0.1:8765/design-gallery.html");
    assert.ok(response && response.ok(), "Design gallery should load");
    await page.waitForFunction(() => document.querySelector("#message")?.innerText.includes("تحميل المعرض المحلي"));

    const pagePng = await png(page, 1200, 1600, false);
    await page.locator("#files").setInputFiles(files(Array(13).fill(pagePng), "page"));
    await page.locator("#import").click();
    await page.waitForFunction(() => document.querySelector("#message")?.innerText.includes("13 صورة محليًا"));
    assert.equal(await page.locator("#pageGrid .slot").count(), 13);
    assert.equal(await page.locator("#pageGrid img").count(), 13);

    const iconPng = await png(page, 512, 512, true);
    await page.locator("#files").setInputFiles(files(Array(13).fill(iconPng), "icon"));
    await page.locator("#import").click();
    await page.waitForFunction(() => document.querySelector("#message")?.innerText.includes("13 صورة محليًا") &&
      document.querySelector("#message")?.innerText.includes("26/40"));
    assert.equal(await page.locator("#iconGrid .slot").count(), 13);
    assert.equal(await page.locator("#iconGrid img").count(), 13);

    await page.locator("#pageGrid .slot").nth(0).locator("button").nth(1).click();
    assert.match(await page.locator("#choice").innerText(), /تم ربط الصورة 1 بصفحة: home/);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("joker-design-page-choices-v1")).home), 0);

    await page.goto("http://127.0.0.1:8765/home.html");
    await page.waitForFunction(() => document.body.style.backgroundImage.includes("data:image/png;base64,"));
    assert.ok((await page.locator("body").evaluate(el => el.style.backgroundImage)).includes("data:image/png;base64,"),
      "The selected page artwork must be applied to the home UI after navigation");

    await page.reload();
    await page.waitForFunction(() => document.querySelector("#message")?.innerText.includes("26/40"));
    assert.equal(await page.locator("#pageGrid img").count(), 13, "Page images should survive reload");
    assert.equal(await page.locator("#iconGrid img").count(), 13, "Transparent icons should survive reload");
    await page.locator("#showChoice").click();
    assert.match(await page.locator("#choice").innerText(), /التصميم 1 محفوظ/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), true,
      "Gallery should not overflow horizontally on a mobile viewport");
    await context.close();

    const invalidContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const invalidPage = await invalidContext.newPage();
    await invalidPage.goto("http://127.0.0.1:8765/design-gallery.html");
    await invalidPage.waitForFunction(() => document.querySelector("#message")?.innerText.includes("تحميل المعرض المحلي"));
    await invalidPage.locator("#files").setInputFiles(files(Array(13).fill(pagePng), "valid-page"));
    await invalidPage.locator("#import").click();
    await invalidPage.waitForFunction(() => document.querySelector("#message")?.innerText.includes("13 صورة محليًا"));
    const opaqueIcon = await png(invalidPage, 512, 512, false);
    await invalidPage.locator("#files").setInputFiles(files([opaqueIcon], "opaque-icon"));
    await invalidPage.locator("#import").click();
    await invalidPage.waitForFunction(() => document.querySelector("#message")?.innerText.includes("بشفافية فعلية"));
    assert.equal(await invalidPage.locator("#iconGrid img").count(), 0,
      "Opaque PNGs must be rejected as page icons");
    assert.equal(await invalidPage.locator("#pageGrid img").count(), 13,
      "A rejected icon must not remove already saved page images");
    await invalidContext.close();

    assert.deepEqual(errors, [], "Gallery should not raise browser runtime errors");
    console.log("PASS design gallery: 13 page images, 13 transparent PNG icons, IndexedDB reload, page choice persistence, mobile layout, and opaque-icon rejection");
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
