"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const handler=require("../api/chat.js");
const Learning=require("../joker-learning.js");
const html=fs.readFileSync(path.join(__dirname,"../chat.html"),"utf8");

test("approved catalog is the sole source and contains exactly IDs 1..165",()=>{
 const books=Learning.books();
 assert.equal(books.length,165);
 assert.ok(books.every((b,i)=>b.id===i+1));
 assert.ok(!books.some(b=>b.id>=166));
});

test("ordinary current message never inherits a previous book request or stale client context",()=>{
 const body={messages:[
  {role:"user",content:"كتاب 166"},
  {role:"assistant",content:"الكتاب غير متاح"},
  {role:"user",content:"ازيك يا جوكر؟"}
 ],learning_context:"الكتاب المرجعي: 166 — old stale book\nمصدر المعرفة: 166 — docs/books/166.md"};
 const parsed=handler.validateChatRequest(body);
 assert.ok(parsed);
 assert.equal(parsed.learningReference,null);
 assert.equal(parsed.trustedBook,null);
 assert.equal(parsed.bookEvidence,null);
 assert.equal(Learning.bookRequest("ازيك يا جوكر؟").explicit,false);
});

test("server treats an ordinary question after an old book turn as normal chat",async()=>{
 const originalWarn=console.warn;
 const warnings=[];
 console.warn=(...args)=>warnings.push(args.join(" "));
 try{
  let status=0,payload,statusCalls=[],jsonCalls=0;
  const res={setHeader(){},status(n){status=n;statusCalls.push(n);return this;},json(value){payload=value;jsonCalls++;return this;}};
  const handlerResult=await handler({method:"POST",body:{messages:[
   {role:"user",content:"كتاب 166"},
   {role:"assistant",content:"الكتاب غير موجود"},
   {role:"user",content:"انت مين"}
  ],learning_context:"الكتاب المرجعي: 166 — stale context"}},res);
  assert.equal(status,200,JSON.stringify({status,payload,warnings,statusCalls,jsonCalls,handlerReturnedResponse:handlerResult===res}));
  assert.equal(payload.provider,"Joker Identity");
  assert.doesNotMatch(payload.reply,/الكتاب المطلوب|BOOK_NOT_AVAILABLE/);
  assert.ok(!warnings.some(line=>line.includes("BOOK_GATE_REJECTED")));
 }finally{console.warn=originalWarn;}
});

test("approved numbered book resolves from the trusted source",()=>{
 const request=Learning.bookRequest("عايز أتعلم من كتاب 3");
 assert.equal(request.explicit,true);
 assert.equal(request.id,3);
 assert.equal(request.book.title,"Python Programming Guide");
 const parsed=handler.validateChatRequest({messages:[{role:"user",content:"عايز أتعلم من كتاب 3"}]});
 assert.ok(parsed);
 assert.equal(parsed.learningReference.id,3);
 assert.equal(parsed.trustedBook.id,3);
 assert.ok(parsed.trustedBook.content.length>0);
});

test("approved exact book title is explicit even without the word book",()=>{
 const request=Learning.bookRequest("Kotlin Programming Guide");
 assert.equal(request.explicit,true);
 assert.equal(request.book.id,1);
 const parsed=handler.validateChatRequest({messages:[{role:"user",content:"Kotlin Programming Guide"}]});
 assert.equal(parsed.learningReference.id,1);
});

test("book 166 is not active and suggests the nearest approved books",()=>{
 const request=Learning.bookRequest("كتاب 166");
 assert.equal(request.explicit,true);
 assert.equal(request.book,null);
 assert.deepEqual(Learning.suggestBooks("كتاب 166",3).map(b=>b.id),[165,164,163]);
});

test("unknown explicit book name returns suggestions without inventing a book",()=>{
 const request=Learning.bookRequest("كتاب عن الحوسبة الكمومية");
 assert.equal(request.explicit,true);
 assert.equal(request.book,null);
 assert.equal(Learning.suggestBooks("كتاب عن الحوسبة الكمومية",3).length,3);
});

test("book gate audit emits only intent, id, and commit metadata",async()=>{
 const originalWarn=console.warn,originalCommit=process.env.VERCEL_GIT_COMMIT_SHA;
 let line="";
 console.warn=(...args)=>{line=args.join(" ");};
 process.env.VERCEL_GIT_COMMIT_SHA="a".repeat(40);
 try{
  let status=0,payload;
  const res={setHeader(){},status(n){status=n;return this;},json(value){payload=value;return this;}};
  await handler({method:"POST",body:{messages:[{role:"user",content:"كتاب 166"}]}},res);
  assert.equal(status,200);
  assert.equal(payload.code,"BOOK_NOT_AVAILABLE");
  assert.equal(payload.provider,"Joker Library");
  assert.equal(payload.fallback,false);
  assert.deepEqual(payload.book_suggestions.map(b=>b.id),[165,164,163]);
  assert.match(line,/"explicitBookRequest":true/);
  assert.match(line,/"bookId":166/);
  assert.match(line,/"commit":"a{40}"/);
  assert.ok(!line.includes("كتاب 166"));
 }finally{
  console.warn=originalWarn;
  if(originalCommit===undefined)delete process.env.VERCEL_GIT_COMMIT_SHA;else process.env.VERCEL_GIT_COMMIT_SHA=originalCommit;
 }
});

test("browser routes book retrieval only through current-turn explicit intent",()=>{
 const start=html.indexOf("  const bookRequest=window.JokerLearning?.bookRequest?.(originalUserText);");
 const end=html.indexOf("    const reference=await fetch",start);
 assert.ok(start>=0&&end>start);
 const source=html.slice(start,end);
 assert.match(source,/bookRequest\?\.explicit/);
 assert.doesNotMatch(source,/localStorage\.getItem|messages\.slice|previous|history/);
 const gate=vm.runInNewContext("(Learning,text)=>{const bookRequest=Learning.bookRequest(text);const book=bookRequest?.explicit?bookRequest.book:null;return {explicit:!!bookRequest?.explicit,id:book?.id||null};}");
 const ordinary=gate(Learning,"ازيك يا جوكر؟");
 assert.equal(ordinary.explicit,false);assert.equal(ordinary.id,null);
 const explicit=gate(Learning,"كتاب 3");
 assert.equal(explicit.explicit,true);assert.equal(explicit.id,3);
});

test("chat footer displays the deployed commit reported by the same-origin health endpoint",()=>{
 assert.match(html,/chatBuildStamp/);
 assert.match(html,/d\.commitSha\.slice\(0,7\)/);
 assert.match(html,/buildStamp\.textContent="Commit: "/);
});

test("legacy local chat storage is not deleted or reset by the book gate",()=>{
 assert.match(html,/const STORE_KEY="joker\.local\.v1"/);
 assert.doesNotMatch(html,/localStorage\.removeItem\(\s*STORE_KEY/);
});
