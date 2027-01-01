// Health reports exact cloud key-pool configuration without exposing key values.
const { getNamedProviderKeys } = require("../server/lib/provider-keys.cjs");
const keyPool = (name, count, includeBase = false) =>
  getNamedProviderKeys(name, count, includeBase).map(item => item.key);
function localBrainReady() {
  try { require("../joker-local-brain.js"); return typeof globalThis.JokerLocalBrain?.generate === "function"; }
  catch (_) { return false; }
}
module.exports = function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") { res.setHeader("Allow", "GET"); return res.status(405).json({ ok: false, error: "Method not allowed" }); }
  const groqKeys = keyPool("GROQ_API_KEY", 12, true);
  const geminiKeys = keyPool("GEMINI_API_KEY", 15, true);
  const openrouterKeys = keyPool("OPENROUTER_API_KEY", 4, true);
  const localReady = localBrainReady();
  const localUrl = process.env.JOKER_LOCAL_MODEL_URL || "";
  const localEnvironment = process.env.VERCEL_ENV || process.env.NODE_ENV || "development";
  const localOllama = process.env.JOKER_ENABLE_LOCAL_OLLAMA_FALLBACK === "1" &&
    ["development", "test", "preview"].includes(localEnvironment) &&
    /^http:\/\/(?:127\.0\.0\.1|localhost):11434\/?$/.test(localUrl);
  const groq = groqKeys.length > 0, gemini = geminiKeys.length > 0, openrouter = openrouterKeys.length > 0;
  const cloudConfigured = groq || gemini || openrouter;
  const totalConfigured = groqKeys.length + geminiKeys.length + openrouterKeys.length;
  return res.status(200).json({
    ok: true, commitSha: process.env.VERCEL_GIT_COMMIT_SHA || "local-dev", branch: process.env.VERCEL_GIT_COMMIT_REF || null,
    deployment: { environment: process.env.VERCEL_ENV || null, developmentPreview: process.env.VERCEL_ENV === "preview" && process.env.VERCEL_GIT_COMMIT_REF === "feature/joker-full-upgrade" },
    provider: groq ? "Groq" : (gemini ? "Gemini" : (openrouter ? "OpenRouter" : (localOllama ? "Ollama Local" : "Joker Local"))),
    configured: cloudConfigured || localReady || localOllama, localReady, localOllama,
    keyCounts: {
      groq: { configured: groqKeys.length, slots: 13 },
      gemini: { configured: geminiKeys.length, slots: 16 },
      openrouter: { configured: openrouterKeys.length, slots: 5 },
      total: { configured: totalConfigured, slots: 34 }
    },
    providers: { groq, gemini, openrouter, local: localReady, localOllama },
    fallbackConfigured: localReady || localOllama,
    serviceMode: cloudConfigured ? (groq && (gemini || openrouter) ? "cloud_with_fallback" : "cloud_optional") : (localOllama ? "local_ollama_development" : (localReady ? "local_primary" : "unavailable"))
  });
};
