"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const handler = require("../api/chat.js");
const { createProviderFailureSimulator } = require("./helpers/provider-failure-simulator.cjs");

function response() {
  return {
    statusCode: 200, body: null, headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; }
  };
}
function setup(t, keys) {
  const names = [
    "GROQ_API_KEY", "GROQ_API_KEY_1", "GEMINI_API_KEY_1",
    "OPENROUTER_API_KEY_1", "OPENAI_API_KEY"
  ];
  const old = Object.fromEntries(names.map(name => [name, process.env[name]]));
  for (const name of names) delete process.env[name];
  for (const [name, value] of Object.entries(keys)) process.env[name] = value;
  t.after(() => {
    for (const name of names) {
      if (old[name] === undefined) delete process.env[name];
      else process.env[name] = old[name];
    }
  });
}
async function runChat(simulator, extraBody = {}) {
  const oldFetch = global.fetch;
  global.fetch = simulator.fetch;
  try {
    const result = response();
    await handler({
      method: "POST",
      body: { ...extraBody, messages: [{ role: "user", content: "اختبار محاكاة تبديل المزود" }] }
    }, result);
    return result;
  } finally {
    global.fetch = oldFetch;
  }
}

test("simulated invalid Groq key falls through to Gemini without exposing credentials", async t => {
  setup(t, { GROQ_API_KEY: "test-groq-invalid", GEMINI_API_KEY_1: "test-gemini-valid" });
  const simulator = createProviderFailureSimulator({
    keyMap: { Groq: { GROQ_API_KEY: "test-groq-invalid" }, Gemini: { GEMINI_API_KEY_1: "test-gemini-valid" } },
    failures: { GROQ_API_KEY: 401 }
  });
  const result = await runChat(simulator);
  assert.equal(result.statusCode, 200);
  assert.equal(result.body.provider, "Gemini");
  assert.deepEqual(simulator.calls.map(call => [call.provider, call.keyName, call.httpStatus]), [
    ["Groq", "GROQ_API_KEY", 401],
    ["Gemini", "GEMINI_API_KEY_1", 200]
  ]);
  assert.doesNotMatch(JSON.stringify(result.body), /test-groq-invalid|test-gemini-valid/);
});

test("simulated first Groq key failure retries the second Groq key before Gemini", async t => {
  setup(t, {
    GROQ_API_KEY: "test-groq-first-invalid",
    GROQ_API_KEY_1: "test-groq-second-valid",
    GEMINI_API_KEY_1: "test-gemini-must-not-run"
  });
  const simulator = createProviderFailureSimulator({
    keyMap: {
      Groq: {
        GROQ_API_KEY: "test-groq-first-invalid",
        GROQ_API_KEY_1: "test-groq-second-valid"
      },
      Gemini: { GEMINI_API_KEY_1: "test-gemini-must-not-run" }
    },
    failures: { GROQ_API_KEY: 401 },
    delayMs: { GROQ_API_KEY: 7, GROQ_API_KEY_1: 11 }
  });
  const result = await runChat(simulator);
  assert.equal(result.statusCode, 200);
  assert.equal(result.body.provider, "Groq");
  assert.deepEqual(simulator.calls.map(({ provider, envName, httpStatus }) => [provider, envName, httpStatus]), [
    ["Groq", "GROQ_API_KEY", 401],
    ["Groq", "GROQ_API_KEY_1", 200]
  ]);
  assert.ok(simulator.calls[0].elapsedMs >= 7);
  assert.ok(simulator.calls[1].elapsedMs >= 11);
  assert.ok(simulator.calls.every(call => call.elapsedMs > 0));
  assert.doesNotMatch(JSON.stringify(result.body), /test-groq-first-invalid|test-groq-second-valid|test-gemini-must-not-run/);
});

