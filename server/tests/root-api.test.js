import test from "node:test";
import assert from "node:assert/strict";
import chat from "../../api/chat.js";
import health from "../../api/health.js";
import { readFileSync } from "node:fs";

const envNames = ["GROQ_API_KEY", "GROQ_API_KEY_2", "GROQ_API_KEY_3"];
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

test("deployed same-origin health handler recognizes any configured Groq key", async t => {
  isolateKeys(t);
  process.env.GROQ_API_KEY_3 = "test-key";
  const r = await call(health, { method: "GET" });
  assert.equal(r.code, 200);
  assert.equal(r.payload.ok, true);
  assert.equal(r.payload.configured, true);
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

test("same-origin chat fails over to the next Groq key and returns a normalized reply", async t => {
  isolateKeys(t);
  const oldFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = oldFetch; });
  process.env.GROQ_API_KEY = "first-key";
  process.env.GROQ_API_KEY_2 = "second-key";
  const seen = [];
  globalThis.fetch = async (url, options) => {
    seen.push(options.headers.Authorization);
    if (seen.length === 1) return jsonResponse({ error: { message: "invalid key" } }, 401);
    const sent = JSON.parse(options.body);
    assert.equal(sent.messages[0].role, "system");
    assert.equal(sent.messages[0].content, "أنت جوكر، مساعد ودود وواضح. أجب بلغة المستخدم.");
    assert.equal(sent.messages.at(-1).content, "hello");
    return jsonResponse({ choices: [{ message: { content: "Joker reply" } }] });
  };
  const r = await call(chat, {
    method: "POST",
    body: { persona: "unknown-user-instructions", messages: [{ role: "user", content: "hello" }] }
  });
  assert.deepEqual(seen, ["Bearer first-key", "Bearer second-key"]);
  assert.equal(r.code, 200);
  assert.deepEqual(r.payload, { ok: true, reply: "Joker reply", provider: "Groq" });
});

test("same-origin chat preserves provider retry timing after all keys are rate limited", async t => {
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
