/* Joker AI Supabase bridge. Uses only the public anon/publishable key; RLS protects every row. */
(function () {
  "use strict";
  const CFG = "joker.supabase.config.v1";
  const SESSION = "joker.supabase.session.v1";
  const read = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k) || "null") || fallback; } catch (_) { return fallback; } };
  // This branch is development-only. Never fall back to the production Supabase project.
  const defaults = { url: "https://rkhyfpbmqjtoplomsmgt.supabase.co", anonKey: "sb_publishable_KOw0kGrKDuzS95EB9vllBg__Xl5ODxA" };
  const config = () => {
    const saved = read(CFG, null);
    if (saved && saved.url === defaults.url && saved.anonKey === defaults.anonKey) return saved;
    try {
      localStorage.setItem(CFG, JSON.stringify(defaults));
      localStorage.removeItem(SESSION);
      ["joker.store.cart.v1", "joker.store.cart.owner.v1", "joker.store.cart.dirty.v1"].forEach(k => localStorage.removeItem(k));
    } catch (_) {}
    return defaults;
  };
  const session = () => read(SESSION, null);
  const saveSession = s => { if (s && s.access_token) localStorage.setItem(SESSION, JSON.stringify(s)); else localStorage.removeItem(SESSION); };
  const base = () => String(config().url || "").replace(/\/$/, "");
  const key = () => String(config().anonKey || "");
  const isUuid = value => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
  let refreshPromise = null;
  async function refreshSession(current) {
    const latest = session();
    if (latest && latest.access_token && current && latest.access_token !== current.access_token) return latest;
    if (!current || !current.refresh_token) throw new Error("انتهت جلسة الدخول. سجّل الدخول مرة أخرى.");
    if (!refreshPromise) {
      refreshPromise = (async () => {
        const response = await fetch(base() + "/auth/v1/token?grant_type=refresh_token", {
          method: "POST",
          headers: { apikey: key(), "Content-Type": "application/json" },
          body: JSON.stringify({ refresh_token: current.refresh_token })
        });
        const raw = await response.text();
        let data = null; try { data = raw ? JSON.parse(raw) : null; } catch (_) { data = raw; }
        if (!response.ok || !data || !data.access_token) {
          saveSession(null);
          throw new Error(data && (data.msg || data.message || data.error_description || data.error) || "انتهت جلسة الدخول. سجّل الدخول مرة أخرى.");
        }
        saveSession(data);
        return data;
      })().finally(() => { refreshPromise = null; });
    }
    return refreshPromise;
  }
  async function request(path, options = {}, auth = true) {
    if (!base() || !key()) throw new Error("أضف رابط Supabase والمفتاح العام في إعدادات Joker أولًا.");
    const s = session();
    const headers = Object.assign({ apikey: key(), "Content-Type": "application/json" }, options.headers || {});
    headers.Authorization = "Bearer " + (auth && s && s.access_token ? s.access_token : key());
    let response = await fetch(base() + path, Object.assign({}, options, { headers }));
    if (response.status === 401 && auth && s && s.refresh_token) {
      const fresh = await refreshSession(s);
      headers.Authorization = "Bearer " + fresh.access_token;
      response = await fetch(base() + path, Object.assign({}, options, { headers }));
    }
    const raw = await response.text();
    let data = null; try { data = raw ? JSON.parse(raw) : null; } catch (_) { data = raw; }
    if (!response.ok) throw new Error(data && (data.msg || data.message || data.error_description || data.error) || "Supabase HTTP " + response.status);
    return data;
  }
  let sdkClient = null, sdkClientUrl = "";
  function authSdk() {
    if (!window.supabase || typeof window.supabase.createClient !== "function") throw new Error("مكتبة Supabase Auth الحديثة لم تُحمّل.");
    const cfg = config();
    if (!cfg.url || !cfg.anonKey) throw new Error("إعدادات Supabase غير مكتملة.");
    if (!sdkClient || sdkClientUrl !== cfg.url) {
      sdkClient = window.supabase.createClient(cfg.url, cfg.anonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "implicit", experimental: { passkey: true } }
      });
      sdkClientUrl = cfg.url;
    }
    return sdkClient;
  }
  async function syncSdkSession(client) {
    const result = await client.auth.getSession();
    if (result.error) throw result.error;
    const current = result.data && result.data.session;
    if (!current || !current.access_token) return null;
    const userResult = await client.auth.getUser();
    if (userResult.error) throw userResult.error;
    const user = userResult.data && userResult.data.user;
    if (!user) throw new Error("تعذر التحقق من جلسة Supabase.");
    const normalized = Object.assign({}, current, { user });
    saveSession(normalized);
    return { user, session: normalized };
  }
  async function prepareSdkSession(client) {
    const current = session();
    if (current && current.access_token && current.refresh_token) {
      const result = await client.auth.setSession({ access_token: current.access_token, refresh_token: current.refresh_token });
      if (result.error) throw result.error;
    }
    return client;
  }
  async function execute(action, p = {}) {
    const s = session();
    const userId = s && s.user && s.user.id;
    switch (action) {
      case "status": return { configured: !!(base() && key()), signedIn: !!userId, userId: userId || null, email: s?.user?.email || null, isAnonymous: !!s?.user?.is_anonymous };
      case "signInAnonymously": {
        if (s && s.access_token && userId) return { user: s.user, alreadySignedIn: true, isAnonymous: !!s.user.is_anonymous };
        const data = await request("/auth/v1/signup", {
          method: "POST",
          body: JSON.stringify({ data: {} })
        }, false);
        if (!data || !data.access_token || !data.refresh_token || !data.user || !data.user.id || data.user.is_anonymous !== true) {
          throw new Error("تعذر إنشاء جلسة زائر آمنة من Supabase.");
        }
        saveSession(data);
        return { user: data.user, alreadySignedIn: false, isAnonymous: true };
      }
      case "signUp": {
        // Convert the active anonymous user in place: link email first, then
        // set its password after Supabase confirms the email identity.
        if (s && s.access_token && s.user && s.user.is_anonymous) {
          if (s.user.email && s.user.email.toLowerCase() === String(p.email || "").toLowerCase() && s.user.email_confirmed_at) {
            const user = await request("/auth/v1/user", { method: "PUT", body: JSON.stringify({ password: p.password }) });
            const latest = session();
            saveSession(Object.assign({}, latest, { user }));
            return { user, linkedGuest: true, passwordSet: true, needsEmailConfirmation: false };
          }
          const redirectTo = typeof location !== "undefined" ? location.origin + "/chat.html?auth=confirm" : "";
          const linked = await request("/auth/v1/user?redirect_to=" + encodeURIComponent(redirectTo), {
            method: "PUT",
            body: JSON.stringify({ email: p.email, data: { display_name: p.displayName || "" } })
          });
          if (!linked || linked.id !== s.user.id) throw new Error("تعذر ربط حساب الضيف؛ لم يتغير معرّف الحساب.");
          saveSession(Object.assign({}, s, { user: linked }));
          if (linked.is_anonymous === false && linked.email_confirmed_at) {
            const user = await request("/auth/v1/user", { method: "PUT", body: JSON.stringify({ password: p.password }) });
            const latest = session();
            saveSession(Object.assign({}, latest, { user }));
            return { user, linkedGuest: true, passwordSet: true, needsEmailConfirmation: false };
          }
          return { user: linked, linkedGuest: true, passwordSet: false, needsEmailConfirmation: true };
        }
        if (s && s.access_token && s.user && !s.user.is_anonymous) {
          if (String(s.user.email || "").toLowerCase() !== String(p.email || "").toLowerCase() || !(s.user.email_confirmed_at || s.user.confirmed_at)) {
            throw new Error("الجلسة الحالية مرتبطة بحساب دائم مختلف. سجّل الخروج قبل إنشاء حساب آخر.");
          }
          const user = await request("/auth/v1/user", { method: "PUT", body: JSON.stringify({ password: p.password }) });
          saveSession(Object.assign({}, s, { user }));
          return { user, linkedGuest: false, passwordSet: true, needsEmailConfirmation: false };
        }
        const d = await request("/auth/v1/signup", { method: "POST", body: JSON.stringify({ email: p.email, password: p.password, data: { display_name: p.displayName || "" } }) }, false);
        if (d.access_token) saveSession(d);
        return { user: d.user || null, linkedGuest: false, passwordSet: !!d.access_token, needsEmailConfirmation: !d.access_token };
      }
      case "googleAuth": {
        const client = await prepareSdkSession(authSdk());
        const current = session();
        const redirectTo = String(p.redirectTo || (typeof location !== "undefined" ? location.origin + "/chat.html?auth=google" : ""));
        if (current && current.user && current.user.is_anonymous) {
          const linked = await client.auth.linkIdentity({ provider: "google", options: { redirectTo } });
          if (linked.error) throw linked.error;
          if (!linked.data || !linked.data.url) throw new Error("تعذر بدء ربط حساب Google.");
          location.assign(linked.data.url);
          return { redirecting: true, linkingGuest: true };
        }
        const signedIn = await client.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
        if (signedIn.error) throw signedIn.error;
        if (!signedIn.data || !signedIn.data.url) throw new Error("تعذر بدء تسجيل الدخول عبر Google.");
        location.assign(signedIn.data.url);
        return { redirecting: true, linkingGuest: false };
      }
      case "syncExternalAuth": {
        const synced = await syncSdkSession(authSdk());
        return synced ? { signedIn: true, user: synced.user } : { signedIn: false };
      }
      case "registerPasskey": {
        const client = await prepareSdkSession(authSdk());
        const current = session();
        if (!current || !current.user || current.user.is_anonymous || !(current.user.email_confirmed_at || current.user.confirmed_at)) {
          throw new Error("اربط بريدًا مؤكدًا بحسابك أولًا قبل تسجيل مفتاح المرور.");
        }
        const result = await client.auth.registerPasskey();
        if (result.error) throw result.error;
        await syncSdkSession(client);
        return { ok: true, passkeyId: result.data && result.data.id };
      }
      case "confirmOwnerPassword": {
        const client = await prepareSdkSession(authSdk());
        const before = await client.auth.getUser();
        if (before.error || !before.data || !before.data.user || before.data.user.is_anonymous) throw new Error("سجّل الدخول بحساب دائم أولًا.");
        const email = String(before.data.user.email || "");
        if (!email) throw new Error("الحساب لا يحتوي على بريد إلكتروني مؤكد.");
        const password = String(p.password || "");
        if (!password) throw new Error("أدخل كلمة مرور الحساب لتأكيد العملية.");
        const result = await client.auth.signInWithPassword({ email, password });
        if (result.error) throw new Error("تعذر تأكيد كلمة المرور. تحقق من كلمة المرور وحاول مجددًا.");
        const confirmedUser = result.data && result.data.user;
        if (!confirmedUser || confirmedUser.id !== before.data.user.id) {
          await client.auth.signOut({ scope: "local" }).catch(() => {});
          throw new Error("تم رفض التأكيد لأن الجلسة الناتجة لا تخص الحساب الحالي.");
        }
        const synced = await syncSdkSession(client);
        return { ok: true, userId: synced.user.id };
      }
      case "signInPasskey": {
        const client = authSdk();
        const result = await client.auth.signInWithPasskey();
        if (result.error) throw result.error;
        const synced = await syncSdkSession(client);
        if (!synced) throw new Error("لم تُنشأ جلسة دخول بعد التحقق من مفتاح المرور.");
        return { ok: true, user: synced.user };
      }
      case "signIn": {
        if (window.supabase && sdkClient) await sdkClient.auth.signOut({ scope: "local" }).catch(() => {});
        const d = await request("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email: p.email, password: p.password }) }, false);
        saveSession(d); return { user: d.user };
      }
      case "resetPasswordForEmail": {
        const redirectTo = String(p.redirectTo || (typeof location !== "undefined" ? location.origin + "/reset-password.html" : ""));
        if (!p.email || !redirectTo) throw new Error("البريد الإلكتروني ورابط الاستعادة مطلوبان.");
        await request("/auth/v1/recover?redirect_to=" + encodeURIComponent(redirectTo), {
          method: "POST", body: JSON.stringify({ email: p.email })
        }, false);
        return { ok: true };
      }
      case "setRecoverySession": {
        if (!p.access_token || !p.refresh_token) throw new Error("رابط استعادة كلمة المرور غير صالح أو منتهي.");
        const recovery = { access_token: p.access_token, refresh_token: p.refresh_token, token_type: p.token_type || "bearer", expires_in: Number(p.expires_in) || 3600, expires_at: Math.floor(Date.now()/1000) + (Number(p.expires_in) || 3600) };
        saveSession(recovery);
        const user = await request("/auth/v1/user", { method: "GET" });
        saveSession(Object.assign({}, recovery, { user }));
        return { user };
      }
      case "updatePassword": {
        if (!s || !s.access_token) throw new Error("افتح رابط الاستعادة أولًا.");
        if (typeof p.password !== "string" || !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,}$/.test(p.password)) throw new Error("كلمة المرور الجديدة يجب أن تكون 12 حرفًا على الأقل، وتضم حرفًا كبيرًا وصغيرًا ورقمًا ورمزًا.");
        const user = await request("/auth/v1/user", { method: "PUT", body: JSON.stringify({ password: p.password }) });
        const latest = session();
        if (latest) saveSession(Object.assign({}, latest, { user }));
        return { user };
      }
      case "signOut": { if (window.supabase && sdkClient) await sdkClient.auth.signOut({ scope: "local" }).catch(() => {}); await request("/auth/v1/logout", { method: "POST" }); saveSession(null); ["joker.store.cart.v1", "joker.store.cart.owner.v1", "joker.store.cart.dirty.v1"].forEach(k => localStorage.removeItem(k)); return { ok: true }; }
      case "getSession": return { user: s?.user || null };
      case "getAuthContext": {
        if (!s || !s.access_token) throw new Error("سجّل الدخول إلى حساب Joker أولًا.");
        let current = s;
        if (s.expires_at && Number(s.expires_at) * 1000 < Date.now() + 60000) current = await refreshSession(s);
        if (!base() || !key()) throw new Error("إعدادات Supabase غير مكتملة.");
        return { url: base(), anonKey: key(), accessToken: current.access_token };
      }
      case "listProducts": return request("/rest/v1/products?select=*&is_published=eq.true&order=created_at.desc", {}, false);
      case "listMyProducts": {
        if (!userId) throw new Error("سجّل الدخول لإدارة منتجاتك.");
        return request("/rest/v1/products?select=*&owner_id=eq." + encodeURIComponent(userId) + "&order=created_at.desc");
      }
      case "deleteProduct": {
        if (!userId) throw new Error("سجّل الدخول قبل حذف المنتجات.");
        if (!p.id) throw new Error("معرّف المنتج غير موجود.");
        return request("/rest/v1/products?id=eq." + encodeURIComponent(p.id) + "&owner_id=eq." + encodeURIComponent(userId), { method: "DELETE" });
      }
      case "saveProduct": {
        if (!userId) throw new Error("سجّل الدخول قبل حفظ المنتجات.");
        const product = p.product || {};
        const name = String(product.name || "").trim();
        const price = Number(product.price);
        const stock = Number(product.stock);
        if (!name || name.length > 90 || !Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0 || stock > 1000000) throw new Error("بيانات المنتج غير صحيحة.");
        const row = { owner_id: userId, name, description: String(product.description || "").slice(0, 2000), price, stock, image_url: product.image_url ? String(product.image_url).slice(0, 2048) : null, is_published: !!product.is_published };
        return request("/rest/v1/products", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify(row) });
      }
      case "updateProduct": {
        if (!userId) throw new Error("سجّل الدخول قبل تعديل المنتجات.");
        if (!isUuid(p.id)) throw new Error("معرّف المنتج غير صحيح.");
        const product = p.product || {};
        const name = String(product.name || "").trim();
        const price = Number(product.price);
        const stock = Number(product.stock);
        if (!name || name.length > 90 || !Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0 || stock > 1000000) throw new Error("بيانات المنتج غير صحيحة.");
        const image = product.image_url ? String(product.image_url).slice(0, 2048) : null;
        const rows = await request("/rest/v1/products?id=eq." + encodeURIComponent(p.id) + "&owner_id=eq." + encodeURIComponent(userId), {
          method: "PATCH",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({ name, price, stock, description: String(product.description || "").slice(0, 2000), image_url: image, is_published: !!product.is_published, updated_at: new Date().toISOString() })
        });
        if (!Array.isArray(rows) || !rows.length) throw new Error("لم يتم تعديل المنتج؛ تأكد أنك تملكه.");
        return rows[0];
      }
      case "loadCart": return request("/rest/v1/cart_items?select=*&order=updated_at.desc");
      case "saveCart": {
        if (!userId) throw new Error("سجّل الدخول قبل حفظ السلة.");
        const items = Array.isArray(p.items) ? p.items : [];
        const rows = items.map(x => { const productId = x && (x.product_id || x.id); const quantity = Number(x && x.quantity); return { owner_id: userId, product_id: productId, item_data: { name: String(x && x.name || "").slice(0, 120), price: Number(x && x.price) || 0, image_url: String(x && x.image_url || "").slice(0, 2048) }, quantity, updated_at: new Date().toISOString() }; });
        if (rows.some(x => !isUuid(x.product_id) || !Number.isSafeInteger(x.quantity) || x.quantity < 1 || x.quantity > 99)) throw new Error("بيانات السلة غير صحيحة.");
        const ownerFilter = "owner_id=eq." + encodeURIComponent(userId);
        if (!rows.length) { await request("/rest/v1/cart_items?" + ownerFilter, { method: "DELETE" }); return []; }
        const saved = await request("/rest/v1/cart_items?on_conflict=owner_id,product_id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=representation" }, body: JSON.stringify(rows) });
        const keepIds = rows.map(x => x.product_id);
        await request("/rest/v1/cart_items?" + ownerFilter + "&product_id=not.in.(" + keepIds.join(",") + ")", { method: "DELETE" });
        return saved;
      }
      case "createOrder": {
        if (!userId) throw new Error("سجّل الدخول قبل تسجيل الطلب.");
        const items = Array.isArray(p.items) ? p.items.map(x => ({ product_id: x && (x.product_id || x.id), quantity: Number(x && x.quantity) })) : [];
        if (!items.length || items.length > 50 || items.some(x => !isUuid(x.product_id) || !Number.isSafeInteger(x.quantity) || x.quantity < 1 || x.quantity > 99)) throw new Error("السلة لا تحتوي على منتجات أو كميات صالحة.");
        const customer = p.customer || {};
        const name = String(customer.name || "").trim(), phone = String(customer.phone || "").trim(), address = String(customer.address || "").trim();
        if (!name || name.length > 120 || phone.length < 7 || phone.length > 32 || !address || address.length > 500) throw new Error("بيانات العميل غير مكتملة أو أطول من المسموح.");
        return request("/rest/v1/rpc/create_store_order", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ p_items: items, p_customer: { name, phone, address } }) });
      }
      case "listOrders": return request("/rest/v1/orders?select=*,order_items(*)&order=created_at.desc");
      case "listSellerOrders": {
        if (!userId) throw new Error("سجّل الدخول لعرض طلبات منتجاتك.");
        return request("/rest/v1/rpc/list_seller_orders", { method: "POST", body: JSON.stringify({}) });
      }
      case "updateSellerOrderItem": {
        if (!userId) throw new Error("سجّل الدخول لتحديث حالة الطلب.");
        const itemId = p.id;
        const allowed = ["pending", "accepted", "preparing", "shipped", "delivered", "cancelled"];
        if (!isUuid(itemId) || !allowed.includes(p.status)) throw new Error("بيانات تحديث الطلب غير صحيحة.");
        const rows = await request("/rest/v1/order_items?id=eq." + encodeURIComponent(itemId) + "&select=id,fulfillment_status", {
          method: "PATCH",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({ fulfillment_status: p.status })
        });
        if (!Array.isArray(rows) || !rows.length) throw new Error("لم يتم تحديث الطلب؛ تأكد أنك بائع المنتج.");
        return rows[0];
      }
      case "getAdminDashboard": {
        if (!userId) throw new Error("سجّل الدخول لفتح لوحة الإدارة.");
        return request("/rest/v1/rpc/get_admin_dashboard", { method: "POST", body: JSON.stringify({ p_limit: Math.max(1, Math.min(50, Number(p.limit) || 20)) }) });
      }
      case "adminUpdateOrderStatus": {
        if (!userId) throw new Error("سجّل الدخول لتحديث الطلب.");
        const allowed = ["paid", "processing", "shipped", "completed", "cancelled"];
        if (!isUuid(p.orderId) || !allowed.includes(p.status)) throw new Error("بيانات تحديث الطلب غير صحيحة.");
        return request("/rest/v1/rpc/admin_update_order_status", { method: "POST", body: JSON.stringify({ p_order_id: p.orderId, p_new_status: p.status }) });
      }
      case "getAdminAudit": {
        if (!userId) throw new Error("سجّل الدخول لعرض سجل التدقيق.");
        return request("/rest/v1/rpc/get_admin_audit_log", { method: "POST", body: JSON.stringify({ p_limit: Math.max(1, Math.min(100, Number(p.limit) || 50)) }) });
      }
      case "loadVersionedRecord": {
        if (!userId) throw new Error("سجّل الدخول لاسترجاع النسخة السحابية.");
        return request("/rest/v1/app_records?select=data,updated_at&owner_id=eq." + encodeURIComponent(userId) + "&app_key=eq." + encodeURIComponent(String(p.appKey || "default")) + "&record_key=eq." + encodeURIComponent(String(p.recordKey || "main")) + "&limit=1");
      }
      case "syncRecord": {
        if (!userId) throw new Error("سجّل الدخول لمزامنة البيانات.");
        if (!isUuid(p.mutationId) || !p.data || typeof p.data !== "object" || Array.isArray(p.data)) throw new Error("بيانات المزامنة غير صالحة.");
        return request("/rest/v1/rpc/sync_app_record", { method: "POST", body: JSON.stringify({ p_app_key: String(p.appKey || "default"), p_record_key: String(p.recordKey || "main"), p_data: p.data, p_base_updated_at: p.baseUpdatedAt || null, p_mutation_id: p.mutationId }) });
      }
      case "saveRecord": {
        if (!userId) throw new Error("سجّل الدخول لحفظ بيانات التطبيق.");
        return request("/rest/v1/app_records?on_conflict=owner_id,app_key,record_key", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=representation" }, body: JSON.stringify({ owner_id: userId, app_key: String(p.appKey || "default"), record_key: String(p.recordKey || "main"), data: p.data || {}, updated_at: new Date().toISOString() }) });
      }
      case "loadRecord": {
        if (!userId) throw new Error("سجّل الدخول أو تابع كزائر لاسترجاع بياناتك.");
        return request("/rest/v1/app_records?select=data&owner_id=eq." + encodeURIComponent(userId) + "&app_key=eq." + encodeURIComponent(String(p.appKey || "default")) + "&record_key=eq." + encodeURIComponent(String(p.recordKey || "main")) + "&limit=1");
      }
      case "digitalEnsureSession": {
        if (userId) return { userId, isAnonymous: !!s.user.is_anonymous };
        const result = await execute("signInAnonymously");
        return { userId: result.user.id, isAnonymous: true };
      }
      case "digitalListApps":
        return request("/rest/v1/digital_apps?select=*,digital_app_versions(*)&is_published=eq.true&order=created_at.desc", {}, false);
      case "digitalListUserLibrary": {
        if (!userId) throw new Error("سجّل الدخول لعرض مكتبتك.");
        return request("/rest/v1/user_library?select=*,digital_apps(*,digital_app_versions(*))&order=purchased_at.desc");
      }
      case "digitalPurchaseProduct": {
        if (!userId || !isUuid(p.productId)) throw new Error("سجّل الدخول وحدد منتجًا صحيحًا.");
        return request("/rest/v1/rpc/purchase_digital_product", {method:"POST",body:JSON.stringify({p_product_id:p.productId})});
      }
      case "digitalDeleteLibraryItem": {
        if (!userId || !isUuid(p.libraryId)) throw new Error("عنصر المكتبة غير صحيح.");
        const rows=await request("/rest/v1/user_library?id=eq."+encodeURIComponent(p.libraryId)+"&owner_id=eq."+encodeURIComponent(userId),{method:"DELETE",headers:{Prefer:"return=representation"}});
        if(!Array.isArray(rows)||!rows.length) throw new Error("لم يتم حذف العنصر؛ تأكد من ملكية الحساب.");
        return {ok:true};
      }
      case "digitalListMyApps": {
        if (!userId) throw new Error("أنشئ جلسة زائر أو سجّل الدخول لإدارة مشروعاتك.");
        return request("/rest/v1/digital_apps?select=*,digital_app_versions(*)&owner_id=eq." + encodeURIComponent(userId) + "&order=created_at.desc");
      }
      case "digitalCreateApp": {
        if (!userId) throw new Error("أنشئ جلسة زائر أولًا.");
        const d = p.app || {}, name = String(d.name || "").trim(), kind = String(d.kind || "");
        const description = String(d.description || "").slice(0, 2000);
        if (!name || name.length > 90 || !["لعبة","تطبيق","برنامج"].includes(kind)) throw new Error("اسم المشروع أو نوعه غير صحيح.");
        const productRows = await request("/rest/v1/products", {
          method: "POST",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({ owner_id: userId, name, description, price: 0, stock: 99, is_published: false })
        });
        if (!Array.isArray(productRows) || !productRows[0] || !isUuid(productRows[0].id)) throw new Error("تعذر إنشاء منتج المتجر المرتبط بالمشروع.");
        try {
          const rows = await request("/rest/v1/digital_apps", {
            method: "POST",
            headers: { Prefer: "return=representation" },
            body: JSON.stringify({ owner_id: userId, product_id: productRows[0].id, name, kind, description, icon: String(d.icon || "📦").slice(0, 8), is_published: false })
          });
          if (!Array.isArray(rows) || !rows[0]) throw new Error("تعذر إنشاء المشروع الرقمي.");
          return rows[0];
        } catch (error) {
          await request("/rest/v1/products?id=eq." + encodeURIComponent(productRows[0].id) + "&owner_id=eq." + encodeURIComponent(userId), { method: "DELETE" }).catch(() => {});
          throw error;
        }
      }
      case "digitalSetPublished": {
        if (!userId || !isUuid(p.appId)) throw new Error("جلسة المستخدم أو معرّف المشروع غير صحيح.");
        const currentRows = await request("/rest/v1/digital_apps?select=id,product_id,is_published&id=eq." + encodeURIComponent(p.appId) + "&owner_id=eq." + encodeURIComponent(userId));
        if (!Array.isArray(currentRows) || !currentRows[0] || !isUuid(currentRows[0].product_id)) throw new Error("المشروع غير مرتبط بمنتج متجر صالح.");
        const current = currentRows[0];
        const nextPublished = !!p.published;
        const productRows = await request("/rest/v1/products?id=eq." + encodeURIComponent(current.product_id) + "&owner_id=eq." + encodeURIComponent(userId), {
          method: "PATCH",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({ is_published: nextPublished, updated_at: new Date().toISOString() })
        });
        if (!Array.isArray(productRows) || !productRows[0]) throw new Error("تعذر تحديث حالة منتج المتجر المرتبط.");
        try {
          const rows = await request("/rest/v1/digital_apps?id=eq." + encodeURIComponent(p.appId) + "&owner_id=eq." + encodeURIComponent(userId), {
            method: "PATCH",
            headers: { Prefer: "return=representation" },
            body: JSON.stringify({ is_published: nextPublished, updated_at: new Date().toISOString() })
          });
          if (!Array.isArray(rows) || !rows[0]) throw new Error("لم يتم تحديث حالة النشر؛ تأكد من ملكية المشروع.");
          return rows[0];
        } catch (error) {
          await request("/rest/v1/products?id=eq." + encodeURIComponent(current.product_id) + "&owner_id=eq." + encodeURIComponent(userId), {
            method: "PATCH",
            body: JSON.stringify({ is_published: !!current.is_published, updated_at: new Date().toISOString() })
          }).catch(() => {});
          throw error;
        }
      }
      case "digitalUploadVersion": {
        if (!userId || !isUuid(p.appId)) throw new Error("جلسة المستخدم أو المشروع غير صحيح.");
        const file = p.file, version = String(p.version || "").trim();
        if (!file || typeof file.size !== "number" || file.size < 1 || file.size > 104857600) throw new Error("اختر ملفًا حجمه من 1 بايت حتى 100 ميجابايت.");
        if (!/^\\d+\\.\\d+\\.\\d+$/.test(version)) throw new Error("صيغة الإصدار المطلوبة مثل 1.0.0.");
        const appRows = await request("/rest/v1/digital_apps?id=eq." + encodeURIComponent(p.appId) + "&owner_id=eq." + encodeURIComponent(userId) + "&select=id");
        if (!Array.isArray(appRows) || !appRows.length) throw new Error("المشروع غير موجود في حسابك.");
        const safeName = String(file.name || "package.bin").normalize("NFKC").replace(/[^a-zA-Z0-9._-]/g, "_").slice(-120) || "package.bin";
        const storagePath = userId + "/" + p.appId + "/" + version + "/" + Date.now() + "-" + safeName;
        const current = session();
        const uploadUrl = base() + "/storage/v1/object/joker-digital-apps/" + storagePath.split("/").map(encodeURIComponent).join("/");
        const upload = await fetch(uploadUrl, { method: "POST", headers: { apikey: key(), Authorization: "Bearer " + current.access_token, "Content-Type": file.type || "application/octet-stream", "x-upsert": "false" }, body: file });
        if (!upload.ok) { const msg = await upload.text(); throw new Error("فشل رفع الملف: HTTP " + upload.status + " " + msg.slice(0, 220)); }
        let insertedVersionId = null;
        try {
          const rows = await request("/rest/v1/digital_app_versions", {
            method: "POST",
            headers: { Prefer: "return=representation" },
            body: JSON.stringify({ app_id: p.appId, owner_id: userId, version, storage_path: storagePath, file_name: safeName, content_type: file.type || "application/octet-stream", size_bytes: file.size, notes: String(p.notes || "").slice(0, 1000) })
          });
          if (!Array.isArray(rows) || !rows[0] || !isUuid(rows[0].id)) throw new Error("لم يتم حفظ سجل الإصدار.");
          insertedVersionId = rows[0].id;
          await request("/rest/v1/digital_apps?id=eq." + encodeURIComponent(p.appId) + "&owner_id=eq." + encodeURIComponent(userId), {
            method: "PATCH",
            body: JSON.stringify({ updated_at: new Date().toISOString() })
          });
          return rows[0];
        } catch (error) {
          if (insertedVersionId) {
            await request("/rest/v1/digital_app_versions?id=eq." + encodeURIComponent(insertedVersionId) + "&owner_id=eq." + encodeURIComponent(userId), { method: "DELETE" }).catch(() => {});
          }
          await fetch(base() + "/storage/v1/object/joker-digital-apps/" + storagePath.split("/").map(encodeURIComponent).join("/"), {
            method: "DELETE",
            headers: { apikey: key(), Authorization: "Bearer " + current.access_token }
          }).catch(() => {});
          throw error;
        }
      }
      case "digitalDownloadVersion": {
        if (!userId || !isUuid(p.versionId)) throw new Error("سجّل الدخول أولًا وحدد إصدارًا صحيحًا.");
        const rows = await request("/rest/v1/digital_app_versions?select=*,digital_apps!inner(id,owner_id,product_id)&id=eq."+encodeURIComponent(p.versionId)+"&limit=1");
        if (!Array.isArray(rows)||!rows[0]) throw new Error("الإصدار غير متاح.");
        const item=rows[0], app=item.digital_apps;
        if (!app || (app.owner_id!==userId && !((await request("/rest/v1/user_library?select=id&product_id=eq."+encodeURIComponent(app.product_id)+"&owner_id=eq."+encodeURIComponent(userId)+"&limit=1")).length))) {
          throw new Error("التنزيل متاح لمالك المشروع أو لمن اشترى المنتج وظهر في مكتبته فقط.");
        }
        const storagePath=String(item.storage_path).split("/").map(encodeURIComponent).join("/");
        const signed=await request("/storage/v1/object/sign/joker-digital-apps/"+storagePath,{method:"POST",body:JSON.stringify({expiresIn:120,download:String(item.file_name||"joker-app-package")})});
        if(!signed||!signed.signedURL) throw new Error("تعذر إنشاء رابط تنزيل آمن للملف.");
        const signedURL=String(signed.signedURL);
        const downloadURL=(signedURL.startsWith("http://")||signedURL.startsWith("https://"))?signedURL:base()+"/storage/v1"+(signedURL.startsWith("/")?signedURL:"/"+signedURL);
        const a=document.createElement("a");
        a.href=downloadURL; a.download=String(item.file_name||"joker-app-package"); a.rel="noopener"; document.body.appendChild(a); a.click(); a.remove();
        return {ok:true,fileName:item.file_name,sizeBytes:item.size_bytes};
      }
      default: throw new Error("عملية غير مدعومة: " + action);
    }
  }
  async function consumeAuthRedirect() {
    if (typeof location === "undefined" || !location.hash) return false;
    const params = new URLSearchParams(location.hash.slice(1));
    const accessToken = params.get("access_token"), refreshToken = params.get("refresh_token");
    const authType = params.get("type") || params.get("token_type");
    if (!accessToken || !refreshToken || !["email_change", "signup", "magiclink"].includes(authType)) return false;
    const recovered = {
      access_token: accessToken, refresh_token: refreshToken, token_type: "bearer",
      expires_in: Number(params.get("expires_in")) || 3600,
      expires_at: Math.floor(Date.now() / 1000) + (Number(params.get("expires_in")) || 3600)
    };
    saveSession(recovered);
    const user = await request("/auth/v1/user", { method: "GET" });
    saveSession(Object.assign({}, recovered, { user }));
    history.replaceState(null, "", location.pathname + location.search);
    return true;
  }
  window.JokerSupabase = {
    configure(value) {
      if (!value || !/^https:\/\//.test(value.url || "") || !value.anonKey) throw new Error("تحقق من رابط المشروع والمفتاح العام.");
      const next = { url: value.url.replace(/\/$/, ""), anonKey: value.anonKey.trim() };
      if (next.url !== defaults.url || next.anonKey !== defaults.anonKey) throw new Error("نسخة التطوير مرتبطة بمشروع Joker AI Test فقط؛ تم منع الاتصال بمشروع Production.");
      const previous = config();
      if (previous.url !== next.url || previous.anonKey !== next.anonKey) {
        saveSession(null);
        ["joker.store.cart.v1", "joker.store.cart.owner.v1", "joker.store.cart.dirty.v1"].forEach(k => localStorage.removeItem(k));
      }
      localStorage.setItem(CFG, JSON.stringify(next));
    },
    getConfig: config, clearConfig() { localStorage.removeItem(CFG); saveSession(null); },
    execute, request
  };
  window.addEventListener("message", async event => {
    const frame = document.getElementById("creatorFrame");
    if (!frame || event.source !== frame.contentWindow || event.data?.type !== "joker-supabase-request") return;
    const { id, action, payload } = event.data;
    try { const result = await execute(action, payload || {}); frame.contentWindow.postMessage({ type: "joker-supabase-response", id, ok: true, result }, "*"); }
    catch (error) { frame.contentWindow.postMessage({ type: "joker-supabase-response", id, ok: false, error: error.message || String(error) }, "*"); }
  });
  window.addEventListener("DOMContentLoaded", () => {
    const save = document.getElementById("supabaseSave"), test = document.getElementById("supabaseTest"), url = document.getElementById("supabaseUrl"), anon = document.getElementById("supabaseAnon"), status = document.getElementById("supabaseStatus");
    if (!save || !test) return;
    const cfg = config(); if (url) url.value = cfg.url || ""; if (anon) anon.value = cfg.anonKey || "";
    const show = async () => { try { const s = await execute("status"); status.textContent = s.configured ? (s.signedIn ? (s.isAnonymous ? "متصل — جلسة زائر." : "متصل — الحساب: " + s.email) : "الإعدادات محفوظة؛ لم يتم تسجيل الدخول بعد.") : "أدخل بيانات مشروع Supabase."; } catch (e) { status.textContent = e.message; } };
    save.onclick = () => { try { window.JokerSupabase.configure({ url: url.value.trim(), anonKey: anon.value.trim() }); status.textContent = "تم حفظ إعدادات Supabase على هذا الجهاز."; } catch (e) { status.textContent = e.message; } };
    test.onclick = async () => { try { window.JokerSupabase.configure({ url: url.value.trim(), anonKey: anon.value.trim() }); const r = await fetch((url.value.trim().replace(/\/$/, "")) + "/auth/v1/health", { headers: { apikey: anon.value.trim() } }); if (!r.ok) throw new Error("فشل الاتصال: HTTP " + r.status); status.textContent = "اتصال Supabase ناجح وتم حفظ الإعدادات على هذا الجهاز."; } catch (e) { status.textContent = "تعذر الاتصال: " + e.message; } };
    consumeAuthRedirect().then(show).catch(error => { status.textContent = error.message || "تعذر تأكيد الحساب."; });
  });
})();
