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

test("extracts Arabic numbered section requests", () => {
  assert.equal(requestedSection("هات الفصل رقم ٢"), 2);
  assert.equal(requestedSection("القسم 3"), 3);
});
test("extracts the requested heading and stops before the next section", () => {
  const source = "# 1. تمهيد\nمقدمة\n# 2. الهوية\nنص القسم\n# 3. التالي\nنص آخر";
  assert.deepEqual(sectionFromText(source, 2), {
    number: 2,
    title: "الهوية",
    startLine: 3,
    endLine: 4,
    text: "# 2. الهوية\nنص القسم"
  });
});
test("returns null for a missing numbered section", () => {
  assert.equal(sectionFromText("# 1. تمهيد\nمقدمة", 9), null);
});
