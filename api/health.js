// Health describes the app shell separately from optional cloud providers.
// Local fallback is bundled in the client and requires no provider credentials.
const providerKeys = (name, numberedCount = 11) => [
  process.env[name],
  ...Array.from({ length: numberedCount }, (_, i) => process.env[`${name}_${i + 1}`])
].some(value => typeof value === "string" && value.trim().length > 0);

module.exports = function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }
  const groq = providerKeys("GROQ_API_KEY");
  const gemini = providerKeys("GEMINI_API_KEY");
  const openai = providerKeys("OPENAI_API_KEY", 8);
  const cloudConfigured = groq || gemini || openai;
  return res.status(200).json({
    ok: true,
    provider: groq ? "Groq" : (gemini ? "Gemini" : (openai ? "OpenAI" : "Joker Local")),
    configured: true,
    localReady: true,
    providers: { groq, gemini, openai },
    fallbackConfigured: true,
    serviceMode: cloudConfigured ? (groq && gemini ? "cloud_with_fallback" : groq ? "cloud_optional" : "cloud_optional") : "local_primary"
  });
};
