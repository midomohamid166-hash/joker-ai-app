// Keyless, read-only research sources for authenticated Joker users.
const { setApiSecurityHeaders, sameOriginRequest, verifySupabaseUser, consumeRateLimit, recordSecurityEvent } = require("../lib/server-security");
// Queries public Hacker News and Stack Exchange search APIs only; no crawling or user profiling.
const MAX_QUERY = 140;
const timeout = () => AbortSignal.timeout(7000);

function clean(value) {
  return String(value || "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, MAX_QUERY);
}
function normalizeUrl(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : "";
  } catch { return ""; }
}
async function json(url) {
  const response = await fetch(url, {
    headers: { "Accept": "application/json", "User-Agent": "JokerDiscoveryLab/1.0 (public research)" },
    signal: timeout()
  });
  if (!response.ok) throw new Error("Public source returned HTTP " + response.status);
  return response.json();
}
async function searchHackerNews(query) {
  const url = "https://hn.algolia.com/api/v1/search?tags=story&hitsPerPage=8&query=" + encodeURIComponent(query);
  const data = await json(url);
  return (Array.isArray(data.hits) ? data.hits : []).map(hit => ({
    source: "Hacker News",
    title: clean(hit.title || hit.story_title || "Public discussion"),
    url: normalizeUrl(hit.url || hit.story_url || (hit.objectID ? "https://news.ycombinator.com/item?id=" + encodeURIComponent(hit.objectID) : "")),
    notes: clean((hit.points || 0) + " points; " + (hit.num_comments || 0) + " comments. Public discussion signal, not proof of market demand.")
  })).filter(item => item.title && item.url);
}
async function searchStackExchange(query) {
  const url = "https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=relevance&site=stackoverflow&pagesize=8&q=" + encodeURIComponent(query);
  const data = await json(url);
  return (Array.isArray(data.items) ? data.items : []).map(hit => ({
    source: "Stack Overflow",
    title: clean(hit.title || "Public question"),
    url: normalizeUrl(hit.link),
    notes: clean((hit.score || 0) + " score; " + (hit.answer_count || 0) + " answers. Developer question signal, not proof of market demand.")
  })).filter(item => item.title && item.url);
}

module.exports = async function handler(req, res) {
  setApiSecurityHeaders(res);
  if (!sameOriginRequest(req)) return res.status(403).json({ ok: false, error: "Origin not allowed" });
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }
  const query = clean(req.body && req.body.query);
  if (query.length < 3) return res.status(400).json({ ok: false, error: "اكتب وصفًا من 3 أحرف على الأقل للبحث." });
  const auth = await verifySupabaseUser(req.body && req.body.auth);
  if (!auth) return res.status(401).json({ ok: false, error: "A valid Joker sign-in session is required" });
  let allowed;
  try { allowed = await consumeRateLimit(auth, "discovery", 20, 60); }
  catch { return res.status(503).json({ ok: false, error: "Security rate limiting is not configured. Apply supabase/security-hardening.sql before using this endpoint." }); }
  if (!allowed) {
    await recordSecurityEvent(auth, "rate_limited", "discovery", 429, req, { limit: 20, windowSeconds: 60 });
    res.setHeader("Retry-After", "60");
    return res.status(429).json({ ok: false, error: "Search request limit reached. Retry in one minute." });
  }
  await recordSecurityEvent(auth, "discovery_search_requested", "discovery", 202, req, { queryLength: query.length });
  const results = await Promise.allSettled([searchHackerNews(query), searchStackExchange(query)]);
  const sources = results.flatMap(result => result.status === "fulfilled" ? result.value : []);
  const providers = {
    hackerNews: results[0].status === "fulfilled",
    stackOverflow: results[1].status === "fulfilled"
  };
  if (!sources.length) return res.status(502).json({ ok: false, error: "تعذر الوصول إلى مصادر البحث العامة حاليًا.", providers });
  return res.status(200).json({
    ok: true,
    query,
    providers,
    sources: sources.slice(0, 16),
    notice: "نتائج عامة حديثة للمساعدة في الاستكشاف؛ لا تمثل عينة إحصائية ولا تثبت وجود طلب تجاري."
  });
};
