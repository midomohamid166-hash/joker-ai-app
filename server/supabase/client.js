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

  // استقبال الرجوع من Google
  (async function () {
    const h = new URLSearchParams(location.hash.replace(/^#/, ""));
    const at = h.get("access_token"), rt = h.get("refresh_token");
    if (!at) return;
    try {
      const user = await req("/auth/v1/user", { method: "GET" }, at);
      save({ access_token: at, refresh_token: rt, token_type: "bearer", expires_in: Number(h.get("expires_in")) || 3600, expires_at: Math.floor(Date.now() / 1000) + (Number(h.get("expires_in")) || 3600), user });
      history.replaceState(null, "", location.pathname + location.search);
      alert("تم الدخول بجيميل. اكتب أي كلمة مرور ودوس دخول وتحقق.");
    } catch (e) { alert("فشل دخول جيميل: " + e.message); }
  })();

  function addGoogleButton() {
    if (document.getElementById("joker-google-login")) return;
    const btns = [...document.querySelectorAll("button")];
    const main = btns.find(b => b.textContent.includes("دخول"));
    if (!main) return;
    const b = document.createElement("button");
    b.id = "joker-google-login";
    b.type = "button";
    b.textContent = "دخول بجيميل";
    b.style.cssText = "width:100%;margin-top:10px;padding:14px;border:0;border-radius:14px;background:#fff;color:#111;font-size:17px;font-weight:700;cursor:pointer";
    b.onclick = () => {
      const redirect = location.origin + location.pathname;
      location.assign(URL + "/auth/v1/authorize?provider=google&redirect_to=" + encodeURIComponent(redirect));
    };
    main.after(b);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", addGoogleButton);
  else addGoogleButton();

  async function execute(action, p = {}) {
    const s = read();
    switch (action) {
      case "status":
        return { configured: true, signedIn: !!(s && s.user && s.user.id), userId: s?.user?.id || null, email: s?.user?.email || null, isAnonymous: !!s?.user?.is_anonymous };
      case "signIn": {
        // لو دخل بجيميل خلاص، كمّل بنفس الجلسة
        if (s && s.access_token) {
          try {
            const c = await fresh();
            const user = await req("/auth/v1/user", { method: "GET" }, c.access_token);
            save({ ...c, user });
            return { user };
          } catch (_) { save(null); }
        }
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
      case "signOut":
        save(null);
        return { ok: true };
      default:
        throw new Error("إجراء غير مدعوم في صفحة الفحص: " + action);
    }
  }

  window.JokerSupabase = { execute };
})();
