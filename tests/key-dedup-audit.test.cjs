"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const handler = require("../api/status.js");

const envNames = [
  "VERCEL_ENV", "ENABLE_KEY_DEDUP_AUDIT", "KEY_AUDIT_ENABLED", "KEY_AUDIT_NOT_BEFORE", "KEY_AUDIT_EXPIRES_AT", "SUPABASE_URL", "SUPABASE_ANON_KEY",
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
    KEY_AUDIT_ENABLED: "true",
    KEY_AUDIT_NOT_BEFORE: "2020-01-01T00:00:00.000Z",
    KEY_AUDIT_EXPIRES_AT: "2099-01-01T00:00:00.000Z",
    ...values
  });
  t.after(() => {
    for (const name of envNames) {
      if (old[name] === undefined) delete process.env[name];
      else process.env[name] = old[name];
    }
  });
}
const ownerToken = "header." + Buffer.from(JSON.stringify({ amr: [{ method: "password", timestamp: Math.floor(Date.now() / 1000) }] })).toString("base64url") + ".signature";
const staleOwnerToken = "header." + Buffer.from(JSON.stringify({ amr: [{ method: "password", timestamp: 1 }] })).toString("base64url") + ".signature";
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
  await handler({ method: "POST", body: { keyDedupAudit: true }, headers: { authorization: `Bearer ${ownerToken}` } }, result);
  assert.equal(result.statusCode, 403);
});

test("owner audit stays hidden when feature flag is absent", async t => {
  setup(t, { VERCEL_ENV: "preview", KEY_AUDIT_ENABLED: "false" });
  auth(t);
  const result = response();
  await handler({ method: "POST", body: { keyDedupAudit: true }, headers: { authorization: `Bearer ${ownerToken}` } }, result);
  assert.equal(result.statusCode, 404);
});

test("owner audit stays hidden outside Preview even when enabled", async t => {
  setup(t, { VERCEL_ENV: "production", ENABLE_KEY_DEDUP_AUDIT: "true" });
  auth(t);
  const result = response();
  await handler({ method: "POST", body: { keyDedupAudit: true }, headers: { authorization: `Bearer ${ownerToken}` } }, result);
  assert.equal(result.statusCode, 404);
});

test("owner key validity scan stays hidden when the Preview flag is absent", async t => {
  setup(t, { VERCEL_ENV: "preview", KEY_AUDIT_ENABLED: "false", GROQ_API_KEY: "must-not-be-probed" });
  let providerCalls = 0;
  auth(t, "owner-id", async () => {
    providerCalls++;
    return { ok: true, status: 200, json: async () => ({}) };
  });
  const result = response();
  await handler({ method: "POST", body: {}, headers: { authorization: `Bearer ${ownerToken}` } }, result);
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
  await handler({ method: "POST", body: { keyDedupAudit: true }, headers: { authorization: `Bearer ${ownerToken}` } }, result);
  assert.equal(result.statusCode, 200);
  assert.deepEqual(result.body.variables, [
    { name: "GROQ_API_KEY", provider: "groq", duplicate: false, validity: "valid" },
    { name: "GROQ_API_KEY_1", provider: "groq", duplicate: true, validity: "valid" },
    { name: "GROQ_API_KEY_2", provider: "groq", duplicate: false, validity: "valid" },
    { name: "GEMINI_API_KEY_1", provider: "gemini", duplicate: false, validity: "valid" },
    { name: "OPENROUTER_API_KEY_1", provider: "openrouter", duplicate: false, validity: "valid" }
  ]);
  const serialized = JSON.stringify(result.body);
  for (const value of ["credential-a", "credential-b", "credential-c", "credential-d", "sha256", "digest"]) {
    assert.equal(serialized.includes(value), false);
  }
});

