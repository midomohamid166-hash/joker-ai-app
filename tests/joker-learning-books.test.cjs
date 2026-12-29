const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..");
require("../knowledge/books/catalog.js");
require("../joker-knowledge.js");
const learning=require("../joker-learning.js");
const retrieval=require("../lib/joker-book-retrieval.js");
const catalog=JSON.parse(fs.readFileSync(path.join(root,"knowledge/books/catalog.json"),"utf8"));

test("only explicitly approved books 1-165 enter Joker's catalog",()=>{
  assert.equal(catalog.length,165);
  assert.ok(catalog.every(book=>book.approved===true&&book.id>=1&&book.id<=165));
  assert.ok(globalThis.JokerLegacyBookCatalog.every(book=>book.approved===true));
  assert.equal(learning.books().length,165);
  assert.ok(learning.books().every(book=>book.approved===true&&book.id<=165));
});

test("all books 1-165 have non-empty content, summary, and section headings",()=>{
  const missing=[];
  for(const book of catalog){
    const contentPath=path.join(root,book.path),summaryPath=path.join(root,book.summaryPath);
    let body="",summary="";
    try{body=fs.readFileSync(contentPath,"utf8");}catch(_){}
    try{summary=fs.readFileSync(summaryPath,"utf8");}catch(_){}
    const headings=body.match(/^#{1,6}\s+\S.+$/gm)||[];
    if(!body.trim()||!summary.trim()||!headings.length||!book.sections?.length)
      missing.push({id:book.id,content:!!body.trim(),summary:!!summary.trim(),headings:headings.length,catalogSections:book.sections?.length||0});
  }
  assert.deepEqual(missing,[]);
});

test("unapproved books 174-210 are denied by every learning and retrieval surface",()=>{
  for(let id=174;id<=210;id++){
    assert.equal(learning.bookFor("كتاب "+id),null,"book "+id+" must be denied");
    const blocked=retrieval.retrieveForAgent("الكتاب "+id,"knowledge");
    assert.equal(blocked.status,"no_evidence","retrieval must deny book "+id);
    assert.deepEqual(blocked.sources,[]);
  }
  assert.ok(learning.books().every(book=>book.id<=165));
  assert.equal(learning.contextFor("كتاب 174").includes("E-Commerce Store"),false);
  assert.equal(learning.retrieve("كتاب 174","محتوى تجريبي"),null);
  assert.ok(retrieval.books().every(book=>book.id<=165&&book.approved===true));
  assert.equal(retrieval.PRESENT(174),false);
  const index=learning.knowledgeIndex().filter(entry=>entry.id>=174&&entry.id<=210);
  assert.equal(index.length,37);
  assert.ok(index.every(entry=>entry.title===null&&entry.path===null&&entry.summaryPath===null&&entry.approval==="unapproved"));
});

test("retrieval for an approved book returns its actual matching section",()=>{
  const result=retrieval.retrieveForAgent("ViewModel شاشة أندرويد","knowledge",{limit:5});
  assert.equal(result.status,"evidence_found");
  assert.ok(result.sources.some(source=>source.bookId===1&&source.section==="درس تطبيقي"));
  assert.ok(result.sources.every(source=>source.bookId>=1&&source.bookId<=165));
});

test("an unapproved or missing approval field is denied by default",()=>{
  for(const fake of [
    {id:1,title:"Missing approval",topic:"ViewModel",path:"knowledge/books/001.md",sections:["درس تطبيقي"]},
    {id:1,approved:false,title:"Explicitly unapproved",topic:"ViewModel",path:"knowledge/books/001.md",sections:["درس تطبيقي"]},
    {id:168,approved:true,title:"Out of range",topic:"ViewModel",path:"knowledge/books/001.md",sections:["درس تطبيقي"]}
  ]){
    const isolated=retrieval.createRetriever({books:[fake]});
    assert.deepEqual(isolated.books(),[]);
    const result=isolated.retrieveForAgent("ViewModel شاشة أندرويد","knowledge");
    assert.equal(result.status,"no_evidence");
    assert.equal(result.indexedBooks,0);
  }
});

test("empty book number 168 returns a clean empty result without throwing",()=>{
  assert.equal(learning.bookFor("الكتاب 168"),null);
  assert.equal(learning.retrieve("الكتاب 168",""),null);
  const result=retrieval.retrieveForAgent("الكتاب 168","knowledge");
  assert.equal(result.status,"no_evidence");
  assert.equal(result.sources.length,0);
});

test("API and browser prompt builders use the filtered approval gates",()=>{
  const api=fs.readFileSync(path.join(root,"api/chat.js"),"utf8"),browser=fs.readFileSync(path.join(root,"chat.html"),"utf8");
  assert.match(api,/book\.approved !== true/);
  assert.match(browser,/book\.approved === true/);
  assert.match(browser,/JokerLearning\?\.bookFor\(userText\)/);
  assert.match(fs.readFileSync(path.join(root,"joker-learning.js"),"utf8"),/filter\(isApprovedBook\)/);
  assert.match(fs.readFileSync(path.join(root,"lib/joker-book-retrieval.js"),"utf8"),/book\.approved === true/);
});

test("catalog.json and catalog.js are identical approval sources",()=>{
  const browserCatalog=globalThis.JokerLegacyBookCatalog;
  assert.deepEqual(browserCatalog,catalog);
  assert.equal(browserCatalog.length,165);
  assert.ok(browserCatalog.every(book=>book.approved===true));
});
test("a one-book approval mismatch between catalog files fails parity",()=>{
  const altered=JSON.parse(JSON.stringify(catalog));
  altered[0].approved=false;
  assert.throws(()=>assert.deepEqual(altered,globalThis.JokerLegacyBookCatalog));
});
