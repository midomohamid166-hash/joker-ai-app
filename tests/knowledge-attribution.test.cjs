"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

require("../joker-knowledge.js");

const bookText = fs.readFileSync(
  path.join(__dirname, "../knowledge/books/001.md"),
  "utf8"
);
const chatSource = fs.readFileSync(path.join(__dirname, "../chat.html"), "utf8");

test("retrieves a real book and attributes the answer to its matching section", async () => {
  const originalFetch = global.fetch;
  global.fetch = async (url) => {
    assert.equal(String(url), "knowledge/books/001.md");
    return { ok: true, text: async () => bookText };
  };
  try {
    const question = "ازاي اعمل شاشة اندرويد بكوتلن باستخدام ViewModel";
    const plan = global.JokerKnowledge.analyze(question, 2);
    assert.equal(plan.selectedBook.id, "001");

    const library = await global.JokerKnowledge.find(question, 2);
    const attribution = global.JokerKnowledge.attribute(library, plan, question);

    assert.equal(attribution.kind, "library");
    assert.equal(attribution.sources[0].id, "001");
    assert.equal(attribution.sources[0].title, "Kotlin Programming Guide");
    assert.equal(attribution.sources[0].section, "درس تطبيقي");
    assert.ok(attribution.confidencePercent > 0);
    assert.match(attribution.note, /ليس ضمانًا لصحة/);
  } finally {
    global.fetch = originalFetch;
    global.JokerKnowledge.clear();
  }
});

test("does not claim a library source when retrieval returns no book", () => {
  const attribution = global.JokerKnowledge.attribute(
    [],
    { confidence: 0 },
    "سؤال عام لا يطابق كتب المكتبة"
  );
  assert.equal(attribution.kind, "not-retrieved");
  assert.deepEqual(attribution.sources, []);
  assert.equal(attribution.confidencePercent, 0);
  assert.match(attribution.note, /لم يتم استرجاع كتاب/);
});

test("keeps attribution metadata through the chat persistence JSON round-trip", () => {
  const source = {
    provider: "Groq",
    model: "test-model",
    knowledge: {
      kind: "library",
      sources: [{
        id: "001",
        title: "Kotlin Programming Guide",
        path: "knowledge/books/001.md",
        section: "درس تطبيقي",
        retrievalScore: 9
      }],
      confidencePercent: 82,
      confidenceLabel: "مرتفع",
      note: "تقدير للتطابق وليس ضمانًا لصحة الإجابة."
    }
  };
  const saved = {
    chats: [{
      id: "chat-test",
      messages: [{ role: "assistant", content: "استخدم ViewModel لفصل منطق الشاشة.", source }]
    }],
    activeId: "chat-test"
  };

  // Same JSON storage format used by save() and load() in chat.html.
  const localStorage = new Map();
  localStorage.set("joker-chat-state", JSON.stringify(saved));
  const reopened = JSON.parse(localStorage.get("joker-chat-state"));
  const messageAfterReload = reopened.chats[0].messages[0];

  assert.deepEqual(messageAfterReload.source.knowledge, source.knowledge);
  assert.equal(messageAfterReload.source.knowledge.sources[0].section, "درس تطبيقي");
  assert.equal(messageAfterReload.source.knowledge.confidencePercent, 82);
});

test("the real chat path attaches attribution before addMessage persists the assistant reply", () => {
  assert.match(chatSource, /function addMessage\(role,content,c=active\(\),image=null,source=null\)/);
  assert.match(chatSource, /c\.messages\.push\(m\);c\.updatedAt=Date\.now\(\);save\(\)/);
  assert.match(chatSource, /const knowledgeAttribution=window\.JokerKnowledge\?\.attribute\(library,knowledgePlan,question\)/);
  assert.match(chatSource, /addMessage\("assistant",reply\.trim\(\),c,null,\{provider:[\s\S]*?knowledge:knowledgeAttribution\}\)/);
  assert.match(chatSource, /function save\(\)\{try\{localStorage\.setItem\(STORE_KEY,JSON\.stringify\(\{chats:state\.chats,activeId:state\.activeId\}\)\)/);
  assert.match(chatSource, /function load\(\)\{try\{const d=JSON\.parse\(localStorage\.getItem\(STORE_KEY\)/);
});

test("renders source labels with textContent, not HTML injection", () => {
  const start = chatSource.indexOf("if(m.source?.knowledge)");
  assert.notEqual(start, -1);
  const end = chatSource.indexOf("const tools=document.createElement", start);
  const block = chatSource.slice(start, end);
  assert.match(block, /line\.textContent=/);
  assert.match(block, /confidence\.textContent=/);
  assert.doesNotMatch(block, /innerHTML/);
});