test("owner key validity scan is Preview-only, deduplicated, and reports only variable names, duplicate state and validity", async t => {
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
  await handler({ method: "POST", body: {}, headers: { authorization: `Bearer ${ownerToken}` } }, result);
  assert.equal(result.statusCode, 200);
  assert.equal(providerCalls.length, 4);
  assert.deepEqual(result.body.variables.map(item => item.name), [
    "GROQ_API_KEY", "GROQ_API_KEY_1", "GROQ_API_KEY_2", "GEMINI_API_KEY_1", "OPENROUTER_API_KEY_1"
  ]);
  assert.deepEqual(result.body.variables.map(item => item.validity), ["valid", "valid", "quota", "invalid", "uncertain"]);
  assert.ok(result.body.variables.every(item => Object.keys(item).sort().join(",") === "duplicate,name,provider,validity"));
  const serialized = JSON.stringify(result.body);
  for (const value of ["groq-a", "groq-b", "gemini-a", "openrouter-a", "sha256", "digest"]) {
    assert.equal(serialized.includes(value), false);
  }
  assert.equal(result.body.probeScope, undefined);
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
  await handler({ method: "POST", body: {}, headers: { authorization: `Bearer ${ownerToken}` } }, result);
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


test("concurrent owner fingerprint and validity audits are serialized with 409 and Retry-After", async t => {
  setup(t, { VERCEL_ENV: "preview", ENABLE_KEY_DEDUP_AUDIT: "true", GROQ_API_KEY: "groq-concurrency" });
  let releaseProbe, probeStarted;
  const started = new Promise(resolve => { probeStarted = resolve; });
  const blocked = new Promise(resolve => { releaseProbe = resolve; });
  auth(t, "owner-id", async () => {
    probeStarted();
    await blocked;
    return { ok: true, status: 200, json: async () => ({}) };
  });
  const request = body => ({ method: "POST", body, headers: { authorization: `Bearer ${ownerToken}` } });
  const first = response();
  const firstRun = handler(request({}), first);
  await started;
  const second = response();
  await handler(request({ keyDedupAudit: true }), second);
  assert.equal(second.statusCode, 409);
  assert.equal(second.body.code, "AUDIT_ALREADY_RUNNING");
  assert.equal(second.headers["Retry-After"], "5");
  releaseProbe();
  await firstRun;
  assert.equal(first.statusCode, 200);
});

test("owner Preview generation proof routes Groq then Gemini with a fixed minimal prompt", async t => {
  setup(t, {
    VERCEL_ENV: "preview", ENABLE_KEY_DEDUP_AUDIT: "true",
    GROQ_API_KEY: "groq-proof-secret", GEMINI_API_KEY_1: "gemini-proof-secret",
    OPENROUTER_API_KEY_1: "openrouter-proof-secret"
  });
  const calls = [];
  auth(t, "owner-id", async (input, options) => {
    const url = String(input);
    const payload = JSON.parse(options.body);
    calls.push({ url, headers: options.headers, payload });
    if (url.includes("api.groq.com")) return { ok: false, status: 503, json: async () => ({ error: { message: "temporary" } }) };
    if (url.includes("generativelanguage.googleapis.com")) return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: "OK" }] } }] }) };
    throw new Error("OpenRouter must not run after Gemini succeeds");
  });
  const result = response();
  await handler({ method: "POST", body: { providerGenerationProof: true }, headers: { authorization: `Bearer ${ownerToken}` } }, result);
  assert.equal(result.statusCode, 200);
  assert.equal(result.body.ok, true);
  assert.equal(result.body.result, "generation_confirmed");
  assert.equal(result.body.provider, "gemini");
  assert.equal(result.body.variable, "GEMINI_API_KEY_1");
  assert.deepEqual(calls.map(call => call.url.includes("api.groq.com") ? "groq" : "gemini"), ["groq", "gemini"]);
  assert.equal(calls[0].payload.max_tokens, 8);
  assert.equal(calls[1].payload.generationConfig.maxOutputTokens, 8);
  const serialized = JSON.stringify(result.body);
  for (const secret of ["groq-proof-secret", "gemini-proof-secret", "openrouter-proof-secret"]) assert.equal(serialized.includes(secret), false);
});

test("generation proof is owner-only and remains hidden without Preview flag", async t => {
  setup(t, { VERCEL_ENV: "preview", GROQ_API_KEY: "must-not-run" });
  let providerCalls = 0;
  auth(t, "regular-user", async () => { providerCalls++; return { ok: true, status: 200, json: async () => ({}) }; });
  const result = response();
  await handler({ method: "POST", body: { providerGenerationProof: true }, headers: { authorization: `Bearer ${ownerToken}` } }, result);
  assert.equal(result.statusCode, 403);
  assert.equal(providerCalls, 0);
});


