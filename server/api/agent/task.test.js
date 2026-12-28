import test from "node:test";
import assert from "node:assert/strict";
import handler from "./task.js";

function response() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; },
    end() { return this; }
  };
}

test("agent bridge rejects non-POST requests", async () => {
  const res = response();
  await handler({ method: "GET", headers: {} }, res);
  assert.equal(res.statusCode, 405);
});

test("agent bridge handles CORS preflight without credentials", async () => {
  const res = response();
  await handler({ method: "OPTIONS", headers: { origin: "https://joker-ai-app.vercel.app" } }, res);
  assert.equal(res.statusCode, 204);
});

test("agent bridge stays disabled until a dedicated token is configured", async () => {
  const previous = process.env.JOKER_AGENT_TOKEN;
  delete process.env.JOKER_AGENT_TOKEN;
  const res = response();
  await handler({ method: "POST", headers: {}, body: { task: "Review the app" } }, res);
  assert.equal(res.statusCode, 503);
  if (previous === undefined) delete process.env.JOKER_AGENT_TOKEN;
  else process.env.JOKER_AGENT_TOKEN = previous;
});

test("agent bridge rejects an invalid bearer token", async () => {
  const previous = process.env.JOKER_AGENT_TOKEN;
  process.env.JOKER_AGENT_TOKEN = "test-only-token";
  const res = response();
  await handler({ method: "POST", headers: { authorization: "Bearer wrong" }, body: { task: "Review the app" } }, res);
  assert.equal(res.statusCode, 401);
  if (previous === undefined) delete process.env.JOKER_AGENT_TOKEN;
  else process.env.JOKER_AGENT_TOKEN = previous;
});

test("agent bridge rejects empty tasks before calling a provider", async () => {
  const previous = process.env.JOKER_AGENT_TOKEN;
  process.env.JOKER_AGENT_TOKEN = "test-only-token";
  const res = response();
  await handler({ method: "POST", headers: { authorization: "Bearer test-only-token" }, body: { task: "  " } }, res);
  assert.equal(res.statusCode, 400);
  if (previous === undefined) delete process.env.JOKER_AGENT_TOKEN;
  else process.env.JOKER_AGENT_TOKEN = previous;
});

test("agent bridge rotates through the central base-first Groq key pool", async (t) => {
  const names = ["GROQ_API_KEY", ...Array.from({ length: 9 }, (_, i) => "GROQ_API_KEY_" + (i + 1)), "JOKER_AGENT_TOKEN"];
  const previous = Object.fromEntries(names.map(name => [name, process.env[name]]));
  t.after(() => {
    for (const name of names) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
  });

  process.env.JOKER_AGENT_TOKEN = "agent-test-token";
  process.env.GROQ_API_KEY = "agent-groq-base";
  for (let i = 1; i <= 9; i++) process.env["GROQ_API_KEY_" + i] = "agent-groq-" + i;

  const attempted = [];
  t.mock.method(globalThis, "fetch", async (_url, options) => {
    const credential = options.headers.Authorization;
    attempted.push(credential);
    if (attempted.length < 9) {
      return { ok: false, status: 401, json: async () => ({ error: { message: "invalid test key" } }) };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        choices: [{
          message: {
            content: JSON.stringify({
              summary: "Key rotation verified",
              plan: [],
              files_to_inspect: [],
              tests_to_run: [],
              risks: [],
              approval_required: true
            })
          }
        }]
      })
    };
  });

  const res = response();
  await handler({
    method: "POST",
    headers: { authorization: "Bearer agent-test-token" },
    body: { task: "Check provider key rotation" }
  }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.summary, "Key rotation verified");
  assert.equal(attempted.length, 9);
  assert.deepEqual(attempted, [
    "Bearer agent-groq-base",
    ...Array.from({ length: 8 }, (_, i) => "Bearer agent-groq-" + (i + 1))
  ]);
  assert.ok(!attempted.includes("Bearer agent-groq-9"));
});
