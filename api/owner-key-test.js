"use strict";

const { getProviderKeyInventory } = require("../server/lib/provider-keys.cjs");

const TEST_WINDOW_START = "JOKER_OWNER_KEY_TEST_START_AT";
const TEST_WINDOW_END = "JOKER_OWNER_KEY_TEST_END_AT";
const SUPABASE_URL = "https://rkhyfpbmqjtoplomsmgt.supabase.co";

const PAGE = String.raw`<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0b1020">
<title>اختبار مفاتيح Joker — للمالك</title>
<style>
:root{color-scheme:dark;background:#0b1020;color:#edf3ff;font:16px system-ui,Arial,sans-serif}
*{box-sizing:border-box}body{margin:0;min-height:100dvh;padding:18px 12px 32px;background:radial-gradient(ellipse at 85% 0,#293d70 0,transparent 42%),#0b1020}
main{width:min(100%,680px);margin:auto}.panel{background:#121c30;border:1px solid #2b3c5b;border-radius:18px;padding:16px;margin:12px 0;box-shadow:0 12px 34px #0004}
h1{font-size:22px;margin:4px 0 8px}.muted{color:#a8b6ce;font-size:13px;line-height:1.7}
label{display:block;margin:10px 0 6px;color:#c7d4e9;font-size:13px}
input{width:100%;min-height:46px;padding:11px;border:1px solid #344967;border-radius:11px;background:#0b1426;color:#fff;direction:ltr;text-align:left}
button{min-height:44px;border:1px solid #3c5b85;border-radius:12px;padding:10px 13px;background:#1c3152;color:#fff;font:inherit;font-weight:700}
button.primary{background:linear-gradient(120deg,#147db4,#5558c7);border:0}
button:disabled{opacity:.45}button:focus-visible,input:focus-visible{outline:2px solid #70dfff;outline-offset:2px}
.actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin-top:12px}
.status{white-space:pre-wrap;overflow-wrap:anywhere;margin:12px 0 0;padding:10px;border-radius:10px;background:#0a1425;color:#bcecff;min-height:42px}
.results{display:grid;gap:8px;margin-top:12px}.item{display:grid;grid-template-columns:1fr auto auto;gap:8px;align-items:center;padding:10px;background:#0d1729;border:1px solid #2b3c5b;border-radius:10px;font-size:13px}
.pill{padding:4px 8px;border-radius:999px;background:#213653;color:#bcecff;font-size:12px}
[hidden]{display:none!important}
@media(max-width:420px){body{padding:10px 8px 24px}.panel{padding:13px}.actions{grid-template-columns:1fr}.item{grid-template-columns:1fr auto;row-gap:6px}.item .pill:last-child{grid-column:2}}
</style>
<script defer src="/supabase/client.js"></script>
</head>
<body>
<main>
<header class="panel">
<h1>اختبار مفاتيح Joker</h1>
<p class="muted">صفحة خاصة بالمالك على Preview فقط. لا تعرض الصفحة قيم المفاتيح أو Access Token ولا توفر زر محاكاة.</p>
</header>
<section class="panel" id="loginPanel">
<strong>دخول المالك</strong>
<label for="email">البريد الإلكتروني</label><input id="email" type="email" autocomplete="username" inputmode="email">
<label for="password">كلمة المرور</label><input id="password" type="password" autocomplete="current-password">
<div class="actions"><button class="primary" id="login">تسجيل الدخول</button><button id="logout" hidden>تسجيل الخروج</button></div>
<p class="status" id="authStatus" role="status" aria-live="polite">سجّل الدخول بحساب المالك.</p>
</section>
<section class="panel" id="testPanel" hidden>
<strong>فحص المفاتيح</strong>
<p class="muted">يعرض فحص البصمة اسم متغير البيئة وحالة التكرار والصلاحية فقط. الاختبارات الحية ترسل طلبًا محدودًا للمزود.</p>
<div class="actions">
<button class="primary" data-action="fingerprint">فحص البصمة</button>
<button data-action="groq">اختبار Groq</button>
<button data-action="gemini">اختبار Gemini</button>
<button data-action="openrouter">اختبار OpenRouter</button>
<button data-action="auto">التبديل الطبيعي</button>
</div>
<div class="results" id="fingerprints" aria-live="polite"></div>
<p class="status" id="testStatus" role="status" aria-live="polite">بانتظار اختيار الاختبار.</p>
</section>
</main>
<script>
"use strict";
(() => {
 const $ = id => document.getElementById(id);
 const loginPanel = $("loginPanel"), testPanel = $("testPanel");
 const statusText = (id, value) => { $(id).textContent = value; };
 let signedIn = false;
 async function refreshSession() {
   const state = await window.JokerSupabase.execute("status");
   signedIn = !!state.signedIn && !state.isAnonymous;
   testPanel.hidden = !signedIn;
   $("logout").hidden = !signedIn;
   statusText("authStatus", signedIn ? "تم العثور على جلسة حساب دائم. تُستخدم تلقائيًا مع طلبات الاختبار." : "سجّل الدخول بحساب المالك.");
 }
 async function api(action) {
   const auth = await window.JokerSupabase.execute("getAuthContext");
   const response = await fetch("/api/owner-key-test", {
     method: "POST",
     headers: { "Content-Type": "application/json", "Authorization": "Bearer " + auth.accessToken, "apikey": auth.anonKey },
     body: JSON.stringify({ action })
   });
   const data = await response.json().catch(() => ({}));
   if (!response.ok) {
     const error = new Error(response.status === 404 ? "404 — الاختبار غير متاح خارج نافذة الفحص أو لهذا الحساب." : (data.error || "فشل الاختبار."));
     error.status = response.status; throw error;
   }
   return data;
 }
 $("login").addEventListener("click", async () => {
   $("login").disabled = true;
   try {
     await window.JokerSupabase.execute("signIn", { email: $("email").value.trim(), password: $("password").value });
     await refreshSession();
     if (!signedIn) throw new Error("الحساب ليس حسابًا دائمًا.");
   } catch (error) { statusText("authStatus", error.message || "تعذر تسجيل الدخول."); }
   finally { $("login").disabled = false; }
 });
 $("logout").addEventListener("click", async () => {
   try { await window.JokerSupabase.execute("signOut"); await refreshSession(); }
   catch (error) { statusText("authStatus", error.message || "تعذر تسجيل الخروج."); }
 });
 document.querySelectorAll("[data-action]").forEach(button => button.addEventListener("click", async () => {
   document.querySelectorAll("[data-action]").forEach(item => item.disabled = true);
   $("fingerprints").replaceChildren();
   statusText("testStatus", "جارٍ تنفيذ الاختبار…");
   try {
     const result = await api(button.dataset.action);
     if (button.dataset.action === "fingerprint") {
       for (const entry of result.fingerprints || []) {
         const row = document.createElement("div"); row.className = "item";
         const name = document.createElement("strong"); name.textContent = entry.name;
         const duplicate = document.createElement("span"); duplicate.className = "pill"; duplicate.textContent = entry.duplicate ? "مكرر" : "غير مكرر";
         const validity = document.createElement("span"); validity.className = "pill"; validity.textContent = entry.validity;
         row.append(name, duplicate, validity); $("fingerprints").append(row);
       }
       statusText("testStatus", "اكتمل فحص البصمة. لم تُعرض أي قيمة سرية.");
     } else {
       statusText("testStatus", result.ok ? ("نجاح — " + result.provider + " · HTTP " + result.status) : ("فشل — " + result.provider + " · " + (result.message || "تعذر التحقق")));
     }
   } catch (error) { statusText("testStatus", (error.status === 404 ? "404" : "خطأ") + " — " + (error.message || "تعذر تنفيذ الاختبار.")); }
   finally { document.querySelectorAll("[data-action]").forEach(item => item.disabled = false); }
 }));
 window.addEventListener("DOMContentLoaded", async () => {
   try { await refreshSession(); } catch (error) { statusText("authStatus", error.message || "تعذر الاتصال بـ Supabase."); }
 });
})();
</script>
</body>
</html>`;

