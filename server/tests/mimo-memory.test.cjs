"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const source=fs.readFileSync(require("node:path").join(__dirname,"../../mimo-memory.js"),"utf8");
function create(store){const localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,v)};const c={localStorage,Date,Math};vm.runInNewContext(source,c);return c.JokerMimoMemory;}
test("Mimo memory saves, survives a fresh page context, and retrieves matching context",()=>{
 const store=new Map(),a=create(store);a.add("المشروع يستخدم Groq أولًا وبدون OpenAI مدفوع");
 const b=create(store);assert.equal(b.list().length,1);
 assert.match(b.contextFor("المشروع"),/Groq أولًا/);
});
test("Mimo memory commands save, list, and delete local notes",()=>{
 const m=create(new Map());assert.equal(m.handleCommand("احفظي في ذاكرة ميمو: أحب الردود المختصرة").handled,true);
 assert.match(m.handleCommand("اعرضي ذاكرة ميمو").reply,/الردود المختصرة/);
 assert.match(m.handleCommand("امسحي من ذاكرة ميمو: الردود المختصرة").reply,/حذفت/);
 assert.equal(m.list().length,0);
});
test("Mimo memory refuses credential-like secrets",()=>{
 const m=create(new Map());assert.throws(()=>m.add("API_KEY=sk-abcdefghijklmnopqrstuvwxyz123456"),/لن أحفظ/);
 assert.equal(m.list().length,0);
});
test("Mimo memory caps entries and ignores nonmatching queries",()=>{
 const m=create(new Map());for(let i=0;i<85;i++)m.add("معلومة عامة رقم "+i);
 assert.equal(m.list().length,80);assert.equal(m.contextFor("لا يوجد تطابق لهذا السؤال"),"");
});
