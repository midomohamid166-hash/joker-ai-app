import test from "node:test";
import assert from "node:assert/strict";
import chat from "../../api/chat.js";
import health from "../../api/health.js";
import { readFileSync } from "node:fs";

const envNames = [
  "GROQ_API_KEY", ...Array.from({ length: 8 }, (_, i) => `GROQ_API_KEY_${i + 1}`),
  "GEMINI_API_KEY", ...Array.from({ length: 8 }, (_, i) => `GEMINI_API_KEY_${i + 1}`),
  "OPENAI_API_KEY"
];
function isolateKeys(t) {
  const previous = Object.fromEntries(envNames.map(name => [name, process.env[name]]));
  t.after(() => {
    for (const name of envNames) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
  });
  for (const name of envNames) delete process.env[name];
}
function response() {
  return {
    code: 200, headers: {}, payload: undefined,
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    status(code) { this.code = code; return this; },
    json(value) { this.payload = value; return this; }
  };
}
async function call(handler, { method = "GET", body } = {}) {
  const res = response();
  await handler({ method, body }, res);
  return res;
}
function jsonResponse(data, status = 200, headers = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: name => headers[name.toLowerCase()] || null },
    json: async () => data
  };
}

test("main frontend calls the same-origin API routes", () => {
  const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
  assert.match(html, /const API="\/api\/chat"/);
  assert.match(html, /const HEALTH="\/api\/health"/);
});

test("health recognizes the ninth Groq key without exposing it", async t => {
  isolateKeys(t);
  process.env.GROQ_API_KEY_8 = "test-key";
  const r = await call(health, { method: "GET" });
  assert.equal(r.code, 200);
  assert.equal(r.payload.ok, true);
  assert.equal(r.payload.providers.groq, true);
  assert.equal(r.payload.providers.gemini, false);
  assert.doesNotMatch(JSON.stringify(r.payload), /test-key|Bearer/);
});

test("health recognizes OpenAI GPT configuration without exposing its key", async t => {
  isolateKeys(t);
  process.env.OPENAI_API_KEY = "openai-test-secret";
  const r = await call(health, { method: "GET" });
  assert.equal(r.code, 200);
  assert.equal(r.payload.provider, "OpenAI GPT");
  assert.equal(r.payload.providers.openai, true);
  assert.doesNotMatch(JSON.stringify(r.payload), /openai-test-secret|Bearer/);
});

test("health recognizes Gemini-only configuration", async t => {
  isolateKeys(t);
  process.env.GEMINI_API_KEY_8 = "test-gemini";
  const r = await call(health, { method: "GET" });
  assert.equal(r.code, 200);
  assert.equal(r.payload.provider, "Gemini");
  assert.equal(r.payload.providers.gemini, true);
});

test("same-origin health handler rejects unsupported methods", async () => {
  const r = await call(health, { method: "POST" });
  assert.equal(r.code, 405);
  assert.equal(r.headers.allow, "GET");
});

test("same-origin chat rejects malformed JSON and invalid messages", async () => {
  const malformed = await call(chat, { method: "POST", body: "{" });
  assert.equal(malformed.code, 400);
  const invalid = await call(chat, { method: "POST", body: { messages: [{ role: "system", content: "unsafe" }] } });
  assert.equal(invalid.code, 400);
});

test("same-origin chat reports missing provider configuration without leaking secrets", async t => {
  isolateKeys(t);
  const r = await call(chat, { method: "POST", body: { messages: [{ role: "user", content: "hello" }] } });
  assert.equal(r.code, 503);
  assert.match(r.payload.error, /keys are not configured/i);
  assert.doesNotMatch(JSON.stringify(r.payload), /test-key|Bearer/);
});

