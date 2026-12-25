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
  const keys = [...new Set([process.env.GROQ_API_KEY, process.env.GROQ_API_KEY_2, process.env.GROQ_API_KEY_3].map(k => (k || "").trim()).filter(Boolean))];
  if (!keys.length) return res.status(503).json({ok:false,error:"Groq keys are not configured"});
  const persona = Object.prototype.hasOwnProperty.call(personas, body.persona) ? personas[body.persona] : personas.helpful;
  // Try configured keys in order; never expose credentials or provider error bodies.
  let lastStatus = 502;
  let retryAfter;
  const deadline = Date.now() + 75000;
  for (const key of keys) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    try {
      const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method:"POST", headers:{"Authorization":"Bearer "+key,"Content-Type":"application/json"},
        body:JSON.stringify({model:process.env.GROQ_MODEL || "llama-3.3-70b-versatile",messages:[{role:"system",content:persona},...messages],temperature:0.7}),
        signal:AbortSignal.timeout(Math.min(25000, remaining))
      });
      if (!upstream.ok) {
        if (upstream.status === 429) {
          lastStatus = 429;
          const retry = upstream.headers.get("retry-after");
          if (retry && /^\d+$/.test(retry)) retryAfter = Math.max(retryAfter || 0, Number(retry));
          continue;
        }
        if (upstream.status === 401 || upstream.status === 403 || upstream.status >= 500) {
          lastStatus = 502;
          continue;
        }
        return res.status(502).json({ok:false,error:"AI provider rejected request",upstreamStatus:upstream.status});
      }
      const data = await upstream.json();
      const reply = data.choices?.[0]?.message?.content;
      if (typeof reply !== "string" || !reply.trim()) { lastStatus = 502; continue; }
      return res.status(200).json({ok:true,reply:reply.trim(),provider:"Groq"});
    } catch {
      lastStatus = 502;
    }
  }
  if (retryAfter && lastStatus === 429) res.setHeader("Retry-After", String(retryAfter));
  return res.status(lastStatus).json({ok:false,error:lastStatus === 429 ? "AI provider rate limit reached" : "AI provider unavailable", ...(retryAfter && lastStatus === 429 ? {retryAfter} : {})});
};
