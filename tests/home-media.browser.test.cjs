const test = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

function makeWav(durationSeconds = 1, sampleRate = 8000) {
  const samples = Math.floor(durationSeconds * sampleRate);
  const dataBytes = samples * 2;
  const wav = Buffer.alloc(44 + dataBytes);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + dataBytes, 4);
  wav.write("WAVE", 8);
  wav.write("fmt ", 12);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(dataBytes, 40);
  for (let i = 0; i < samples; i++) {
    const sample = Math.round(Math.sin((2 * Math.PI * 440 * i) / sampleRate) * 5000);
    wav.writeInt16LE(sample, 44 + i * 2);
  }
  return wav;
}

test("local music imports, plays, survives reload, and clears without uploading", async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));

  try {
    const response = await page.goto("http://127.0.0.1:8765/home.html", {
      waitUntil: "domcontentloaded",
      timeout: 20000
    });
    assert.ok(response && response.ok(), "home dashboard should load");

    await page.locator("#audioFiles").setInputFiles({
      name: "joker-local-test.wav",
      mimeType: "audio/wav",
      buffer: makeWav()
    });

    await page.waitForFunction(
      () => document.querySelector("#musicStatus")?.textContent.includes("تم حفظ 1 ملف محليًا"),
      undefined,
      { timeout: 10000 }
    );

    const imported = await page.evaluate(async () => {
      const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open("joker-local-media-v1", 1);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const rows = await new Promise((resolve, reject) => {
        const request = db.transaction("tracks", "readonly").objectStore("tracks").getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      return {
        title: document.querySelector("#trackTitle")?.textContent,
        count: rows.length,
        name: rows[0]?.name,
        hasBlob: rows[0]?.blob instanceof Blob,
        audioSource: document.querySelector("#localAudio")?.src || ""
      };
    });
    assert.equal(imported.title, "joker-local-test.wav");
    assert.equal(imported.count, 1);
    assert.equal(imported.name, "joker-local-test.wav");
    assert.equal(imported.hasBlob, true);
    assert.match(imported.audioSource, /^blob:/);

    await page.locator("#play").click();
    await page.waitForFunction(
      () => document.querySelector("#localAudio")?.paused === false,
      undefined,
      { timeout: 5000 }
    );

    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(
      () => document.querySelector("#musicStatus")?.textContent.includes("استعدت 1 أغنية"),
      undefined,
      { timeout: 10000 }
    );
    const restored = await page.evaluate(() => ({
      title: document.querySelector("#trackTitle")?.textContent,
      playEnabled: !document.querySelector("#play")?.disabled,
      paused: document.querySelector("#localAudio")?.paused
    }));
    assert.equal(restored.title, "joker-local-test.wav");
    assert.equal(restored.playEnabled, true);
    assert.equal(restored.paused, true, "restored music must wait for a user gesture");

    page.once("dialog", dialog => dialog.accept());
    await page.locator("#clearPlaylist").click();
    await page.waitForFunction(
      () => document.querySelector("#musicStatus")?.textContent.includes("تم مسح قائمة التشغيل"),
      undefined,
      { timeout: 10000 }
    );
    const remaining = await page.evaluate(async () => {
      const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open("joker-local-media-v1", 1);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      return new Promise((resolve, reject) => {
        const request = db.transaction("tracks", "readonly").objectStore("tracks").count();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    });
    assert.equal(remaining, 0);
    assert.deepEqual(errors, [], "music lifecycle should not raise browser errors");
  } finally {
    await context.close();
    await browser.close();
  }
});
