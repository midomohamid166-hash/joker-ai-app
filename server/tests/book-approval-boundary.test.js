import test from "node:test";
import assert from "node:assert/strict";
import learning from "../../joker-learning.js";
import retrieval from "../../lib/joker-book-retrieval.js";
const arabic=value=>String(value).replace(/[0-9]/g,d=>"٠١٢٣٤٥٦٧٨٩"[Number(d)]);
for(let id=174;id<=210;id++){
 test("unapproved Book "+id+" stays isolated from selection and retrieval",()=>{
  assert.equal(learning.bookFor("كتاب "+id),null);
  assert.equal(learning.bookFor("الكتاب "+arabic(id)),null);
  assert.equal(learning.retrieve("كتاب "+id,"# 1. private test section\nprivate content"),null);
  assert.ok(!learning.books().some(book=>Number(book.id)===id));
  assert.ok(!retrieval.books().some(book=>Number(book.id)===id));
  const entry=learning.knowledgeIndex().find(item=>item.id===id);
  assert.ok(entry);
  assert.equal(entry.status,"unapproved");
  assert.equal(entry.title,null);
  assert.equal(entry.path,null);
  assert.equal(entry.summaryPath,null);
  const result=retrieval.retrieveForAgent("كتاب "+id,"all");
  assert.ok(!(result.sources||[]).some(source=>Number(source.bookId)===id));
 });
}
test("approved corpus contains exactly books 1-165",()=>{
 const books=learning.books();
 assert.equal(books.length,165);
 assert.ok(books.every(book=>book.approved===true&&Number(book.id)>=1&&Number(book.id)<=165));
 assert.equal(retrieval.books().length,165);
});
