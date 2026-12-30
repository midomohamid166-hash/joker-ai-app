const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../joker-notification-delivery.js"),"utf8");
function make(opts={}){const values=new Map();const storage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,String(v))};let time=100000,online=true,calls=0;const apiContext={crypto:{randomUUID:(()=>{let n=0;return()=> "00000000-0000-4000-8000-"+String(++n).padStart(12,"0")})()},URL,Date,Math,JSON,Promise,Set,Error};vm.runInNewContext(source,apiContext);const engine=apiContext.JokerNotificationDelivery.create({storage,now:()=>time,isOnline:()=>online,baseDelayMs:1000,maxDelayMs:4000,maxAttempts:opts.maxAttempts||3,random:()=>0.5,transport:async e=>{calls++;return opts.transport?opts.transport(e,calls):{ok:true}}});return{engine,storage,setTime:v=>time=v,setOnline:v=>online=v,get calls(){return calls}}}
test("same event key is idempotent and delivered only once",async()=>{const h=make();const x={eventKey:"order:123:shipped:v1",title:"تم الشحن",body:"طلبك في الطريق"};const a=await h.engine.enqueue(x),b=await h.engine.enqueue(x);assert.equal(a.duplicate,false);assert.equal(b.duplicate,true);assert.equal(h.engine.snapshot().items.length,1);await h.engine.flush();assert.equal(h.calls,1);assert.equal(h.engine.snapshot().delivered,1)});
test("transient provider failure retries with backoff then succeeds",async()=>{const h=make({transport:(e,n)=>n===1?{ok:false,error:"provider unavailable"}:{ok:true}});await h.engine.enqueue({eventKey:"order:retry:1",title:"تحديث",body:"رسالة"});await h.engine.flush();let item=h.engine.snapshot().items[0];assert.equal(item.status,"retry");assert.equal(item.attempts,1);assert.equal(item.nextAttemptAt,101000);h.setTime(101001);await h.engine.flush();item=h.engine.snapshot().items[0];assert.equal(item.status,"delivered");assert.equal(item.attempts,1);assert.equal(h.calls,2)});
test("permanent failures stop at the configured attempt limit",async()=>{const h=make({maxAttempts:2,transport:()=>({ok:false,error:"HTTP 503"})});await h.engine.enqueue({eventKey:"order:fail:2",title:"تحديث",body:"رسالة"});await h.engine.flush();h.setTime(101001);await h.engine.flush();const item=h.engine.snapshot().items[0];assert.equal(item.status,"failed");assert.equal(item.attempts,2);assert.equal(h.engine.snapshot().failed,1)});
test("offline queue persists before any provider call",async()=>{const h=make();h.setOnline(false);await h.engine.enqueue({eventKey:"offline:1",title:"محلي",body:"محفوظ"});assert.equal(h.calls,0);assert.ok(h.storage.getItem("joker.notification.outbox.v1"))});
test("unsafe notification URLs and malformed event keys are rejected",async()=>{const h=make();await assert.rejects(h.engine.enqueue({eventKey:"bad key",title:"x",body:"y"}));await assert.rejects(h.engine.enqueue({eventKey:"safe:1",title:"x",body:"y",url:"javascript:alert(1)"}))});

require("../knowledge/books/catalog.js");
require("../joker-learning.js");
test("Excluded books 177 cannot be retrieved",()=>{
 const learning=globalThis.JokerLearning;
 for(const id of [177]){
  assert.equal(learning.books().some(b=>b.id===id),false);
  assert.equal(learning.bookFor("book "+id),null);
 }
});
