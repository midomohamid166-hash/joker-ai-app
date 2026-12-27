"use strict";

const clean = value => typeof value === "string" ? value.trim() : "";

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

module.exports = { verifyOwner };
