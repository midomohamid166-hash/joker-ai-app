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
function invoke(req) { const res = response(); handler(req, res); return res; }

test("owner key test page returns 404 outside Preview", () => {
  const previous = process.env.VERCEL_ENV;
  delete process.env.VERCEL_ENV;
  try {
    const res = invoke({ method: "GET", headers: {} });
    assert.equal(res.statusCode, 404);
  } finally {
    if (previous === undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV = previous;
  }
});

test("owner key test page is served only on Preview and uses the existing protected status API", () => {
  const previous = process.env.VERCEL_ENV;
  process.env.VERCEL_ENV = "preview";
  try {
    const res = invoke({ method: "GET", headers: {} });
    assert.equal(res.statusCode, 200);
    assert.match(res.headers["Content-Type"], /text\/html/);
    assert.match(res.body, /lang="ar" dir="rtl"/);
    assert.match(res.body, /\/api\/status/);
    assert.match(res.body, /keyDedupAudit/);
    assert.match(res.body, /providerGenerationProof/);
    assert.match(res.body, /signIn/);
    assert.match(res.body, /groq|gemini|openrouter/);
    assert.doesNotMatch(res.body, /clipboard|writeText|copyToken|Access Token:/i);
  } finally {
    if (previous === undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV = previous;
  }
});

test("owner key page rejects methods other than GET", () => {
  const previous = process.env.VERCEL_ENV;
  process.env.VERCEL_ENV = "preview";
  try {
    const res = invoke({ method: "POST", headers: {} });
    assert.equal(res.statusCode, 405);
    assert.equal(res.headers.Allow, "GET");
  } finally {
    if (previous === undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV = previous;
  }
});

test("manual Preview workflow is dispatch-only, exact-SHA, pinned and non-production", () => {
  const file = path.join(__dirname, "..", ".github", "workflows", "manual-preview-deploy.yml");
  const yaml = fs.readFileSync(file, "utf8");
  assert.match(yaml, /^on:\n  push:/m);
  assert.ok(yaml.includes("work/joker-core-repair-20261229"));
  assert.match(yaml, /workflow_dispatch:/);
  assert.doesNotMatch(yaml, /^\s+pull_request:/m);
  assert.match(yaml, /required: true/);
  assert.match(yaml, /ref: \$\{\{ inputs\.commit_sha \}\}/);
  assert.match(yaml, /git rev-parse HEAD/);
  assert.match(yaml, /secrets\.VERCEL_TOKEN/);
  assert.match(yaml, /secrets\.VERCEL_ORG_ID/);
  assert.match(yaml, /secrets\.VERCEL_PROJECT_ID/);
  assert.doesNotMatch(yaml, /--token/i);
  assert.match(yaml, /vercel@41\.7\.2/);
  assert.match(yaml, /vercel pull --yes --environment=preview/);
  assert.match(yaml, /vercel build/);
  assert.match(yaml, /vercel deploy --prebuilt --yes/);
  assert.doesNotMatch(yaml, /--prod/i);
  assert.doesNotMatch(yaml, /npx\s+vercel/i);
});

test("manual test-only Actions workflow never deploys or changes environments", () => {
  const file = path.join(__dirname, "..", ".github", "workflows", "manual-key-test-checks.yml");
  const yaml = fs.readFileSync(file, "utf8");
  assert.match(yaml, /^on:\n  push:/m);
  assert.ok(yaml.includes("work/joker-core-repair-20261229"));
  assert.match(yaml, /workflow_dispatch:/);
  assert.doesNotMatch(yaml, /^\s+pull_request:/m);
  assert.ok(yaml.includes("ref: ${{ inputs.commit_sha || github.sha }}"));
  assert.doesNotMatch(yaml, /vercel deploy|vercel pull|--prod|SUPABASE_SERVICE_ROLE|GROQ_API_KEY|GEMINI_API_KEY|OPENROUTER_API_KEY/i);
});
