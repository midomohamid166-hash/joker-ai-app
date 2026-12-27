const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const learning = fs.readFileSync(path.join(__dirname, "../joker-learning.js"), "utf8");
const book = fs.readFileSync(path.join(__dirname, "../docs/books/174-e-commerce-store-order-management.md"), "utf8");
const sandbox = fs.readFileSync(path.join(__dirname, "../store-sandbox-payment.js"), "utf8");
const storePage = fs.readFileSync(path.join(__dirname, "../store.html"), "utf8");

test("Joker Learning registers Book 174 and maps commerce prompts", () => {
  const context = {};
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  assert.equal(api.version, 2);
  assert.equal(api.bookFor("متجر وطلبات ومخزون").id, 174);
  assert.match(api.contextFor("إدارة المتجر والطلبات"), /174 — E-Commerce Store/);
  assert.equal(api.books().length, 5);
  assert.equal(api.bookFor("لوحة الإدارة والصلاحيات وسير العمل").id, 175);
  assert.equal(api.books().find(book => book.id === 175).sections.length, 12);
  assert.equal(api.bookFor("مزامنة دون اتصال").id, 176);
  assert.equal(api.books().find(book => book.id === 176).sections.length, 12);
  assert.equal(api.bookFor("إشعارات فورية وتسليم الأحداث").id, 177);
  assert.equal(api.books().find(book => book.id === 177).sections.length, 12);
  assert.equal(api.bookFor("CI/CD وتجهيز إصدار وتراجع").id, 178);
  assert.equal(api.books().find(book => book.id === 178).sections.length, 12);
  assert.equal(api.books()[0].sections.length, 12);
});

test("Book 174 has all named sections and the sandbox example", () => {
  for (const [index,heading] of ["نطاق المتجر ودورة الشراء","كتالوج المنتجات ودورة حياة المنتج","المخزون والحجز الذري","السلة والمزامنة","بيانات العميل والتحقق من المدخلات","إنشاء الطلب ونموذج الحالات","أمن قاعدة البيانات وملكية السجلات","الدفع وبيئة Sandbox","منع التكرار والموثوقية","إدارة البائع والوفاء بالطلب","تجربة الهاتف وإمكانية الوصول","الاختبارات ومعايير القبول"].entries()) assert.ok(book.includes("### "+(index+1)+". "+heading), "Missing section: "+heading);
  assert.match(book, /لا توجد بوابة دفع أو عملية مالية فعلية/);
  assert.match(book, /Declined/);
  assert.match(book, /Cancelled/);
  assert.match(book, /Approved/);
});

test("Sandbox helper is local-only and has no real payment provider or card fields", () => {
  assert.ok(storePage.includes("store-sandbox-payment.js"), "Store page must load the Sandbox helper");
  assert.match(sandbox, /Sandbox/);
  assert.doesNotMatch(sandbox, /stripe|paypal|checkout\.com|cardNumber|cvv|secret_key/i);
  assert.match(sandbox, /declined/);
  assert.match(sandbox, /cancelled/);
  assert.match(sandbox, /approved/);
});
