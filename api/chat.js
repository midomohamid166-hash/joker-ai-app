// Same-origin chat endpoint. Provider keys remain server-side.
const PERSONAS = {
  helpful: "أنت جوكر، مساعد ودود وواضح. أجب باللغة التي يستخدمها المستخدم.",
  expert: "أنت جوكر، خبير محترف. قدّم حلولًا دقيقة ومنظمة مع توضيح الافتراضات.",
  teacher: "أنت جوكر، معلّم صبور. اشرح خطوة بخطوة وبأمثلة بسيطة.",
  creative: "أنت جوكر، مساعد مبدع. اقترح أفكارًا مبتكرة وعملية.",
  concise: "أنت جوكر، مساعد مختصر ومباشر. أعطِ الإجابة المفيدة دون إطالة.",
  gpt: "أنت GPT، المساعد الرئيسي داخل تطبيق Joker. افهم طلب المستخدم، وقدّم توجيهًا دقيقًا يساعد Joker على التنفيذ والاختبار والإصلاح. إذا أرسل التطبيق تعليمات إنشاء مشروع تطلب HTML كاملًا، التزم بها وأخرج HTML فقط. لا تدّعِ تنفيذ أو اختبار شيء لم يحدث فعليًا. لا تنفذ عمليات أمنية حساسة إلا بتفويض صريح ومحدد من المستخدم."
};
const MAX_MESSAGES = 24;
const MAX_MESSAGE_CHARS = 30000;
const MAX_TOTAL_CHARS = 100000;
const providerKeys = name => [...new Set([
  process.env[name],
  ...Array.from({ length: 8 }, (_, i) => process.env[`${name}_${i + 1}`])
].map(value => (value || "").trim()).filter(Boolean))];

function validate(body) {
  const messages = Array.isArray(body?.messages)
    ? body.messages
    : (typeof body?.message === "string" ? [{ role: "user", content: body.message }] : []);
  if (!messages.length || messages.length > MAX_MESSAGES) return null;
  let total = 0;
  for (const item of messages) {
    if (!item || !["user", "assistant"].includes(item.role) ||
        typeof item.content !== "string" || !item.content.trim() ||
        item.content.length > MAX_MESSAGE_CHARS) return null;
    total += item.content.length;
    if (total > MAX_TOTAL_CHARS) return null;
  }
  if (messages[messages.length - 1].role !== "user") return null;
  const persona = typeof body.persona === "string" && Object.hasOwn(PERSONAS, body.persona)
    ? body.persona : "helpful";
  return { persona: PERSONAS[persona], personaId: persona, messages };
}

function retrySeconds(response, data) {
  const header = Number(response.headers?.get?.("retry-after"));
  if (Number.isFinite(header) && header > 0) return Math.ceil(header);
  const message = data?.error?.message || "";
  const match = message.match(/try again in ([0-9.]+)s/i);
  return match ? Math.ceil(Number(match[1])) : 0;
}

async function providerFetch(url, options, deadline) {
  const remaining = deadline - Date.now();
  if (remaining <= 0) throw new Error("Provider deadline reached");
  return fetch(url, { ...options, signal: AbortSignal.timeout(Math.min(25000, remaining)) });
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); }
    catch { return res.status(400).json({ ok: false, error: "Invalid JSON" }); }
  }
  const parsed = validate(body || {});
  if (!parsed) return res.status(400).json({ ok: false, error: "Invalid messages" });

  if (parsed.personaId === "gpt") {
    const key = (process.env.OPENAI_API_KEY || "").trim();
    if (!key) {
      return res.status(503).json({ ok: false, error: "GPT mode needs OPENAI_API_KEY in the Vercel environment." });
    }
    const model = process.env.OPENAI_MODEL || "gpt-6.2-sol";
    try {
      const upstream = await providerFetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          reasoning: { effort: "medium" },
          instructions: parsed.persona,
          input: parsed.messages,
          max_output_tokens: 3000
        })
      }, Date.now() + 75000);
      const data = await upstream.json().catch(() => ({}));
      const reply = typeof data.output_text === "string" ? data.output_text :
        (Array.isArray(data.output) ? data.output.flatMap(item =>
          item?.type === "message" && Array.isArray(item.content) ? item.content : []
        ).filter(part => part?.type === "output_text" && typeof part.text === "string")
          .map(part => part.text).join("\n") : "");
      if (upstream.ok && reply.trim()) {
        return res.status(200).json({ ok: true, reply: reply.trim(), provider: "OpenAI GPT", model });
      }
      if (upstream.status === 429) {
        const wait = retrySeconds(upstream, data);
        if (wait) res.setHeader("Retry-After", String(wait));
        return res.status(429).json({ ok: false, error: "OpenAI GPT rate limit reached", retryAfter: wait || null });
      }
      return res.status(503).json({ ok: false, error: "OpenAI GPT request failed. Check the API key, model access, and API billing." });
    } catch {
      return res.status(503).json({ ok: false, error: "OpenAI GPT service is temporarily unavailable." });
    }
  }

  const groqKeys = providerKeys("GROQ_API_KEY");
  const geminiKeys = providerKeys("GEMINI_API_KEY");
  if (!groqKeys.length && !geminiKeys.length) {
    return res.status(503).json({ ok: false, error: "AI keys are not configured" });
  }

  const deadline = Date.now() + 75000;
  const groqModel = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
  let retryAfter = 0;
  const groqMessages = [{ role: "system", content: parsed.persona }, ...parsed.messages];

  for (const key of groqKeys) {
    try {
      const upstream = await providerFetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
        body: JSON.stringify({ model: groqModel, messages: groqMessages, temperature: 0.7, max_tokens: 3000 })
      }, deadline);
      const data = await upstream.json().catch(() => ({}));
      const reply = data?.choices?.[0]?.message?.content;
      if (upstream.ok && typeof reply === "string" && reply.trim()) {
        return res.status(200).json({ ok: true, reply: reply.trim(), provider: "Groq", model: groqModel });
      }
      if (upstream.status === 429) retryAfter = Math.max(retryAfter, retrySeconds(upstream, data));
    } catch {
      // Try the next configured key, then the secondary provider.
    }
  }

  const geminiModel = process.env.GEMINI_MODEL || "gemini-2.0-flash";
  const contents = parsed.messages.map(message => ({
    role: message.role === "assistant" ? "model" : "user",
    parts: [{ text: message.content }]
  }));
  for (const key of geminiKeys) {
    try {
      const url = "https://generativelanguage.googleapis.com/v1beta/models/" +
        encodeURIComponent(geminiModel) + ":generateContent?key=" + encodeURIComponent(key);
      const upstream = await providerFetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: parsed.persona }] },
          contents
        })
      }, deadline);
      const data = await upstream.json().catch(() => ({}));
      const reply = data?.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("");
      if (upstream.ok && typeof reply === "string" && reply.trim()) {
        return res.status(200).json({ ok: true, reply: reply.trim(), provider: "Gemini", model: geminiModel });
      }
      if (upstream.status === 429) retryAfter = Math.max(retryAfter, retrySeconds(upstream, data));
    } catch {
      // Continue through the configured Gemini key pool.
    }
  }

  if (retryAfter > 0) {
    res.setHeader("Retry-After", String(retryAfter));
    return res.status(429).json({ ok: false, error: "AI provider rate limit reached", retryAfter });
  }
  return res.status(503).json({ ok: false, error: "AI service is temporarily unavailable" });
};
