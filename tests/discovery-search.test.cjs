const test = require("node:test");
const assert = require("node:assert/strict");
const handler = require("../api/discovery-search.js");
const testAuth = { url: "https://joker-test.supabase.co", anonKey: "test-anon-key-public", accessToken: "test-access-token-for-joker-session" };
async function call(req, res) {
  const originalFetch = global.fetch;
  global.fetch = async (url, options = {}) => {
    const target = String(url);
    if (target.endsWith("/auth/v1/user")) return { ok: true, json: async () => ({ id: "123e4567-e89b-42d3-a456-426614174099" }) };
    if (target.endsWith("/rpc/consume_api_rate_limit")) return { ok: true, json: async () => true };
    if (target.endsWith("/rpc/record_security_event")) return { ok: true };
    return originalFetch(url, options);
  };
  try { await handler({ headers: {}, ...req, body: req.body && typeof req.body === "object" ? { ...req.body, auth: req.body.auth || testAuth } : req.body }, res); }
  finally { global.fetch = originalFetch; }
}

function response() {
  return {
    headers: {},
    statusCode: 200,
    body: null,
    setHeader(name, value) { this.headers[name] = value; return this; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; }
  };
}

test("discovery search only accepts POST and validates a useful query", async () => {
  const getRes = response();
  await call({ method: "GET" }, getRes);
  assert.equal(getRes.statusCode, 405);
  assert.equal(getRes.headers.Allow, "POST");
  const badRes = response();
  await call({ method: "POST", body: { query: "  " } }, badRes);
  assert.equal(badRes.statusCode, 400);
});

test("search queries are bounded and public results are normalized", async t => {
  const originalFetch = global.fetch;
  t.after(() => { global.fetch = originalFetch; });
  const requested = [];
  global.fetch = async (url) => {
    requested.push(String(url));
    if (String(url).includes("hn.algolia.com")) {
      return { ok: true, json: async () => ({ hits: [{ title: "Inventory discussion", url: "https://news.ycombinator.com/item?id=1", points: 12, num_comments: 3 }] }) };
    }
    return { ok: true, json: async () => ({ items: [{ title: "How to track stock?", link: "https://stackoverflow.com/questions/123", score: 4, answer_count: 2 }] }) };
  };
  const res = response();
  await call({ method: "POST", body: { query: "  inventory   tracking  " + "x".repeat(200) } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.sources.length, 2);
  assert.equal(res.body.sources[0].source, "Hacker News");
  assert.equal(res.body.sources[1].source, "Stack Overflow");
  assert.ok(res.body.sources.every(item => item.url.startsWith("https://")));
  assert.ok(requested.every(url => !url.includes("  ")));
  assert.ok(res.body.query.length <= 140);
});

test("search reports a clear unavailable response when all providers fail", async t => {
  const originalFetch = global.fetch;
  t.after(() => { global.fetch = originalFetch; });
  global.fetch = async () => ({ ok: false, status: 503 });
  const res = response();
  await call({ method: "POST", body: { query: "school homework planner" } }, res);
  assert.equal(res.statusCode, 502);
  assert.equal(res.body.ok, false);
});
