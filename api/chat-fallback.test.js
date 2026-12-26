const test = require("node:test");
const assert = require("node:assert/strict");
const rawHandler = require("./chat.js");
const testAuth = { url: "https://joker-test.supabase.co", anonKey: "test-anon-key-public", accessToken: "test-access-token-for-joker-session" };
const handler = (req, res) => rawHandler({ ...req, body: { ...(req.body || {}), auth: req.body?.auth || testAuth } }, res);
function withSecurityMocks(providerFetch) {
  return async (url, options = {}) => {
    const target = String(url);
    if (target.endsWith("/auth/v1/user")) return new Response(JSON.stringify({ id: "123e4567-e89b-42d3-a456-426614174099" }), { status: 200 });
    if (target.endsWith("/rpc/consume_api_rate_limit")) return new Response("true", { status: 200 });
    if (target.endsWith("/rpc/record_security_event")) return new Response("null", { status: 200 });
    return providerFetch(url, options);
  };
}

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
  t.mock.method(globalThis, "fetch", withSecurityMocks(async (url) => {
    calls.push(String(url));
    if (String(url).includes("api.groq.com"))
      return new Response(JSON.stringify({error:{message:"Rate limited"}}), {status:429,headers:{"retry-after":"30"}});
    return new Response(JSON.stringify({candidates:[{content:{parts:[{text:"Hello"}]}}]}), {status:200});
  }));
  const res = {code:0, body:null, setHeader(){}, status(n){this.code=n;return this;}, json(v){this.body=v;return this;}};
  await handler({method:"POST",headers:{},body:{message:"Hi"}},res);
  assert.equal(res.code,200);
  assert.equal(res.body.provider,"Gemini");
  assert.equal(res.body.reply,"Hello");
  assert.ok(calls.some(u=>u.includes("api.groq.com")));
  assert.ok(calls.some(u=>u.includes("generativelanguage.googleapis.com")));
});


test("Groq key pool tries every configured key and rotates its starting key", async (t) => {
  const names = Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\d+)?$/.test(k));
  const saved = Object.fromEntries(names.map(k => [k, process.env[k]]));
  for (const k of names) delete process.env[k];
  process.env.GROQ_API_KEY = "test-groq-0";
  process.env.GROQ_API_KEY_1 = "test-groq-1";
  process.env.GROQ_API_KEY_2 = "test-groq-2";
  process.env.GROQ_API_KEY_3 = "test-groq-3";
  process.env.GROQ_API_KEY_4 = "test-groq-4";
  process.env.GROQ_API_KEY_5 = "test-groq-5";
  process.env.GROQ_API_KEY_6 = "test-groq-6";
  process.env.GROQ_API_KEY_7 = "test-groq-7";
  process.env.GROQ_API_KEY_8 = "test-groq-8";
  process.env.GROQ_API_KEY_9 = "test-groq-9";
  process.env.GROQ_API_KEY_10 = "test-groq-10";
  process.env.GROQ_API_KEY_11 = "test-groq-11";
  t.after(() => {
    for (const k of Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\d+)?$/.test(k))) delete process.env[k];
    Object.assign(process.env, saved);
  });
  const seen = [];
  t.mock.method(globalThis, "fetch", withSecurityMocks(async (_url, options = {}) => {
    seen.push(options.headers?.Authorization || "");
    return new Response(JSON.stringify({ error: { message: "Rate limited" } }), { status: 429, headers: { "retry-after": "0" } });
  }));
  for (let i = 0; i < 3; i++) {
    const res = { code: 0, body: null, setHeader() {}, status(n) { this.code = n; return this; }, json(v) { this.body = v; return this; } };
    await handler({ method: "POST", headers: {}, body: { message: "Hi" } }, res);
    assert.equal(res.code, 200);
    assert.equal(res.body.provider, "Joker Local");
    assert.ok(Array.isArray(res.body.diagnostics?.attempts));
    assert.ok(res.body.diagnostics.attempts.every(item => ["Groq", "Gemini", "OpenAI"].includes(item.provider) && (Number.isInteger(item.status) || item.status === "NETWORK_ERROR")));
  }
  assert.deepEqual(seen.slice(0, 12), ["Bearer test-groq-0", "Bearer test-groq-1", "Bearer test-groq-2", "Bearer test-groq-3", "Bearer test-groq-4", "Bearer test-groq-5", "Bearer test-groq-6", "Bearer test-groq-7", "Bearer test-groq-8", "Bearer test-groq-9", "Bearer test-groq-10", "Bearer test-groq-11"]);
  assert.deepEqual(seen.slice(12, 24), ["Bearer test-groq-1", "Bearer test-groq-2", "Bearer test-groq-3", "Bearer test-groq-4", "Bearer test-groq-5", "Bearer test-groq-6", "Bearer test-groq-7", "Bearer test-groq-8", "Bearer test-groq-9", "Bearer test-groq-10", "Bearer test-groq-11", "Bearer test-groq-0"]);
  assert.deepEqual(seen.slice(24, 36), ["Bearer test-groq-2", "Bearer test-groq-3", "Bearer test-groq-4", "Bearer test-groq-5", "Bearer test-groq-6", "Bearer test-groq-7", "Bearer test-groq-8", "Bearer test-groq-9", "Bearer test-groq-10", "Bearer test-groq-11", "Bearer test-groq-0", "Bearer test-groq-1"]);
  assert.deepEqual([...new Set(seen)].sort(), ["Bearer test-groq-0", "Bearer test-groq-1", "Bearer test-groq-10", "Bearer test-groq-11", "Bearer test-groq-2", "Bearer test-groq-3", "Bearer test-groq-4", "Bearer test-groq-5", "Bearer test-groq-6", "Bearer test-groq-7", "Bearer test-groq-8", "Bearer test-groq-9"]);
});



