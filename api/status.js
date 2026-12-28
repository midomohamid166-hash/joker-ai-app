// Read-only key counts; authenticated owner POST probes provider access without returning credentials.
const { verifyOwner } = require("./_owner-auth.js");
const keyPool = (name, count, includeBase = false) => [
  ...(includeBase ? [process.env[name]] : []),
  ...Array.from({ length: count }, (_, i) => process.env[`${name}_${i + 1}`])
].map(value => typeof value === "string" && value.trim() ? value.trim() : "").filter(Boolean);
function lastBook() {
  try {
    const books = require("../joker-learning.js").books();
    const b = books.reduce((a, x) => Number(x.id) > Number(a?.id || 0) ? x : a, null);
    return b ? { id: Number(b.id), title: String(b.title || "") } : null;
  } catch { return null; }
}
async function probeKey(provider, key) {
  let url, headers;
  if (provider === "groq") {
    url = "https://api.groq.com/openai/v1/models";
    headers = { Authorization: "Bearer " + key };
  } else if (provider === "gemini") {
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model);
    headers = { "x-goog-api-key": key };
  } else {
    url = "https://openrouter.ai/api/v1/models";
    headers = { Authorization: "Bearer " + key };
  }
  try {
    const response = await fetch(url, { method: "GET", headers, signal: AbortSignal.timeout(5000) });
    return response.ok ? "working" : "failed";
  } catch { return "failed"; }
}
async function probePool(provider, keys, slots) {
  const checks = await Promise.all(keys.map(key => probeKey(provider, key)));
  return { slots, configured: keys.length, working: checks.filter(x => x === "working").length,
    failed: checks.filter(x => x === "failed").length, unchecked: 0, missing: slots - keys.length };
}
module.exports = async function (req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!["GET", "POST"].includes(req.method)) return res.status(405).json({ ok: false });
  const keys = {
    groq: keyPool("GROQ_API_KEY", 12, true),
    gemini: keyPool("GEMINI_API_KEY", 15),
    openrouter: keyPool("OPENROUTER_API_KEY", 4)
  };
  const providers = {
    groq: { slots: 13, configured: keys.groq.length, working: null, failed: null, unchecked: keys.groq.length, missing: 13 - keys.groq.length },
    gemini: { slots: 15, configured: keys.gemini.length, working: null, failed: null, unchecked: keys.gemini.length, missing: 15 - keys.gemini.length },
    openrouter: { slots: 4, configured: keys.openrouter.length, working: null, failed: null, unchecked: keys.openrouter.length, missing: 4 - keys.openrouter.length }
  };
  const totalConfigured = providers.groq.configured + providers.gemini.configured + providers.openrouter.configured;
  const total = { slots: 32, configured: totalConfigured, working: null, failed: null, unchecked: totalConfigured, missing: 32 - totalConfigured };
  const result = { ok: true, server: "responding", total, providers, lastBook: lastBook(), errors: null };
  if (req.method === "POST") {
    const token = String(req.headers.authorization || "").match(/^Bearer (.+)$/i)?.[1];
    if (!token) return res.status(401).json({ ok: false, code: "AUTH_REQUIRED" });
    const owner = await verifyOwner(token);
    if (!owner.ok) return res.status(owner.status).json({ ok: false, code: owner.code });
    [providers.groq, providers.gemini, providers.openrouter] = await Promise.all([
      probePool("groq", keys.groq, 13), probePool("gemini", keys.gemini, 15), probePool("openrouter", keys.openrouter, 4)
    ]);
    const working = providers.groq.working + providers.gemini.working + providers.openrouter.working;
    const failed = providers.groq.failed + providers.gemini.failed + providers.openrouter.failed;
    const missing = providers.groq.missing + providers.gemini.missing + providers.openrouter.missing;
    result.total = { slots: 32, configured: totalConfigured, working, failed, unchecked: 0, missing };
    result.probe = "provider metadata endpoints only; generation, model availability, and quota are not verified";
  }
  return res.status(200).json(result);
};
