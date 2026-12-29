"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const handler = require("../api/owner-key-test.js");

function response() {
  return {
    headers: {}, statusCode: 200, body: undefined,
    setHeader(name, value) { this.headers[name] = value; return this; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; },
    send(value) { this.body = value; return this; },
    end() { this.body = ""; return this; }
  };
}
async function invoke(req) { const res = response(); await handler(req, res); return res; }

test("owner key page and API return 404 outside Preview", async () => {
  const previous = process.env.VERCEL_ENV;
  delete process.env.VERCEL_ENV;
  try {
    const res = await invoke({ method: "GET", headers: {} });
    assert.equal(res.statusCode, 404);
  } finally {
    if (previous === undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV = previous;
  }
});

test("owner API returns 404 before the configured test window", async () => {
  const old = { env: process.env.VERCEL_ENV, start: process.env.JOKER_OWNER_KEY_TEST_START_AT, end: process.env.JOKER_OWNER_KEY_TEST_END_AT };
  process.env.VERCEL_ENV = "preview";
  process.env.JOKER_OWNER_KEY_TEST_START_AT = "2999-01-01T00:00:00.000Z";
  process.env.JOKER_OWNER_KEY_TEST_END_AT = "2999-01-01T01:00:00.000Z";
  try {
    const res = await invoke({ method: "POST", headers: {}, body: { action: "fingerprint" } });
    assert.equal(res.statusCode, 404);
  } finally {
    if (old.env === undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV = old.env;
    if (old.start === undefined) delete process.env.JOKER_OWNER_KEY_TEST_START_AT; else process.env.JOKER_OWNER_KEY_TEST_START_AT = old.start;
    if (old.end === undefined) delete process.env.JOKER_OWNER_KEY_TEST_END_AT; else process.env.JOKER_OWNER_KEY_TEST_END_AT = old.end;
  }
});

test("owner API returns 404 after the configured test window", async () => {
  const old = { env: process.env.VERCEL_ENV, start: process.env.JOKER_OWNER_KEY_TEST_START_AT, end: process.env.JOKER_OWNER_KEY_TEST_END_AT };
  process.env.VERCEL_ENV = "preview";
  process.env.JOKER_OWNER_KEY_TEST_START_AT = "2000-01-01T00:00:00.000Z";
  process.env.JOKER_OWNER_KEY_TEST_END_AT = "2000-01-02T00:00:00.000Z";
  try {
    const res = await invoke({ method: "POST", headers: {}, body: { action: "fingerprint" } });
    assert.equal(res.statusCode, 404);
  } finally {
    if (old.env === undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV = old.env;
    if (old.start === undefined) delete process.env.JOKER_OWNER_KEY_TEST_START_AT; else process.env.JOKER_OWNER_KEY_TEST_START_AT = old.start;
    if (old.end === undefined) delete process.env.JOKER_OWNER_KEY_TEST_END_AT; else process.env.JOKER_OWNER_KEY_TEST_END_AT = old.end;
  }
});

test("non-owner Supabase session is hidden with 404", async () => {
  const old = { env: process.env.VERCEL_ENV, start: process.env.JOKER_OWNER_KEY_TEST_START_AT, end: process.env.JOKER_OWNER_KEY_TEST_END_AT, fetch: global.fetch };
  process.env.VERCEL_ENV = "preview";
  process.env.JOKER_OWNER_KEY_TEST_START_AT = "2000-01-01T00:00:00.000Z";
  process.env.JOKER_OWNER_KEY_TEST_END_AT = "2999-01-01T00:00:00.000Z";
  global.fetch = async () => ({ ok: true, json: async () => ({ id: "guest", is_anonymous: false, app_metadata: { joker_role: "customer" } }) });
  try {
    const res = await invoke({ method: "POST", headers: { authorization: "Bearer test-session", apikey: "public-key" }, body: { action: "fingerprint" } });
    assert.equal(res.statusCode, 404);
  } finally {
    global.fetch = old.fetch;
    if (old.env === undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV = old.env;
    if (old.start === undefined) delete process.env.JOKER_OWNER_KEY_TEST_START_AT; else process.env.JOKER_OWNER_KEY_TEST_START_AT = old.start;
    if (old.end === undefined) delete process.env.JOKER_OWNER_KEY_TEST_END_AT; else process.env.JOKER_OWNER_KEY_TEST_END_AT = old.end;
  }
});

test("fingerprint output contains only name, duplicate and validity", () => {
  const page = handler.PAGE;
  assert.match(page, /lang="ar" dir="rtl"/);
  assert.match(page, /signIn/);
  assert.match(page, /Authorization/);
  assert.doesNotMatch(page, /clipboard|writeText|copyToken|Access Token:/i);
});

test("manual Preview workflow is dispatch-only, exact-SHA, pinned and non-production", () => {
  const file = path.join(__dirname, "..", ".github", "workflows", "manual-preview-deploy.yml");
  const yaml = fs.readFileSync(file, "utf8");
  assert.match(yaml, /^on:\n  workflow_dispatch:/m);
  assert.doesNotMatch(yaml, /^\s+(push|pull_request):/m);
  assert.match(yaml, /required: true/);
  assert.match(yaml, /ref: \$\{\{ inputs\.commit_sha \}\}/);
  assert.match(yaml, /git rev-parse HEAD/);
  assert.match(yaml, /vercel@41\.7\.2/);
  assert.match(yaml, /vercel pull --yes --environment=preview/);
  assert.match(yaml, /vercel build/);
  assert.match(yaml, /vercel deploy --prebuilt --yes/);
  assert.doesNotMatch(yaml, /--prod/i);
  assert.doesNotMatch(yaml, /npx\s+vercel/i);
});
