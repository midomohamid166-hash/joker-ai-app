import test from "node:test";
import assert from "node:assert/strict";
import handler from "./chat.js";

test("chat stays Groq-only after rate limit and preserves retry timing", async (t) => {
  const saved = Object.fromEntries(Object.entries(process.env).filter(([k]) => /^(GROQ|GEMINI)_API_KEY(_[1-8])?$/.test(k)));
  for (const k of Object.keys(saved)) delete process.env[k];
  process.env.GROQ_API_KEY = "test-groq";
  t.after(() => {
    delete process.env.GROQ_API_KEY; delete process.env.GEMINI_API_KEY;
    Object.assign(process.env, saved);
  });
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    calls.push(String(url));
    if (String(url).includes("api.groq.com"))
      return new Response(JSON.stringify({error:{message:"Rate limited"}}), {status:429,headers:{"retry-after":"30"}});
    throw new Error("Unexpected non-Groq provider call");
  });
  const res = { code:0, body:null, headers:{}, setHeader(k,v){this.headers[k]=v;}, status(n){this.code=n;return this;}, json(v){this.body=v;return this;} };
  await handler({method:"POST",headers:{},body:{message:"Hi"}},res);
  assert.equal(res.code,429);
  assert.match(res.body.error,/rate limit/i);
  assert.equal(res.body.retryAfter,30);
  assert.equal(res.headers["Retry-After"],"30");
  assert.equal(calls.length,1);
  assert.ok(calls[0].includes("api.groq.com"));
});
