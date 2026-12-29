"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const handler = require("../api/status.js");

const envNames = [
  "VERCEL_ENV", "ENABLE_KEY_DEDUP_AUDIT", "SUPABASE_URL", "SUPABASE_ANON_KEY",
  "JOKER_OWNER_USER_ID", "GROQ_API_KEY", "GROQ_API_KEY_1", "GROQ_API_KEY_2",
  "GEMINI_API_KEY_1", "OPENROUTER_API_KEY_1"
];

function response() {
  return {
    statusCode: 200, body: null, headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; }
  };
}
function setup(t, values = {}) {
  const old = Object.fromEntries(envNames.map(name => [name, process.env[name]]));
  for (const name of envNames) delete process.env[name];
  Object.assign(process.env, {
    SUPABASE_URL: "https://audit-test.supabase.co",
    SUPABASE_ANON_KEY: "anon-test",
    JOKER_OWNER_USER_ID: "owner-id",
    ...values
  });
  t.after(() => {
    for (const name of envNames) {
      if (old[name] === undefined) delete process.env[name];
      else process.env[name] = old[name];
    }
  });
}
function auth(t, userId = "owner-id", providerResponse = async () => ({
  ok: true, status: 200, json: async () => ({})
})) {
  t.mock.method(globalThis, "fetch", async (input, options) => {
    if (String(input).includes("/auth/v1/user")) {
      return {
        ok: true, status: 200,
        json: async () => ({
          id: userId,
          email: "owner@example.test",
          email_confirmed_at: "confirmed"
        })
      };
    }
    return providerResponse(input, options);
  });
}

test("audit route requires authentication before disclosing anything", async t => {
  setup(t, { VERCEL_ENV: "preview", ENABLE_KEY_DEDUP_AUDIT: "true" });
  const result = response();
  await handler({ method: "POST", body: { keyDedupAudit: true }, headers: {} }, result);
  assert.equal(result.statusCode, 401);
});

test("authenticated non-owner is forbidden from audit", async t => {
  setup(t, { VERCEL_ENV: "preview", ENABLE_KEY_DEDUP_AUDIT: "true" });
  auth(t, "regular-user");
  const result = response();
  await handler({ method: "POST", body: { keyDedupAudit: true }, headers: { authorization: "Bearer user" } }, result);
  assert.equal(result.statusCode, 403);
});

test("owner audit stays hidden when feature flag is absent", async t => {
  setup(t, { VERCEL_ENV: "preview" });
  auth(t);
  const result = response();
  await handler({ method: "POST", body: { keyDedupAudit: true }, headers: { authorization: "Bearer owner" } }, result);
  assert.equal(result.statusCode, 404);
});

test("owner audit stays hidden outside Preview even when enabled", async t => {
  setup(t, { VERCEL_ENV: "production", ENABLE_KEY_DEDUP_AUDIT: "true" });
  auth(t);
  const result = response();
  await handler({ method: "POST", body: { keyDedupAudit: true }, headers: { authorization: "Bearer owner" } }, result);
  assert.equal(result.statusCode, 404);
});

test("owner key validity scan stays hidden when the Preview flag is absent", async t => {
  setup(t, { VERCEL_ENV: "preview", GROQ_API_KEY: "must-not-be-probed" });
  let providerCalls = 0;
  auth(t, "owner-id", async () => {
    providerCalls++;
    return { ok: true, status: 200, json: async () => ({}) };
  });
  const result = response();
  await handler({ method: "POST", body: {}, headers: { authorization: "Bearer owner" } }, result);
  assert.equal(result.statusCode, 404);
  assert.equal(providerCalls, 0);
});

