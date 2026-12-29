"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const retrieval=require("../lib/joker-book-retrieval.js"),root=path.resolve(__dirname,"..");

test("category labels do not grant book approval",()=>{
 assert.ok(retrieval.categories({id:300,title:"Multiplayer Game Server Architecture"}).includes("game"));
 assert.equal(retrieval.createRetriever({books:[{id:300,approved:true,title:"Multiplayer Game Server Architecture",path:"knowledge/books/031.md"}]}).books().length,0);
});
test("program requests retrieve approved Kotlin/ViewModel content from Book 1",()=>{
 const result=retrieval.retrieveForAgent("ViewModel شاشة أندرويد","program",{limit:8});
 assert.equal(result.status,"evidence_found");
 assert.ok(result.sources.some(s=>s.bookId===1&&s.section==="درس تطبيقي"));
 const source=result.sources.find(s=>s.bookId===1);
 assert.ok(fs.readFileSync(path.join(root,source.path),"utf8").includes(source.excerpt));
});
test("game requests retrieve approved Unity game-development content from Book 31",()=>{
 const result=retrieval.retrieveForAgent("Unity game Prefabs MonoBehaviour","game");
 assert.equal(result.status,"evidence_found");
 assert.ok(result.sources.some(s=>s.bookId===31));
 assert.ok(result.sources.every(s=>s.bookId<=165));
});
test("design requests retrieve approved UI design paragraphs from Book 19",()=>{
 const result=retrieval.retrieveForAgent("واجهة التطبيق التباين الألوان الوضع الداكن اللمس","image");
 assert.equal(result.status,"evidence_found");
 assert.ok(result.sources.some(s=>s.bookId===19));
 assert.ok(result.sources.every(s=>s.bookId<=165));
});
test("knowledge agent searches only approved books and identifies the game target",()=>{
 const result=retrieval.retrieveForAgent("Unity game Prefabs MonoBehaviour","knowledge");
 assert.equal(result.scope,"all");
 assert.equal(result.targetAgent,"game");
 assert.equal(result.indexedBooks,165);
 assert.ok(result.sources.some(s=>s.bookId===31));
 assert.ok(result.sources.every(s=>s.bookId>=1&&s.bookId<=165));
});
test("specialist scope never cites a game book to image/design",()=>{
 const result=retrieval.retrieveForAgent("Unity game Prefabs MonoBehaviour","image");
 assert.equal(result.sources.some(s=>s.bookId===31),false);
});
test("missing or irrelevant content returns no evidence and does not fabricate a source",()=>{
 const result=retrieval.retrieveForAgent("zzzxqv qqqnotaword blorf","program");
 assert.equal(result.status,"no_evidence");assert.deepEqual(result.sources,[]);
});
test("post-165 books and unapproved caller-supplied books are excluded",()=>{
 for(let id=166;id<=210;id++)assert.equal(retrieval.PRESENT(id),false);
 const fakeRows=[{id:166,approved:true,title:"Fake post-165",path:"docs/books/fake.md",sections:[]},{id:1,title:"Missing approval",path:"knowledge/books/001.md",sections:[]},{id:1,approved:false,title:"False approval",path:"knowledge/books/001.md",sections:[]}];
 const local=retrieval.createRetriever({books:fakeRows,rootDir:root});
 assert.equal(local.books().length,0);assert.equal(local.retrieveForAgent("ViewModel شاشة أندرويد","knowledge").indexedBooks,0);
});
test("empty book number 168 returns no evidence without a crash",()=>{
 const result=retrieval.retrieveForAgent("الكتاب 168","knowledge");
 assert.equal(result.status,"no_evidence");assert.deepEqual(result.sources,[]);
});
