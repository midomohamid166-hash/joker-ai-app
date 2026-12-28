// Health reports exact cloud key-pool configuration without exposing key values.
const keyPool = (name, count, includeBase = false) => [
  ...(includeBase ? [process.env[name]] : []),
  ...Array.from({ length: count }, (_, i) => process.env[`${name}_${i + 1}`])
].map(value => typeof value === "string" && value.trim() ? value.trim() : "").filter(Boolean);
function localBrainReady() {
  try { require("../joker-local-brain.js"); return typeof globalThis.JokerLocalBrain?.generate === "function"; }
  catch (_) { return false; }
}
module.exports = function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") { res.setHeader("Allow", "GET"); return res.status(405).json({ ok: false, error: "Method not allowed" }); }
  const groqKeys = keyPool("GROQ_API_KEY", 12, true);
  const geminiKeys = keyPool("GEMINI_API_KEY", 15);
  const openrouterKeys = keyPool("OPENROUTER_API_KEY", 4);
  const localReady = localBrainReady();
  const groq = groqKeys.length > 0, gemini = geminiKeys.length > 0, openrouter = openrouterKeys.length > 0;
  const cloudConfigured = groq || gemini || openrouter;
  const totalConfigured = groqKeys.length + geminiKeys.length + openrouterKeys.length;
  return res.status(200).json({
    ok: true, commitSha: process.env.VERCEL_GIT_COMMIT_SHA || process.env.COMMIT_REF || null,
    provider: groq ? "Groq" : (gemini ? "Gemini" : (openrouter ? "OpenRouter" : "Joker Local")),
    configured: cloudConfigured || localReady, localReady,
    keyCounts: {
      groq: { configured: groqKeys.length, slots: 13 },
      gemini: { configured: geminiKeys.length, slots: 15 },
      openrouter: { configured: openrouterKeys.length, slots: 4 },
      total: { configured: totalConfigured, slots: 32 }
    },
    providers: { groq, gemini, openrouter, local: localReady },
    fallbackConfigured: localReady,
    serviceMode: cloudConfigured ? (groq && (gemini || openrouter) ? "cloud_with_fallback" : "cloud_optional") : (localReady ? "local_primary" : "unavailable")
  });
};
