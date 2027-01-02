"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const source=fs.readFileSync(require("node:path").join(__dirname,"../../joker-project-manager.js"),"utf8");
function create(store){const c={Date,Math,JSON,String,Object,Array,Set,Map,RegExp,Error};c.localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,String(v))};vm.runInNewContext(source,c);return c.JokerProjectManager;}
test("project tasks persist across page contexts and expose real CRUD",()=>{
 const store=new Map(),a=create(store),t=a.add({title:"Build chat history",priority:"high",owner:"Mimo",estimateHours:3});
 const b=create(store);assert.equal(b.list().length,1);assert.equal(b.list()[0].id,t.id);
 assert.equal(b.update(t.id,{status:"in_progress"}).status,"in_progress");
 assert.equal(b.update(t.id,{status:"done"}).status,"done");assert.equal(b.summary().progress,100);
});
test("priority ordering and dependency blocking update when prerequisites complete",()=>{
 const m=create(new Map()),a=m.add({title:"API",priority:"low"}),b=m.add({title:"UI",priority:"critical",dependencies:[a.id]});
 assert.equal(m.ready().length,1);assert.equal(m.ready()[0].id,a.id);assert.equal(m.blocked()[0].id,b.id);
 m.update(a.id,{status:"done"});assert.equal(m.ready()[0].id,b.id);assert.equal(m.blocked().length,0);
});
test("project estimates, owners, and progress are calculated from stored tasks",()=>{
 const m=create(new Map());m.add({title:"One",owner:"Ali",estimateHours:2,status:"done"});m.add({title:"Two",owner:"Mona",estimateHours:1.5,status:"in_progress"});
 const x=m.summary();assert.equal(x.total,2);assert.equal(x.done,1);assert.equal(x.active,1);assert.equal(x.estimatedHours,3.5);assert.deepEqual(Array.from(x.owners).sort(),["Ali","Mona"]);
});
test("missing dependencies and dependency cycles are detected as integrity risks",()=>{
 const m=create(new Map()),a=m.add({title:"A"}),b=m.add({title:"B",dependencies:[a.id]});
 m.update(a.id,{dependencies:[b.id]});assert.equal(m.cycles().length,1);assert.equal(m.summary().quality.valid,false);
 const c=m.add({title:"C",dependencies:["P-MISSING"]});assert.ok(m.blocked().some(t=>t.id===c.id));
});
test("Arabic chat commands create, list, complete, reprioritize, and summarize tasks",()=>{
 const m=create(new Map()),added=m.handleCommand("أضف مهمة للمشروع: اختبار نسخة الهاتف");assert.equal(added.handled,true);
 const id=added.reply.match(/P-[A-Z0-9-]+/)[0];
 assert.match(m.handleCommand("اعرض مهام المشروع").reply,/اختبار نسخة الهاتف/);
 assert.match(m.handleCommand("أولوية المهمة "+id+": عالية").reply,/عالية|high/);
 assert.match(m.handleCommand("أكمل مهمة المشروع: "+id).reply,/مكتملة/);
 assert.match(m.handleCommand("ملخص المشروع").reply,/مكتملة: 1/);
});
test("project manager refuses empty titles, credential-like secrets, and invalid status",()=>{
 const m=create(new Map());assert.throws(()=>m.add({title:"  "}),/عنوان المهمة/);
 assert.throws(()=>m.add({title:"API_KEY=sk-abcdefghijklmnopqrstuvwxyz123456"}),/سرية/);
 const t=m.add({title:"safe"});assert.throws(()=>m.update(t.id,{status:"secret"}),/حالة المهمة/);
});
test("project manager limits storage and supplies context only for project questions",()=>{
 const m=create(new Map());for(let i=0;i<200;i++)m.add({title:"Task "+i});
 assert.throws(()=>m.add({title:"Overflow"}),/الحد الأقصى/);
 assert.match(m.contextFor("ملخص المشروع"),/المهام المحلية/);assert.equal(m.contextFor("سؤال عام"),"");
});
