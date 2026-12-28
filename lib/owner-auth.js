"use strict";

const clean = value => typeof value === "string" ? value.trim() : "";
const OWNER_PASSWORD_CONFIRMATION_WINDOW_SECONDS = 5 * 60;

async function verifyOwner(accessToken, fetcher = fetch) {
  const url = clean(process.env.SUPABASE_URL);
  const anonKey = clean(process.env.SUPABASE_ANON_KEY);
  const ownerId = clean(process.env.JOKER_OWNER_USER_ID);

  if (!url || !anonKey || !ownerId) {
    return { ok: false, status: 503, code: "OWNER_AUTH_NOT_CONFIGURED" };
  }

  let parsed;
  try { parsed = new URL(url); } catch {}
  if (!parsed || parsed.protocol !== "https:" || !parsed.hostname.endsWith(".supabase.co")) {
    return { ok: false, status: 503, code: "SUPABASE_SERVER_CONFIG_INVALID" };
  }

  let response;
  try {
    response = await fetcher(parsed.origin + "/auth/v1/user", {
      method: "GET",
      headers: { apikey: anonKey, Authorization: "Bearer " + accessToken }
    });
  } catch {
    return { ok: false, status: 401, code: "AUTH_REQUIRED" };
  }
  if (!response.ok) return { ok: false, status: 401, code: "AUTH_REQUIRED" };

  let user;
  try { user = await response.json(); } catch {}
  if (!user || typeof user.id !== "string" || !user.id) {
    return { ok: false, status: 401, code: "AUTH_REQUIRED" };
  }

  // Anonymous sessions and unconfirmed email identities are never owners,
  // even if a caller supplies the owner's display name or metadata.
  const verifiedEmail = clean(user.email).toLowerCase();
  const emailIsConfirmed = !!(user.email_confirmed_at || user.confirmed_at);
  if (user.is_anonymous === true || !verifiedEmail || !emailIsConfirmed) {
    return { ok: false, status: 403, code: "OWNER_ONLY" };
  }

  // The only owner credential is the immutable UUID stored in server settings.
  // Google OAuth and passkeys resolve to this same Supabase user ID.
  if (user.id !== ownerId) return { ok: false, status: 403, code: "OWNER_ONLY" };

  return { ok: true, userId: user.id };
}


function hasRecentPasswordConfirmation(accessToken, nowSeconds = Math.floor(Date.now() / 1000)) {
  const token = clean(accessToken);
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  let claims;
  try { claims = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")); }
  catch { return false; }
  const maxAge = OWNER_PASSWORD_CONFIRMATION_WINDOW_SECONDS;
  const methods = Array.isArray(claims.amr) ? claims.amr : [];
  return methods.some(entry => {
    if (!entry || entry.method !== "password") return false;
    const timestamp = Number(entry.timestamp);
    return Number.isFinite(timestamp) && timestamp <= nowSeconds && nowSeconds - timestamp <= maxAge;
  });
}

async function verifyOwnerPasswordConfirmation(accessToken, fetcher = fetch) {
  const identity = await verifyOwner(accessToken, fetcher);
  if (!identity.ok) return identity;
  if (!hasRecentPasswordConfirmation(accessToken)) {
    return { ok: false, status: 403, code: "OWNER_PASSWORD_CONFIRMATION_REQUIRED" };
  }
  return identity;
}

module.exports = { verifyOwner, hasRecentPasswordConfirmation, verifyOwnerPasswordConfirmation };