test("Groq and Gemini key pools read and try the high-numbered _20 keys", async (t) => {
  const names = Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\d+)?$/.test(k));
  const saved = Object.fromEntries(names.map(k => [k, process.env[k]]));
  for (const k of names) delete process.env[k];
  process.env.GROQ_API_KEY_20 = "test-groq-high-20";
  process.env.GEMINI_API_KEY_20 = "test-gemini-high-20";
  t.after(() => {
    for (const k of Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\d+)?$/.test(k))) delete process.env[k];
    Object.assign(process.env, saved);
  });

  const calls = [];
  t.mock.method(globalThis, "fetch", withSecurityMocks(async (url, options = {}) => {
    calls.push({ url: String(url), authorization: options.headers?.Authorization || "" });
    if (String(url).includes("api.groq.com")) {
      return new Response(JSON.stringify({ error: { message: "Rate limited" } }), { status: 429 });
    }
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "Gemini high key worked" }] } }] }), { status: 200 });
  }));

  const res = { code: 0, body: null, setHeader() {}, status(n) { this.code = n; return this; }, json(v) { this.body = v; return this; } };
  await handler({ method: "POST", headers: {}, body: { message: "Test high key" } }, res);

  assert.equal(res.code, 200);
  assert.equal(res.body.provider, "Gemini");
  assert.equal(res.body.reply, "Gemini high key worked");
  assert.ok(calls.some(call => call.url.includes("api.groq.com") && call.authorization === "Bearer test-groq-high-20"),
    "GROQ_API_KEY_20 must be sent to Groq");
  assert.ok(calls.some(call => call.url.includes("generativelanguage.googleapis.com") && call.url.includes("test-gemini-high-20")),
    "GEMINI_API_KEY_20 must be sent to Gemini");
});

test("provider network failures are reported without exposing error details", async (t) => {
  const names = Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\d+)?$/.test(k));
  const saved = Object.fromEntries(names.map(k => [k, process.env[k]]));
  for (const k of names) delete process.env[k];
  process.env.GROQ_API_KEY = "test-secret-not-returned";
  t.after(() => {
    for (const k of Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\d+)?$/.test(k))) delete process.env[k];
    Object.assign(process.env, saved);
  });
  t.mock.method(globalThis, "fetch", withSecurityMocks(async () => { throw new Error("sensitive transport detail"); }));
  const res = { code: 0, body: null, setHeader() {}, status(n) { this.code = n; return this; }, json(v) { this.body = v; return this; } };
  await handler({ method: "POST", headers: {}, body: { message: "Hi" } }, res);
  assert.equal(res.code, 200);
  assert.equal(res.body.provider, "Joker Local");
  assert.equal(res.body.diagnostics.configured.groq, 1);
  assert.ok(res.body.diagnostics.attempts.some(item => item.provider === "Groq" && item.status === "NETWORK_ERROR"));
  assert.equal(JSON.stringify(res.body).includes("sensitive transport detail"), false);
  assert.equal(JSON.stringify(res.body).includes("test-secret-not-returned"), false);
});


