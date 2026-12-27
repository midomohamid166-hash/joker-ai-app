const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { requestedSection, sectionFromText } = require("../api/book-section");
const book = fs.readFileSync(path.join(__dirname, "../docs/books/180-game-networking-netcode-engineering.md"), "utf8");
test("explicit section 13 includes its acceptance criteria", () => {
  assert.equal(requestedSection("اشرح الكتاب 180 القسم 13 ومعايير القبول"), 13);
  assert.equal(requestedSection("الكتاب ١٨٠ القسم ١٣"), 13);
  const s = sectionFromText(book, 13);
  assert.equal(s.title, "الاختبار والمحاكاة");
  assert.match(s.text, /## معايير القبول/);
  assert.match(s.text, /Prediction وReconciliation/);
  assert.equal(sectionFromText(book, 999), null);
});
