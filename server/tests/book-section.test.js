import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import sectionModule from "../../lib/book-section.js";
const { requestedSection, sectionFromText } = sectionModule;
const book = readFileSync(new URL("../../docs/books/180-game-networking-netcode-engineering.md", import.meta.url), "utf8");
test("explicit section 13 includes its acceptance criteria", () => {
  assert.equal(requestedSection("اشرح الكتاب 180 القسم 13 ومعايير القبول"), 13);
  assert.equal(requestedSection("الكتاب ١٨٠ القسم ١٣"), 13);
  const s = sectionFromText(book, 13);
  assert.equal(s.title, "الاختبار والمحاكاة");
  assert.match(s.text, /## معايير القبول/);
  assert.match(s.text, /Prediction وReconciliation/);
  assert.equal(sectionFromText(book, 999), null);
});
