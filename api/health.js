// Health reports cloud configuration and verifies that the local fallback module loads.
const providerKeys = (name, numberedCount = 30) => [
  process.env[name],
  ...Array.from({ length: numberedCount }, (_, i) => process.env[`${name}_${i + 1}`])
].some(value => typeof value === "string" && value.trim().length > 0);

function localBrainReady() {
  try {
    require("../joker-local-brain.js");
    return typeof globalThis.JokerLocalBrain?.generate === "function";
  } catch (_) {
    return false;
  }
}

module.exports = function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }
  const groq = providerKeys("GROQ_API_KEY");
  const gemini = providerKeys("GEMINI_API_KEY");
  const openai = providerKeys("OPENAI_API_KEY", 8);
  const openrouter = providerKeys("OPENROUTER_API_KEY");
  const localReady = localBrainReady();
  const cloudConfigured = groq || gemini || openrouter || openai;
  return res.status(200).json({
    ok: true,
    commitSha: process.env.VERCEL_GIT_COMMIT_SHA || process.env.COMMIT_REF || null,
    provider: groq ? "Groq" : (gemini ? "Gemini" : (openrouter ? "OpenRouter" : (openai ? "OpenAI" : "Joker Local"))),
    configured: cloudConfigured || localReady,
    localReady,
    keyCounts: { gemini: { configured: Array.from({length:4}, (_,i) => !!String(process.env[`GEMINI_API_KEY_${i+1}`] || "").trim()).filter(Boolean).length, slots: 4 }, groq: { configured: Array.from({length:4}, (_,i) => !!String(process.env[`GROQ_API_KEY_${i+1}`] || "").trim()).filter(Boolean).length, slots: 4 } },
    providers: { groq, gemini, openrouter, openai, local: localReady },
    fallbackConfigured: localReady,
    serviceMode: cloudConfigured ? (groq && gemini ? "cloud_with_fallback" : "cloud_optional") : (localReady ? "local_primary" : "unavailable")
  });
};
