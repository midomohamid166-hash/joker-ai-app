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
const NOW = Date.now();
const OPEN_WINDOW = {
  VERCEL_ENV: "preview",
  KEY_AUDIT_ENABLED: "true",
  KEY_AUDIT_NOT_BEFORE: new Date(NOW - 60_000).toISOString(),
  KEY_AUDIT_EXPIRES_AT: new Date(NOW + 60_000).toISOString()
};
function withEnv(values, callback) {
  const names = ["VERCEL_ENV", "KEY_AUDIT_ENABLED", "KEY_AUDIT_NOT_BEFORE", "KEY_AUDIT_EXPIRES_AT"];
  const previous = Object.fromEntries(names.map(name => [name, process.env[name]]));
  for (const name of names) {
    if (Object.hasOwn(values, name)) process.env[name] = values[name];
    else delete process.env[name];
  }
  try { return callback(); }
  finally {
    for (const name of names) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
  }
}

test("owner key test page returns 404 outside Preview", () => {
  withEnv({ ...OPEN_WINDOW, VERCEL_ENV: "production" }, () => {
    assert.equal(invoke({ method: "GET" }).statusCode, 404);
  });
});

test("owner key test page returns 404 when KEY_AUDIT_ENABLED is not exactly true", () => {
  for (const value of ["false", "TRUE", "1", ""]) {
    withEnv({ ...OPEN_WINDOW, KEY_AUDIT_ENABLED: value }, () => {
      assert.equal(invoke({ method: "GET" }).statusCode, 404, value);
    });
  }
});

test("owner key test page returns 404 before KEY_AUDIT_NOT_BEFORE", () => {
  withEnv({ ...OPEN_WINDOW, KEY_AUDIT_NOT_BEFORE: new Date(NOW + 60_000).toISOString() }, () => {
    assert.equal(invoke({ method: "GET" }).statusCode, 404);
  });
});

test("owner key test page returns 404 at and after KEY_AUDIT_EXPIRES_AT", () => {
  withEnv({ ...OPEN_WINDOW, KEY_AUDIT_EXPIRES_AT: "2026-12-29T12:00:00.000Z" }, () => {
    assert.equal(invoke({ method: "GET" }).statusCode, 404);
  });
  withEnv({ ...OPEN_WINDOW, KEY_AUDIT_EXPIRES_AT: "2026-12-29T11:59:59.000Z" }, () => {
    assert.equal(invoke({ method: "GET" }).statusCode, 404);
  });
});

test("owner key test page fails closed when audit window configuration is missing or invalid", () => {
  for (const patch of [
    { KEY_AUDIT_NOT_BEFORE: "" },
    { KEY_AUDIT_EXPIRES_AT: "" },
    { KEY_AUDIT_NOT_BEFORE: "not-a-date" },
    { KEY_AUDIT_EXPIRES_AT: "not-a-date" },
    { KEY_AUDIT_NOT_BEFORE: "2026-12-29T13:00:00.000Z", KEY_AUDIT_EXPIRES_AT: "2026-12-29T12:00:00.000Z" }
  ]) {
    withEnv({ ...OPEN_WINDOW, ...patch }, () => {
      assert.equal(invoke({ method: "GET" }).statusCode, 404);
    });
  }
});

test("owner key test page is served only inside the enabled Preview audit window", () => {
  withEnv(OPEN_WINDOW, () => {
    const res = invoke({ method: "GET" });
    assert.equal(res.statusCode, 200);
    assert.match(res.headers["Content-Type"], /text\/html/);
    assert.match(res.body, /lang="ar" dir="rtl"/);
    assert.match(res.body, /\/api\/status/);
    assert.match(res.body, /keyDedupAudit/);
    assert.match(res.body, /providerGenerationProof/);
    assert.match(res.body, /signIn/);
    assert.match(res.body, /groq|gemini|openrouter/);
    assert.match(res.body, /src="\/supabase\/client\.js"/);
    assert.doesNotMatch(res.body, /clipboard|writeText|copyToken|Access Token:/i);
  });
});

test("owner key page rejects methods other than GET inside the enabled window", () => {
  withEnv(OPEN_WINDOW, () => {
    const res = invoke({ method: "POST" });
    assert.equal(res.statusCode, 405);
    assert.equal(res.headers.Allow, "GET");
  });
});

test("owner login uses the existing public Supabase bridge configuration, never a service-role key", () => {
  const bridge = fs.readFileSync(path.join(__dirname, "..", "supabase", "client.js"), "utf8");
  const page = handler.PAGE;
  assert.match(page, /\/supabase\/client\.js/);
  assert.match(page, /JokerSupabase\.execute\("signIn"/);
  assert.match(bridge, /joker\.supabase\.config\.v1/);
  assert.match(bridge, /const defaults = \{ url: "[^"]+", anonKey: "[^"]+" \}/);
  assert.match(bridge, /window\.JokerSupabase/);
  assert.doesNotMatch(bridge + page, /SERVICE_ROLE_KEY|service_role/i);
});

test("manual Preview workflow is dispatch-only, exact-SHA, pinned and non-production", () => {
  const file = path.join(__dirname, "..", ".github", "workflows", "manual-preview-deploy.yml");
  const yaml = fs.readFileSync(file, "utf8");
  const onBlock = yaml.split(/^permissions:\s*$/m)[0];
  const events = [...onBlock.matchAll(/^  ([a-z_]+):\s*(?:#.*)?$/gm)].map(match => match[1]);
  assert.deepEqual(events, ["workflow_dispatch"]);
  assert.match(yaml, /^on:\n  workflow_dispatch:/m);
  assert.doesNotMatch(yaml, /^  (?:push|pull_request):/m);
  assert.match(yaml, /required: true/);
  assert.match(yaml, /ref: \$\{\{ inputs\.commit_sha \}\}/);
  const validateIndex = yaml.indexOf("name: Validate requested commit");
  const verifyIndex = yaml.indexOf("name: Verify checked out commit");
  const buildIndex = yaml.indexOf("name: Build Preview");
  assert.ok(validateIndex >= 0 && validateIndex < verifyIndex && verifyIndex < buildIndex, "commit SHA must be validated and verified before build");
  assert.match(yaml, /git rev-parse HEAD/);
  assert.match(yaml, /secrets\.VERCEL_TOKEN/);
  assert.match(yaml, /secrets\.VERCEL_ORG_ID/);
  assert.match(yaml, /secrets\.VERCEL_PROJECT_ID/);
  assert.match(yaml, /vercel@41\.7\.2/);
  assert.match(yaml, /vercel pull --yes --environment=preview/);
  assert.match(yaml, /vercel build/);
  assert.match(yaml, /vercel deploy --prebuilt --yes/);
  assert.doesNotMatch(yaml, /--prod/i);
  assert.doesNotMatch(yaml, /npx\s+vercel/i);
});

test("core repair workflow runs owner page and workflow security tests", () => {
  const file = path.join(__dirname, "..", ".github", "workflows", "core-repair-tests.yml");
  const yaml = fs.readFileSync(file, "utf8");
  assert.match(yaml, /node --test tests\/owner-key-test\.test\.cjs tests\/status\.test\.js/);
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
