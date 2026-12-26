const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "..", "game-studio.html"), "utf8");

test("game preview remains isolated from the parent application", () => {
  assert.match(source, /<iframe[^>]*sandbox="allow-scripts"/);
  assert.doesNotMatch(source, /sandbox="[^"]*allow-same-origin/);
});

test("game generation requires real progression and mobile controls", () => {
  for (const requirement of [
    "3 مراحل أو مهام متدرجة",
    "حالة لعب واضحة",
    "أزرار لمس ظاهرة وكبيرة",
    "Pointer Events",
    "localStorage",
    "visibilitychange",
    "لوحة المفاتيح"
  ]) {
    assert.ok(source.includes(requirement), `missing game requirement: ${requirement}`);
  }
});

test("generated games must declare a mobile viewport and inline game logic", () => {
  assert.match(source, /name=["']viewport["'][^>]*content=["'][^"']*width=device-width/);
  assert.match(source, /اللعبة لا تحتوي إعداد عرض مناسبًا لشاشات الهاتف/);
  assert.match(source, /لم يتم إنشاء منطق لعب JavaScript/);
});

test("game output rejects external code and embedded browsing contexts", () => {
  assert.match(source, /<script\\b[^>]*\\bsrc\\s*=/);
  assert.match(source, /<link\\b[^>]*\\bhref\\s*=/);
  assert.match(source, /<iframe\\b|<object\\b|<embed\\b/);
  assert.match(source, /connect-src 'none'/);
});

test("game smoke check listens for runtime errors and checks visible interaction", () => {
  assert.match(source, /unhandledrejection/);
  assert.match(source, /errors\.length===0&&visible&&interactive/);
  assert.match(source, /لم تظهر لوحة لعب مرئية/);
  assert.match(source, /لا توجد عناصر تحكم تفاعلية/);
});

test("game projects support local save, reopen, and standalone HTML export", () => {
  assert.match(source, /joker\.game\.projects\.v2/);
  assert.match(source, /localStorage\.setItem\(KEY/);
  assert.match(source, /currentHtml=p\.html/);
  assert.match(source, /type:"text\/html;charset=utf-8"/);
});
