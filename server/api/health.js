const configuredOrigins = [
  "https://joker-ai-app.vercel.app",
  process.env.ALLOWED_ORIGIN
].filter(Boolean);

function isAllowedOrigin(origin) {
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    return parsed.protocol === "https:" &&
      parsed.origin === origin &&
      configuredOrigins.includes(parsed.origin);
  } catch {
    return false;
  }
}

export default function handler(req, res) {
  const origin = req.headers.origin;
  const allowed = isAllowedOrigin(origin);
  res.setHeader("Vary", "Origin");
  if (origin && allowed) res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (!allowed) return res.status(403).json({ ok: false, error: "Origin not allowed." });
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET") return res.status(405).json({ ok: false, error: "Method not allowed." });
  return res.status(200).json({ ok: true, server: "Joker AI", version: "2.1.0", chat: "ready" });
}
