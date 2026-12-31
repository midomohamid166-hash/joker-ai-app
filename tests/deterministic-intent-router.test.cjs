"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const Router = require("../lib/deterministic-intent-router.js");
const catalog = [{id:1,title:"مقدمة في الذكاء الاصطناعي"},{id:165,title:"كتاب النهاية"}];
const learning = {
 books: () => catalog,
 bookRequest(text) {
  if (String(text).includes("مقدمة في الذكاء الاصطناعي")) return {explicit:true,id:1,book:catalog[0]};
  return {explicit:/كتاب|الكتب/.test(String(text)),id:null,book:null};
 }
};
test("catalog questions route directly to the approved index",()=>{
 for(const q of ["إيه الكتب المتاحة عندك؟","قائمة الكتب","الفهرس"]) assert.equal(Router.classifyIntent(q,learning).kind,"catalog");
});
test("explicit number and exact title route to book retrieval",()=>{
 assert.equal(Router.classifyIntent("لخص لي كتاب 1",learning).id,1);
 assert.equal(Router.classifyIntent("لخص مقدمة في الذكاء الاصطناعي",learning).kind,"book");
 assert.equal(Router.classifyIntent("لخص كتاب 166",learning).kind,"book");
});
test("ordinary questions bypass the book gate even after book context",()=>{
 for(const q of ["إيه حواسك وقدراتك؟","هل ميمو ظاهر قدامي؟","اخبارك إيه؟","حلل الصورة دي","الكتب"]) assert.equal(Router.classifyIntent(q,learning).kind,"chat");
});
test("catalog output is bounded to ids 1 through 165",()=>{
 const out=Router.formatCatalog([{id:166,title:"غير معتمد"},...catalog]);
 assert.match(out,/كتاب 1 —/);assert.match(out,/كتاب 165 —/);assert.doesNotMatch(out,/166/);
});
