"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const handler = require("../api/status.js");

const envNames = [
  "VERCEL_ENV", "KEY_AUDIT_ENABLED", "KEY_AUDIT_NOT_BEFORE", "KEY_AUDIT_EXPIRES_AT",
  "SUPABASE_URL", "SUPABASE_ANON_KEY", "JOKER_OWNER_USER_ID",
  "GROQ_API_KEY", "GROQ_API_KEY_1", "GROQ_API_KEY_2", "GEMINI_API_KEY_1", "OPENROUTER_API_KEY_1"
];
function setup(t, values = {}) {
  const old = Object.fromEntries(envNames.map(name => [name, process.env[name]]));
  for (const name of envNames) delete process.env[name];
  Object.assign(process.env, values);
  t.after(() => {
    for (const name of envNames) old[name] === undefined ? delete process.env[name] : process.env[name] = old[name];
  });
}
function response() {
  return { statusCode: 200, body: null, headers: {}, setHeader(k,v){this.headers[k]=v;}, status(n){this.statusCode=n;return this;}, json(v){this.body=v;return this;} };
}
const ownerToken = "header." + Buffer.from(JSON.stringify({ amr: [{ method: "password", timestamp: Math.floor(Date.now()/1000) }] })).toString("base64url") + ".signature";
function mockOwnerAndProviders(t, ownerId = "owner-id") {
  t.mock.method(globalThis, "fetch", async input => {
    if (String(input).endsWith("/auth/v1/user")) return { ok: true, status: 200, json: async () => ({ id: ownerId, email: "owner@example.test", email_confirmed_at: "confirmed" }) };
    return { ok: true, status: 200, json: async () => ({}) };
  });
}
test("public GET returns aggregate configuration only and never exposes key values or names", async t => {
  setup(t, { GROQ_API_KEY: "secret-groq", GEMINI_API_KEY_1: "secret-gemini", OPENROUTER_API_KEY_1: "secret-router" });
  const result = response();
  await handler({ method: "GET", headers: {} }, result);
  assert.equal(result.statusCode, 200);
  assert.equal(result.body.total.configured, 3);
  const serialized = JSON.stringify(result.body);
  assert.doesNotMatch(serialized, /secret-|GROQ_API_KEY|GEMINI_API_KEY|OPENROUTER_API_KEY/);
});
test("owner fingerprint returns only name, duplicate and validity", async t => {
  setup(t, {
    VERCEL_ENV: "preview", KEY_AUDIT_ENABLED: "true",
    KEY_AUDIT_NOT_BEFORE: "2020-01-01T00:00:00.000Z", KEY_AUDIT_EXPIRES_AT: "2099-01-01T00:00:00.000Z",
    SUPABASE_URL: "https://audit-test.supabase.co", SUPABASE_ANON_KEY: "anon-test", JOKER_OWNER_USER_ID: "owner-id",
    GROQ_API_KEY: "same-secret", GROQ_API_KEY_1: "same-secret", GROQ_API_KEY_2: "other-secret",
    GEMINI_API_KEY_1: "gemini-secret", OPENROUTER_API_KEY_1: "router-secret"
  });
  mockOwnerAndProviders(t);
  const result = response();
  await handler({ method: "POST", body: { keyDedupAudit: true }, headers: { authorization: "Bearer " + ownerToken } }, result);
  assert.equal(result.statusCode, 200);
  assert.deepEqual(result.body.variables.map(item => item.name), ["GROQ_API_KEY", "GROQ_API_KEY_1", "GROQ_API_KEY_2", "GEMINI_API_KEY_1", "OPENROUTER_API_KEY_1"]);
  assert.deepEqual(result.body.variables.map(item => item.duplicate), [false, true, false, false, false]);
  assert.ok(result.body.variables.every(item => Object.keys(item).sort().join(",") === "duplicate,name,validity"));
  assert.ok(result.body.variables.every(item => item.validity === "valid"));
  assert.doesNotMatch(JSON.stringify(result.body), /same-secret|other-secret|gemini-secret|router-secret/);
});
test("owner fingerprint is 404 before the opening time", async t => {
  setup(t, { VERCEL_ENV: "preview", KEY_AUDIT_ENABLED: "true", KEY_AUDIT_NOT_BEFORE: "2999-01-01T00:00:00.000Z", KEY_AUDIT_EXPIRES_AT: "2999-01-02T00:00:00.000Z", SUPABASE_URL: "https://audit-test.supabase.co", SUPABASE_ANON_KEY: "anon-test", JOKER_OWNER_USER_ID: "owner-id" });
  mockOwnerAndProviders(t);
  const result = response();
  await handler({ method: "POST", body: { keyDedupAudit: true }, headers: { authorization: "Bearer " + ownerToken } }, result);
  assert.equal(result.statusCode, 404);
});
test("owner fingerprint is 404 after the closing time", async t => {
  setup(t, { VERCEL_ENV: "preview", KEY_AUDIT_ENABLED: "true", KEY_AUDIT_NOT_BEFORE: "2000-01-01T00:00:00.000Z", KEY_AUDIT_EXPIRES_AT: "2000-01-02T00:00:00.000Z", SUPABASE_URL: "https://audit-test.supabase.co", SUPABASE_ANON_KEY: "anon-test", JOKER_OWNER_USER_ID: "owner-id" });
  mockOwnerAndProviders(t);
  const result = response();
  await handler({ method: "POST", body: { keyDedupAudit: true }, headers: { authorization: "Bearer " + ownerToken } }, result);
  assert.equal(result.statusCode, 404);
});
test("non-owner cannot use the owner key endpoint", async t => {
  setup(t, { VERCEL_ENV: "preview", KEY_AUDIT_ENABLED: "true", KEY_AUDIT_NOT_BEFORE: "2020-01-01T00:00:00.000Z", KEY_AUDIT_EXPIRES_AT: "2099-01-01T00:00:00.000Z", SUPABASE_URL: "https://audit-test.supabase.co", SUPABASE_ANON_KEY: "anon-test", JOKER_OWNER_USER_ID: "owner-id", GROQ_API_KEY: "must-not-probe" });
  let probes = 0;
  t.mock.method(globalThis, "fetch", async input => {
    if (String(input).endsWith("/auth/v1/user")) return { ok: true, status: 200, json: async () => ({ id: "other-user", email: "other@example.test", email_confirmed_at: "confirmed" }) };
    probes++; return { ok: true, status: 200, json: async () => ({}) };
  });
  const result = response();
  await handler({ method: "POST", body: { keyDedupAudit: true }, headers: { authorization: "Bearer " + ownerToken } }, result);
  assert.equal(result.statusCode, 403);
  assert.equal(probes, 0);
});
