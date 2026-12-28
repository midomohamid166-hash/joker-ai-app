"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createKnowledgeAgent, normalize } = require("../lib/joker-knowledge-agent.js");

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "joker-knowledge-"));
  const books = [
    { id: 1, title: "Kotlin Programming Guide", topic: "كوتلن وأندرويد", path: "knowledge/books/001.md", sections: ["الوصف","ViewModel","اختبار"] },
    { id: 2, title: "Room Database Guide", topic: "قاعدة بيانات أندرويد", path: "knowledge/books/002.md", sections: ["Entity وDAO","العلاقات والاستعلامات","Migrations"] },
    { id: 174, title: "E-Commerce Store Systems", topic: "المتاجر والطلبات", path: "docs/books/174.md", sections: ["السلة","المخزون","الطلبات"] }
  ];
  for (const b of books) {
    const target = path.join(root, b.path);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, b.id === 2
      ? "# Room Database Guide\n\nRoom يستخدم Entity لتمثيل الجداول وDAO لتعريف الاستعلامات.\n\nتُدار العلاقات بين الجداول باستخدام المفاتيح والربط."
      : b.id === 1 ? "# Kotlin\n\nاستخدم ViewModel لفصل حالة الشاشة عن الواجهة."
      : "# E-Commerce\n\nإدارة السلة والمخزون والطلبات.");
  }
  return { root, books, cleanup:()=>fs.rmSync(root,{recursive:true,force:true}) };
}

test("normalizes Arabic letter variants and Eastern digits", () => {
  assert.equal(normalize("إدارةُ الكتب ١٢"), "اداره الكتب 12");
});
test("retrieves evidence from the matching real book file", () => {
  const f=fixture(); try {
    const agent=createKnowledgeAgent(f);
    const result=agent.search("اشرح Room وDAO والعلاقات");
    assert.equal(result.status,"ok");
    assert.equal(result.matches[0].id,2);
    assert.match(result.matches[0].evidence.join(" "),/DAO/);
    assert.equal(result.matches[0].path,"knowledge/books/002.md");
  } finally { f.cleanup(); }
});
test("returns explicit missing-book status instead of inventing a book", () => {
  const f=fixture(); try {
    const result=createKnowledgeAgent(f).search("محتوى الكتاب رقم 166");
    assert.equal(result.status,"book_not_registered");
    assert.equal(result.requestedBookId,166);
    assert.equal(result.matches.length,0);
  } finally { f.cleanup(); }
});
test("does not search outside approved book roots or traverse paths", () => {
  const f=fixture(); try {
    const unsafe={id:9,title:"Unsafe",topic:"secret",path:"../../secret.md",sections:["secret"]};
    const result=createKnowledgeAgent({root:f.root,books:[unsafe]}).search("secret");
    assert.equal(result.status,"no_verified_match");
  } finally { f.cleanup(); }
});
test("does not fabricate a match when no source text supports the query", () => {
  const f=fixture(); try {
    const result=createKnowledgeAgent(f).search("quantum astrophysics");
    assert.equal(result.status,"no_verified_match");
    assert.equal(result.matches.length,0);
  } finally { f.cleanup(); }
});
test("limits result count and prompt context cites actual source paths", () => {
  const f=fixture(); try {
    const agent=createKnowledgeAgent(f);
    const result=agent.search("أندرويد قواعد البيانات والمتاجر", {limit:2});
    assert.ok(result.matches.length<=2);
    const context=agent.toPromptContext(result);
    for(const match of result.matches) assert.ok(context.includes(match.path));
  } finally { f.cleanup(); }
});
