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

test("ordinary chat containing a book-topic fragment does not trigger the book gate",()=>{
 const query="اكتب جملة عربية قصيرة تشرح أهمية حماية البيانات الشخصية على الإنترنت.";
 const request=learning.bookRequest(query);
 assert.equal(request.explicit,false);
 assert.equal(request.book,null);
 assert.equal(learning.bookFor(query),null);
});
test("an action verb followed by an exact approved title still routes to that book",()=>{
 const book=learning.books()[0];
 const request=learning.bookRequest("لخص "+book.title);
 assert.equal(request.explicit,true);
 assert.equal(request.book.id,book.id);
});
