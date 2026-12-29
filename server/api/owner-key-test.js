"use strict";

const PAGE = String.raw`<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0b1020">
<title>اختبار مفاتيح Joker — للمالك</title>
<style>
:root{color-scheme:dark;background:#0b1020;color:#edf3ff;font:16px system-ui,Arial,sans-serif}
*{box-sizing:border-box}body{margin:0;min-height:100dvh;padding:16px 10px 28px;background:radial-gradient(ellipse at 85% 0,#293d70 0,transparent 42%),#0b1020}
main{width:min(100%,680px);margin:auto}.panel{background:#121c30;border:1px solid #2b3c5b;border-radius:17px;padding:15px;margin:11px 0;box-shadow:0 12px 34px #0004}
h1{font-size:21px;margin:3px 0 8px}.muted{color:#a8b6ce;font-size:13px;line-height:1.7}
label{display:block;margin:10px 0 6px;color:#c7d4e9;font-size:13px}
input{width:100%;min-height:45px;padding:10px;border:1px solid #344967;border-radius:11px;background:#0b1426;color:#fff;direction:ltr;text-align:left}
button{min-height:44px;border:1px solid #3c5b85;border-radius:11px;padding:10px 12px;background:#1c3152;color:#fff;font:inherit;font-weight:700}
button.primary{background:linear-gradient(120deg,#147db4,#5558c7);border:0}
button:disabled{opacity:.45}button:focus-visible,input:focus-visible{outline:2px solid #70dfff;outline-offset:2px}
.actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:12px}
.status{white-space:pre-wrap;overflow-wrap:anywhere;margin:11px 0 0;padding:10px;border-radius:10px;background:#0a1425;color:#bcecff;min-height:42px}
.results{display:grid;gap:7px;margin-top:11px}.item{display:grid;grid-template-columns:1fr auto auto;gap:7px;align-items:center;padding:9px;background:#0d1729;border:1px solid #2b3c5b;border-radius:10px;font-size:13px}
.pill{padding:4px 8px;border-radius:999px;background:#213653;color:#bcecff;font-size:12px}
[hidden]{display:none!important}
@media(max-width:420px){body{padding:9px 7px 22px}.panel{padding:12px}.actions{grid-template-columns:1fr}.item{grid-template-columns:1fr auto;row-gap:6px}.item .pill:last-child{grid-column:2}}
</style>
<script defer src="/supabase/client.js"></script>
</head>
<body>
<main>
<header class="panel">
<h1>اختبار مفاتيح Joker</h1>
<p class="muted">صفحة المالك على Preview فقط. لا تعرض قيم المفاتيح أو Access Token، ولا توفر وضع محاكاة.</p>
</header>
<section class="panel">
<strong>تسجيل دخول المالك</strong>
<label for="email">البريد الإلكتروني</label><input id="email" type="email" autocomplete="username" inputmode="email">
<label for="password">كلمة المرور</label><input id="password" type="password" autocomplete="current-password">
<div class="actions"><button class="primary" id="login">دخول وتحقق</button><button id="logout" hidden>تسجيل الخروج</button></div>
<p class="status" id="authStatus" role="status" aria-live="polite">سجّل الدخول بحساب المالك.</p>
</section>
<section class="panel" id="testPanel" hidden>
<strong>فحص المفاتيح</strong>
<p class="muted">فحص البصمة يعرض اسم المتغير والتكرار والصلاحية فقط. اختبارات المزود ترسل طلبًا صغيرًا للتحقق من التوليد الفعلي.</p>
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
 const testPanel = $("testPanel");
 let signedInOwner = false;
 const say = (id, value) => { $(id).textContent = value; };
 async function authContext() {
   return await window.JokerSupabase.execute("getAuthContext");
 }
 async function checkOwner() {
   const auth = await authContext();
   const response = await fetch("/api/status", {
     method: "GET",
     headers: { "Authorization": "Bearer " + auth.accessToken },
     cache: "no-store"
   });
   const result = await response.json().catch(() => ({}));
   if (!response.ok || result.owner !== true) throw new Error(response.status === 403 ? "هذا الحساب ليس حساب المالك." : (result.code || "تعذر التحقق من صلاحية المالك."));
   signedInOwner = true;
   testPanel.hidden = false;
   $("logout").hidden = false;
   say("authStatus", "تم التحقق من حساب المالك. الجلسة تُستخدم تلقائيًا مع كل اختبار.");
 }
 $("login").addEventListener("click", async () => {
   $("login").disabled = true;
   testPanel.hidden = true;
   signedInOwner = false;
   try {
     await window.JokerSupabase.execute("signIn", { email: $("email").value.trim(), password: $("password").value });
     await checkOwner();
   } catch (error) {
     say("authStatus", error.message || "تعذر تسجيل الدخول أو التحقق من المالك.");
   } finally { $("login").disabled = false; }
 });
 $("logout").addEventListener("click", async () => {
   try {
     await window.JokerSupabase.execute("signOut");
     signedInOwner = false; testPanel.hidden = true; $("logout").hidden = true;
     say("authStatus", "تم تسجيل الخروج.");
   } catch (error) { say("authStatus", error.message || "تعذر تسجيل الخروج."); }
 });
 async function run(action) {
   if (!signedInOwner) throw new Error("سجّل الدخول بحساب المالك أولًا.");
   const auth = await authContext();
   const body = action === "fingerprint"
     ? { keyDedupAudit: true }
     : action === "auto"
       ? { providerGenerationProof: true }
       : { providerGenerationProof: true, provider: action };
   const response = await fetch("/api/status", {
     method: "POST",
     headers: { "Content-Type": "application/json", "Authorization": "Bearer " + auth.accessToken },
     body: JSON.stringify(body),
     cache: "no-store"
   });
   const data = await response.json().catch(() => ({}));
   if (!response.ok) {
     const messages = {
       404: "404 — نافذة الفحص مغلقة أو انتهت، أو أن الخدمة ليست Preview.",
       403: data.code === "OWNER_PASSWORD_CONFIRMATION_REQUIRED" ? "أكد كلمة المرور بتسجيل الدخول من جديد، ثم أعد الاختبار." : "تم رفض الاختبار: الحساب غير مخوّل.",
       409: "يوجد فحص آخر قيد التنفيذ. انتظر قليلًا ثم أعد المحاولة."
     };
     const error = new Error(messages[response.status] || data.code || "فشل الاختبار.");
     error.status = response.status; throw error;
   }
   return data;
 }
 document.querySelectorAll("[data-action]").forEach(button => button.addEventListener("click", async () => {
   document.querySelectorAll("[data-action]").forEach(item => item.disabled = true);
   $("fingerprints").replaceChildren();
   say("testStatus", "جارٍ تنفيذ الاختبار…");
   try {
     const result = await run(button.dataset.action);
     if (button.dataset.action === "fingerprint") {
       for (const entry of result.variables || []) {
         const row = document.createElement("div"); row.className = "item";
         const name = document.createElement("strong"); name.textContent = entry.name;
         const duplicate = document.createElement("span"); duplicate.className = "pill"; duplicate.textContent = entry.duplicate ? "مكرر" : "غير مكرر";
         const validity = document.createElement("span"); validity.className = "pill"; validity.textContent = entry.validity;
         row.append(name, duplicate, validity); $("fingerprints").append(row);
       }
       say("testStatus", "اكتمل فحص البصمة. عُرضت الحقول المسموح بها فقط.");
     } else {
       say("testStatus", result.ok
         ? "نجاح — " + result.provider + " · HTTP " + result.status
         : "فشل — " + (result.code || result.provider || "الاختبار") + " · لم يتم تأكيد التوليد.");
     }
   } catch (error) {
     say("testStatus", (error.status === 404 ? "404" : "خطأ") + " — " + (error.message || "تعذر تنفيذ الاختبار."));
   } finally { document.querySelectorAll("[data-action]").forEach(item => item.disabled = false); }
 }));
 window.addEventListener("DOMContentLoaded", async () => {
   try {
     const state = await window.JokerSupabase.execute("status");
     if (state.signedIn && !state.isAnonymous) await checkOwner();
   } catch (_) { /* Login form remains available; no token or session details are rendered. */ }
 });
})();
</script>
</body>
</html>`;

function auditWindowIsOpen(env, now = Date.now()) {
  if (env.VERCEL_ENV !== "preview" || env.KEY_AUDIT_ENABLED !== "true") return false;
  const notBefore = Date.parse(env.KEY_AUDIT_NOT_BEFORE || "");
  const expiresAt = Date.parse(env.KEY_AUDIT_EXPIRES_AT || "");
  if (!Number.isFinite(notBefore) || !Number.isFinite(expiresAt) || expiresAt <= notBefore) return false;
  return now >= notBefore && now < expiresAt;
}

module.exports = function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (!auditWindowIsOpen(process.env)) return res.status(404).end();
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).end();
  }
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  return res.status(200).send(PAGE);
};
module.exports.PAGE = PAGE;
module.exports.auditWindowIsOpen = auditWindowIsOpen;
