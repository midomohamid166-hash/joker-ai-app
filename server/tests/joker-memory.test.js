import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const source = await readFile(new URL("../../joker-memory.js", import.meta.url), "utf8");
function makeMemory(seed) {
  const data = new Map(seed ? [["joker.memory.v1", seed]] : []);
  const storage = {
    getItem(key) { return data.has(key) ? data.get(key) : null; },
    setItem(key, value) { data.set(key, value); },
    removeItem(key) { data.delete(key); }
  };
  const context = { localStorage: storage, Math, Date, Set, JSON, Object, String, Error };
  context.globalThis = context;
  vm.runInNewContext(source, context, { filename: "joker-memory.js" });
  return { memory: context.JokerMemory.create({ storage, now: () => 1700000000000 }), storage };
}

test("starts with an empty local memory", () => {
  const { memory } = makeMemory();
  assert.deepEqual(memory.list(), []);
  assert.equal(memory.contextFor("أي شيء"), "");
});

test("saves an explicit note and keeps it local", () => {
  const { memory, storage } = makeMemory();
  const item = memory.remember("المشروع يستخدم Groq ويجب ألا يدفع اشتراكات");
  assert.match(item.id, /^mem-/);
  assert.match(storage.getItem("joker.memory.v1"), /Groq/);
  assert.equal(memory.list().length, 1);
});

test("deduplicates notes ignoring case and extra spaces", () => {
  const { memory } = makeMemory();
  const first = memory.remember("Joker   uses Groq");
  const second = memory.remember("joker uses groq");
  assert.equal(second.id, first.id);
  assert.equal(second.duplicate, true);
  assert.equal(memory.list().length, 1);
});

test("search ranks matching memories and returns relevant context", () => {
  const { memory } = makeMemory();
  memory.remember("المشروع يستخدم Groq للردود");
  memory.remember("لون الواجهة بنفسجي وذهبي");
  const results = memory.search("Groq المشروع");
  assert.equal(results[0].text, "المشروع يستخدم Groq للردود");
  assert.match(memory.contextFor("Groq"), /المشروع يستخدم Groq/);
});

test("does not return unrelated notes", () => {
  const { memory } = makeMemory();
  memory.remember("ألوان جوكر بنفسجي وذهبي");
  assert.equal(memory.contextFor("موعد طبي"), "");
});

test("limits saved note size and total memory count", () => {
  const { memory } = makeMemory();
  const saved = memory.remember("x".repeat(3000));
  assert.equal(saved.text.length, 2000);
  for (let i = 0; i < 110; i++) memory.remember("ملاحظة رقم " + i);
  assert.equal(memory.list(100).length, 100);
});

test("recovers safely from corrupt storage", () => {
  const { memory } = makeMemory("{not-json");
  assert.deepEqual(memory.list(), []);
  assert.equal(memory.remember("معلومة جديدة").text, "معلومة جديدة");
});

test("supports deleting one item and clearing memory", () => {
  const { memory } = makeMemory();
  const a = memory.remember("معلومة أولى");
  memory.remember("معلومة ثانية");
  assert.equal(memory.remove(a.id), true);
  assert.equal(memory.list().length, 1);
  assert.equal(memory.clear(), true);
  assert.equal(memory.list().length, 0);
});

test("parses only explicit memory commands", () => {
  const { memory } = makeMemory();
  assert.deepEqual(memory.parseCommand("احفظ في ذاكرة جوكر: لا تدفع فلوس"), { type: "remember", text: "لا تدفع فلوس" });
  assert.deepEqual(memory.parseCommand("ابحث في ذاكرة جوكر: مشروع Groq"), { type: "search", query: "مشروع Groq" });
  assert.deepEqual(memory.parseCommand("اسأل ذاكرتي: ما مزود الذكاء؟"), { type: "ask", query: "ما مزود الذكاء؟" });
  assert.deepEqual(memory.parseCommand("اعرض ذاكرة جوكر"), { type: "list" });
  assert.equal(memory.parseCommand("خلي بالك من الموضوع"), null);
});