test("simulated Groq provider outage switches to Gemini", async t => {
  setup(t, { GROQ_API_KEY: "test-groq-down", GEMINI_API_KEY_1: "test-gemini-up" });
  const simulator = createProviderFailureSimulator({
    keyMap: { Groq: { GROQ_API_KEY: "test-groq-down" }, Gemini: { GEMINI_API_KEY_1: "test-gemini-up" } },
    failures: { Groq: 503 }
  });
  const result = await runChat(simulator);
  assert.equal(result.statusCode, 200);
  assert.equal(result.body.provider, "Gemini");
  assert.deepEqual(simulator.calls.map(call => call.httpStatus), [503, 200]);
});

test("simulated Groq and Gemini outages switch to OpenRouter", async t => {
  setup(t, {
    GROQ_API_KEY: "test-groq-down",
    GEMINI_API_KEY_1: "test-gemini-down",
    OPENROUTER_API_KEY_1: "test-openrouter-up"
  });
  const simulator = createProviderFailureSimulator({
    keyMap: {
      Groq: { GROQ_API_KEY: "test-groq-down" },
      Gemini: { GEMINI_API_KEY_1: "test-gemini-down" },
      OpenRouter: { OPENROUTER_API_KEY_1: "test-openrouter-up" }
    },
    failures: { Groq: 503, Gemini: 503 }
  });
  const result = await runChat(simulator);
  assert.equal(result.statusCode, 200);
  assert.equal(result.body.provider, "OpenRouter");
  assert.deepEqual(simulator.calls.map(call => call.httpStatus), [503, 503, 200]);
});

test("simulated failure of every provider including Groq 429 returns 503 and never a local reply", async t => {
  setup(t, {
    GROQ_API_KEY: "test-groq-down",
    GEMINI_API_KEY_1: "test-gemini-down",
    OPENROUTER_API_KEY_1: "test-openrouter-down"
  });
  let localCalls = 0;
  const oldLocal = globalThis.JokerLocalBrain;
  globalThis.JokerLocalBrain = { generate: async () => { localCalls++; return { reply: "LOCAL_REPLY_FORBIDDEN" }; } };
  t.after(() => { globalThis.JokerLocalBrain = oldLocal; });
  const simulator = createProviderFailureSimulator({
    keyMap: {
      Groq: { GROQ_API_KEY: "test-groq-down" },
      Gemini: { GEMINI_API_KEY_1: "test-gemini-down" },
      OpenRouter: { OPENROUTER_API_KEY_1: "test-openrouter-down" }
    },
    failures: { Groq: 429, Gemini: 503, OpenRouter: 503 }
  });
  const result = await runChat(simulator);
  assert.equal(result.statusCode, 503);
  assert.equal(result.body.ok, false);
  assert.equal(result.body.code, "PROVIDERS_UNAVAILABLE");
  assert.match(result.body.error, /تعذر الاتصال/);
  assert.equal(result.body.reply, undefined);
  assert.equal(result.body.provider, undefined);
  assert.equal(localCalls, 0);
  assert.deepEqual(simulator.calls.map(call => call.provider), ["Groq", "Gemini", "OpenRouter"]);
  assert.doesNotMatch(JSON.stringify(result.body), /test-groq-down|test-gemini-down|test-openrouter-down|LOCAL_REPLY_FORBIDDEN/);
});


test("ordinary chat ignores a caller-supplied provider and preserves Groq then Gemini fallback", async t => {
  setup(t, { GROQ_API_KEY: "test-groq-down", GEMINI_API_KEY_1: "test-gemini-up", OPENROUTER_API_KEY_1: "test-openrouter-not-selected" });
  const simulator = createProviderFailureSimulator({
    keyMap: {
      Groq: { GROQ_API_KEY: "test-groq-down" },
      Gemini: { GEMINI_API_KEY_1: "test-gemini-up" },
      OpenRouter: { OPENROUTER_API_KEY_1: "test-openrouter-not-selected" }
    },
    failures: { Groq: 503 }
  });
  const result = await runChat(simulator, { provider: "openrouter", providerGenerationProof: true });
  assert.equal(result.statusCode, 200);
  assert.equal(result.body.provider, "Gemini");
  assert.deepEqual(simulator.calls.map(call => call.provider), ["Groq", "Gemini"]);
  assert.doesNotMatch(JSON.stringify(result.body), /test-groq-down|test-gemini-up|test-openrouter-not-selected/);
});
