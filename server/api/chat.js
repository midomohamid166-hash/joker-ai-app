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
const MAX_IMAGE_CHARS = 5_000_000;
const MAX_IMAGES = 3;

function validateMessages(body) {
  const incoming = Array.isArray(body.messages)
    ? body.messages
    : (typeof body.message === "string" ? [{ role: "user", content: body.message }] : []);
  if (!incoming.length) return { error: "Send messages[] or message.", status: 400 };
  if (incoming.length > MAX_MESSAGES) return { error: "Too many messages.", status: 413 };

  let totalChars = 0;
  let totalImageChars = 0;
  let imageCount = 0;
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
    let image;
    if (item.image !== undefined) {
      if (item.role !== "user" || typeof item.image !== "string" ||
          item.image.length > MAX_IMAGE_CHARS ||
          !/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(item.image)) {
        return { error: "Image must be a supported, valid data URL under 5 MB on a user message.", status: 400 };
      }
      const encoded = item.image.slice(item.image.indexOf(",") + 1);
      const decoded = Buffer.from(encoded, "base64");
      if (!decoded.length || decoded.toString("base64") !== encoded) {
        return { error: "Image data is not valid base64.", status: 400 };
      }
      if (imageCount >= MAX_IMAGES || totalImageChars + item.image.length > MAX_IMAGE_CHARS) {
        return { error: "The conversation may contain up to three images and 5 MB of image data.", status: 413 };
      }
      imageCount++;
      totalImageChars += item.image.length;
      image = item.image;
    }
    totalChars += item.content.length;
    if (totalChars > MAX_TOTAL_CHARS) {
      return { error: "The conversation is too large.", status: 413 };
    }
    messages.push({ role: item.role, content: item.content, ...(image ? { image } : {}) });
  }
  const persona = typeof body.persona === "string" && Object.hasOwn(PERSONAS, body.persona) ? body.persona : "helpful";
  return { messages: [{ role: "system", content: PERSONAS[persona] }, ...messages] };
}

async function providerFetch(url, options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  if (!cors(req, res)) return res.status(403).json({ error: "Origin not allowed." });
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });

  const parsed = validateMessages(req.body || {});
  if (parsed.error) return res.status(parsed.status).json({ error: parsed.error });
  const messages = parsed.messages;
  const errors = [];
  let retryAfter = 0;
  const hasImages = messages.some(m => typeof m.image === "string");
  const groqMessages = messages.map(m => {
    if (!m.image) return { role: m.role, content: m.content };
    return {
      role: m.role,
      content: [
        { type: "text", text: m.content },
        { type: "image_url", image_url: { url: m.image } }
      ]
    };
  });
  const groqModel = hasImages ? "qwen/qwen3.8-27b" : (process.env.GROQ_MODEL || "openai/gpt-oss-120b");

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
      const d = await r.json().catch(() => ({}));
      const reply = d?.choices?.[0]?.message?.content;
      if (r.ok && typeof reply === "string" && reply.trim()) {
        return res.status(200).json({
          reply, message: reply, provider: "Groq",
          model: groqModel
        });
      }
      const message = d?.error?.message || `Groq ${r.status}`;
      errors.push(message);
      if (r.status === 429) {
        const match = message.match(/try again in ([0-9.]+)s/i);
        const header = Number(r.headers.get("retry-after"));
        retryAfter = Math.max(retryAfter,
          Number.isFinite(header) && header > 0 ? header :
          (match ? Math.ceil(Number(match[1])) : 15));
      }
    } catch (e) {
      errors.push(e.name === "AbortError" ? "Groq request timed out." : "Groq request failed.");
    }
  }

  const systemText = messages.find(m => m.role === "system")?.content || PERSONAS.helpful;
  const contents = messages.filter(m => m.role !== "system").map(m => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [
      { text: m.content },
      ...(m.image ? [{
        inlineData: {
          mimeType: m.image.slice(5, m.image.indexOf(";")),
          data: m.image.slice(m.image.indexOf(",") + 1)
        }
      }] : [])
    ]
  }));
  for (const key of keys("GEMINI_API_KEY")) {
    try {
      const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
      const r = await providerFetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ systemInstruction: { parts: [{ text: systemText }] }, contents })
        }
      );
      const d = await r.json().catch(() => ({}));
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
