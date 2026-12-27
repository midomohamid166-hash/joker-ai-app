const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const learning = fs.readFileSync(new URL("../joker-learning.js", import.meta.url), "utf8");
const book = fs.readFileSync(new URL("../docs/books/174-e-commerce-store-order-management.md", import.meta.url), "utf8");
const sandbox = fs.readFileSync(new URL("../store-sandbox-payment.js", import.meta.url), "utf8");

test("Joker Learning registers Book 174 and maps commerce prompts", () => {
  const context = {};
  vm.runInNewContext(learning, context);
  const api = context.JokerLearning;
  assert.equal(api.version, 2);
  assert.equal(api.bookFor("متجر وطلبات ومخزون").id, 174);
  assert.match(api.contextFor("إدارة المتجر والطلبات"), /174 — E-Commerce Store/);
  assert.equal(api.books().length, 1);
  assert.equal(api.books()[0].sections.length, 12);
});

test("Book 174 has all named sections and the sandbox example", () => {
  for (const heading of ["نطاق المتجر ودورة الشراء","كتالوج المنتجات ودورة حياة المنتج","المخزون والحجز الذري","السلة والمزامنة","بيانات العميل والتحقق من المدخلات","إنشاء الطلب ونموذج الحالات","أمن قاعدة البيانات وملكية السجلات","الدفع وبيئة Sandbox","منع التكرار والموثوقية","إدارة البائع والوفاء بالطلب","تجربة الهاتف وإمكانية الوصول","الاختبارات ومعايير القبول"]) assert.ok(book.includes("### "+heading), "Missing section: "+heading);
  assert.match(book, /لا توجد بوابة دفع أو عملية مالية فعلية/);
  assert.match(book, /Declined/);
  assert.match(book, /Cancelled/);
  assert.match(book, /Approved/);
});

test("Sandbox helper is local-only and has no real payment provider or card fields", () => {
  assert.match(sandbox, /Sandbox/);
  assert.doesNotMatch(sandbox, /stripe|paypal|checkout\.com|cardNumber|cvv|secret_key/i);
  assert.match(sandbox, /declined/);
  assert.match(sandbox, /cancelled/);
  assert.match(sandbox, /approved/);
});
