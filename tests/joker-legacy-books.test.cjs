const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
require("../knowledge/books/catalog.js");
require("../joker-learning.js");
const learning=globalThis.JokerLearning;
const legacy=learning.books().filter(book=>book.id>=1&&book.id<=165);
test("all approved books 001-165 are registered with exact content and summary paths",()=>{
 assert.equal(legacy.length,165);
 for(const book of legacy){
  const id=String(book.id).padStart(3,"0");
  assert.equal(book.approved,true,"missing explicit approval: "+book.id);
  assert.equal(book.path,"knowledge/books/"+id+".md");
  assert.equal(book.summaryPath,"knowledge/books/summaries/"+id+".summary.md");
  const source=fs.readFileSync(path.join(__dirname,"..",book.path),"utf8");
  const summary=fs.readFileSync(path.join(__dirname,"..",book.summaryPath),"utf8");
  assert.ok(source.startsWith("# "+book.title),"source title mismatch: "+book.id);
  assert.ok(summary.includes("**المصدر:** `"+book.path+"`"),"summary source mismatch: "+book.id);
  assert.ok(summary.includes("ملخص الكتاب "+book.id),"summary number mismatch: "+book.id);
  assert.equal(learning.bookFor(book.title)?.id,book.id,"title routing mismatch: "+book.id);
  assert.equal(learning.bookFor(book.topic)?.id,book.id,"topic routing mismatch: "+book.id);
 }
});
test("first, middle, and final legacy books retrieve evidence from their own source",()=>{
 for(const id of [1,83,165]){
  const book=legacy.find(item=>item.id===id);
  const source=fs.readFileSync(path.join(__dirname,"..",book.path),"utf8");
  const result=learning.retrieve(book.topic,source);
  assert.ok(result,"retrieval missing: "+id);
  assert.equal(result.book.id,id);
  assert.equal(result.source,book.path);
  assert.ok(result.evidence.length>0);
 }
});
test("legacy book summaries and contexts expose traceable source identifiers",()=>{
 for(const id of [1,11,83,135,136,150,165]){
  const book=legacy.find(item=>item.id===id);
  assert.ok(learning.contextFor(book.topic).includes("الكتاب المرجعي: "+id+" — "+book.title));
  assert.ok(learning.contextFor(book.topic).includes(book.summaryPath));
 }
});
test("the live book-citation scenario routes to book 165 before contacting a model",()=>{
 const query="الكتاب 165 Advanced Cybersecurity Guide: اشرح Defense in Depth وكيف يقلل أثر اختراق مكون واحد، واربطه بمبدأ Least Privilege.";
 const book=learning.bookFor(query);
 assert.equal(book?.id,165);
 const source=fs.readFileSync(path.join(__dirname,"..",book.path),"utf8");
 const result=learning.retrieve(query,source);
 assert.equal(result?.book.id,165);
 assert.ok(result.evidence.some(part=>/Defense in Depth|Least Privilege/.test(part)));
});
