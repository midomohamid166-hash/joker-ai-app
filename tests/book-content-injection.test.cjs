const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const handler = require("../api/chat.js");

function response() {
  return { statusCode: 200, body: null, headers: {}, setHeader(k,v){this.headers[k]=v;}, status(n){this.statusCode=n;return this;}, json(v){this.body=v;return this;} };
}

for (const book of [
  { id: 165, path: "knowledge/books/165.md", question: "من محتوى الكتاب 165 نفسه: ما أول خطوة عملية وما ترتيب أقسامه؟", expected: ["هندسة الأمن", "نمذجة التهديدات", "حدود الثقة"] }
]) {
  for (const persona of ["helpful", "mimo"]) {
    test("server injects actual book " + book.id + " file into " + persona + " provider prompt", async () => {
      const oldFetch = global.fetch;
      const oldKey = process.env.GROQ_API_KEY;
      const document = fs.readFileSync(path.join(__dirname, "..", book.path), "utf8").trim();
      let sent = null;
      process.env.GROQ_API_KEY = "gsk_test_book_context";
      global.fetch = async (_url, options) => {
        sent = JSON.parse(options.body);
        return { ok: true, status: 200, headers: { get: () => null }, text: async () => JSON.stringify({ choices: [{ message: { content: "رد اختبار" } }] }) };
      };
      try {
        const res = response();
        await handler({ method: "POST", body: { persona, messages: [{ role: "user", content: book.question }] } }, res);
        assert.equal(res.statusCode, 200);
        assert.equal(res.body.provider, "Groq");
        assert.equal(res.body.learning_reference.id, book.id);
        assert.equal(res.body.learning_reference.path, book.path);
        assert.ok(sent.messages[0].content.includes("محتوى الكتاب الأصلي المسترجع من ملف المشروع"));
        assert.ok(sent.messages[0].content.includes(document.slice(0, 250)));
        for (const phrase of book.expected) assert.ok(sent.messages[0].content.includes(phrase), "missing source phrase: " + phrase);
        assert.ok(sent.messages[0].content.includes(persona === "mimo" ? "أنت Mimo" : "أنت Joker"));
        assert.equal(res.body.reply, "رد اختبار");
        assert.equal(JSON.stringify(res.body).includes("gsk_test_book_context"), false);
      } finally {
        global.fetch = oldFetch;
        if (oldKey === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = oldKey;
      }
    });
  }
}


require("../knowledge/books/catalog.js");
require("../joker-learning.js");
test("Excluded books 180, 200 cannot be retrieved",()=>{
 const learning=globalThis.JokerLearning;
 for(const id of [180,200]){
  assert.equal(learning.books().some(b=>b.id===id),false);
  assert.equal(learning.bookFor("book "+id),null);
 }
});
