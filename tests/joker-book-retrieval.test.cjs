"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const retrieval=require("../lib/joker-book-retrieval.js");
const root=path.resolve(__dirname,"..");

test("English book titles are classified by category when catalog IDs are unknown",()=>{
 assert.ok(retrieval.categories({id:300,title:"Multiplayer Game Server Architecture"}).includes("game"));
 assert.ok(retrieval.categories({id:301,title:"WebRTC Real-Time Video Communication"}).includes("video"));
 assert.ok(retrieval.categories({id:302,title:"E-commerce Store Order Management"}).includes("store"));
 assert.ok(retrieval.categories({id:303,title:"Application Security Engineering"}).includes("security"));
 assert.ok(retrieval.categories({id:304,title:"Software Testing and Quality Assurance"}).includes("quality"));
 assert.ok(retrieval.categories({id:305,title:"Graphic Design System"}).includes("image"));
 assert.ok(retrieval.categories({id:306,title:"Backend API Database Architecture"}).includes("program"));
});

test("program retrieval excludes Book 195",()=>{
 const result=retrieval.retrieveForAgent("كتاب 195","program",{limit:8});
 assert.equal(result.status,"no_evidence");
 assert.deepEqual(result.sources,[]);
});

test("game retrieval excludes Books 179 and 180",()=>{
 for(const id of [179,180]){
  const result=retrieval.retrieveForAgent("كتاب "+id,"game");
  assert.equal(result.status,"no_evidence");
  assert.deepEqual(result.sources,[]);
 }
});

test("design requests retrieve real UI design paragraphs from Book 19",()=>{
 const result=retrieval.retrieveForAgent("واجهة التطبيق التباين الألوان الوضع الداكن اللمس","image");
 assert.equal(result.status,"evidence_found");
 assert.ok(result.sources.some(s=>s.bookId===19));
 assert.ok(result.sources.some(s=>/التباين|الألوان|اللمس/.test(s.excerpt)));
});

test("knowledge agent searches only the approved corpus",()=>{
 const result=retrieval.retrieveForAgent("وكيل المعرفة ابحث في الكتب عن لعبة جماعية server authoritative netcode","knowledge");
 assert.equal(result.scope,"all");
 assert.equal(result.targetAgent,"game");
 assert.equal(result.indexedBooks,165);
 assert.ok(result.sources.every(s=>s.bookId>=1&&s.bookId<=165));
});

test("specialist scope never cites an unrelated game book to image/design",()=>{
 const result=retrieval.retrieveForAgent("game server authoritative netcode snapshots","image");
 assert.equal(result.sources.some(s=>s.bookId>=179&&s.bookId<=190),false);
});

test("missing or irrelevant content returns no evidence and does not fabricate a source",()=>{
 const result=retrieval.retrieveForAgent("zzzxqv qqqnotaword blorf","program");
 assert.equal(result.status,"no_evidence");
 assert.deepEqual(result.sources,[]);
});

test("book numbers 166-173 are excluded even if a caller supplies fake catalog rows",()=>{
 const fake={id:166,title:"Fake book",path:"docs/books/fake.md",sections:[]};
 const local=retrieval.createRetriever({books:[fake],rootDir:root});
 assert.equal(local.books().length,0);
 assert.equal(retrieval.PRESENT(166),false);
 assert.equal(retrieval.PRESENT(173),false);
});

test("offline app retrieval excludes Book 176",()=>{
 const result=retrieval.retrieveForAgent("كتاب 176","program");
 assert.equal(result.status,"no_evidence");
 assert.deepEqual(result.sources,[]);
});
