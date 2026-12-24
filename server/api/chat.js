const SYSTEM_PROMPT = "أنت جوكر، مساعد ذكاء اصطناعي ذكي وودود. تحدث بالعربية باللهجة المصرية ما لم يطلب المستخدم لغة أخرى. كن واضحًا ومفيدًا.";

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Method not allowed. Use POST." });

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return res.status(500).json({ ok: false, error: "Server configuration error: OPENAI_API_KEY is missing." });

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const incoming = Array.isArray(body.messages)
      ? body.messages.filter(m => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string").slice(-20)
      : (typeof body.message === "string" && body.message.trim()
          ? [{ role: "user", content: body.message.trim() }]
          : []);

    if (!incoming.length) return res.status(400).json({ ok: false, error: "اكتب رسالة الأول." });

    const upstream = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...incoming],
        temperature: 0.7
      })
    });

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const message = data?.error?.message || `AI provider returned HTTP ${upstream.status}`;
      return res.status(upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502)
        .json({ ok: false, error: message });
    }

    const reply = data?.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) {
      return res.status(502).json({ ok: false, error: "مفيش رد وصل من خدمة الذكاء الاصطناعي." });
    }
    return res.status(200).json({ ok: true, reply: reply.trim(), response: reply.trim() });
  } catch (error) {
    console.error("Joker chat error:", error);
    return res.status(500).json({ ok: false, error: "حصل خطأ داخلي أثناء معالجة الرسالة." });
  }
}
