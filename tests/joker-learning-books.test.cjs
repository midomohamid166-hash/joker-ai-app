const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");require("../knowledge/books/catalog.js");require("../joker-learning.js");const learning=globalThis.JokerLearning;
const samples=[[174,"متجر وطلبات ومخزون"],[175,"لوحة الإدارة والصلاحيات وسير العمل"],[176,"تطبيق دون اتصال ومزامنة البيانات"],[177,"إشعارات فورية وتسليم الأحداث"],[178,"CI/CD وتجهيز إصدار وتراجع"]];
test("Joker Learning routes practical requests to books 174-178",()=>{
 for(const [id,prompt] of samples){const book=learning.bookFor(prompt);assert.ok(book,"book not found for "+id);assert.equal(book.id,id);}
});
test("books 174-178 have linked content, summaries, and twelve numbered sections",()=>{
 for(const [id,prompt] of samples){const book=learning.bookFor(prompt);const file=path.join(__dirname,"..",book.path);const body=fs.readFileSync(file,"utf8");assert.equal((body.match(/^### \d+\./gm)||[]).length,12,"section count for "+id);assert.ok(body.includes("## التطبيق العملي"),"practical example missing for "+id);assert.ok(learning.contextFor(prompt).includes(book.title),"context missing title "+id);assert.ok(book.summaryPath,"summary path missing for "+id);const summary=fs.readFileSync(path.join(__dirname,"..",book.summaryPath),"utf8");assert.ok(summary.includes(book.path),"summary source path missing for "+id);assert.ok(summary.includes("**المصدر:**"),"summary quiz source missing for "+id);}
});

test("books 174-178 retrieve evidence from their own source and expose the matching summary",()=>{
 for(const [id,prompt] of samples){
  const book=learning.bookFor(prompt);
  const body=fs.readFileSync(path.join(__dirname,"..",book.path),"utf8");
  const summary=fs.readFileSync(path.join(__dirname,"..",book.summaryPath),"utf8");
  const retrieved=learning.retrieve(prompt,body);
  assert.ok(retrieved,"retrieval missing for "+id);
  assert.equal(retrieved.book.id,id);
  assert.equal(retrieved.source,book.path);
  assert.ok(retrieved.evidence.length>0,"source evidence missing for "+id);
  assert.ok(summary.includes("الكتاب "+id),"summary number mismatch for "+id);
  assert.ok(learning.contextFor(prompt).includes(book.summaryPath),"summary path absent from context for "+id);
 }
});

test("book 180 section 13 retrieval supports Arabic and Persian digits",()=>{
 const body=fs.readFileSync(path.join(__dirname,"../docs/books/180-game-networking-netcode-engineering.md"),"utf8");
 for(const q of ["الكتاب ١٨٠ القسم ١٣","الكتاب ۱۸۰ الفصل ۱۳","book 180 section 13"]){
  const result=learning.retrieve(q,body);
  assert.equal(result.book.id,180);
  assert.ok(result.evidence.some(x=>x.includes("13. الاختبار والمحاكاة")));
 }
});
