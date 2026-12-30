"use strict";
const test=require("node:test"), assert=require("node:assert/strict"), fs=require("node:fs"), vm=require("node:vm");
const path=require("node:path");
const handler=require("../api/chat.js");
const html=fs.readFileSync(path.join(__dirname,"../chat.html"),"utf8");
const start=html.indexOf("  const latestBookUser=");
const end=html.indexOf("  try{",start);
assert.ok(start>=0&&end>start);
const browserGuard=vm.runInNewContext("(messages,userPrompt)=>{"+html.slice(start,end)+";return true;}");
async function request(id){
 let code,body;
 const res={setHeader(){},status(n){code=n;return this;},json(x){body=x;return this;}};
 await handler({method:"POST",body:{messages:[{role:"user",content:"كتاب "+id}]}},res);
 return {code,body};
}
for(const id of [166,176,210]){
 test("API rejects excluded book "+id,async()=>{
  const {code,body}=await request(id);
  assert.equal(code,400);assert.equal(body.ok,false);assert.match(body.error,/1 إلى 165/);
 });
 test("browser rejects excluded book "+id,()=>{
  assert.throws(()=>browserGuard([{role:"user",content:"كتاب "+id}],"كتاب "+id),/الكتاب غير متاح/);
 });
}
test("browser accepts approved book 3",()=>{
 assert.equal(browserGuard([{role:"user",content:"كتاب 3"}],"كتاب 3"),true);
});
test("injected brain context cannot turn a normal prompt into an excluded-book request",()=>{
 const content="اختبار محادثة عادي\\n\\nملاحظات من ذاكرة جوكر المحلية: الفهرس المعتمد 1 إلى 165؛ مثال كتاب 210 غير متاح.";
 assert.equal(browserGuard([{role:"user",content}],"اختبار محادثة عادي"),true);
});
test("approved catalog and retrieval contain exactly 165 books",()=>{
 const books=require("../joker-learning.js").books();
 assert.equal(books.length,165);
 assert.ok(books.every(b=>Number.isInteger(b.id)&&b.id>=1&&b.id<=165));
 const result=require("../lib/joker-book-retrieval.js").retrieveForAgent("CSV ملف القيم غير رقمية","knowledge");
 assert.ok(result.sources.some(s=>s.bookId===3));
});

test("library rejects excluded books before fetching",async()=>{
 const source=fs.readFileSync(path.join(__dirname,"../library.html"),"utf8");
 const fn=source.slice(source.indexOf("async function openBook(b)"),source.indexOf("document.getElementById('backToBooks').onclick"));
 const books=[{id:3,path:"knowledge/books/003.md"}];
 let calls=0;
 const ctx={books,fetch:()=>{calls++;throw Error("unexpected fetch")}};
 const open=vm.runInNewContext(fn+";openBook",ctx);
 for(const id of [166,176,210]) await open({id,path:"docs/books/"+id+".md"});
 assert.equal(calls,0);
 assert.match(source,/Number\(b.id\)>=1&&Number\(b.id\)<=165/);
});
