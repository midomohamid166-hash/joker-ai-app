import serverSecurity from "../../lib/server-security.js";
const { setApiSecurityHeaders, verifySupabaseUser, consumeRateLimit, recordSecurityEvent } = serverSecurity;
const configuredOrigins = [
  "https://joker-ai-app.vercel.app",
  process.env.ALLOWED_ORIGIN
].filter(Boolean);

function isAllowedOrigin(origin) {
  if (!origin) return true; // Non-browser clients have no Origin header.
  return origin.startsWith("https://") && configuredOrigins.includes(origin);
}

function cors(req, res) {
  const origin = req.headers.origin;
  const allowed = isAllowedOrigin(origin);
  res.setHeader("Vary", "Origin");
  if (origin && allowed) res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  return allowed;
}

const keys = (name) => [...new Set([
  process.env[name],
  ...Array.from({ length: 8 }, (_, i) => process.env[`${name}_${i + 1}`])
].filter(Boolean))];

const PERSONAS = {
  helpful: "أنت جوكر، مساعد ودود وواضح. أجب باللغة التي يستخدمها المستخدم.",
  expert: "أنت جوكر، خبير محترف. قدّم حلولًا دقيقة ومنظمة مع توضيح الافتراضات.",
  teacher: "أنت جوكر، معلّم صبور. اشرح خطوة بخطوة وبأمثلة بسيطة.",
  creative: "أنت جوكر، مساعد مبدع. اقترح أفكارًا مبتكرة وعملية.",
  concise: "أنت جوكر، مساعد مختصر ومباشر. أعطِ الإجابة المفيدة دون إطالة."
};

const MAX_MESSAGES = 60;
const MAX_MESSAGE_CHARS = 20000;
const MAX_TOTAL_CHARS = 100000;

function validImageData(value) {
  if (typeof value !== "string" || value.length > 3_500_000) return false;
  const match = value.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!match) return false;
  let bytes;
  try { bytes = Buffer.from(match[2], "base64"); } catch (_) { return false; }
  if (!bytes.length || bytes.length > 3 * 1024 * 1024 || bytes.toString("base64") !== match[2]) return false;
  if (match[1] === "png") return bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]));
  if (match[1] === "jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  return bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
}

function validateMessages(body) {
  const incoming = Array.isArray(body.messages)
    ? body.messages
    : (typeof body.message === "string" ? [{ role: "user", content: body.message }] : []);
  if (!incoming.length) return { error: "Send messages[] or message.", status: 400 };
  if (incoming.length > MAX_MESSAGES) return { error: "Too many messages.", status: 413 };

  let totalChars = 0;
  const messages = [];
  for (const item of incoming) {
    // Only conversation turns are accepted from the browser; persona instructions are server-owned.
    if (!item || typeof item !== "object" ||
        !["user", "assistant"].includes(item.role) ||
        typeof item.content !== "string") {
      return { error: "Each message must have a valid role and string content.", status: 400 };
    }
    if (item.content.length > MAX_MESSAGE_CHARS) {
      return { error: "A message is too long.", status: 413 };
    }
    totalChars += item.content.length;
    if (totalChars > MAX_TOTAL_CHARS) {
      return { error: "The conversation is too large.", status: 413 };
    }
    const message = { role: item.role, content: item.content };
    if (item.image !== undefined) {
      if (item.role !== "user" || !validImageData(item.image)) {
        return { error: "Each image must be a valid PNG, JPEG, or WebP data URL on a user message.", status: 400 };
      }
      message.image = item.image;
    }
    messages.push(message);
  }
  if (messages[messages.length - 1]?.role !== "user") return { error: "The last message must be from the user.", status: 400 };
  const persona = typeof body.persona === "string" && Object.hasOwn(PERSONAS, body.persona) ? body.persona : "helpful";
  return { messages: [{ role: "system", content: PERSONAS[persona] }, ...messages], hasImage: messages.some(m => !!m.image) };
}

