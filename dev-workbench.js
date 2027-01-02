(() => {
  "use strict";
  if (window.JokerDevWorkbench) return;
  const STORAGE = "joker.dev.workbench.v1";
  const DRAFT_STORAGE = "joker.dev.workbench.draft.v1";
  async function draftOwner() {
    if (!window.JokerSupabase) throw new Error("سجّل الدخول لحفظ المهمة.");
    const account = await window.JokerSupabase.execute("status");
    if (!account.signedIn || !account.userId) throw new Error("سجّل الدخول لحفظ المهمة.");
    return DRAFT_STORAGE + "." + account.userId;
  }
  const $ = (tag, attrs = {}, text = "") => {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (key === "className") node.className = value;
      else if (key === "type" || key === "placeholder" || key === "rows" || key === "maxLength" || key === "ariaLabel") node[key === "ariaLabel" ? "aria-label" : key] = value;
      else if (key.startsWith("on") && typeof value === "function") node.addEventListener(key.slice(2).toLowerCase(), value);
      else node.setAttribute(key, value);
    }
    if (text) node.textContent = text;
    return node;
  };
  const read = key => { try { const v = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(v) ? v.slice(0, 12) : []; } catch { return []; } };
  const save = (key, list) => { try { localStorage.setItem(key, JSON.stringify(list.slice(0, 12))); } catch { throw new Error("تعذر حفظ المقترح محليًا."); } };
  const style = document.createElement("style");
  style.textContent = `
  #jokerDevLaunch{position:fixed;right:16px;bottom:88px;z-index:9000;border:1px solid #7656c9;background:#211a37;color:#fff;border-radius:999px;padding:11px 15px;font:600 13px system-ui;box-shadow:0 8px 28px #0005}
  #jokerDevOverlay{position:fixed;inset:0;z-index:9100;background:#070910eF;display:none;align-items:center;justify-content:center;padding:12px}
  #jokerDevOverlay.open{display:flex}
  #jokerDevPanel{width:min(920px,100%);max-height:94dvh;overflow:auto;background:#111725;color:#eef2ff;border:1px solid #39445b;border-radius:18px;padding:16px;font:14px/1.55 system-ui}
  #jokerDevPanel *{box-sizing:border-box}#jokerDevPanel h2{margin:0;font-size:20px}#jokerDevPanel h3{font-size:15px;margin:16px 0 8px}
  #jokerDevPanel p{color:#b9c3d7;margin:6px 0 12px}#jokerDevPanel label{display:block;font-weight:600;margin:10px 0 5px}
  #jokerDevPanel textarea,#jokerDevPanel input{width:100%;background:#0b101b;color:#f2f5ff;border:1px solid #46516a;border-radius:10px;padding:10px;font:13px/1.5 ui-monospace,monospace}
  #jokerDevPanel textarea{min-height:110px;resize:vertical}#jokerDevPanel .dev-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
  #jokerDevPanel button{border:1px solid #53617a;background:#222d40;color:#fff;border-radius:10px;padding:9px 12px;font-weight:600}
  #jokerDevPanel button.primary{background:#6546ad;border-color:#8868d0}#jokerDevPanel button:disabled{opacity:.5}
  #jokerDevPanel .dev-card{background:#0c1220;border:1px solid #303c52;border-radius:12px;padding:12px;margin-top:10px}
  #jokerDevPanel .dev-warn{border-color:#8b6835;color:#ffdc9b}#jokerDevPanel pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:300px;overflow:auto;background:#080d16;padding:10px;border-radius:8px;font-size:12px}
  #jokerDevPanel .dev-status{min-height:24px;color:#a9c8ff}#jokerDevPanel .dev-muted{font-size:12px;color:#9daac0}
  @media(max-width:600px){#jokerDevPanel{padding:12px;border-radius:14px}#jokerDevLaunch{right:10px;bottom:78px}}
  `;
  document.head.append(style);
  const launch = $("button", { id: "jokerDevLaunch", type: "button" }, "🛠️ ورشة تطوير جوكر");
  const overlay = $("div", { id: "jokerDevOverlay" });
  const panel = $("section", { id: "jokerDevPanel", role: "dialog", "aria-modal": "true", "aria-label": "ورشة تطوير جوكر" });
  overlay.append(panel);
  document.body.append(launch, overlay);
  // On touch screens keep the workshop entry in normal flow, never over content.
  const mobileLaunch = window.matchMedia("(max-width: 700px), (pointer: coarse)");
  const placeLaunch = () => {
    if (mobileLaunch.matches) {
      launch.style.cssText = "position:relative;display:block;margin:12px auto;right:auto;bottom:auto;z-index:auto;max-width:calc(100% - 24px)";
    } else launch.style.cssText = "";
  };
  placeLaunch();
  if (mobileLaunch.addEventListener) mobileLaunch.addEventListener("change", placeLaunch);
  const state = { files: [], task: "" };
  const close = () => overlay.classList.remove("open");
  function renderShell() {
    panel.replaceChildren();
    const head = $("div", { className: "dev-row" });
    head.append($("h2", {}, "ورشة تطوير جوكر"), $("span", { className: "dev-muted" }, "مهمة محددة · اقتراح فقط · مراجعة إلزامية"));
    const closeBtn = $("button", { type: "button", onclick: close }, "إغلاق");
    closeBtn.style.marginInlineStart = "auto";
    head.append(closeBtn);
    panel.append(head);
    panel.append($("p", {}, "سجّل الدخول إلى حساب Joker أولًا. جوكر يجهّز خطة وتعديلات مقترحة للملفات التي تحددها أنت. لا يكتب في GitHub ولا يشغّل أوامر ولا ينشر. أي تغيير يظل معلّقًا حتى تراجعه وتعتمده خارج هذه الورشة."));
    const warning = $("div", { className: "dev-card dev-warn" }, "حماية ثابتة: لا main، لا Production، لا تعديل تلقائي. لا تضع أسرارًا أو ملفات .env أو مفاتيح API هنا.");
    panel.append(warning);
    const taskLabel = $("label", {}, "المهمة المحددة");
    const task = $("textarea", { id: "jokerDevTask", rows: "3", placeholder: "مثال: أضف زرًا لفتح سجل المشاريع المحفوظة، دون تغيير نظام المحادثات." });
    task.maxLength = 4000;
    task.value = state.task;
    task.addEventListener("input", () => { state.task = task.value; });
    panel.append(taskLabel, task);
    panel.append($("h3", {}, "الملفات المسموح بها فقط"));
    panel.append($("p", { className: "dev-muted" }, "أدخل مسار كل ملف ومحتواه الحالي. مسارات API والسيرفر والإعدادات والاعتمادات محظورة في هذه المرحلة. حد أقصى 5 ملفات."));
    const fileWrap = $("div", { id: "jokerDevFiles" });
    panel.append(fileWrap);
    const add = $("button", { type: "button", onclick: () => addFile() }, "+ إضافة ملف");
    const submit = $("button", { type: "button", className: "primary", onclick: () => propose(task.value, submit) }, "اطلب اقتراح جوكر");
    const analyzeButton = $("button", { type: "button", onclick: () => analyzeLocally(task.value, analyzeButton) }, "حلل محليًا دون نموذج");
    const actions = $("div", { className: "dev-row" });
    const saveDraftButton = $("button", { type: "button", onclick: () => saveDraft(task.value, saveDraftButton) }, "احفظ المهمة");
    const restoreDraftButton = $("button", { type: "button", onclick: () => restoreDraft(restoreDraftButton) }, "استعد آخر مهمة");
    actions.append(add, saveDraftButton, restoreDraftButton, analyzeButton, submit);
    panel.append(actions);
    const status = $("div", { className: "dev-status", id: "jokerDevStatus", role: "status" });
    panel.append(status);
    const output = $("div", { id: "jokerDevOutput" });
    panel.append(output);
    renderFiles();
    renderHistory();
  }
  function addFile(path = "", content = "") {
    if (state.files.length >= 5) return;
    state.files.push({ path, content });
    renderFiles();
  }
  function renderFiles() {
    const wrap = panel.querySelector("#jokerDevFiles");
    if (!wrap) return;
    wrap.replaceChildren();
    state.files.forEach((file, index) => {
      const card = $("div", { className: "dev-card" });
      const top = $("div", { className: "dev-row" });
      top.append($("strong", {}, "ملف " + (index + 1)));
      const remove = $("button", { type: "button", onclick: () => { state.files.splice(index, 1); renderFiles(); } }, "حذف");
      remove.style.marginInlineStart = "auto";
      top.append(remove);
      const path = $("input", { type: "text", placeholder: "مثال: index.html", value: file.path });
      path.value = file.path;
      path.addEventListener("input", () => { file.path = path.value; });
      const content = $("textarea", { rows: "7", placeholder: "الصق محتوى الملف الحالي هنا" });
      content.value = file.content;
      content.addEventListener("input", () => { file.content = content.value; });
      card.append(top, $("label", {}, "المسار"), path, $("label", {}, "المحتوى الحالي"), content);
      wrap.append(card);
    });
  }
  function status(message) {
    const el = panel.querySelector("#jokerDevStatus");
    if (el) el.textContent = message;
  }
  function validDraft(value) {
    return !!value && typeof value === "object" && typeof value.task === "string" && value.task.length <= 4000 && Array.isArray(value.files) && value.files.length <= 5 && value.files.every(file => file && typeof file.path === "string" && typeof file.content === "string" && file.path.length <= 180 && file.content.length <= 30000);
  }
  async function saveDraft(taskText, button) {
    const draft = { task: String(taskText || "").trim(), files: state.files.map(file => ({ path: String(file.path || "").trim(), content: String(file.content || "") })), savedAt: new Date().toISOString() };
    if (!draft.task) return status("اكتب المهمة قبل حفظها.");
    if (!draft.files.length || draft.files.some(file => !file.path || !file.content.trim())) return status("أدخل الملفات ومحتواها قبل حفظ المهمة.");
    if (!validDraft(draft) || draft.files.reduce((sum, file) => sum + file.content.length, draft.task.length) > 90000) return status("المهمة أكبر من الحد المسموح أو تحتوي بيانات غير صالحة.");
    button.disabled = true;
    try {
      const storageKey = await draftOwner();
      localStorage.setItem(storageKey, JSON.stringify(draft));
      if (window.JokerSupabase) {
        try {
          await window.JokerSupabase.execute("saveRecord", { appKey: "joker.agent", recordKey: "draft", data: draft });
          status("تم حفظ المهمة على هذا الجهاز وحساب Joker.");
        } catch (_) { status("تم حفظ المهمة على هذا الجهاز فقط. سجّل الدخول لمزامنتها سحابيًا."); }
      } else status("تم حفظ المهمة على هذا الجهاز فقط.");
    } catch (error) { status(error.message || "تعذر حفظ المهمة على هذا الجهاز."); }
    finally { button.disabled = false; }
  }
  async function restoreDraft(button) {
    button.disabled = true;
    try {
      const storageKey = await draftOwner();
      let draft = null;
      if (window.JokerSupabase) {
        try {
          const rows = await window.JokerSupabase.execute("loadRecord", { appKey: "joker.agent", recordKey: "draft" });
          if (Array.isArray(rows) && rows[0] && validDraft(rows[0].data)) draft = rows[0].data;
        } catch (_) {}
      }
      // Prefer the newest valid draft, including a local save made while cloud sync was unavailable.
      try {
        const local = JSON.parse(localStorage.getItem(storageKey) || "null");
        if (validDraft(local) && (!draft || (Date.parse(local.savedAt) || 0) >= (Date.parse(draft.savedAt) || 0))) draft = local;
      } catch (_) {}
      if (!draft) return status("لا توجد مهمة محفوظة لاستعادتها.");
      state.task = draft.task;
      state.files = draft.files.map(file => ({ path: file.path, content: file.content }));
      const taskInput = panel.querySelector("#jokerDevTask");
      if (taskInput) taskInput.value = state.task;
      renderFiles();
      status("تمت استعادة المهمة المحفوظة" + (draft.savedAt ? " · " + new Date(draft.savedAt).toLocaleString("ar-EG") : "") + ". لم يبدأ تنفيذها تلقائيًا.");
    } catch (error) { status(error.message || "تعذر استعادة المهمة."); }
    finally { button.disabled = false; }
  }
  function renderProposal(item, parent) {
    const card = $("div", { className: "dev-card" });
    card.append($("strong", {}, item.summary || "اقتراح جوكر"));
    card.append($("p", {}, "الحالة: " + (item.status === "pending_human_review" ? "بانتظار مراجعة ChatGPT" : item.status)));
    if (item.specialistExecution) {
      const report = item.specialistExecution;
      card.append($("h3", {}, "تنفيذ الوكيل المتخصص: " + report.agentId));
      card.append($("p", {}, report.summary + " — " + report.status));
      const findings = $("ul");
      (report.findings || []).forEach(value => findings.append($("li", {}, value)));
      card.append(findings);
      const senses = $("pre");
      senses.textContent = (report.senses || []).map(sense => sense.name + ": " + sense.actual + " [" + sense.source + "]").join("\n");
      card.append(senses);
      if (report.agentId === "data-analysis" && report.artifacts) {
        const a = report.artifacts;
        card.append($("h3", {}, "التصور التحليلي للبيانات"));
        for (const series of a.visualization || []) {
          const section = $("section");
          section.append($("strong", {}, series.name));
          const values = series.points.filter(p => Number.isFinite(p.value));
          const max = Math.max(1, ...values.map(p => Math.abs(p.value)));
          for (const point of series.points) {
            const line = $("div", {}, "صف " + (point.row + 1) + ": " + (point.value ?? "غير متاح") + " ");
            if (Number.isFinite(point.value)) {
              const bar = $("meter", { min: -max, max, value: point.value, "aria-label": series.name + " row " + (point.row + 1) });
              line.append(bar);
            }
            section.append(line);
          }
          card.append(section);
        }
        card.append($("h3", {}, "الذاكرة التحليلية المطابقة"));
        const memory = $("ul");
        (a.memory?.hits || []).forEach(hit => memory.append($("li", {}, hit)));
        card.append(memory);
      }
    }
    for (const [title, entries] of [["الخطة", item.plan], ["المخاطر", item.risks], ["الاختبارات المقترحة", item.tests]]) {
      card.append($("h3", {}, title));
      const list = $("ul");
      (entries || []).forEach(entry => list.append($("li", {}, entry)));
      card.append(list);
    }
    (item.changes || []).forEach(change => {
      const original = (item.files || []).find(file => file.path === change.path);
      card.append($("h3", {}, "مقارنة الملف: " + change.path));
      card.append($("strong", {}, "المحتوى الحالي"));
      const before = $("pre");
      before.textContent = original?.content || "لم يتم حفظ النسخة الأصلية مع هذا الاقتراح.";
      card.append(before);
      card.append($("strong", {}, "المحتوى المقترح"));
      const pre = $("pre");
      pre.textContent = change.content;
      card.append(pre);
      const copy = $("button", { type: "button", onclick: () => {
        if (navigator.clipboard?.writeText) navigator.clipboard.writeText(change.content).then(() => status("تم نسخ محتوى " + change.path)).catch(() => status("تعذر النسخ التلقائي."));
      } }, "نسخ المحتوى المقترح");
      card.append(copy);
    });
    const dbEvidence = item.specialistExecution?.evidence;
    const dbExecution = item.specialistExecution?.agentId === "databases" &&
      item.specialistExecution?.artifacts?.executionMode === "live-postgresql-integration" &&
      dbEvidence?.database === "PostgreSQL 16" && dbEvidence?.tests === 10 &&
      dbEvidence?.passed === 10 && dbEvidence?.failed === 0 &&
      /^[a-f0-9]{40}$/.test(String(dbEvidence?.commit || ""));
    const reviewNotice = dbExecution
      ? "تم تنفيذ اختبارات تكامل PostgreSQL 16: 10/10 ناجحة، 0 فشل. Commit: " + dbEvidence.commit + ". لم يتم تطبيق أي تغيير أو نشر؛ ما زالت مراجعة ChatGPT مطلوبة قبل الاعتماد."
      : "لم يتم تطبيق أي تغيير. لم يتم تشغيل اختبارات. يلزم أن يراجع ChatGPT كل ملف ويقارن النسخة المقترحة بالأصل قبل أي اعتماد.";
    card.append($("p", { className: "dev-muted" }, reviewNotice));
    parent.append(card);
  }
  async function renderHistory() {
    const host = panel.querySelector("#jokerDevOutput");
    if (!host) return;
    host.replaceChildren();
    let key;
    try { key = STORAGE + "." + (await draftOwner()).slice(DRAFT_STORAGE.length + 1); } catch (_) { return; }
    if (!host.isConnected) return;
    const history = read(key);
    if (!history.length) return;
    host.append($("h3", {}, "المقترحات المحفوظة على هذا الجهاز"));
    history.forEach(item => renderProposal(item, host));
  }
  function renderLocalAnalysis(item, parent) {
    const card = $("div", { className: "dev-card" });
    card.append($("strong", {}, "نتيجة التحليل المحلي — دون استدعاء نموذج"));
    const report = item.specialistExecution || {};
    card.append($("p", {}, "الحالة: " + (report.executionMode || item.analysisMode || "غير محدد") + " · لا استدعاء لمزود AI · لا تعديل ملفات · لا نشر."));
    card.append($("h3", {}, "الوكيل: " + (report.agentId || "غير محدد")));
    card.append($("p", {}, report.summary || "لا يوجد ملخص."));
    const evidence = report.evidence || {};
    card.append($("p", {}, "الحواس المنفذة: " + (evidence.executed ?? (report.senses || []).filter(x => x.executed).length) + "/10 · الناجح: " + (evidence.passed ?? "غير محسوب") + " · الفاشل: " + (evidence.failed ?? "غير محسوب")));
    const list = $("ul");
    (report.senses || []).forEach(sense => {
      const label = !sense.executed ? "لم تُنفذ — عائق/نقص دليل" : sense.passed === false ? "نُفذت وفشلت — تحتاج إصلاحًا" : sense.passed === true ? "نُفذت ونجحت — معلقة للمراجعة" : "نُفذت — النتيجة غير محسومة";
      list.append($("li", {}, sense.name + ": " + sense.actual + " — " + label + " [" + sense.source + "]"));
    });
    card.append(list);
    const notice = $("p", { className: "dev-muted" }, item.notice || "فحص ساكن فقط؛ لا يُعد إثبات تشغيل أو اعتماد حاسة.");
    card.append(notice);
    parent.append(card);
  }
  async function analyzeLocally(taskText, button) {
    const task = taskText.trim();
    const files = state.files.map(f => ({ path: f.path.trim(), content: f.content }));
    if (!task) return status("اكتب المهمة أولًا.");
    if (!files.length || files.some(f => !f.path || !f.content.trim())) return status("أدخل مسار ومحتوى كل ملف مسموح به.");
    if (files.reduce((n, f) => n + f.content.length, task.length) > 90000) return status("حجم الملفات أكبر من الحد المسموح.");
    button.disabled = true;
    status("جارٍ تحليل الملفات محليًا؛ لن يتم استدعاء Groq أو Gemini.");
    try {
      if (!window.JokerSupabase) throw new Error("اتصال الحساب غير متاح.");
      const ownerKey = STORAGE + "." + (await draftOwner()).slice(DRAFT_STORAGE.length + 1);
      const auth = await window.JokerSupabase.execute("getAuthContext");
      const response = await fetch("/api/dev-task", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task, files, auth, analysisOnly: true })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok || data.status !== "analysis_only") throw new Error(data.error || "تعذر التحليل المحلي.");
      if (ownerKey !== STORAGE + "." + (await draftOwner()).slice(DRAFT_STORAGE.length + 1)) throw new Error("تغير الحساب أثناء الطلب. أعد المحاولة.");
      const output = panel.querySelector("#jokerDevOutput");
      output.replaceChildren();
      renderLocalAnalysis(data, output);
      status("اكتمل التحليل المحلي دون استدعاء نموذج أو تغيير أي ملف.");
    } catch (error) {
      status(error.message || "تعذر التحليل المحلي.");
    } finally {
      button.disabled = false;
    }
  }
  async function propose(taskText, button) {
    const task = taskText.trim();
    const files = state.files.map(f => ({ path: f.path.trim(), content: f.content }));
    if (!task) return status("اكتب المهمة أولًا.");
    if (!files.length || files.some(f => !f.path || !f.content.trim())) return status("أدخل مسار ومحتوى كل ملف مسموح به.");
    if (files.reduce((n, f) => n + f.content.length, task.length) > 90000) return status("حجم الملفات أكبر من الحد المسموح.");
    button.disabled = true;
    status("جوكر بيحلل المهمة والملفات المحددة...");
    try {
      if (!window.JokerSupabase) throw new Error("اتصال الحساب غير متاح.");
      const ownerKey = STORAGE + "." + (await draftOwner()).slice(DRAFT_STORAGE.length + 1);
      const auth = await window.JokerSupabase.execute("getAuthContext");
      const response = await fetch("/api/dev-task", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task, files, auth })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || "فشل إعداد الاقتراح.");
      const item = { ...data, task, files, createdAt: new Date().toISOString() };
      if (ownerKey !== STORAGE + "." + (await draftOwner()).slice(DRAFT_STORAGE.length + 1)) throw new Error("تغير الحساب أثناء الطلب. أعد المحاولة.");
      const history = [item, ...read(ownerKey)].slice(0, 12);
      save(ownerKey, history);
      const output = panel.querySelector("#jokerDevOutput");
      output.replaceChildren();
      renderProposal(item, output);
      status("وصل اقتراح جوكر. الحالة: بانتظار المراجعة. لم يُكتب أي ملف.");
    } catch (error) {
      status(error.message || "تعذر الاتصال بخدمة الاقتراح.");
    } finally {
      button.disabled = false;
    }
  }
  launch.addEventListener("click", () => { renderShell(); overlay.classList.add("open"); });
  overlay.addEventListener("click", event => { if (event.target === overlay) close(); });
  window.addEventListener("keydown", event => { if (event.key === "Escape") close(); });
  window.JokerDevWorkbench = Object.freeze({ open: () => launch.click() });
})();