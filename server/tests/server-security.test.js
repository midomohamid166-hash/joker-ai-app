import test from "node:test";
import assert from "node:assert/strict";
import security from "../../lib/server-security.js";

const { sameOriginRequest, parseSupabaseAuth, verifySupabaseUser, consumeRateLimit, recordSecurityEvent, setApiSecurityHeaders } = security;
const auth = {
  url: "https://joker-test.supabase.co",
  anonKey: "public-anon-key-for-tests",
  accessToken: "test-access-token-that-is-long-enough"
};
const validId = "123e4567-e89b-42d3-a456-426614174099";

test("security headers disable caching and MIME sniffing", () => {
  const headers = {};
  setApiSecurityHeaders({ setHeader(k, v) { headers[k] = v; } });
  assert.equal(headers["Cache-Control"], "no-store");
  assert.equal(headers["X-Content-Type-Options"], "nosniff");
  assert.equal(headers["Referrer-Policy"], "no-referrer");
  assert.equal(headers["X-Frame-Options"], "SAMEORIGIN");
  assert.equal(headers["Cross-Origin-Resource-Policy"], "same-origin");
});

test("same-origin policy accepts same host and native requests but rejects cross-site requests", () => {
  assert.equal(sameOriginRequest({ headers: { host: "joker.test", origin: "https://joker.test" } }), true);
  assert.equal(sameOriginRequest({ headers: {} }), true);
  assert.equal(sameOriginRequest({ headers: { host: "joker.test", origin: "https://evil.test" } }), false);
  assert.equal(sameOriginRequest({ headers: { host: "joker.test", origin: "javascript:alert(1)" } }), false);
  assert.equal(sameOriginRequest({ headers: { host: "joker.test", "sec-fetch-site": "cross-site" } }), false);
});

test("Supabase auth parser rejects malformed, non-TLS, and lookalike project hosts", () => {
  assert.deepEqual(parseSupabaseAuth(auth), auth);
  for (const patch of [
    { url: "http://joker-test.supabase.co" },
    { url: "https://joker-test.supabase.co.attacker.test" },
    { url: "https://user:pass@joker-test.supabase.co" },
    { url: "https://joker-test.supabase.co/other" },
    { accessToken: "short" },
    { anonKey: "short" }
  ]) assert.equal(parseSupabaseAuth({ ...auth, ...patch }), null);
});

test("user identity is derived from Supabase Auth, never from request-supplied user IDs", async () => {
  let request;
  const verified = await verifySupabaseUser(auth, async (url, options) => {
    request = { url, options };
    return { ok: true, json: async () => ({ id: validId, email: "test@example.invalid" }) };
  });
  assert.equal(verified.userId, validId);
  assert.equal(request.url, auth.url + "/auth/v1/user");
  assert.equal(request.options.headers.Authorization, "Bearer " + auth.accessToken);
  assert.equal(await verifySupabaseUser(auth, async () => ({ ok: false })), null);
  assert.equal(await verifySupabaseUser(auth, async () => ({ ok: true, json: async () => ({ id: "not-a-uuid" }) })), null);
});

test("rate limiter fails closed and accepts only a boolean RPC response", async () => {
  const allowed = await consumeRateLimit({ ...auth, url: auth.url }, "chat", 20, 60, async (url, options) => {
    assert.equal(url, auth.url + "/rest/v1/rpc/consume_api_rate_limit");
    assert.equal(options.headers.Authorization, "Bearer " + auth.accessToken);
    const body = JSON.parse(options.body);
    assert.deepEqual(body, { p_endpoint: "chat", p_limit: 20, p_window_seconds: 60 });
    return { ok: true, json: async () => false };
  });
  assert.equal(allowed, false);
  await assert.rejects(() => consumeRateLimit(auth, "unknown", 20, 60, async () => ({ ok: true, json: async () => true })));
  await assert.rejects(() => consumeRateLimit(auth, "chat", 20, 60, async () => ({ ok: false })));
  await assert.rejects(() => consumeRateLimit(auth, "chat", 20, 60, async () => ({ ok: true, json: async () => "true" })));
});

test("audit helper records only bounded structured events and never throws on unavailable logging", async () => {
  let captured;
  const ok = await recordSecurityEvent(auth, "chat_request_accepted", "chat", 202, { headers: { "x-request-id": "req-123" } }, { messageCount: 2 }, async (url, options) => {
    captured = { url, body: JSON.parse(options.body) };
    return { ok: true };
  });
  assert.equal(ok, true);
  assert.equal(captured.url, auth.url + "/rest/v1/rpc/record_security_event");
  assert.equal(captured.body.p_request_id, "req-123");
  assert.deepEqual(captured.body.p_details, { messageCount: 2 });
  assert.equal(await recordSecurityEvent(auth, "x", "y", 500, {}, {}, async () => ({ ok: false })), false);
  assert.equal(await recordSecurityEvent(auth, "x", "y", 500, {}, {}, async () => { throw new Error("offline"); }), false);
});
