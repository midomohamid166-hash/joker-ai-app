"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const security = require("../lib/server-security.js");
const runway = require("../api/runway.js");

const validAuth = {
  url: "https://joker-test.supabase.co",
  anonKey: "public-anon-key-for-tests",
  accessToken: "test-access-token-long-enough-for-validation"
};

test("Supabase auth parser accepts only HTTPS Supabase project URLs and bounded tokens", () => {
  assert.equal(security.parseSupabaseAuth(validAuth).url, validAuth.url);
  for (const url of [
    "http://joker-test.supabase.co",
    "https://joker-test.supabase.co.attacker.example",
    "https://attacker.example",
    "https://user:pass@joker-test.supabase.co",
    "https://joker-test.supabase.co:8443",
    "https://joker-test.supabase.co/path"
  ]) assert.equal(security.parseSupabaseAuth({ ...validAuth, url }), null, url);
  assert.equal(security.parseSupabaseAuth({ ...validAuth, accessToken: "short" }), null);
});

test("same-origin and Fetch Metadata checks reject cross-site browser requests", () => {
  assert.equal(security.sameOriginRequest({ headers: { host: "joker.example", origin: "https://joker.example", "sec-fetch-site": "same-origin" } }), true);
  assert.equal(security.sameOriginRequest({ headers: { host: "joker.example", origin: "https://attacker.example", "sec-fetch-site": "cross-site" } }), false);
  assert.equal(security.sameOriginRequest({ headers: { host: "joker.example", "sec-fetch-site": "cross-site" } }), false);
  assert.equal(security.sameOriginRequest({ headers: {} }), true);
});

test("Supabase session verification derives identity from the auth service, not client-supplied user IDs", async () => {
  let called = false;
  const auth = await security.verifySupabaseUser(validAuth, async (url, options) => {
    called = true;
    assert.equal(url, validAuth.url + "/auth/v1/user");
    assert.equal(options.headers.apikey, validAuth.anonKey);
    assert.equal(options.headers.Authorization, "Bearer " + validAuth.accessToken);
    return { ok: true, json: async () => ({ id: "123e4567-e89b-42d3-a456-426614174099", email: "test@example.com" }) };
  });
  assert.equal(called, true);
  assert.equal(auth.userId, "123e4567-e89b-42d3-a456-426614174099");
  assert.equal(await security.verifySupabaseUser({ ...validAuth, accessToken: "bad" }, async () => ({ ok: false })), null);
});

test("durable rate limiting fails closed and accepts only boolean RPC results", async () => {
  let payload;
  const allowed = await security.consumeRateLimit(
    { ...validAuth }, "chat", 20, 60,
    async (url, options) => {
      assert.equal(url, validAuth.url + "/rest/v1/rpc/consume_api_rate_limit");
      payload = JSON.parse(options.body);
      return { ok: true, json: async () => true };
    }
  );
  assert.equal(allowed, true);
  assert.deepEqual(payload, { p_endpoint: "chat", p_limit: 20, p_window_seconds: 60 });
  assert.equal(await security.consumeRateLimit(validAuth, "chat", 20, 60, async () => ({ ok: true, json: async () => false })), false);
  await assert.rejects(() => security.consumeRateLimit(validAuth, "chat", 20, 60, async () => ({ ok: false })), /unavailable/);
  await assert.rejects(() => security.consumeRateLimit(validAuth, "unknown", 20, 60), /Invalid rate limit/);
});

test("audit events send bounded metadata and never include session credentials", async () => {
  let body;
  const ok = await security.recordSecurityEvent(validAuth, "chat_request_accepted", "chat", 202, { headers: { "x-request-id": "req-test" } }, { messageCount: 2 }, async (url, options) => {
    assert.equal(url, validAuth.url + "/rest/v1/rpc/record_security_event");
    body = JSON.parse(options.body);
    return { ok: true };
  });
  assert.equal(ok, true);
  assert.equal(body.p_request_id, "req-test");
  assert.deepEqual(body.p_details, { messageCount: 2 });
  assert.equal(JSON.stringify(body).includes(validAuth.accessToken), false);
});

test("media uploads validate real PNG, JPEG, and WebP signatures rather than MIME labels alone", () => {
  const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j8l8AAAAASUVORK5CYII=";
  const jpeg = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2Q==";
  const webpBytes = Buffer.alloc(16);
  webpBytes.write("RIFF", 0, "ascii"); webpBytes.writeUInt32LE(8, 4); webpBytes.write("WEBP", 8, "ascii");
  const webp = "data:image/webp;base64," + webpBytes.toString("base64");
  assert.equal(runway.validImageData(png), true);
  assert.equal(runway.validImageData(jpeg), true);
  assert.equal(runway.validImageData(webp), true);
  assert.equal(runway.validImageData("data:image/png;base64," + Buffer.from("not a png").toString("base64")), false);
  assert.equal(runway.validImageData("data:image/svg+xml;base64,PHN2Zz4="), false);
  assert.equal(runway.validImageData("data:image/png;base64," + "A".repeat(4_400_000)), false);
});

test("chat message rendering uses textContent for untrusted message and source text", () => {
  const html = fs.readFileSync(path.join(__dirname, "../chat.html"), "utf8");
  assert.match(html, /bubble\.textContent=m\.content/);
  assert.match(html, /source\.textContent=/);
  assert.doesNotMatch(html, /innerHTML\s*=\s*[^;]*m\.content/);
});

test("Supabase hardening migration enforces roles, owner scope, rate limits, and append-only audit", () => {
  const sql = fs.readFileSync(path.join(__dirname, "../supabase/security-hardening.sql"), "utf8");
  assert.match(sql, /add column if not exists role text not null default 'user'/i);
  assert.match(sql, /grant update \(display_name\) on public\.profiles to authenticated/i);
  assert.match(sql, /alter table public\.api_rate_limits enable row level security/i);
  assert.match(sql, /consume_api_rate_limit/i);
  assert.match(sql, /security definer\s+set search_path = public, pg_temp/i);
  assert.match(sql, /record_security_event/i);
  assert.match(sql, /security_audit_events enable row level security/i);
  assert.match(sql, /revoke all on public\.security_audit_events from public, anon, authenticated/i);
});
