// Same-origin health endpoint; never returns provider credentials.
const providerKeys = name => [
  process.env[name],
  ...Array.from({ length: 8 }, (_, i) => process.env[`${name}_${i + 1}`])
].some(value => typeof value === "string" && value.trim().length > 0);

module.exports = function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }
  const groq = providerKeys("GROQ_API_KEY");
  const gemini = providerKeys("GEMINI_API_KEY");
  const configured = groq || gemini;
  return res.status(configured ? 200 : 503).json({
    ok: configured,
    provider: groq ? "Groq" : (gemini ? "Gemini" : "none"),
    configured,
    providers: { groq, gemini },
    fallbackConfigured: gemini,
    serviceMode: groq ? (gemini ? "primary_with_fallback" : "primary_only") : (gemini ? "fallback_only" : "unconfigured")
  });
};
