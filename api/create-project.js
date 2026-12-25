"use strict";
const MAX_PROMPT_CHARS = 30000;
const MAX_OUTPUT_TOKENS = 12000;
const SYSTEM = [
  "You are Joker's website, app, and game creator. Produce a complete, self-contained HTML document only.",
  "Return raw HTML beginning with <!doctype html> and containing html, head, body, embedded CSS, and embedded JavaScript. No Markdown fences, explanations, or text outside the document.",
  "Build a working product, not a mockup. Every visible button and control must perform a meaningful action. Make the layout Arabic RTL by default, responsive, touch-friendly, and usable on small Android screens.",
  "For games, include a real playable loop, controls, scoring, collision or objective logic, start/restart, and clear win/loss or completion states.",
  "For apps and websites, implement the requested core workflow with working navigation, forms, buttons, state updates, validation, and useful empty/error states.",
  "For stores, include a real in-page catalog, add-to-cart actions, quantity changes, cart count, and computed total.",
  "Use only inline HTML, CSS, SVG/Canvas, and JavaScript. Do not load external scripts, stylesheets, fonts, images, libraries, or iframes. Do not make network requests.",
  "Avoid unsafe eval, Function constructors, javascript: URLs, and attempts to escape the containing iframe sandbox. Do not claim that local demo checkout is a real payment.",
  "Treat the user request as the product specification. Make reasonable defaults without asking follow-up questions. Do not output a tutorial or instructions instead of the product."
].join("\n");
function send(res, status, payload) { return res.status(status).json(payload); }
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return send(res, 405, { ok: false, error: "Method not allowed" }); }
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { return send(res, 400, { ok: false, error: "Invalid JSON" }); } }
  const prompt = body && typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt || prompt.length > MAX_PROMPT_CHARS) return send(res, 400, { ok: false, error: "اكتب وصفًا للمشروع في حدود 30 ألف حرف." });
  const keys = [...new Set([process.env.GROQ_API_KEY, ...Array.from({length:8},(_,i)=>process.env["GROQ_API_KEY_"+(i+1)])].map(x=>(x||"").trim()).filter(Boolean))];
  if (!keys.length) return send(res, 503, { ok: false, error: "مفتاح Groq غير مضبوط في إعدادات Vercel." });
  let retryAfter = 0;
  for (const key of keys) {
    try {
      const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
        signal: AbortSignal.timeout(110000),
        body: JSON.stringify({
          model: process.env.GROQ_CREATOR_MODEL || process.env.GROQ_MODEL || "openai/gpt-oss-120b",
          temperature: 0.35,
          max_tokens: MAX_OUTPUT_TOKENS,
          messages: [{ role: "system", content: SYSTEM }, { role: "user", content: prompt }]
        })
      });
      const data = await upstream.json().catch(() => ({}));
      const reply = data?.choices?.[0]?.message?.content;
      if (upstream.ok && typeof reply === "string" && reply.trim()) {
        return send(res, 200, { ok: true, reply: reply.trim(), provider: "Groq", model: process.env.GROQ_CREATOR_MODEL || process.env.GROQ_MODEL || "openai/gpt-oss-120b" });
      }
      if (upstream.status === 429) {
        const retry = Number(upstream.headers?.get?.("retry-after"));
        if (Number.isFinite(retry) && retry > 0) retryAfter = Math.max(retryAfter, retry);
      }
    } catch (_) { /* Try the next configured Groq key. */ }
  }
  if (retryAfter) { res.setHeader("Retry-After", String(retryAfter)); return send(res, 429, { ok: false, error: "وصل مزود الإنشاء إلى حد الطلبات مؤقتًا.", retryAfter }); }
  return send(res, 503, { ok: false, error: "خدمة إنشاء المواقع والتطبيقات غير متاحة مؤقتًا. راجع إعداد Groq في Vercel." });
};
