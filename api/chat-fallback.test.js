const test = require("node:test");
const assert = require("node:assert/strict");
const handler = require("./chat.js");

test("same-origin chat falls back to Gemini when Groq is throttled", async (t) => {
  const names = Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\d+)?$/.test(k));
  const saved = Object.fromEntries(names.map(k => [k, process.env[k]]));
  for (const k of names) delete process.env[k];
  process.env.GROQ_API_KEY = "test-groq";
  process.env.GEMINI_API_KEY = "test-gemini";
  t.after(() => {
    for (const k of names) delete process.env[k];
    Object.assign(process.env, saved);
  });
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    calls.push(String(url));
    if (String(url).includes("api.groq.com"))
      return new Response(JSON.stringify({error:{message:"Rate limited"}}), {status:429,headers:{"retry-after":"30"}});
    return new Response(JSON.stringify({candidates:[{content:{parts:[{text:"Hello"}]}}]}), {status:200});
  });
  const res = {code:0, body:null, setHeader(){}, status(n){this.code=n;return this;}, json(v){this.body=v;return this;}};
  await handler({method:"POST",headers:{},body:{message:"Hi"}},res);
  assert.equal(res.code,200);
  assert.equal(res.body.provider,"Gemini");
  assert.equal(res.body.reply,"Hello");
  assert.ok(calls.some(u=>u.includes("api.groq.com")));
  assert.ok(calls.some(u=>u.includes("generativelanguage.googleapis.com")));
});


test("Groq key pool rotates in bounded batches so configured keys all get a turn", async (t) => {
  const names = Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\d+)?$/.test(k));
  const saved = Object.fromEntries(names.map(k => [k, process.env[k]]));
  for (const k of names) delete process.env[k];
  process.env.GROQ_API_KEY = "test-groq-0";
  process.env.GROQ_API_KEY_1 = "test-groq-1";
  process.env.GROQ_API_KEY_2 = "test-groq-2";
  process.env.GROQ_API_KEY_3 = "test-groq-3";
  t.after(() => {
    for (const k of Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\d+)?$/.test(k))) delete process.env[k];
    Object.assign(process.env, saved);
  });
  const seen = [];
  t.mock.method(globalThis, "fetch", async (_url, options = {}) => {
    seen.push(options.headers?.Authorization || "");
    return new Response(JSON.stringify({ error: { message: "Rate limited" } }), { status: 429, headers: { "retry-after": "0" } });
  });
  for (let i = 0; i < 3; i++) {
    const res = { code: 0, body: null, setHeader() {}, status(n) { this.code = n; return this; }, json(v) { this.body = v; return this; } };
    await handler({ method: "POST", headers: {}, body: { message: "Hi" } }, res);
    assert.equal(res.code, 200);
    assert.equal(res.body.provider, "Joker Local");
    assert.ok(Array.isArray(res.body.diagnostics?.attempts));
    assert.ok(res.body.diagnostics.attempts.every(item => ["Groq", "Gemini", "OpenAI"].includes(item.provider) && Number.isInteger(item.status)));
  }
  assert.deepEqual([...new Set(seen)].sort(), [
    "Bearer test-groq-0", "Bearer test-groq-1", "Bearer test-groq-2", "Bearer test-groq-3"
  ]);
});
