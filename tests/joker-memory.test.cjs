const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function createMemory(learning) {
  const values = new Map();
  const storage = {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
  const source = fs.readFileSync(path.join(__dirname, "..", "joker-memory.js"), "utf8");
  let clock = 1000;
  function openFreshPage() {
    const sandbox = { localStorage: storage, console, Date, Math, Set, JSON, String, Error, JokerLearning: learning };
    sandbox.globalThis = sandbox;
    vm.runInNewContext(source, sandbox, { filename: "joker-memory.js" });
    return sandbox.JokerMemory.create({ storage, now: () => ++clock });
  }
  return { memory: openFreshPage(), storage, reopen: openFreshPage };
}

test("remembers and lists Arabic notes", () => {
  const { memory } = createMemory();
  const saved = memory.remember("المشروع اسمه جوكر ويعمل على فرع التطوير");
  assert.ok(saved && saved.id);
  assert.match(memory.list()[0].text, /جوكر/);
});

test("searches Arabic words and returns relevant context", () => {
  const { memory } = createMemory();
  memory.remember("المشروع اسمه جوكر ويعمل على فرع التطوير");
  const results = memory.search("جوكر التطوير");
  assert.equal(results.length, 1);
  assert.match(memory.contextFor("جوكر", 3), /ذاكرة جوكر المحلية/);
});

test("deduplicates identical notes", () => {
  const { memory } = createMemory();
  memory.remember("تفضيل الواجهة الداكنة");
  const duplicate = memory.remember("  تفضيل الواجهة الداكنة  ");
  assert.equal(memory.list().length, 1);
  assert.equal(duplicate.duplicate, true);
});

test("supports remove and clear", () => {
  const { memory } = createMemory();
  const first = memory.remember("معلومة أولى");
  memory.remember("معلومة ثانية");
  assert.equal(memory.remove(first.id), true);
  assert.equal(memory.list().length, 1);
  assert.equal(memory.clear(), true);
  assert.equal(memory.list().length, 0);
});

test("parses explicit memory commands", () => {
  const { memory } = createMemory();
  assert.equal(memory.parseCommand("احفظ في ذاكرة جوكر: اختبر كل ميزة").type, "remember");
  assert.equal(memory.parseCommand("اعرض ذاكرة جوكر").type, "list");
  assert.equal(memory.parseCommand("ابحث في ذاكرة جوكر: الاختبارات").type, "search");
  assert.equal(memory.parseCommand("اسأل ذاكرتي: ما الذي حفظته؟").type, "ask");
  assert.equal(memory.parseCommand("مرحبا يا جوكر"), null);
});


test("keeps explicitly saved notes after closing and reopening a fresh page context", () => {
  const { memory, reopen } = createMemory();
  memory.remember("رمز المشروع التجريبي هو نسر-742");
  const afterReload = reopen();
  assert.equal(afterReload.search("رمز المشروع التجريبي").length, 1);
  assert.match(afterReload.contextFor("ما رمز المشروع؟"), /نسر-742/);
  assert.equal(afterReload.list()[0].text, "رمز المشروع التجريبي هو نسر-742");
});

test("does not inject unrelated notes into a memory question", () => {
  const { memory } = createMemory();
  memory.remember("المشروع يستخدم Groq للردود");
  memory.remember("اختبار العمل دون إنترنت نجح");
  const context = memory.contextFor("ما هو Groq في المشروع؟");
  assert.match(context, /المشروع يستخدم Groq للردود/);
  assert.doesNotMatch(context, /اختبار العمل دون إنترنت نجح/);
});

test("recovers safely from corrupted local storage", () => {
  const { memory, storage } = createMemory();
  storage.setItem("joker.memory.v1", "{broken json");
  assert.equal(Array.from(memory.list()).length, 0);
  assert.equal(Array.from(memory.search("أي شيء")).length, 0);
  assert.equal(memory.remember("معلومة بعد تلف التخزين").text, "معلومة بعد تلف التخزين");
});



test("Joker project decisions and actual book catalog survive closing and opening a new page context", () => {
  const learningSandbox = { console, Math, Set, Map, Array, String, Number, Object, RegExp };
  learningSandbox.globalThis = learningSandbox;
  const catalogSource = fs.readFileSync(path.join(__dirname, "..", "knowledge", "books", "catalog.js"), "utf8");
  vm.runInNewContext(catalogSource, learningSandbox, { filename: "knowledge/books/catalog.js" });
  const learningSource = fs.readFileSync(path.join(__dirname, "..", "joker-learning.js"), "utf8");
  vm.runInNewContext(learningSource, learningSandbox, { filename: "joker-learning.js" });
  const learning = learningSandbox.JokerLearning;
  assert.ok(learning, "real JokerLearning catalog must load");
  const books = learning.books();
  const ids = books.map(book => Number(book.id)).sort((a, b) => a - b);
  assert.equal(books.length, 165);
  assert.equal(ids.includes(166), false);
  assert.equal(ids.includes(174), false);
  assert.equal(ids.includes(210), false);

  const { memory, reopen } = createMemory(learning);
  const snapshot = {
    project: "Joker AI تطبيق ذكاء اصطناعي متكامل، والمحادثة وصانع البرامج والألعاب والمتجر واستوديوهات الصور والفيديو ومحرك المعرفة.",
    decisions: [
      { key: "development-safety", text: "التطوير على feature/joker-full-upgrade والفروع المؤقتة فقط؛ ممنوع main وProduction." },
      { key: "providers", text: "الأولوية لمزوّد Groq باستخدام مفاتيح البيئة الموجودة، مع Gemini Flash-Lite كبديل؛ لا مفتاح OpenAI مدفوع دون موافقة." },
      { key: "build-quality", text: "بناء البرامج والألعاب كاملًا بعد اتفاق واضح واختبار كل وظيفة." },
      { key: "store", text: "المتجر رقمي للألعاب والتطبيقات والبرامج، والمرحلة التجريبية بلا دفع حقيقي." }
    ],
    books: "فهرس JokerLearning الفعلي: " + books.length + " كتابًا؛ المعرّفات المعتمدة 1–165؛ المستبعدة بعد 165. كتاب 166 لم يُنشأ."
  };
  assert.equal(memory.rememberProjectSnapshot(snapshot).length, 6);

  // A new VM represents a closed page and a newly opened page sharing only browser localStorage.
  const afterReopen = reopen();
  const saved = afterReopen.list(30);
  assert.equal(saved.filter(item => item.kind === "project").length, 1);
  assert.equal(saved.filter(item => item.kind === "decision").length, 4);
  assert.equal(saved.filter(item => item.kind === "book").length, 1);
  assert.match(afterReopen.contextFor("ما هو مشروع Joker؟"), /تطبيق ذكاء اصطناعي متكامل/);
  assert.match(afterReopen.contextFor("قرارات التطوير Groq وProduction"), /ممنوع main وProduction/);
  assert.match(afterReopen.contextFor("Groq Gemini"), /الأولوية لمزوّد Groq باستخدام مفاتيح البيئة الموجودة، مع Gemini Flash-Lite كبديل/);
  assert.match(afterReopen.contextFor("فهرس الكتب"), /165 كتابًا/);
  assert.equal(books.some(book => Number(book.id) === 174), false);
});

test("chat startup refreshes the project snapshot from the real JokerLearning catalog", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "chat.html"), "utf8");
  assert.ok(html.indexOf('<script src="./joker-learning.js"></script>') < html.indexOf("JokerLearning?.books"), "JokerLearning must load before the project book catalog is read");
  assert.match(html, /jokerMemory\?\.rememberProjectSnapshot\(/);
  assert.match(html, /jokerMissingBookIds/);
  assert.match(html, /Groq باستخدام مفاتيح البيئة الموجودة، مع Gemini Flash-Lite كبديل/);
  assert.match(html, /ممنوع تعديل main أو Production/);
});

test("chat page loads the memory engine and injects relevant saved context", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "chat.html"), "utf8");
  assert.match(html, /<script src="\.\/joker-memory\.js"><\/script>/);
  assert.match(html, /window\.JokerMemory\?\.create\(\)/);
  assert.match(html, /jokerMemory\?\.contextFor\(prompt,3\)/);
  assert.match(html, /حفظت المعلومة في ذاكرة جوكر المحلية على هذا الجهاز/);
});


test("search matches Arabic with diacritics, tatweel and alef variants", () => {
  const { memory, reopen } = createMemory();
  memory.remember("إدارة المَشْرُوع محفوظة");
  assert.equal(memory.search("ادارة المشروع").length, 1);
  assert.equal(reopen().search("إدارة المـشروع").length, 1);
  assert.equal(memory.search("مختلف").length, 0);
});
