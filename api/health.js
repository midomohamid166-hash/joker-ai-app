// Health reports provider key-pool configuration without exposing key values.
const { getNamedProviderKeys } = require("../server/lib/provider-keys.cjs");
const keyPool = (name, includeBase = false) => getNamedProviderKeys(name, undefined, includeBase).map(item => item.key);
function localBrainReady() {
  try { require("../joker-local-brain.js"); return typeof globalThis.JokerLocalBrain?.generate === "function"; }
  catch (_) { return false; }
}
module.exports = function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") { res.setHeader("Allow", "GET"); return res.status(405).json({ ok: false, error: "Method not allowed" }); }
  const groqKeys = keyPool("GROQ_API_KEY", true);
  const geminiKeys = keyPool("GEMINI_API_KEY", false);
  const openrouterKeys = keyPool("OPENROUTER_API_KEY", false);
  const localReady = localBrainReady();
  const groq = groqKeys.length > 0, gemini = geminiKeys.length > 0, openrouter = openrouterKeys.length > 0;
  const cloudConfigured = groq || gemini || openrouter;
  const totalConfigured = groqKeys.length + geminiKeys.length + openrouterKeys.length;
  return res.status(200).json({
    ok: true, commitSha: process.env.VERCEL_GIT_COMMIT_SHA || process.env.COMMIT_REF || null,
    provider: groq ? "Groq" : (gemini ? "Gemini" : (openrouter ? "OpenRouter" : "Joker Local")),
    configured: cloudConfigured || localReady, localReady,
    keyCounts: {
      groq: { configured: groqKeys.length, slots: groqKeys.length },
      gemini: { configured: geminiKeys.length, slots: geminiKeys.length },
      openrouter: { configured: openrouterKeys.length, slots: openrouterKeys.length },
      total: { configured: totalConfigured, slots: totalConfigured }
    },
    providers: { groq, gemini, openrouter, local: localReady },
    fallbackConfigured: localReady,
    serviceMode: cloudConfigured ? (groq && (gemini || openrouter) ? "cloud_with_fallback" : "cloud_optional") : (localReady ? "local_primary" : "unavailable")
  });
};
