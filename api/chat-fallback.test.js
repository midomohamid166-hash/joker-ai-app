const test = require("node:test");
const assert = require("node:assert/strict");
const handler = require("./chat.js");

test("same-origin chat falls back to Gemini when Groq is throttled", async (t) => {
  const names = Object.keys(process.env).filter(k => /^(GROQ|GEMINI)_API_KEY(_[1-8])?$/.test(k));
  const saved = Object.fromEntries(names.map(k => [k, process.env[k]]));
  for (const k of names) delete process.env[k];
  process.env.GROQ_API_KEY = "test-groq";
  process.env.GEMINI_API_KEY = "test-gemini";
  t.after(() => {
    delete process.env.GROQ_API_KEY; delete process.env.GEMINI_API_KEY;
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
