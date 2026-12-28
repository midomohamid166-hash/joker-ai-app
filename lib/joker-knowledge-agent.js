"use strict";
const fs = require("node:fs");
const path = require("node:path");

const STOP = new Set(["من","في","على","عن","الى","إلى","ما","ماذا","كيف","هل","هو","هي","هذا","هذه","ذلك","مع","بعد","قبل","عند","ثم","او","أو","the","and","for","with","from","into","what","how","does","about","book","books"]);
function normalize(value) {
  return String(value || "").toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
    .replace(/[٠-٩]/g, c => String("٠١٢٣٤٥٦٧٨٩".indexOf(c)))
    .replace(/[۰-۹]/g, c => String("۰۱۲۳۴۵۶۷۸۹".indexOf(c)))
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
function tokens(value) {
  return normalize(value).split(/\s+/u).filter(t => t.length > 1 && !STOP.has(t));
}
function safeRelativePath(value) {
  if (typeof value !== "string") return null;
  const normalized = value.replace(/\\/g, "/");
  if ((!normalized.startsWith("knowledge/books/") && !normalized.startsWith("docs/books/")) ||
      normalized.split("/").includes("..")) return null;
  return normalized;
}
function createKnowledgeAgent(options = {}) {
  const root = path.resolve(options.root || path.resolve(__dirname, ".."));
  const books = Array.isArray(options.books) ? options.books : (() => {
    try { return require("../joker-learning.js").books(); } catch (_) { return []; }
  })();
  const read = options.readFile || ((file) => fs.readFileSync(file, "utf8"));
  function load(book) {
    const relative = safeRelativePath(book.path);
    if (!relative) return null;
    const absolute = path.resolve(root, relative);
    if (!absolute.startsWith(root + path.sep)) return null;
    try {
      const stat = fs.statSync(absolute);
      if (!stat.isFile() || stat.size > 200000) return null;
      const content = String(read(absolute) || "").trim();
      return content ? { content, path: relative } : null;
    } catch (_) { return null; }
  }
  function search(query, opts = {}) {
    const text = String(query || "").trim();
    if (!text) return { status: "empty_query", totalBooks: books.length, matches: [] };
    const idMatch = text.match(/(?:الكتاب|كتاب|book)\s*(?:رقم\s*)?#?\s*(\d{1,3})/iu);
    if (idMatch) {
      const id = Number(normalize(idMatch[1]));
      const exact = books.find(b => Number(b.id) === id);
      if (!exact) return { status: "book_not_registered", requestedBookId: id, totalBooks: books.length, matches: [] };
    }
    const terms = tokens(text);
    const limit = Math.max(1, Math.min(6, Number(opts.limit) || 4));
    const candidates = books.map(book => {
      const title = tokens(book.title);
      const topic = tokens(book.topic);
      const sections = tokens((book.sections || []).join(" "));
      const metadataScore = terms.reduce((sum, term) =>
        sum + (title.includes(term) ? 8 : 0) + (topic.includes(term) ? 5 : 0) + (sections.includes(term) ? 3 : 0), 0);
      return { book, metadataScore };
    }).filter(item => item.metadataScore > 0 || idMatch && Number(item.book.id) === Number(normalize(idMatch[1])))
      .sort((a,b) => b.metadataScore-a.metadataScore || Number(a.book.id)-Number(b.book.id))
      .slice(0, Math.max(limit * 3, 8));
    const ranked = [];
    for (const candidate of candidates) {
      const loaded = load(candidate.book);
      if (!loaded) continue;
      const paragraphs = loaded.content.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
      const evidence = paragraphs.map((paragraph,index) => {
        const normalizedParagraph = normalize(paragraph);
        const score = terms.reduce((sum,term) => sum + (normalizedParagraph.includes(term) ? 2 : 0), 0);
        return { paragraph, index, score };
      }).filter(item => item.score > 0).sort((a,b)=>b.score-a.score || a.index-b.index).slice(0,3);
      const score = candidate.metadataScore + evidence.reduce((sum,item)=>sum+item.score,0);
      if (score > 0 || idMatch && Number(candidate.book.id) === Number(normalize(idMatch[1]))) {
        ranked.push({ id:Number(candidate.book.id), title:String(candidate.book.title || "كتاب بلا عنوان"),
          path:loaded.path, score, evidence:evidence.map(item=>item.paragraph.slice(0,1600)) });
      }
    }
    ranked.sort((a,b)=>b.score-a.score || a.id-b.id);
    const matches = ranked.slice(0,limit);
    return { status: matches.length ? "ok" : "no_verified_match", totalBooks: books.length, matches };
  }
  function toPromptContext(result) {
    if (!result || result.status !== "ok" || !result.matches?.length) {
      if (result?.status === "book_not_registered") return "وكيل المعرفة: الكتاب رقم " + result.requestedBookId + " غير مسجل في فهرس الكتب المتاح (" + result.totalBooks + " كتابًا مسجلًا). لا تخترع محتواه أو عنوانه.";
      return "وكيل المعرفة: لم يُعثر على نص كتاب مطابق ومتحقق منه. وضّح أن البحث في الكتب لم ينتج مصدرًا مؤكدًا، ولا تنسب معلومات إلى كتاب.";
    }
    const sources = result.matches.map(item =>
      "المصدر: الكتاب " + item.id + " — " + item.title + " — " + item.path + "\nمقتطفات فعلية من الملف:\n" + item.evidence.join("\n\n")
    ).join("\n\n---\n\n");
    return "أنت الآن وكيل المعرفة والبحث في كتب Joker. استخدم المقتطفات الفعلية أدناه كأدلة. ميّز بين ما تدعمه الكتب وما تضيفه من معرفة عامة. لا تختلق عنوان كتاب أو رقمًا أو فصلًا أو صفحة. إذا لم تكفِ المقتطفات، صرّح بذلك. اختم بقائمة المصادر التي استخدمتها مع أرقام الكتب ومسارات الملفات.\nعدد الكتب المسجلة في الفهرس: " + result.totalBooks + ".\n\n" + sources;
  }
  return Object.freeze({ search, toPromptContext, totalBooks: books.length });
}
const defaultAgent = createKnowledgeAgent();
module.exports = Object.freeze({ createKnowledgeAgent, search: defaultAgent.search, toPromptContext: defaultAgent.toPromptContext, totalBooks: defaultAgent.totalBooks, normalize, tokens });
