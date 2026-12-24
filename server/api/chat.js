const cors = (req, res) => {
  const allowed = new Set([
    "https://joker-ai-app-git-feature-joker-full-upgrade-joker-994d.vercel.app",
    "https://joker-ai-app.vercel.app",
    process.env.ALLOWED_ORIGIN
  ].filter(Boolean));
  const origin = req.headers.origin;
  const originAllowed = !origin || allowed.has(origin);
  res.setHeader("Vary", "Origin");
  // Never reflect arbitrary origins or use wildcard CORS.
  if (origin && originAllowed) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  return originAllowed;
};
const keys = (name) => [...new Set([process.env[name], ...[1,2,3,4,5,6,7,8].map(i => process.env[`${name}_${i}`])].filter(Boolean))];

export default async function handler(req, res) {
  if (!cors(req, res)) return res.status(403).json({ error: "Origin not allowed." });
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const body = req.body || {};
  const incoming = Array.isArray(body.messages) ? body.messages : (typeof body.message === "string" ? [{ role: "user", content: body.message }] : []);
  if (!incoming.length) return res.status(400).json({ error: "Send messages[] or message." });
  if (incoming.length > 60) return res.status(413).json({ error: "Too many messages. Keep the conversation to 60 messages or fewer." });
  const allowedRoles = new Set(["system", "user", "assistant"]);
  let totalChars = 0;
  const messages = [];
  for (const item of incoming) {
    if (!item || typeof item !== "object" || !allowedRoles.has(item.role) || typeof item.content !== "string") {
      return res.status(400).json({ error: "Each message must have a valid role and string content." });
    }
    if (item.content.length > 20000) return res.status(413).json({ error: "A message is too long (20,000 characters maximum)." });
    totalChars += item.content.length;
    if (totalChars > 100000) return res.status(413).json({ error: "The conversation is too large (100,000 characters maximum)." });
    messages.push({ role: item.role, content: item.content });
  }
  const errors = [];
  let retryAfter = 0;
  for (const key of keys("GROQ_API_KEY")) {
    try {
      const r = await fetch("https://api.groq.com/openai/v1/chat/completions", { method: "POST", headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ model: process.env.GROQ_MODEL || "openai/gpt-oss-120b", messages, temperature: 0.7, max_tokens: 3000 }) });
      const d = await r.json().catch(() => ({}));
      const reply = d?.choices?.[0]?.message?.content;
      if (r.ok && reply) return res.status(200).json({ reply, message: reply, provider: "Groq", model: process.env.GROQ_MODEL || "openai/gpt-oss-120b" });
      const message = d?.error?.message || `Groq ${r.status}`;
      errors.push(message);
      if (r.status === 429) {
        const match = message.match(/try again in ([0-9.]+)s/i);
        const header = Number(r.headers.get("retry-after"));
        retryAfter = Math.max(retryAfter, Number.isFinite(header) && header > 0 ? header : (match ? Math.ceil(Number(match[1])) : 15));
      }
    } catch (e) { errors.push(e.message); }
  }
  const contents = messages.filter(m => m.role !== "system").map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: String(m.content || "") }] }));
  for (const key of keys("GEMINI_API_KEY")) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || "gemini-2.0-flash"}:generateContent?key=${key}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ systemInstruction: messages.filter(m => m.role === "system").map(m => String(m.content || "")).join("\n\n") ? { parts: [{ text: messages.filter(m => m.role === "system").map(m => String(m.content || "")).join("\n\n") }] } : undefined, contents }) });
      const d = await r.json().catch(() => ({}));
      const reply = d?.candidates?.[0]?.content?.parts?.map(p => p.text).join("");
      if (r.ok && reply) return res.status(200).json({ reply, message: reply, provider: "Gemini", model: process.env.GEMINI_MODEL || "gemini-2.0-flash" });
      errors.push(d?.error?.message || `Gemini ${r.status}`);
    } catch (e) { errors.push(e.message); }
  }
  if (retryAfter) {
    res.setHeader("Retry-After", String(retryAfter));
    return res.status(429).json({ error: "Groq free-tier rate limit reached.", retryAfter, details: errors });
  }
  return res.status(500).json({ error: "No AI key worked.", details: errors });
}