test("owner without recent password confirmation is forbidden and does not probe keys", async t => {
  setup(t, { VERCEL_ENV: "preview", GROQ_API_KEY: "must-not-probe" });
  let providerCalls = 0;
  auth(t, "owner-id", async () => {
    providerCalls++;
    return { ok: true, status: 200, json: async () => ({}) };
  });
  const result = response();
  await handler({ method: "POST", body: { keyDedupAudit: true }, headers: { authorization: `Bearer ${staleOwnerToken}` } }, result);
  assert.equal(result.statusCode, 403);
  assert.equal(result.body.code, "OWNER_PASSWORD_CONFIRMATION_REQUIRED");
  assert.equal(providerCalls, 0);
});

test("fingerprint audit is closed by default when no explicit time window is configured", async t => {
  setup(t, {
    VERCEL_ENV: "preview",
    KEY_AUDIT_ENABLED: "true",
    KEY_AUDIT_NOT_BEFORE: "",
    KEY_AUDIT_EXPIRES_AT: ""
  });
  auth(t);
  const result = response();
  await handler({ method: "POST", body: { keyDedupAudit: true }, headers: { authorization: `Bearer ${ownerToken}` } }, result);
  assert.equal(result.statusCode, 404);
});

test("fingerprint audit is 404 before the configured opening time", async t => {
  setup(t, { VERCEL_ENV: "preview", KEY_AUDIT_NOT_BEFORE: "2099-01-01T00:00:00.000Z" });
  auth(t);
  const result = response();
  await handler({ method: "POST", body: { keyDedupAudit: true }, headers: { authorization: `Bearer ${ownerToken}` } }, result);
  assert.equal(result.statusCode, 404);
});

test("fingerprint audit expires to 404 without any deployment change", async t => {
  setup(t, { VERCEL_ENV: "preview", KEY_AUDIT_EXPIRES_AT: "2000-01-01T00:00:00.000Z" });
  auth(t);
  const result = response();
  await handler({ method: "POST", body: { keyDedupAudit: true }, headers: { authorization: `Bearer ${ownerToken}` } }, result);
  assert.equal(result.statusCode, 404);
});

for (const provider of ["groq", "gemini", "openrouter"]) {
  test(`owner can run isolated ${provider} generation proof without calling another provider`, async t => {
    setup(t, {
      VERCEL_ENV: "preview",
      GROQ_API_KEY: "mock-groq",
      GEMINI_API_KEY_1: "mock-gemini",
      OPENROUTER_API_KEY_1: "mock-openrouter"
    });
    const calls = [];
    auth(t, "owner-id", async input => {
      const url = String(input);
      calls.push(url);
      const isGemini = url.includes("generativelanguage.googleapis.com");
      const payload = isGemini
        ? { candidates: [{ content: { parts: [{ text: "OK" }] } }] }
        : { choices: [{ message: { content: "OK" } }] };
      return { ok: true, status: 200, json: async () => payload };
    });
    const result = response();
    await handler({
      method: "POST",
      body: { providerGenerationProof: true, provider },
      headers: { authorization: `Bearer ${ownerToken}` }
    }, result);
    assert.equal(result.statusCode, 200);
    assert.equal(result.body.provider, provider);
    assert.equal(calls.length, 1);
    assert.equal(
      calls[0].includes("api.groq.com") ? "groq" :
      calls[0].includes("generativelanguage.googleapis.com") ? "gemini" : "openrouter",
      provider
    );
    assert.doesNotMatch(JSON.stringify(result.body), /mock-groq|mock-gemini|mock-openrouter/);
  });
}

test("unknown explicit provider is rejected before any provider request", async t => {
  setup(t, { VERCEL_ENV: "preview", GROQ_API_KEY: "mock-groq" });
  let providerCalls = 0;
  auth(t, "owner-id", async () => { providerCalls++; return { ok: true, status: 200, json: async () => ({}) }; });
  const result = response();
  await handler({
    method: "POST",
    body: { providerGenerationProof: true, provider: "untrusted" },
    headers: { authorization: `Bearer ${ownerToken}` }
  }, result);
  assert.equal(result.statusCode, 400);
  assert.equal(providerCalls, 0);
});
