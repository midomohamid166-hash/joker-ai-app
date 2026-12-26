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
