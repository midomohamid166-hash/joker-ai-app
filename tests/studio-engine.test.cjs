const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "studio-engine.js"), "utf8");
const sandbox = {};
vm.runInNewContext(source, sandbox, { filename: "studio-engine.js" });
const studio = sandbox.JokerStudio;

test("studio engine exposes its public builder API", () => {
  assert.equal(typeof studio.validate, "function");
  assert.equal(typeof studio.render, "function");
  assert.equal(typeof studio.defaults, "function");
});

test("default app specification passes validation", () => {
  const spec = studio.validate(studio.defaults());
  assert.equal(spec.name, "تطبيقي");
  assert.equal(spec.pages.length, 3);
  assert.equal(spec.fields.length, 2);
});

test("validation rejects empty, duplicate, and oversized page definitions", () => {
  assert.throws(() => studio.validate(null), /مواصفات غير صالحة/);
  assert.throws(() => studio.validate({ ...studio.defaults(), pages: [] }), /مواصفات غير صالحة/);
  assert.throws(() => studio.validate({ ...studio.defaults(), pages: ["الرئيسية", "الرئيسية"] }), /مواصفات غير صالحة/);
  assert.throws(() => studio.validate({ ...studio.defaults(), pages: Array(13).fill(0).map((_, i) => "صفحة " + i) }), /مواصفات غير صالحة/);
});

test("validation rejects unsupported, duplicate, and oversized fields", () => {
  const base = studio.defaults();
  assert.throws(() => studio.validate({ ...base, fields: [{ name: "ملف", type: "file" }] }), /مواصفات غير صالحة/);
  assert.throws(() => studio.validate({ ...base, fields: [{ name: "اسم", type: "text" }, { name: "اسم", type: "number" }] }), /مواصفات غير صالحة/);
  assert.throws(() => studio.validate({ ...base, fields: Array(21).fill(0).map((_, i) => ({ name: "حقل " + i, type: "text" })) }), /مواصفات غير صالحة/);
});

test("renderer emits a standalone HTML app with the supplied pages and fields", () => {
  const html = studio.render({
    name: "إدارة المخزون",
    pages: ["الرئيسية", "المخزون", "التقارير"],
    fields: [{ name: "اسم المنتج", type: "text" }, { name: "الكمية", type: "number" }],
    login: false
  });
  assert.match(html, /^<!doctype html>/i);
  assert.match(html, /إدارة المخزون/);
  assert.match(html, /المخزون/);
  assert.match(html, /اسم المنتج/);
  assert.match(html, /تصدير CSV/);
});

test("sandboxed previews keep working without granting same-origin access", () => {
  const html = studio.render({
    name: "معاينة آمنة",
    pages: ["الرئيسية", "البيانات"],
    fields: [{ name: "الاسم", type: "text" }],
    login: false
  });
  assert.match(html, /window\.parent!==window/);
  assert.match(html, /بيانات هذه الجلسة مؤقتة/);
  assert.match(html, /صدّر التطبيق لتفعيل الحفظ المحلي الدائم/);
});

test("renderer escapes hostile project names before embedding them in HTML", () => {
  const payload = '<img src=x onerror=alert(1)></script>';
  const html = studio.render({
    name: payload,
    pages: ["الرئيسية"],
    fields: [{ name: payload, type: "text" }],
    login: false
  });
  assert.equal(html.includes("<img src=x onerror=alert(1)>"), false);
  assert.match(html, /&lt;img/);
  assert.match(html, /\\u003cimg/);
});

test("preview uses project-scoped local bridge while export stays standalone", () => {
  const spec = studio.defaults();
  const preview = studio.render(spec, "", "project-123");
  assert.match(preview, /"project-123"/);
  assert.match(preview, /studio-local-request/);
  assert.match(preview, /loadLocal/);
  assert.match(preview, /saveLocal/);
  assert.match(studio.render(spec), /localStorage\.setItem/);
  const cloud = studio.render(spec, "cloud-123");
  assert.match(cloud, /loadRecord/);
  assert.match(cloud, /saveRecord/);
});

