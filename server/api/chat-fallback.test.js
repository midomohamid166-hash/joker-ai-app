import test from "node:test";
import assert from "node:assert/strict";
import handler from "./chat.js";

const auth = { url: "https://joker-test.supabase.co", anonKey: "test-anon-key-public", accessToken: "test-access-token-for-joker-session" };

test("chat falls back to Gemini after Groq rate limit", async (t) => {
  const old = { groq: process.env.GROQ_API_KEY, gemini: process.env.GEMINI_API_KEY };
  const saved = Object.fromEntries(Object.entries(process.env).filter(([k]) => /^(GROQ|GEMINI)_API_KEY(_[1-8])?$/.test(k)));
  for (const k of Object.keys(saved)) delete process.env[k];
  process.env.GROQ_API_KEY = "test-groq";
  process.env.GEMINI_API_KEY = "test-gemini";
  t.after(() => {
    delete process.env.GROQ_API_KEY; delete process.env.GEMINI_API_KEY;
    Object.assign(process.env, saved);
  });
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    const target = String(url);
    if (target.endsWith("/auth/v1/user")) return new Response(JSON.stringify({ id: "123e4567-e89b-42d3-a456-426614174099" }), { status: 200 });
    if (target.endsWith("/rpc/consume_api_rate_limit")) return new Response("true", { status: 200 });
    if (target.endsWith("/rpc/record_security_event")) return new Response("null", { status: 200 });
    calls.push(target);
    if (String(url).includes("api.groq.com"))
      return new Response(JSON.stringify({error:{message:"Rate limited"}}), {status:429,headers:{"retry-after":"30"}});
    return new Response(JSON.stringify({candidates:[{content:{parts:[{text:"Hello"}]}}]}), {status:200});
  });
  const res = { code:0, body:null, setHeader(){}, status(n){this.code=n;return this;}, json(v){this.body=v;return this;} };
  await handler({method:"POST",headers:{},body:{message:"Hi",auth}},res);
  assert.equal(res.code,200);
  assert.equal(res.body.provider,"Gemini");
  assert.equal(res.body.reply,"Hello");
  assert.equal(calls.length,2);
});