function sendJson(res, status, body) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("X-Content-Type-Options", "nosniff");
  return res.status(status).json(body);
}
function send404(res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  return res.status(404).end();
}
function inPreview() {
  return process.env.VERCEL_ENV === "preview";
}
function inTestWindow(now = Date.now()) {
  const start = Date.parse(process.env[TEST_WINDOW_START] || "");
  const end = Date.parse(process.env[TEST_WINDOW_END] || "");
  return Number.isFinite(start) && Number.isFinite(end) && start < end && now >= start && now < end;
}
function bearer(req) {
  const value = req.headers?.authorization || req.headers?.Authorization || "";
  const match = String(value).match(/^Bearer\s+(.+)$/i);
  return match ? match[1] : "";
}
async function verifyOwner(req) {
  const token = bearer(req);
  const anonKey = String(req.headers?.apikey || "");
  if (!token || !anonKey) return false;
  try {
    const response = await fetch(SUPABASE_URL + "/auth/v1/user", {
      method: "GET",
      headers: { apikey: anonKey, Authorization: "Bearer " + token }
    });
    if (!response.ok) return false;
    const user = await response.json();
    return !!user && !user.is_anonymous && user.app_metadata?.joker_role === "admin";
  } catch (_) {
    return false;
  }
}
function providerConfig(provider) {
  const config = {
    groq: { prefix: "GROQ_API_KEY", includeBase: true, model: process.env.GROQ_MODEL || "openai/gpt-oss-120b", url: "https://api.groq.com/openai/v1/chat/completions" },
    gemini: { prefix: "GEMINI_API_KEY", includeBase: false, model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite", url: null },
    openrouter: { prefix: "OPENROUTER_API_KEY", includeBase: false, model: process.env.OPENROUTER_MODEL || "prime-intellect/intellect-4:free", url: "https://openrouter.ai/api/v1/chat/completions" }
  };
  return config[provider] || null;
}
async function testProvider(provider) {
  const config = providerConfig(provider);
  const inventory = getProviderKeyInventory(config.prefix, config.includeBase);
  const unique = inventory.filter(item => !item.duplicateOf);
  if (!unique.length) return { ok: false, provider, status: 0, message: "لا يوجد مفتاح مُعدّ لهذا المزود." };
  for (const item of unique) {
    try {
      const url = provider === "gemini"
        ? "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(config.model) + ":generateContent"
        : config.url;
      const headers = { "Content-Type": "application/json" };
      let body;
      if (provider === "gemini") {
        headers["x-goog-api-key"] = item.key;
        body = JSON.stringify({ contents: [{ role: "user", parts: [{ text: "Reply with exactly OK." }] }], generationConfig: { maxOutputTokens: 8 } });
      } else {
        headers.Authorization = "Bearer " + item.key;
        if (provider === "openrouter") {
          headers["HTTP-Referer"] = "https://joker-ai.app";
          headers["X-Title"] = "Joker AI";
        }
        body = JSON.stringify({ model: config.model, messages: [{ role: "user", content: "Reply with exactly OK." }], max_tokens: 8, temperature: 0 });
      }
      const response = await fetch(url, { method: "POST", headers, body, signal: AbortSignal.timeout(9000) });
      if (response.ok) return { ok: true, provider: provider === "openrouter" ? "OpenRouter" : provider[0].toUpperCase() + provider.slice(1), status: response.status, message: "تم التحقق من استجابة المزود." };
      if (response.status === 401 || response.status === 403) continue;
      return { ok: false, provider, status: response.status, message: "رفض المزود الطلب أو تعذر إكماله." };
    } catch (_) {
      return { ok: false, provider, status: 0, message: "تعذر الاتصال بالمزود." };
    }
  }
  return { ok: false, provider, status: 401, message: "لم يقبل المزود أي مفتاح متاح." };
}
async function testAutomatic(req) {
  const token = bearer(req);
  const anonKey = String(req.headers?.apikey || "");
  try {
    const previewHost = String(process.env.VERCEL_URL || "").replace(/^https?:\\/\\//i, "").replace(/\\/$/, "");
    if (!previewHost || !previewHost.endsWith(".vercel.app")) return { ok: false, provider: "التبديل التلقائي", status: 0, message: "عنوان Preview غير متاح؛ لم يتم إرسال الطلب." };
    const response = await fetch("https://" + previewHost + "/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token, "apikey": anonKey },
      body: JSON.stringify({ message: "Reply with exactly OK.", persona: "concise", max_tokens: 1000 }),
      signal: AbortSignal.timeout(27000)
    });
    let data = {};
    try { data = await response.json(); } catch (_) {}
    return { ok: response.ok, provider: String(data.provider || "التبديل التلقائي"), status: response.status, message: response.ok ? "نجح مسار التبديل الطبيعي." : "فشل مسار التبديل الطبيعي." };
  } catch (_) {
    return { ok: false, provider: "التبديل التلقائي", status: 0, message: "تعذر الاتصال بمسار التبديل الطبيعي." };
  }
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  if (!inPreview()) return send404(res);
  if (req.method === "GET") {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("X-Content-Type-Options", "nosniff");
    return res.status(200).send(PAGE);
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return sendJson(res, 405, { ok: false, error: "Method not allowed" });
  }
  if (!inTestWindow()) return send404(res);
  if (!(await verifyOwner(req))) return send404(res);
  const body = typeof req.body === "string" ? (() => { try { return JSON.parse(req.body); } catch (_) { return {}; } })() : (req.body || {});
  if (body.action === "fingerprint") {
    const fingerprints = ["GROQ_API_KEY", "GEMINI_API_KEY", "OPENROUTER_API_KEY"].flatMap(prefix =>
      getProviderKeyInventory(prefix, prefix === "GROQ_API_KEY").map(item => ({
        name: item.name,
        duplicate: !!item.duplicateOf,
        validity: "غير مفحوص"
      }))
    );
    return sendJson(res, 200, { ok: true, fingerprints });
  }
  if (["groq", "gemini", "openrouter"].includes(body.action)) {
    const result = await testProvider(body.action);
    return sendJson(res, result.ok ? 200 : 502, result);
  }
  if (body.action === "auto") {
    const result = await testAutomatic(req);
    return sendJson(res, result.ok ? 200 : 502, result);
  }
  return sendJson(res, 400, { ok: false, error: "Unsupported action" });
};

module.exports.inPreview = inPreview;
module.exports.inTestWindow = inTestWindow;
module.exports.verifyOwner = verifyOwner;
module.exports.testProvider = testProvider;
module.exports.PAGE = PAGE;
