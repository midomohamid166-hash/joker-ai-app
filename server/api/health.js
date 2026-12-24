const allowed = new Set([
  "https://joker-ai-app-git-feature-joker-full-upgrade-joker-994d.vercel.app",
  "https://joker-ai-app.vercel.app",
  process.env.ALLOWED_ORIGIN
].filter(Boolean));

export default function handler(req, res) {
  const origin = req.headers.origin;
  const originAllowed = !origin || allowed.has(origin);
  res.setHeader("Vary", "Origin");
  if (origin && originAllowed) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (!originAllowed) return res.status(403).json({ ok: false, error: "Origin not allowed." });
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET") return res.status(405).json({ ok: false, error: "Method not allowed" });
  return res.status(200).json({ ok: true, server: "Joker AI", version: "2.0.0", chat: "ready" });
}
