const test = require("node:test");
const assert = require("node:assert/strict");

const localPath = require.resolve("../joker-local-brain.js");
require.cache[localPath] = { id: localPath, filename: localPath, loaded: true, exports: {} };
globalThis.JokerLocalBrain = { generate: async () => { throw new Error("LOCAL_FALLBACK_DISABLED"); } };
const handler = require("../api/chat.js");

function response() {
  return {
    headers: {},
    statusCode: 200,
    body: null,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; }
  };
}

function request(environment, token) {
  return {
    method: "POST",
    headers: token ? { "x-joker-preview-openrouter-test": token } : {},
    body: { persona: "helpful", messages: [{ role: "user", content: "اختبار OpenRouter من Preview" }] }
  };
}

const envNames = [
  "VERCEL_ENV", "JOKER_PREVIEW_OPENROUTER_TEST_TOKEN",
  "GROQ_API_KEY", "GEMINI_API_KEY",
  "OPENROUTER_API_KEY_1", "OPENROUTER_API_KEY_2",
  "OPENROUTER_API_KEY_3", "OPENROUTER_API_KEY_4",
  "OPENROUTER_MODEL"
];

function saveEnv() {
  return Object.fromEntries(envNames.map(name => [name, process.env[name]]));
}
function restoreEnv(saved) {
  for (const name of envNames) {
    if (saved[name] === undefined) delete process.env[name];
    else process.env[name] = saved[name];
  }
}
function clearEnv() {
  for (const name of envNames) delete process.env[name];
}

test("Preview probe forces one real OpenRouter request without trying Groq or Gemini", async () => {
  const saved = saveEnv();
  const oldFetch = global.fetch;
  const token = "preview-probe-token-with-at-least-32-characters";
  const calls = [];
  clearEnv();
  process.env.VERCEL_ENV = "preview";
  process.env.JOKER_PREVIEW_OPENROUTER_TEST_TOKEN = token;
  process.env.GROQ_API_KEY = "gsk_test_should_not_be_used";
  process.env.GEMINI_API_KEY = "AIza_test_should_not_be_used";
  process.env.OPENROUTER_API_KEY_1 = "or_test_preview_key";
  global.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    return {
      ok: true, status: 200, headers: { get: () => null },
      text: async () => JSON.stringify({ choices: [{ message: { content: "رد OpenRouter الحي" } }] })
    };
  };
  try {
    const res = response();
    await handler(request("preview", token), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.provider, "OpenRouter");
    assert.equal(res.body.model, "prime-intellect/intellect-4:free");
    assert.equal(res.body.reply, "رد OpenRouter الحي");
    assert.equal(calls.length, 1);
    assert.match(calls[0].url, /openrouter\.ai\/api\/v1\/chat\/completions/);
    assert.equal(calls[0].options.headers.Authorization, "Bearer or_test_preview_key");
    assert.equal(res.body.diagnostics.attempts[0].provider, "OpenRouter");
  } finally {
    global.fetch = oldFetch;
    restoreEnv(saved);
  }
});

test("Preview probe cannot be activated in Production or without the Preview secret", async () => {
  const saved = saveEnv();
  const oldFetch = global.fetch;
  const token = "preview-probe-token-with-at-least-32-characters";
  const calls = [];
  clearEnv();
  process.env.VERCEL_ENV = "production";
  process.env.JOKER_PREVIEW_OPENROUTER_TEST_TOKEN = token;
  process.env.GROQ_API_KEY = "gsk_test_groq";
  process.env.OPENROUTER_API_KEY_1 = "or_test_should_not_be_used";
  global.fetch = async (url) => {
    calls.push(String(url));
    return {
      ok: true, status: 200, headers: { get: () => null },
      text: async () => JSON.stringify({ choices: [{ message: { content: "رد Groq" } }] })
    };
  };
  try {
    const production = response();
    await handler(request("production", token), production);
    assert.equal(production.body.provider, "Groq");
    assert.equal(calls.length, 1);
    assert.match(calls[0], /api\.groq\.com/);

    calls.length = 0;
    process.env.VERCEL_ENV = "preview";
    delete process.env.JOKER_PREVIEW_OPENROUTER_TEST_TOKEN;
    const noSecret = response();
    await handler(request("preview", token), noSecret);
    assert.equal(noSecret.body.provider, "Groq");
    assert.equal(calls.length, 1);
    assert.match(calls[0], /api\.groq\.com/);
  } finally {
    global.fetch = oldFetch;
    restoreEnv(saved);
  }
});