// Keep the timeout active while the provider response body is read too.
async function providerFetch(url, options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    let responseText = "";
    let data = {};
    if (typeof response.text === "function") {
      responseText = await response.text().catch(() => "");
      try { data = responseText ? JSON.parse(responseText) : {}; } catch {}
    } else if (typeof response.json === "function") {
      // Keep compatibility with lightweight fetch mocks and JSON-only response adapters.
      try { data = await response.json(); } catch {}
      try { responseText = JSON.stringify(data); } catch {}
    }
    return { ok: response.ok, status: response.status, headers: response.headers, data, responseText };
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  setApiSecurityHeaders(res);
  if (!cors(req, res)) return res.status(403).json({ error: "Origin not allowed." });
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });

  const parsed = validateMessages(req.body || {});
  if (parsed.error) return res.status(parsed.status).json({ error: parsed.error });
  const auth = await verifySupabaseUser(req.body?.auth);
  if (!auth) return res.status(401).json({ error: "A valid Joker sign-in session is required." });
  let allowed;
  try { allowed = await consumeRateLimit(auth, "chat", 20, 60); }
  catch { return res.status(503).json({ error: "Security rate limiting is not configured." }); }
  if (!allowed) {
    await recordSecurityEvent(auth, "rate_limited", "chat", 429, req, { limit: 20, windowSeconds: 60 });
    res.setHeader("Retry-After", "60");
    return res.status(429).json({ error: "Message rate limit reached. Retry in one minute.", retryAfter: 60 });
  }
  await recordSecurityEvent(auth, "chat_request_accepted", "chat", 202, req, { hasImage: parsed.hasImage, messageCount: parsed.messages.length });
  const messages = parsed.messages;
  const errors = [];
  const groqModel = parsed.hasImage ? "qwen/qwen3.8-27b" : (process.env.GROQ_MODEL || "openai/gpt-oss-120b");
  const groqMessages = messages.map(message => message.image ? {
    role: message.role,
    content: [
      { type: "text", text: message.content },
      { type: "image_url", image_url: { url: message.image } }
    ]
  } : { role: message.role, content: message.content });
  const groqAttempts = [];
  let retryAfter = 0;

  for (const key of keys("GROQ_API_KEY")) {
    try {
      const r = await providerFetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: groqModel,
          messages: groqMessages,
          temperature: 0.7,
          max_tokens: 3000
        })
      });
      const d = r.data;
      const reply = d?.choices?.[0]?.message?.content;
      const rawError = d?.error?.message || d?.message || r.responseText || "";
      const safeError = String(rawError)
        .replace(/Bearer\s+[A-Za-z0-9._~-]+/gi, "Bearer [REDACTED]")
        .replace(/gsk_[A-Za-z0-9]+/g, "[REDACTED_GROQ_KEY]")
        .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED_API_KEY]");
      groqAttempts.push({ provider: "Groq", model: groqModel, status: r.status, ...(r.ok ? {} : { error: safeError || "Empty Groq error response" }) });
      if (r.ok && typeof reply === "string" && reply.trim()) {
        return res.status(200).json({
          reply, message: reply, provider: "Groq",
          model: groqModel
        });
      }
      const message = d?.error?.message || d?.message || r.responseText || `Groq HTTP ${r.status}`;
      errors.push(message);
      if (r.status === 429) {
        const match = message.match(/try again in ([0-9.]+)s/i);
        const header = Number(r.headers.get("retry-after"));
        retryAfter = Math.max(retryAfter,
          Number.isFinite(header) && header > 0 ? header :
          (match ? Math.ceil(Number(match[1])) : 15));
      }
    } catch (e) {
      const message = String(e?.message || e).replace(/Bearer\s+[A-Za-z0-9._~-]+/gi, "Bearer [REDACTED]").slice(0, 8000);
      errors.push(message);
      groqAttempts.push({ provider: "Groq", model: groqModel, status: "NETWORK_ERROR", error: message });
    }
  }

  if (parsed.hasImage) {
    return res.status(502).json({
      ok: false,
      error: "Groq vision request failed; image was not sent to a text-only model.",
      provider: "Groq",
      model: groqModel,
      diagnostics: { attempts: groqAttempts }
    });
  }

  const systemText = messages.find(m => m.role === "system")?.content || PERSONAS.helpful;
  const contents = messages.filter(m => m.role !== "system").map(m => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }]
  }));
  for (const key of keys("GEMINI_API_KEY")) {
    try {
      const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
      const r = await providerFetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ systemInstruction: { parts: [{ text: systemText }] }, contents })
        }
      );
      const d = r.data;
      const reply = d?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("");
      if (r.ok && typeof reply === "string" && reply.trim()) {
        return res.status(200).json({ reply, message: reply, provider: "Gemini", model });
      }
      errors.push(d?.error?.message || `Gemini ${r.status}`);
    } catch (e) {
      errors.push(e.name === "AbortError" ? "Gemini request timed out." : "Gemini request failed.");
    }
  }

  if (retryAfter) {
    res.setHeader("Retry-After", String(retryAfter));
    return res.status(429).json({ error: "AI provider rate limit reached.", retryAfter });
  }
  return res.status(503).json({ error: "AI service is temporarily unavailable." });
}
