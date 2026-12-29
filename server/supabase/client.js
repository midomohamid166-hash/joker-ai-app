(function () {
  "use strict";
  const SESSION = "joker.supabase.session.v1";
  const URL = "https://rkhyfpbmqjtoplomsmgt.supabase.co";
  const KEY = "sb_publishable_KOw0kGrKDuzS95EB9vllBg__Xl5ODxA";
  const read = () => { try { return JSON.parse(localStorage.getItem(SESSION) || "null"); } catch (_) { return null; } };
  const save = s => { if (s && s.access_token) localStorage.setItem(SESSION, JSON.stringify(s)); else localStorage.removeItem(SESSION); };

  async function req(path, options = {}, token) {
    const r = await fetch(URL + path, {
      ...options,
      headers: { apikey: KEY, "Content-Type": "application/json", Authorization: "Bearer " + (token || KEY), ...(options.headers || {}) }
    });
    const t = await r.text();
    let d = null; try { d = t ? JSON.parse(t) : null; } catch (_) { d = t; }
    if (!r.ok) throw new Error((d && (d.msg || d.message || d.error_description || d.error)) || ("Supabase HTTP " + r.status));
    return d;
  }

  async function fresh() {
    let s = read();
    if (!s || !s.access_token) throw new Error("سجّل الدخول أولًا.");
    if (s.expires_at && Number(s.expires_at) * 1000 < Date.now() + 60000) {
      if (!s.refresh_token) { save(null); throw new Error("انتهت جلسة الدخول. سجّل الدخول مرة أخرى."); }
      s = await req("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: JSON.stringify({ refresh_token: s.refresh_token }) });
      save(s);
    }
    return s;
  }

  async function execute(action, p = {}) {
    const s = read();
    switch (action) {
      case "status":
        return { configured: true, signedIn: !!(s && s.user && s.user.id), userId: s?.user?.id || null, email: s?.user?.email || null, isAnonymous: !!s?.user?.is_anonymous };
      case "signIn": {
        const d = await req("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email: p.email, password: p.password }) });
        save(d);
        return { user: d.user };
      }
      case "getSession":
        return { user: s?.user || null };
      case "getAuthContext": {
        const c = await fresh();
        return { url: URL, anonKey: KEY, accessToken: c.access_token };
      }
      case "confirmOwnerPassword": {
        const c = await fresh();
        const email = c.user && c.user.email;
        if (!email) throw new Error("سجّل الدخول بحساب دائم أولًا.");
        const d = await req("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email, password: p.password }) });
        if (!d.user || d.user.id !== c.user.id) throw new Error("تعذر تأكيد كلمة المرور.");
        save(d);
        return { ok: true, userId: d.user.id };
      }
      case "signOut":
        save(null);
        return { ok: true };
      default:
        throw new Error("إجراء غير مدعوم في صفحة الفحص: " + action);
    }
  }

  window.JokerSupabase = { execute };
})();
