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

test("program requests retrieve verified backend/API paragraphs from Book 195",()=>{
 const result=retrieval.retrieveForAgent("REST GraphQL API contracts backend architecture database transactions idempotency","program",{limit:8});
 assert.equal(result.status,"evidence_found");
 assert.ok(result.sources.some(s=>s.bookId===195&&s.section==="7. Database Transactions"));
 const source=result.sources.find(s=>s.bookId===195);
 assert.ok(fs.readFileSync(path.join(root,source.path),"utf8").includes(source.excerpt));
});

test("game requests retrieve authoritative netcode paragraphs from game books",()=>{
 const result=retrieval.retrieveForAgent("multiplayer game server authoritative netcode snapshots interpolation","game");
 assert.equal(result.status,"evidence_found");
 assert.ok(result.sources.some(s=>[179,180].includes(s.bookId)));
 assert.ok(result.sources.every(s=>retrieval.categories({id:s.bookId,title:s.title,topic:""}).includes("game")));
});

test("design requests retrieve real UI design paragraphs from Book 19",()=>{
 const result=retrieval.retrieveForAgent("واجهة التطبيق التباين الألوان الوضع الداكن اللمس","image");
 assert.equal(result.status,"evidence_found");
 assert.ok(result.sources.some(s=>s.bookId===19));
 assert.ok(result.sources.some(s=>/التباين|الألوان|اللمس/.test(s.excerpt)));
});

test("knowledge agent searches the full available corpus then identifies the game target",()=>{
 const result=retrieval.retrieveForAgent("وكيل المعرفة ابحث في الكتب عن لعبة جماعية server authoritative netcode","knowledge");
 assert.equal(result.scope,"all");
 assert.equal(result.targetAgent,"game");
 assert.ok(result.indexedBooks>=200);
 assert.ok(result.indexedBooks>0);
 assert.ok(result.sources.some(s=>s.bookId===179||s.bookId===180));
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

test("offline app example returns actual fragments from Book 176",()=>{
 const result=retrieval.retrieveForAgent("offline first local save cloud sync mutation ID retry conflict","program");
 assert.ok(result.sources.some(s=>s.bookId===176));
 const source=result.sources.find(s=>s.bookId===176);
 assert.ok(fs.readFileSync(path.join(root,source.path),"utf8").includes(source.excerpt));
});
