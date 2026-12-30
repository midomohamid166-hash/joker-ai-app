const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");require("../knowledge/books/catalog.js");require("../joker-learning.js");const learning=globalThis.JokerLearning;

require("../knowledge/books/catalog.js");
require("../joker-learning.js");
test("Excluded books 174, 175, 176, 177, 178, 180 cannot be retrieved",()=>{
 const learning=globalThis.JokerLearning;
 for(const id of [174,175,176,177,178,180]){
  assert.equal(learning.books().some(b=>b.id===id),false);
  assert.equal(learning.bookFor("book "+id),null);
 }
});

test("Excluded book requests do not expose a source context",()=>{
 for(const id of [174,175,176,177,178,180]) assert.equal(learning.contextFor("book "+id).includes("docs/books/"+id+"-"),false);
});
test("Excluded book requests do not return retrieval evidence",()=>{
 for(const id of [174,175,176,177,178,180]) assert.equal(learning.retrieve("book "+id,""),null);
});
test("Approved catalog contains no excluded practical book IDs",()=>{
 const ids=new Set(learning.books().map(b=>b.id));
 for(const id of [174,175,176,177,178,180]) assert.equal(ids.has(id),false);
});
