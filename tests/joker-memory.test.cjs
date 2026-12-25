const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function createMemory() {
  const values = new Map();
  const storage = {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
  const sandbox = { localStorage: storage, console, Date, Math, Set, JSON, String, Error };
  sandbox.globalThis = sandbox;
  const source = fs.readFileSync(path.join(__dirname, "..", "joker-memory.js"), "utf8");
  vm.runInNewContext(source, sandbox, { filename: "joker-memory.js" });
  let clock = 1000;
  return { memory: sandbox.JokerMemory.create({ storage, now: () => ++clock }), storage };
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
