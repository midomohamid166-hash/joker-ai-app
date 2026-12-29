import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import sectionModule from "../../lib/book-section.js";
const { requestedSection, sectionFromText } = sectionModule;
const book = readFileSync(new URL("../../knowledge/books/165.md", import.meta.url), "utf8");
test("section parser fixture uses an approved book 165 only", () => {
  assert.equal(requestedSection("اشرح الكتاب 165 القسم 1"), 1);
  assert.equal(requestedSection("الكتاب ١٦٥ القسم ١"), 1);
  const s = sectionFromText(book, 1);
  assert.equal(s.title, "هندسة الأمن");
  assert.match(s.text, /Defense in Depth/);
  assert.equal(sectionFromText(book, 999), null);
});
