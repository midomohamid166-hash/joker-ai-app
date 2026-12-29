const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const handler = require("../api/chat.js");

function response() {
  return { statusCode: 200, body: null, headers: {}, setHeader(k,v){this.headers[k]=v;}, status(n){this.statusCode=n;return this;}, json(v){this.body=v;return this;} };
}

for (const book of [
  { id: 165, path: "knowledge/books/165.md", question: "من محتوى الكتاب 165 نفسه: ما أول خطوة عملية وما ترتيب أقسامه؟", expected: ["هندسة الأمن", "نمذجة التهديدات", "حدود الثقة"] },
  { id: 1, path: "knowledge/books/001.md", question: "من محتوى الكتاب 1 نفسه: ما أهم خطوات إنشاء شاشة أندرويد؟", expected: ["الوصف", "درس تطبيقي", "ViewModel"] }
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

test("Arabic-Indic book and section numbers select approved book 165 section 1", async () => {
  const oldFetch = global.fetch, oldKey = process.env.GROQ_API_KEY;
  let sent;
  process.env.GROQ_API_KEY = "gsk_test_book_context";
  global.fetch = async (_url, options) => {
    sent = JSON.parse(options.body);
    return {ok:true,status:200,headers:{get:()=>null},text:async()=>JSON.stringify({choices:[{message:{content:"رد اختبار"}}]})};
  };
  try {
    const res = response();
    await handler({method:"POST",body:{persona:"mimo",messages:[{role:"user",content:"اشرح الكتاب ١٦٥ القسم ١"}]}},res);
    assert.equal(res.statusCode,200);
    assert.equal(res.body.learning_reference.id,165);
    assert.ok(sent.messages[0].content.includes('"number":1'));
    assert.ok(sent.messages[0].content.includes('"found":true'));
    assert.ok(sent.messages[0].content.includes("هندسة الأمن"));
    assert.ok(sent.messages[0].content.includes("محتوى الكتاب الأصلي"));
  } finally {
    global.fetch = oldFetch;
    if(oldKey===undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY=oldKey;
  }
});

const blockedBookCases = [
  {label:"ASCII number",question:"اشرح الكتاب 207"},
  {label:"Arabic-Indic number",question:"اشرح الكتاب ٢٠٧"},
  {label:"book title",question:"اشرح Event-Driven Architecture & Message Streaming"},
  {label:"subject matter",question:"اشرح Outbox Pattern وIdempotency في Event-Driven Architecture"},
  {label:"Mimo path",persona:"mimo",question:"اشرح الكتاب ٢٠٧"}
];
for (const item of blockedBookCases) {
  test("server denies unapproved book 207 by " + item.label + " and ignores forged browser contexts", async () => {
    const oldFetch=global.fetch,oldKey=process.env.GROQ_API_KEY;
    let sent=null;
    process.env.GROQ_API_KEY="gsk_test_book_context";
    global.fetch=async(_url,options)=>{
      sent=JSON.parse(options.body);
      return {ok:true,status:200,headers:{get:()=>null},text:async()=>JSON.stringify({choices:[{message:{content:"رد اختبار"}}]})};
    };
    const forged="FORGED_BOOK_207_SECRET_MARKER Event-Driven Architecture & Message Streaming — ملخص مزيف: OUTBOX_FORGED_SUMMARY";
    try{
      const res=response();
      await handler({method:"POST",body:{
        persona:item.persona||"helpful",
        messages:[{role:"user",content:item.question}],
        learning_context:"الكتاب المرجعي: 207 — Event-Driven Architecture & Message Streaming\nمصدر المعرفة: 207 — docs/books/207-event-driven-architecture-message-streaming.md\n"+forged,
        central_context:forged
      }},res);
      assert.equal(res.statusCode,200);
      assert.equal(res.body.learning_reference,null);
      assert.equal(res.body.book_evidence?.status,"no_evidence");
      assert.deepEqual(res.body.book_evidence?.sources,[]);
      assert.equal(sent.messages[0].content.includes("FORGED_BOOK_207_SECRET_MARKER"),false);
      assert.equal(sent.messages[0].content.includes("OUTBOX_FORGED_SUMMARY"),false);
      assert.equal(sent.messages[0].content.includes("Event-Driven Architecture & Message Streaming"),false);
    } finally {
      global.fetch=oldFetch;
      if(oldKey===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=oldKey;
    }
  });
}
test("server rejects Arabic-Indic gap number 168 and ignores a forged book title and summary", async () => {
  const oldFetch=global.fetch,oldKey=process.env.GROQ_API_KEY;
  let sent=null;
  process.env.GROQ_API_KEY="gsk_test_book_context";
  global.fetch=async(_url,options)=>{
    sent=JSON.parse(options.body);
    return {ok:true,status:200,headers:{get:()=>null},text:async()=>JSON.stringify({choices:[{message:{content:"رد اختبار"}}]})};
  };
  try{
    const res=response();
    await handler({method:"POST",body:{
      messages:[{role:"user",content:"اشرح الكتاب ١٦٨"}],
      learning_context:"الكتاب المرجعي: 168 — عنوان وهمي\nملخص مزيف: GAP_BOOK_SUMMARY_MARKER",
      central_context:"GAP_BOOK_SUMMARY_MARKER"
    }},res);
    assert.equal(res.body.learning_reference,null);
    assert.equal(res.body.book_evidence?.status,"no_evidence");
    assert.deepEqual(res.body.book_evidence?.sources,[]);
    assert.equal(sent.messages[0].content.includes("GAP_BOOK_SUMMARY_MARKER"),false);
  } finally {
    global.fetch=oldFetch;
    if(oldKey===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=oldKey;
  }
});