test("same-origin chat tries all configured Groq keys before returning", async t => {
  isolateKeys(t);
  const oldFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = oldFetch; });
  process.env.GROQ_API_KEY = "first-key";
  process.env.GROQ_API_KEY_8 = "ninth-key";
  const seen = [];
  globalThis.fetch = async (url, options) => {
    seen.push(options.headers.Authorization);
    if (seen.length === 1) return jsonResponse({ error: { message: "invalid key" } }, 401);
    const sent = JSON.parse(options.body);
    assert.equal(sent.model, "openai/gpt-oss-120b");
    assert.equal(sent.messages[0].role, "system");
    assert.equal(sent.messages[0].content, "أنت جوكر، مساعد ودود وواضح. أجب باللغة التي يستخدمها المستخدم.");
    assert.equal(sent.messages.at(-1).content, "hello");
    return jsonResponse({ choices: [{ message: { content: "Joker reply" } }] });
  };
  const r = await call(chat, {
    method: "POST",
    body: { persona: "unknown-user-instructions", messages: [{ role: "user", content: "hello" }] }
  });
  assert.deepEqual(seen, ["Bearer first-key", "Bearer ninth-key"]);
  assert.equal(r.code, 200);
  assert.equal(r.payload.reply, "Joker reply");
  assert.equal(r.payload.provider, "Groq");
});

test("GPT persona uses OpenAI Responses API and never silently falls back to Groq", async t => {
  isolateKeys(t);
  const oldFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = oldFetch; });
  process.env.OPENAI_API_KEY = "openai-test-key";
  process.env.GROQ_API_KEY = "groq-should-not-be-used";
  globalThis.fetch = async (url, options) => {
    assert.equal(String(url), "https://api.openai.com/v1/responses");
    assert.equal(options.headers.Authorization, "Bearer openai-test-key");
    const sent = JSON.parse(options.body);
    assert.equal(sent.model, "gpt-6.2-sol");
    assert.deepEqual(sent.reasoning, { effort: "medium" });
    assert.match(sent.instructions, /المساعد الرئيسي داخل تطبيق Joker/);
    assert.equal(sent.input.at(-1).content, "build a game");
    return jsonResponse({ output: [{ type: "message", content: [{ type: "output_text", text: "GPT plan for Joker" }] }] });
  };
  const r = await call(chat, { method: "POST", body: {
    persona: "gpt",
    messages: [{ role: "user", content: "build a game" }]
  }});
  assert.equal(r.code, 200);
  assert.equal(r.payload.provider, "OpenAI GPT");
  assert.equal(r.payload.reply, "GPT plan for Joker");
});

test("GPT mode reports its missing key instead of using another provider", async t => {
  isolateKeys(t);
  process.env.GROQ_API_KEY = "groq-test-key";
  const r = await call(chat, { method: "POST", body: {
    persona: "gpt",
    messages: [{ role: "user", content: "hello" }]
  }});
  assert.equal(r.code, 503);
  assert.match(r.payload.error, /OPENAI_API_KEY/);
});

test("same-origin chat falls back to Gemini when all Groq keys fail", async t => {
  isolateKeys(t);
  const oldFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = oldFetch; });
  process.env.GROQ_API_KEY = "groq-key";
  process.env.GEMINI_API_KEY = "gemini-key";
  const seen = [];
  globalThis.fetch = async (url, options) => {
    seen.push(String(url));
    if (String(url).includes("api.groq.com")) return jsonResponse({ error: { message: "temporary" } }, 503);
    const sent = JSON.parse(options.body);
    assert.equal(sent.systemInstruction.parts[0].text, "أنت جوكر، مساعد ودود وواضح. أجب باللغة التي يستخدمها المستخدم.");
    assert.equal(sent.contents[0].role, "user");
    return jsonResponse({ candidates: [{ content: { parts: [{ text: "Hi from Gemini" }] } }] });
  };
  const r = await call(chat, { method: "POST", body: { messages: [{ role: "user", content: "hello" }] } });
  assert.equal(seen.length, 2);
  assert.equal(r.code, 200);
  assert.equal(r.payload.provider, "Gemini");
  assert.equal(r.payload.reply, "Hi from Gemini");
});

test("same-origin chat preserves retry timing after provider rate limits", async t => {
  isolateKeys(t);
  const oldFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = oldFetch; });
  process.env.GROQ_API_KEY = "rate-limited-key";
  globalThis.fetch = async () => jsonResponse({ error: "rate limited" }, 429, { "retry-after": "9" });
  const r = await call(chat, { method: "POST", body: { messages: [{ role: "user", content: "hello" }] } });
  assert.equal(r.code, 429);
  assert.equal(r.headers["retry-after"], "9");
  assert.equal(r.payload.retryAfter, 9);
});
