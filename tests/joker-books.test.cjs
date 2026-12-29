const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,"..");
const learningSource=fs.readFileSync(path.join(root,"joker-learning.js"),"utf8"),catalogSource=fs.readFileSync(path.join(root,"knowledge/books/catalog.js"),"utf8"),knowledgeSource=fs.readFileSync(path.join(root,"joker-knowledge.js"),"utf8");
const sandbox=fs.readFileSync(path.join(root,"store-sandbox-payment.js"),"utf8"),storePage=fs.readFileSync(path.join(root,"store.html"),"utf8");
function loadLearning(){const context={};vm.runInNewContext(catalogSource,context);vm.runInNewContext(knowledgeSource,context);vm.runInNewContext(learningSource,context);return context.JokerLearning;}
test("JokerLearning defaults to approved books 1-165 and denies every book 174-210",()=>{
 const api=loadLearning();assert.equal(api.version,3);assert.equal(api.books().length,165);
 assert.ok(api.books().every(book=>book.approved===true&&book.id<=165));
 for(let id=174;id<=210;id++)assert.equal(api.bookFor("كتاب "+id),null);
 assert.equal(api.bookFor("Kotlin Programming Guide")?.id,1);
 assert.doesNotMatch(api.contextFor("كتاب 210"),/Production Observability|210-production-observability/);
 assert.ok(api.knowledgeIndex().filter(entry=>entry.id>=174).every(entry=>entry.title===null&&entry.path===null&&entry.summaryPath===null&&entry.status==="unapproved"));
});
test("catalog files explicitly approve only the first 165 books",()=>{
 const json=JSON.parse(fs.readFileSync(path.join(root,"knowledge/books/catalog.json"),"utf8"));assert.equal(json.length,165);
 assert.ok(json.every(book=>book.approved===true&&book.id<=165));
});
test("Sandbox helper remains local-only and has no real payment provider or card fields",()=>{
 assert.ok(storePage.includes("store-sandbox-payment.js"));assert.match(sandbox,/Sandbox/);
 assert.doesNotMatch(sandbox,/stripe|paypal|checkout\.com|cardNumber|cvv|secret_key/i);
 assert.match(sandbox,/declined/);assert.match(sandbox,/cancelled/);assert.match(sandbox,/approved/);
});
