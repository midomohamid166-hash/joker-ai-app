"use strict";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ENDPOINTS = new Set([
  "chat", "dev_task", "evolution", "runway_image", "runway_video",
  "runway_status", "discovery", "agent_plan"
]);

function setApiSecurityHeaders(res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
}

function sameOriginRequest(req) {
  const headers = req.headers || {};
  const origin = headers.origin;
  const fetchSite = String(headers["sec-fetch-site"] || "").toLowerCase();
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") return false;
  if (!origin) return true; // Native clients authenticate with a bearer session, not cookies.
  const host = String(headers.host || "").toLowerCase();
  try {
    const parsed = new URL(origin);
    if (!["https:", "http:"].includes(parsed.protocol) || parsed.username || parsed.password) return false;
    if (parsed.protocol !== "https:" && !/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(parsed.host)) return false;
    return !!host && parsed.host.toLowerCase() === host;
  } catch {
    return false;
  }
}

function parseSupabaseAuth(auth) {
  if (!auth || typeof auth !== "object" ||
      typeof auth.url !== "string" || typeof auth.anonKey !== "string" ||
      typeof auth.accessToken !== "string" ||
      auth.anonKey.length < 12 || auth.anonKey.length > 2048 ||
      auth.accessToken.length < 20 || auth.accessToken.length > 8192) return null;
  try {
    const url = new URL(auth.url);
    if (url.protocol !== "https:" || !/^[a-z0-9-]+\.supabase\.co$/i.test(url.hostname) ||
        url.username || url.password || url.port || url.pathname !== "/" || url.search || url.hash) return null;
    return { url: url.origin, anonKey: auth.anonKey, accessToken: auth.accessToken };
  } catch {
    return null;
  }
}

async function verifySupabaseUser(auth, fetcher = fetch) {
  const parsed = parseSupabaseAuth(auth);
  if (!parsed) return null;
  try {
    const response = await fetcher(parsed.url + "/auth/v1/user", {
      method: "GET",
      headers: { apikey: parsed.anonKey, Authorization: "Bearer " + parsed.accessToken },
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) return null;
    const user = await response.json().catch(() => ({}));
    if (!user || typeof user.id !== "string" || !UUID.test(user.id)) return null;
    return { ...parsed, userId: user.id, email: typeof user.email === "string" ? user.email : null };
  } catch {
    return null;
  }
}

async function consumeRateLimit(auth, endpoint, limit, windowSeconds, fetcher = fetch) {
  if (!auth || !ENDPOINTS.has(endpoint) ||
      !Number.isInteger(limit) || limit < 1 || limit > 1000 ||
      !Number.isInteger(windowSeconds) || windowSeconds < 1 || windowSeconds > 3600) {
    throw new Error("Invalid rate limit configuration");
  }
  const response = await fetcher(auth.url + "/rest/v1/rpc/consume_api_rate_limit", {
    method: "POST",
    headers: {
      apikey: auth.anonKey,
      Authorization: "Bearer " + auth.accessToken,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ p_endpoint: endpoint, p_limit: limit, p_window_seconds: windowSeconds }),
    signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) throw new Error("Rate limit service unavailable");
  const allowed = await response.json().catch(() => null);
  if (typeof allowed !== "boolean") throw new Error("Invalid rate limit response");
  return allowed;
}

async function recordSecurityEvent(auth, eventType, endpoint, statusCode, req, details = {}, fetcher = fetch) {
  if (!auth || typeof eventType !== "string" || !eventType || eventType.length > 80 ||
      typeof endpoint !== "string" || !endpoint || endpoint.length > 80 ||
      !details || typeof details !== "object" || Array.isArray(details)) return false;
  const requestId = String(req?.headers?.["x-vercel-id"] || req?.headers?.["x-request-id"] || "").slice(0, 128);
  try {
    const response = await fetcher(auth.url + "/rest/v1/rpc/record_security_event", {
      method: "POST",
      headers: {
        apikey: auth.anonKey,
        Authorization: "Bearer " + auth.accessToken,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        p_event_type: eventType,
        p_endpoint: endpoint,
        p_status_code: Number.isInteger(statusCode) ? statusCode : null,
        p_request_id: requestId,
        p_details: details
      }),
      signal: AbortSignal.timeout(5000)
    });
    return response.ok;
  } catch {
    return false;
  }
}

module.exports = {
  setApiSecurityHeaders,
  sameOriginRequest,
  parseSupabaseAuth,
  verifySupabaseUser,
  consumeRateLimit,
  recordSecurityEvent
};
