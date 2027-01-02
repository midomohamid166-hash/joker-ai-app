"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const source=fs.readFileSync(require("node:path").join(__dirname,"../../joker-library.js"),"utf8");
function create(store){const c={Date,Math,JSON,String,Object,Array,Set,Map,RegExp,Error,URL};c.localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,String(v))};vm.runInNewContext(source,c);return c.JokerLibrary;}
test("library sources persist and can be retrieved after a fresh page context",()=>{
 const store=new Map(),a=create(store),item=a.add({title:"Groq setup",content:"The project uses Groq as its primary inference provider.",sourceUrl:"https://example.test/docs"});
 const b=create(store);assert.equal(b.get(item.id).title,"Groq setup");assert.equal(b.search("Groq provider")[0].id,item.id);
});
test("library search ranks matching content and returns exact source references",()=>{
 const m=create(new Map());m.add({title:"Mobile UI",content:"Responsive mobile layout and touch interaction"});const a=m.add({title:"API security",content:"Bearer authentication, API privacy and request validation",sourceUrl:"https://example.test/security"});
 const found=m.search("API authentication privacy");assert.equal(found[0].id,a.id);assert.equal(found[0].verification,"unverified");assert.equal(found[0].sourceUrl,"https://example.test/security");
});
test("library rejects secrets and non-HTTPS source links",()=>{
 const m=create(new Map());assert.throws(()=>m.add({title:"keys",content:"GROQ_API_KEY=sk-abcdefghijklmnopqrstuvwxyz123456"}),/أسرارًا/);
 assert.throws(()=>m.add({title:"bad link",content:"safe",sourceUrl:"http://example.test"}),/HTTPS/);
});
test("library commands add, search, list, summarize, and delete sources",()=>{
 const m=create(new Map());assert.match(m.handleCommand("أضف إلى المكتبة: دليل الخصوصية | افحص عدم تسرب الأسرار").reply,/أضفت المصدر/);
 assert.match(m.handleCommand("ابحث في المكتبة: الخصوصية").reply,/دليل الخصوصية/);
 const id=m.list()[0].id;assert.match(m.handleCommand("اعرض المكتبة").reply,/دليل الخصوصية/);
 assert.match(m.handleCommand("ملخص المكتبة").reply,/غير متحقق: 1/);
 assert.match(m.handleCommand("احذف من المكتبة: "+id).reply,/حذفت/);assert.equal(m.list().length,0);
});
test("library prompt context includes only explicit matching local sources and disclaims verification",()=>{
 const m=create(new Map());m.add({title:"ملاحظات الأمان",content:"التحقق من الجلسة وحماية الخصوصية"});assert.equal(m.contextFor("سؤال عام"),"");
 const context=m.contextFor("ابحث في المكتبة عن حماية الخصوصية");assert.match(context,/غير متحققة خارجيًا/);assert.match(context,/ملاحظات الأمان/);
});
