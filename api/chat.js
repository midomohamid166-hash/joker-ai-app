// Same-origin chat endpoint. GROQ_API_KEY stays on the server.
const personas = {
  helpful: "أنت جوكر، مساعد ودود وواضح. أجب بلغة المستخدم.",
  expert: "أنت جوكر، خبير محترف. قدّم حلولًا دقيقة ومنظمة.",
  teacher: "أنت جوكر، معلّم صبور. اشرح خطوة بخطوة.",
  creative: "أنت جوكر، مساعد مبدع. اقترح أفكارًا عملية.",
  concise: "أنت جوكر، مساعد مختصر ومباشر."
};
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ok:false,error:"Method not allowed"}); }
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { return res.status(400).json({ok:false,error:"Invalid JSON"}); } }
  const messages = body && body.messages;
  if (!Array.isArray(messages) || !messages.length || messages.length > 24 ||
      messages.some(m => !m || !["user","assistant"].includes(m.role) || typeof m.content !== "string" || !m.content.trim() || m.content.length > 30000) ||
      messages[messages.length-1].role !== "user") return res.status(400).json({ok:false,error:"Invalid messages"});
  if (!process.env.GROQ_API_KEY) return res.status(503).json({ok:false,error:"GROQ_API_KEY is not configured"});
  const persona = Object.prototype.hasOwnProperty.call(personas, body.persona) ? personas[body.persona] : personas.helpful;
  try {
    const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method:"POST", headers:{"Authorization":"Bearer "+process.env.GROQ_API_KEY,"Content-Type":"application/json"},
      body:JSON.stringify({model:process.env.GROQ_MODEL || "llama-3.3-70b-versatile",messages:[{role:"system",content:persona},...messages],temperature:0.7}),
      signal:AbortSignal.timeout(80000)
    });
    if (!upstream.ok) {
      const retry = upstream.headers.get("retry-after");
      if (retry) res.setHeader("Retry-After",retry);
      return res.status(upstream.status === 429 ? 429 : 502).json({ok:false,error:"AI provider request failed",retryAfter:retry ? Number(retry) || undefined : undefined});
    }
    const data = await upstream.json();
    const reply = data.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) return res.status(502).json({ok:false,error:"Empty AI response"});
    return res.status(200).json({ok:true,reply:reply.trim(),provider:"Groq"});
  } catch (err) {
    return res.status(err.name === "TimeoutError" ? 504 : 502).json({ok:false,error:"AI provider unavailable"});
  }
};
