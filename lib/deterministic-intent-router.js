"use strict";
const CATALOG_PATTERNS = [
  /(?:قائمة\s+الكتب|الفهرس|فهرس(?:\s+الكتب)?|الكتب\s+(?:المتاحة|الموجودة)|(?:إيه|ايه|ما)\s+الكتب|اعرض\s+الكتب|المكتبة\s+المعتمدة)/i,
  /(?:available\s+books|book\s+catalog|catalog\s+of\s+books)/i
];
function normalizeDigits(value) {
  return String(value || "").replace(/[٠-٩۰-۹]/g, ch => {
    const arabic = "٠١٢٣٤٥٦٧٨٩", persian = "۰۱۲۳۴۵۶۷۸۹";
    const n = arabic.indexOf(ch);
    return String(n >= 0 ? n : persian.indexOf(ch));
  });
}
function classifyIntent(text, learning) {
  const value = String(text || "").trim();
  if (CATALOG_PATTERNS.some(pattern => pattern.test(value))) return { kind: "catalog", explicit: true, id: null, book: null };
  const numbered = normalizeDigits(value).match(/(?:الكتاب|كتاب|book)\s*(?:رقم\s*)?[:#-]?\s*(\d{1,4})(?!\d)/i);
  if (numbered) {
    const id = Number(numbered[1]);
    const book = learning && typeof learning.books === "function" ? learning.books().find(item => Number(item.id) === id) || null : null;
    return { kind: "book", explicit: true, id, book, query: value };
  }
  const request = learning && typeof learning.bookRequest === "function" ? learning.bookRequest(value) : null;
  if (request && request.explicit && !request.book) return { kind: "book", explicit: true, id: null, book: null, query: value };
  if (request && request.explicit && request.book && Number.isInteger(Number(request.book.id))) {
    return { kind: "book", explicit: true, id: Number(request.book.id), book: request.book, query: value };
  }
  return { kind: "chat", explicit: false, id: null, book: null, query: value };
}
function formatCatalog(books) {
  const rows = (Array.isArray(books) ? books : []).filter(book => Number.isInteger(Number(book.id)) && Number(book.id) >= 1 && Number(book.id) <= 165)
    .sort((a,b) => Number(a.id) - Number(b.id))
    .map(book => "كتاب " + Number(book.id) + " — " + String(book.title || "عنوان غير مسجل"));
  return "فهرس مكتبة جوكر المعتمدة (1–165):\n" + rows.join("\n");
}
module.exports = Object.freeze({ classifyIntent, formatCatalog, normalizeDigits });
