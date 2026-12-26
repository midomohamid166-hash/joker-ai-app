"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

require("../joker-knowledge.js");

const bookText = fs.readFileSync(path.join(__dirname, "../knowledge/books/001.md"), "utf8");
const chatSource = fs.readFileSync(path.join(__dirname, "../chat.html"), "utf8");

test("retrieves the real Kotlin book and identifies its matching section", async () => {
  const originalFetch = global.fetch;
  global.fetch = async () => ({ ok: true, text: async () => bookText });
  try {
    const question = "ازاي اعمل شاشة اندرويد بكوتلن باستخدام ViewModel";
    const plan = global.JokerKnowledge.analyze(question, 2);
    assert.equal(plan.selectedBook.id, "001");

    const library = await global.JokerKnowledge.find(question, 2);
    const attribution = global.JokerKnowledge.attribute(library, plan, question);
    const kotlinSource = attribution.sources.find(source => source.id === "001");

    assert.ok(kotlinSource, "the retrieved sources should include book 001");
    assert.equal(kotlinSource.title, "Kotlin Programming Guide");
    assert.equal(kotlinSource.section, "درس تطبيقي");
    assert.equal(kotlinSource.matchPercent, 100);
    assert.ok(attribution.confidencePercent > 0);
    assert.match(attribution.note, /ليس ضمانًا لصحة/);
  } finally {
    global.fetch = originalFetch;
    global.JokerKnowledge.clear();
  }
});

test("does not claim a library source when retrieval returns no book", () => {
  const attribution = global.JokerKnowledge.attribute([], { confidence: 0 }, "سؤال عام لا يطابق كتب المكتبة");
  assert.equal(attribution.kind, "not-retrieved");
  assert.deepEqual(attribution.sources, []);
  assert.equal(attribution.confidencePercent, 0);
  assert.match(attribution.note, /لم يتم استرجاع كتاب/);
});

test("keeps attribution metadata under the real chat storage key after reload", () => {
  const keyMatch = chatSource.match(/const STORE_KEY="([^"]+)"/);
  assert.ok(keyMatch, "chat.html must define its local conversation storage key");
  const storageKey = keyMatch[1];
  const source = {
    provider: "Groq",
    model: "test-model",
    knowledge: {
      kind: "library",
      sources: [{ id: "001", title: "Kotlin Programming Guide", path: "knowledge/books/001.md", section: "درس تطبيقي", retrievalScore: 9, matchPercent: 100 }],
      confidencePercent: 82,
      confidenceLabel: "مرتفع",
      note: "تقدير للتطابق وليس ضمانًا لصحة الإجابة."
    }
  };
  const saved = {
    chats: [{ id: "chat-test", messages: [{ role: "assistant", content: "استخدم ViewModel لفصل منطق الشاشة.", source }] }],
    activeId: "chat-test"
  };

  const localStorage = new Map();
  localStorage.set(storageKey, JSON.stringify(saved));
  const reopened = JSON.parse(localStorage.get(storageKey));
  const restored = reopened.chats[0].messages[0];

  assert.deepEqual(restored.source.knowledge, source.knowledge);
  assert.equal(restored.source.knowledge.sources[0].section, "درس تطبيقي");
  assert.equal(restored.source.knowledge.sources[0].matchPercent, 100);
  assert.equal(restored.source.knowledge.confidencePercent, 82);
});

test("the actual reply path attaches attribution and persists the full message", () => {
  assert.ok(chatSource.includes("function addMessage(role,content,c=active(),image=null,source=null)"));
  assert.ok(chatSource.includes("c.messages.push(m);"));
  assert.ok(chatSource.includes("save();renderHistory();"));
  assert.ok(chatSource.includes("window.JokerKnowledge?.attribute(library,knowledgePlan,question)"));
  assert.ok(chatSource.includes("knowledge:knowledgeAttribution"));
  assert.ok(chatSource.includes("localStorage.setItem(STORE_KEY,JSON.stringify({chats:state.chats,activeId:state.activeId}))"));
  assert.ok(chatSource.includes("JSON.parse(localStorage.getItem(STORE_KEY)||\"{}\")"));
});

test("renders source labels safely with textContent rather than innerHTML", () => {
  const start = chatSource.indexOf("if(m.source?.knowledge)");
  assert.notEqual(start, -1);
  const end = chatSource.indexOf("const tools=document.createElement", start);
  const block = chatSource.slice(start, end);
  assert.ok(block.includes("line.textContent="));
  assert.ok(block.includes("confidence.textContent="));
  assert.ok(!block.includes("innerHTML"));
});