test("data management includes portable JSON backup and guarded restore", () => {
  const html = studio.render({
    name: "إدارة العملاء",
    pages: ["الرئيسية", "لوحة التحكم", "العملاء"],
    fields: [{ name: "الاسم", type: "text" }, { name: "البريد", type: "email" }],
    login: false
  });
  assert.match(html, /نسخة JSON/);
  assert.match(html, /استيراد JSON/);
  assert.match(html, /application\/json/);
  assert.match(html, /total>5000/);
  assert.match(html, /Object.entries\(sourcePages\)/);
  assert.match(html, /بيانات أحد الأقسام غير صالحة/);
  assert.match(html, /file.size>5\*1024\*1024/);
  assert.match(html, /هل تريد المتابعة/);
});

test("failed local bridge saves are not reported as successful", () => {
  const html = studio.render(studio.defaults(), "", "project-123");
  assert.ok(html.includes("if(!cloudKey&&!localKey&&window.parent!==window)"));
  assert.match(html, /فشل الحفظ/);
});

test("CSV export has one implementation with formula escaping and a downloadable CSV", () => {
  assert.equal(source.split("function exportCSV").length - 1, 1);
  assert.ok(source.includes("if(/^[=+@"));
  assert.ok(source.includes("s.replace(/"));
  assert.ok(source.includes("records.csv"));
});

test("validation supports practical native fields including checkbox", () => {
  const spec = studio.validate({
    name: "متابعة المهام",
    pages: ["الرئيسية", "المهام"],
    fields: [
      { name: "العنوان", type: "text" },
      { name: "موعد التنفيذ", type: "time" },
      { name: "مكتملة", type: "checkbox" },
      { name: "رابط", type: "url" }
    ],
    login: false
  });
  assert.deepEqual(spec.fields.map(field => field.type), ["text", "time", "checkbox", "url"]);
});

test("generated app renders checkbox state and persists its boolean value", () => {
  const html = studio.render({
    name: "المهام",
    pages: ["الرئيسية", "المهام"],
    fields: [{ name: "مكتملة", type: "checkbox" }],
    login: false
  });
  assert.match(html, /type="checkbox"/);
  assert.match(html, /el\.checked/);
});

test("generated multi-page apps isolate records and retain legacy single-list data", () => {
  const html = studio.render({
    name: "إدارة المتجر",
    pages: ["الرئيسية", "المنتجات", "الطلبات"],
    fields: [{ name: "الاسم", type: "text" }],
    login: false
  });
  assert.match(html, /pageRows=\{\}/);
  assert.match(html, /pageRows\[String\(page\)\]=rows/);
  assert.match(html, /restoreData\(data\)/);
  assert.match(html, /Array\.isArray\(data\)/);
  assert.match(html, /JSON\.stringify\(\{pages:pageRows,rows\}\)/);
  assert.match(html, /Object\.entries\(pageRows\)\.flatMap/);
  assert.match(html, /allRows\.length/);
  assert.match(html, /pages:pageRows/);
  assert.match(html, /Object\.entries\(sourcePages\)/);
  assert.match(html, /beforePages=pageRows/);
});

test("failed record mutations restore both the active rows and page cache", () => {
  const html = studio.render(studio.defaults(), "", "project-123");
  assert.equal((html.match(/rows=before;pageRows\[String\(page\)\]=rows/g) || []).length, 2);
});

\ntest("program studio requires Groq and exposes clarification plus ZIP export",()=>{const page=fs.readFileSync(path.join(__dirname,"..","program-studio.html"),"utf8");assert.match(page,/routed\.provider!==["']Groq["']/);assert.match(page,/routed\.result\?\.provider!==["']Groq["']/);assert.match(page,/clarificationQuestion/);assert.match(page,/sendClarification/);assert.match(page,/makeStoredZip/);assert.match(page,/records\.json/);assert.match(page,/id="exportZip"/);});
