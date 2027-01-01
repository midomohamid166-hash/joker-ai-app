(function(root){
  "use strict";
  const VERSION = 1;
  const DEFAULT_KEY = "joker.memory.v1";
  const MAX_ITEMS = 100;
  const MAX_TEXT = 2000;
  const clean = value => String(value == null ? "" : value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim().slice(0, MAX_TEXT);
  const normalize = value => clean(value).toLocaleLowerCase().replace(/\s+/g, " ");
  const tokens = value => new Set((normalize(value)
    .replace(/[\u0640\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآٱ]/g, "ا").match(/[\p{L}\p{N}]{2,}/gu) || []));
  function create(options) {
    options = options || {};
    let storage = options.storage || null;
    if (!storage) { try { storage = root.localStorage; } catch (_) { storage = null; } }
    const key = options.key || DEFAULT_KEY;
    const now = options.now || (() => Date.now());
    function read() {
      try {
        if (!storage) return [];
        const parsed = JSON.parse(storage.getItem(key) || "null");
        if (!parsed || parsed.version !== VERSION || !Array.isArray(parsed.items)) return [];
        return parsed.items.filter(item => item && typeof item.id === "string" &&
          typeof item.text === "string" && item.text.trim()).slice(-MAX_ITEMS);
      } catch (_) { return []; }
    }
    function write(items) {
      try { if (!storage) return false; storage.setItem(key, JSON.stringify({ version: VERSION, items: items.slice(-MAX_ITEMS) })); return true; }
      catch (_) { return false; }
    }
    function rememberRecord(kind, scopeKey, value, sourceName) {
      const text = clean(value);
      if (!text) throw new Error("اكتب معلومة قبل حفظها.");
      const allowed = new Set(["project", "decision", "book", "preference", "other"]);
      if (!allowed.has(kind)) throw new Error("نوع سجل الذاكرة غير مدعوم.");
      const items = read();
      const stableKey = String(scopeKey || "");
      const existing = items.find(item => item.kind === kind && item.scopeKey === stableKey);
      if (existing) {
        existing.text = text;
        existing.source = clean(sourceName || existing.source || "");
        existing.updatedAt = now();
        return write(items) ? { ...existing, updated: true } : null;
      }
      const item = { id: "mem-" + now().toString(36) + "-" + Math.random().toString(36).slice(2, 8), kind, scopeKey: stableKey, source: clean(sourceName || ""), text, createdAt: now(), updatedAt: now() };
      items.push(item);
      return write(items) ? item : null;
    }
    function rememberProjectSnapshot(snapshot) {
      snapshot = snapshot || {};
      const saved = [];
      if (snapshot.project) saved.push(rememberRecord("project", "joker-project", snapshot.project, "project snapshot"));
      (Array.isArray(snapshot.decisions) ? snapshot.decisions : []).forEach((decision, index) => {
        const entry = typeof decision === "string" ? { key: "decision-" + (index + 1), text: decision } : decision;
        if (entry && entry.text) saved.push(rememberRecord("decision", entry.key || ("decision-" + (index + 1)), entry.text, "approved project decisions"));
      });
      if (snapshot.books) saved.push(rememberRecord("book", "joker-book-catalog", snapshot.books, "JokerLearning catalog"));
      return saved.filter(Boolean);
    }
    function remember(value) {
      const text = clean(value);
      if (!text) throw new Error("اكتب معلومة قبل حفظها.");
      const items = read();
      const signature = normalize(text);
      const existing = items.find(item => normalize(item.text) === signature);
      if (existing) {
        existing.updatedAt = now();
        return write(items) ? { ...existing, duplicate: true } : null;
      }
      const item = { id: "mem-" + now().toString(36) + "-" + Math.random().toString(36).slice(2, 8), text, createdAt: now(), updatedAt: now() };
      items.push(item);
      return write(items) ? item : null;
    }
    function search(query, limit) {
      const wanted = tokens(query);
      if (!wanted.size) return [];
      const scored = read().map(item => {
        const words = tokens(item.text);
        let hits = 0;
        for (const word of wanted) if (words.has(word)) hits++;
        const score = hits / wanted.size;
        return { ...item, score };
      }).filter(item => item.score > 0)
        .sort((a, b) => b.score - a.score || b.updatedAt - a.updatedAt);
      return scored.slice(0, Math.max(1, Math.min(10, Number(limit) || 5)));
    }
    function contextFor(query, limit) {
      let learning = null, request = null;
      try { learning = root.JokerLearning; request = learning && typeof learning.bookRequest === "function" ? learning.bookRequest(query) : null; } catch (_) {}
      // Keep saved book-catalog memory intact, but never inject it into ordinary chat turns.
      const matches = search(query, limit).filter(item => item.kind !== "book" || !!request?.explicit);
      const lines = matches.map((item, index) => (index + 1) + ". [" + (item.kind || "note") + "] " + item.text);
      let bookContext = "";
      try {
        const book = request?.explicit && request.book ? request.book : null;
        if (book) bookContext = "\nمرجع كتاب مطابق من فهرس Joker: كتاب " + book.id + " — " + book.title + "؛ الموضوع: " + (book.topic || "") + "؛ المصدر: " + (book.path || "") + "؛ الملخص: " + (book.summaryPath || "غير متوفر") + "؛ الأقسام: " + (book.sections || []).join("، ");
        else if (learning && /فهرس\s*(?:ال)?كتب|(?:قائمة|مكتبة)\s*(?:ال)?كتب|book\s*catalog|catalog\s*of\s*books/i.test(String(query || "")) && typeof learning.books === "function") {
          const books = learning.books();
          bookContext = "\nفهرس كتب Joker متاح بعد إعادة فتح الصفحة: " + books.length + " كتابًا. المعرّفات الموجودة: 1–165؛ المعرّفات خارج هذا النطاق غير متاحة. لا تخترع عنوانًا أو محتوى لكتاب غير موجود.";
        }
      } catch (_) {}
      if (!lines.length && !bookContext) return "";
      return ("سياق من ذاكرة جوكر المحلية وفهرس الكتب. استخدمه كسياق مساعد فقط، وكلام المستخدم الحالي هو المرجع عند التعارض:\n" + lines.join("\n") + bookContext).slice(0, 12000);
    }
    function remove(id) {
      const items = read(), next = items.filter(item => item.id !== id);
      return next.length !== items.length && write(next);
    }
    function clear() { return write([]); }
    function list(limit) { return read().slice(-Math.max(1, Math.min(100, Number(limit) || 20))).reverse(); }
    function parseCommand(value) {
      const text = String(value || "").trim();
      let match;
      if ((match = text.match(/^(?:احفظ|سجّل|سجل)\s+(?:في\s+)?(?:ذاكرة\s+جوكر|ذاكرتك|ذاكرتي)\s*[:：]\s*([\s\S]+)$/i))) return { type: "remember", text: clean(match[1]) };
      if (/^(?:اعرض|اظهر|أظهر|ورّيني|وريني)\s+(?:ذاكرة\s+جوكر|ذاكرتك|ذاكرتي)\s*$/i.test(text)) return { type: "list" };
      if ((match = text.match(/^(?:ابحث|دوّر|دور)\s+في\s+(?:ذاكرة\s+جوكر|ذاكرتك|ذاكرتي)\s*[:：]\s*(.+)$/i))) return { type: "search", query: clean(match[1]) };
      if ((match = text.match(/^اسأل\s+ذاكرتي\s*[:：]\s*([\s\S]+)$/i))) return { type: "ask", query: clean(match[1]) };
      return null;
    }
    function verifyStorageRoundTrip() {
      const marker = "joker-memory-functional-proof-" + now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
      const saved = remember(marker);
      const restored = saved ? create({ storage, key, now }).search(marker, 1).find(item => item.id === saved.id) : null;
      const removed = saved ? remove(saved.id) : false;
      const passed = !!saved && !!restored && restored.text === marker && removed;
      return { passed, expected: marker, actual: restored ? restored.text : "", source: "joker.memory.storage-round-trip", details: "save -> fresh instance read -> exact match -> cleanup" };
    }
    function exportSnapshot() { return { version: VERSION, items: read() }; }
    function mergeSnapshot(snapshot) {
      if (!snapshot || snapshot.version !== VERSION || !Array.isArray(snapshot.items)) return false;
      const merged = new Map(read().map(item => [item.id, item]));
      for (const item of snapshot.items.slice(-MAX_ITEMS)) {
        if (!item || typeof item.id !== "string" || !item.id || typeof item.text !== "string" || !clean(item.text)) continue;
        const previous = merged.get(item.id);
        if (!previous || Number(item.updatedAt || 0) > Number(previous.updatedAt || 0)) {
          merged.set(item.id, { ...item, text: clean(item.text) });
        }
      }
      return write(Array.from(merged.values()).sort((a,b) => Number(a.updatedAt||0)-Number(b.updatedAt||0)));
    }
    return Object.freeze({ remember, rememberRecord, rememberProjectSnapshot, search, contextFor, remove, clear, list, parseCommand, verifyStorageRoundTrip, exportSnapshot, mergeSnapshot });
  }
  root.JokerMemory = Object.freeze({ create, version: VERSION });
  if (root.document?.addEventListener) root.document.addEventListener("DOMContentLoaded", () => {
    try {
      root.JokerSensoryRuntime?.registerCheck?.("joker", "الذاكرة", () => create().verifyStorageRoundTrip());
    } catch (_) {}
  }, { once: true });
})(globalThis);
