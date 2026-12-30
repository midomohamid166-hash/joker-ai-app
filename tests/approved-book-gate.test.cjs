"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const R=require("../lib/joker-book-retrieval.js");
const root=path.resolve(__dirname,"..");
function ask(q){return R.retrieveForAgent(q,"knowledge",{limit:8});}
function verify(q,id,terms){
 const r=ask(q);
 assert.ok(r.sources.every(s=>s.bookId>=1&&s.bookId<=165));
 const s=r.sources.find(s=>s.bookId===id&&terms.every(t=>s.excerpt.includes(t)));
 assert.ok(s,JSON.stringify({q,sources:r.sources.map(x=>[x.bookId,x.section])}));
 assert.ok(fs.readFileSync(path.join(root,s.path),"utf8").includes(s.excerpt));
 console.log(JSON.stringify({q,source:s.path,section:s.section,excerpt:s.excerpt}));
}
test("approved early: CSV",()=>verify("يقرأ ملف CSV ويحسب مجموع القيم ملف فارغ وقيم غير رقمية",3,["CSV","القيم"]));
test("approved middle: normalization",()=>verify("التطبيع لتقليل التكرار والتعارض العلاقات",80,["التطبيع","التكرار"]));
test("approved end: gradient descent",()=>verify("Gradient Descent لتقليل دالة الخسارة المشتقات معدل التعلم",164,["Gradient Descent","الخسارة"]));
test("combine CSV and database transactions",()=>{
 verify("CSV ملف القيم غير رقمية",3,["CSV"]);
 verify("Transactions المعاملات تنجح تفشل كوحدة",80,["Transactions"]);
});
test("combine database representation and matrices",()=>{
 verify("الفهارس الاستعلامات خطة التنفيذ",80,["الفهارس","خطة التنفيذ"]);
 verify("PCA التباين تقليل الأبعاد",164,["PCA","التباين"]);
});
test("166 176 210 cannot enter results or active index",()=>{
 for(const id of [166,176,210]){
  assert.equal(R.PRESENT(id),false);
  assert.equal(require("../joker-knowledge.js").isPresentId(id),false);
  const fake={id,title:"excluded unique",path:"knowledge/books/003.md",sections:[]};
  const retriever=R.createRetriever({rootDir:root,books:[fake]});
  assert.deepEqual(retriever.books(),[]);
  assert.equal(retriever.retrieveForAgent("excluded unique CSV","knowledge").status,"no_evidence");
 }
});
test("excluded topics cannot cite excluded books",()=>{
 for(const id of [166,176,210]) { const result=ask("كتاب "+id); console.log(JSON.stringify({q:"كتاب "+id,status:result.status,sources:result.sources})); assert.equal(result.status,"no_evidence"); }
 for(const q of ["كتاب 166","offline first local save cloud sync mutation ID retry conflict","SLI SLO SLA incident management error budget"]){
  const r=ask(q);
  assert.ok(r.sources.every(s=>s.bookId<=165));
 }
});
test("CI hard gate: all active books and all returned sources are approved",()=>{
 console.log(JSON.stringify({activeBooks:R.books().length}));
 assert.equal(R.books().length,165);
 assert.ok(R.books().every(b=>Number.isInteger(b.id)&&b.id>=1&&b.id<=165));
 for(const q of ["programming","game","video","store","database","AI","design","اختبار","مزامنة","مراقبة"]){
  assert.ok(ask(q).sources.every(s=>Number.isInteger(s.bookId)&&s.bookId>=1&&s.bookId<=165));
 }
});
