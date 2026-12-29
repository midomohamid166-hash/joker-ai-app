"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { requestedSection, sectionFromText } = require("../lib/book-section.js");

test("extracts Arabic numbered chapter request", () => {
  assert.equal(requestedSection("هات الفصل رقم ٢"), 2);
  assert.equal(requestedSection("القسم 3"), 3);
});

test("extracts the requested heading and stops at the next section", () => {
  const source = "# 1. تمهيد\nمقدمة\n# 2. الهوية\nنص القسم\n# 3. التالي\nنص آخر";
  const section = sectionFromText(source, 2);
  assert.deepEqual(section, {
    number: 2,
    title: "الهوية",
    startLine: 3,
    endLine: 4,
    text: "# 2. الهوية\nنص القسم"
  });
});

test("returns null when the requested section is absent", () => {
  assert.equal(sectionFromText("# 1. تمهيد\nمقدمة", 9), null);
});