test("Preview owner receives only duplicate environment-name groups", async t => {
  setup(t, {
    VERCEL_ENV: "preview", ENABLE_KEY_DEDUP_AUDIT: "true",
    GROQ_API_KEY: "credential-a", GROQ_API_KEY_1: "credential-a",
    GROQ_API_KEY_2: "credential-b",
    GEMINI_API_KEY_1: "credential-c", OPENROUTER_API_KEY_1: "credential-d"
  });
  auth(t);
  const result = response();
  await handler({ method: "POST", body: { keyDedupAudit: true }, headers: { authorization: "Bearer owner" } }, result);
  assert.equal(result.statusCode, 200);
  assert.deepEqual(result.body, { ok: true, groups: [["GROQ_API_KEY", "GROQ_API_KEY_1"]] });
  const serialized = JSON.stringify(result.body);
  for (const value of ["credential-a", "credential-b", "credential-c", "credential-d", "sha256", "digest"]) {
    assert.equal(serialized.includes(value), false);
  }
});

test("owner key validity scan is Preview-only, deduplicated, metadata-only and reports names plus elapsed time", async t => {
  setup(t, {
    VERCEL_ENV: "preview", ENABLE_KEY_DEDUP_AUDIT: "true",
    GROQ_API_KEY: "groq-a", GROQ_API_KEY_1: "groq-a", GROQ_API_KEY_2: "groq-b",
    GEMINI_API_KEY_1: "gemini-a", OPENROUTER_API_KEY_1: "openrouter-a"
  });
  const providerCalls = [];
  let groqCalls = 0;
  auth(t, "owner-id", async input => {
    const url = String(input);
    providerCalls.push(url);
    if (url.includes("api.groq.com")) {
      groqCalls++;
      const status = groqCalls === 1 ? 200 : 429;
      return { ok: status < 400, status, json: async () => ({}) };
    }
    if (url.includes("generativelanguage.googleapis.com")) {
      return { ok: false, status: 401, json: async () => ({ error: { code: "invalid_api_key" } }) };
    }
    return { ok: false, status: 403, json: async () => ({ error: { message: "permission denied" } }) };
  });

  const result = response();
  await handler({ method: "POST", body: {}, headers: { authorization: "Bearer owner" } }, result);
  assert.equal(result.statusCode, 200);
  assert.equal(providerCalls.length, 4);
  assert.deepEqual(result.body.keyChecks.map(item => item.envName), [
    "GROQ_API_KEY", "GROQ_API_KEY_2", "GEMINI_API_KEY_1", "OPENROUTER_API_KEY_1"
  ]);
  assert.deepEqual(result.body.keyChecks.map(item => item.category), ["valid", "quota", "invalid", "uncertain"]);
  assert.ok(result.body.keyChecks.every(item => Number.isInteger(item.elapsedMs) && item.elapsedMs >= 0));
  assert.deepEqual(
    result.body.keyChecks.map(item => item.httpStatus),
    [200, 429, 401, 403]
  );
  const serialized = JSON.stringify(result.body);
  for (const value of ["groq-a", "groq-b", "gemini-a", "openrouter-a", "sha256", "digest"]) {
    assert.equal(serialized.includes(value), false);
  }
  assert.match(result.body.probeScope, /No generation request/);
});

test("production owner cannot trigger live key probes even with the audit flag enabled", async t => {
  setup(t, {
    VERCEL_ENV: "production", ENABLE_KEY_DEDUP_AUDIT: "true",
    GROQ_API_KEY: "must-not-be-probed"
  });
  let providerCalls = 0;
  auth(t, "owner-id", async () => {
    providerCalls++;
    return { ok: true, status: 200, json: async () => ({}) };
  });
  const result = response();
  await handler({ method: "POST", body: {}, headers: { authorization: "Bearer owner" } }, result);
  assert.equal(result.statusCode, 404);
  assert.equal(providerCalls, 0);
});

test("ambiguous permission and network errors are uncertain, not invalid", () => {
  assert.equal(handler.classify(403, {}).category, "uncertain");
  assert.equal(handler.classify(503, {}).category, "uncertain");
  assert.equal(handler.classify(0, {}).category, "uncertain");
  assert.equal(handler.classify(401, {}).category, "invalid");
  assert.equal(handler.classify(429, {}).category, "quota");
});

test("legacy control-plane query does not dispatch to an undefined handler", async t => {
  setup(t);
  const result = response();
  await handler({ method: "GET", query: { control_plane: "1" }, headers: {} }, result);
  assert.equal(result.statusCode, 200);
  assert.notEqual(result.body?.owner, true);
});