test("Groq answers directly before Gemini or OpenAI are contacted", async (t) => {
  const names = Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\d+)?$/.test(k));
  const saved = Object.fromEntries(names.map(k => [k, process.env[k]]));
  const oldModel = process.env.GROQ_MODEL;
  for (const k of names) delete process.env[k];
  process.env.GROQ_API_KEY = "test-groq-success";
  process.env.GEMINI_API_KEY = "test-gemini-must-not-run";
  process.env.OPENAI_API_KEY = "test-openai-must-not-run";
  delete process.env.GROQ_MODEL;
  t.after(() => {
    for (const k of Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\d+)?$/.test(k))) delete process.env[k];
    Object.assign(process.env, saved);
    if (oldModel === undefined) delete process.env.GROQ_MODEL;
    else process.env.GROQ_MODEL = oldModel;
  });

  const calls = [];
  t.mock.method(globalThis, "fetch", withSecurityMocks(async (url, options = {}) => {
    calls.push({ url: String(url), options });
    return new Response(JSON.stringify({ choices: [{ message: { content: "رد Groq التجريبي" } }] }), { status: 200 });
  }));
  const res = { code: 0, body: null, headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(n) { this.code = n; return this; }, json(v) { this.body = v; return this; } };
  await handler({ method: "POST", headers: {}, body: { message: "اختبر Groq", persona: "helpful" } }, res);

  assert.equal(res.code, 200);
  assert.equal(res.body.provider, "Groq");
  assert.equal(res.body.model, "openai/gpt-oss-120b");
  assert.equal(res.body.reply, "رد Groq التجريبي");
  assert.equal(calls.length, 1, "successful Groq response must stop provider fallback");
  assert.equal(calls[0].url, "https://api.groq.com/openai/v1/chat/completions");
  assert.equal(calls[0].options.headers.Authorization, "Bearer test-groq-success");
  const payload = JSON.parse(calls[0].options.body);
  assert.equal(payload.model, "openai/gpt-oss-120b");
  assert.equal(payload.messages.at(-1).content, "اختبر Groq");
  assert.equal(JSON.stringify(res.body).includes("test-groq-success"), false);
});


test("Groq receives validated image messages through the vision model", async (t) => {
  const names = Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\d+)?$/.test(k));
  const saved = Object.fromEntries(names.map(k => [k, process.env[k]]));
  for (const k of names) delete process.env[k];
  process.env.GROQ_API_KEY = "test-groq-vision";
  t.after(() => {
    for (const k of Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\d+)?$/.test(k))) delete process.env[k];
    Object.assign(process.env, saved);
  });
  const calls = [];
  t.mock.method(globalThis, "fetch", withSecurityMocks(async (url, options = {}) => {
    calls.push({ url: String(url), options });
    return new Response(JSON.stringify({ choices: [{ message: { content: "أرى صورة اختبار" } }] }), { status: 200 });
  }));
  const image = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j8l8AAAAASUVORK5CYII=";
  const res = { code: 0, body: null, setHeader() {}, status(n) { this.code = n; return this; }, json(v) { this.body = v; return this; } };
  await handler({ method: "POST", headers: {}, body: { messages: [{ role: "user", content: "حلل الصورة", image }] } }, res);
  assert.equal(res.code, 200);
  assert.equal(res.body.provider, "Groq");
  assert.equal(res.body.model, "qwen/qwen3.8-27b");
  assert.equal(res.body.reply, "أرى صورة اختبار");
  assert.equal(calls.length, 1);
  const payload = JSON.parse(calls[0].options.body);
  assert.equal(payload.model, "qwen/qwen3.8-27b");
  assert.equal(payload.messages.at(-1).content[0].text, "حلل الصورة");
  assert.equal(payload.messages.at(-1).content[1].image_url.url, image);
  assert.equal(JSON.stringify(res.body).includes("test-groq-vision"), false);
});

test("chat rejects invalid image MIME types and malformed data URLs", async () => {
  const invalid = [
    "data:image/svg+xml;base64,PHN2Zz4=",
    "data:image/png;base64,not-valid!",
    "data:image/jpeg;base64," + Buffer.from("not a JPEG").toString("base64"),
    "https://example.com/image.png"
  ];
  for (const image of invalid) {
    const res = { code: 0, body: null, setHeader() {}, status(n) { this.code = n; return this; }, json(v) { this.body = v; return this; } };
    await handler({ method: "POST", headers: {}, body: { messages: [{ role: "user", content: "حلل الصورة", image }] } }, res);
    assert.equal(res.code, 400);
    assert.equal(res.body.error, "Invalid messages");
  }
});


test("server chat loads approved knowledge files into context without browser-relative fetch", async (t) => {
  const names = Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\\d+)?$/.test(k));
  const saved = Object.fromEntries(names.map(k => [k, process.env[k]]));
  for (const k of names) delete process.env[k];
  process.env.GROQ_API_KEY = "test-groq-knowledge";
  t.after(() => {
    for (const k of Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\\d+)?$/.test(k))) delete process.env[k];
    Object.assign(process.env, saved);
  });
  let sent;
  t.mock.method(globalThis, "fetch", withSecurityMocks(async (_url, options = {}) => {
    sent = JSON.parse(options.body);
    return new Response(JSON.stringify({ choices: [{ message: { content: "Kotlin answer" } }] }), { status: 200 });
  }));
  const res = { code: 0, body: null, setHeader() {}, status(n) { this.code = n; return this; }, json(v) { this.body = v; return this; } };
  await handler({
    method: "POST", headers: {},
    body: { message: "Kotlin Android ViewModel coroutines", auth: testAuth }
  }, res);
  assert.equal(res.code, 200);
  assert.equal(res.body.reply, "Kotlin answer");
  assert.match(sent.messages[0].content, /knowledge\/books\/001\.md/);
  assert.match(sent.messages[0].content, /Kotlin Programming Guide|Kotlin/);
});
