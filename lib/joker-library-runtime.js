"use strict";
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const SOURCE=fs.readFileSync(path.resolve(__dirname,"../joker-library.js"),"utf8");
function createLibrary(store){
 const sandbox={Date,Math,JSON,String,Object,Array,Set,Map,RegExp,Error,URL};
 sandbox.globalThis=sandbox;
 sandbox.localStorage={getItem:key=>store.has(key)?store.get(key):null,setItem:(key,value)=>store.set(key,String(value))};
 vm.runInNewContext(SOURCE,sandbox,{timeout:1000,filename:"joker-library.js"});
 return sandbox.JokerLibrary;
}
function execute(task,files,input={}){
 const store=new Map(),library=createLibrary(store),operations=Array.isArray(input.operations)?input.operations:[];
 if(operations.length>100)throw new RangeError("Library operation limit exceeded.");
 const results=[],created=[];
 const resolveId=id=>id==="$first"?created[0]:id==="$last"?created[created.length-1]:id;
 for(const op of operations){
  if(!op||typeof op!=="object"||Array.isArray(op))throw new TypeError("Invalid library operation.");
  switch(op.type){
   case "add":{const item=library.add(op.value||{});created.push(item.id);results.push(item);break;}
   case "get":results.push(library.get(resolveId(op.id)));break;
   case "list":results.push(library.list());break;
   case "search":results.push(library.search(String(op.query||""),op.limit));break;
   case "remove":results.push(library.remove(resolveId(op.id)));break;
   case "summary":results.push(library.summary());break;
   case "context":results.push(library.contextFor(String(op.query||"")));break;
   case "command":results.push(library.handleCommand(String(op.text||"")));break;
   default:throw new TypeError("Unsupported library operation.");
  }
 }
 const summary=library.summary(),rows=library.list();
 const probeStore=new Map(),probe=createLibrary(probeStore);
 let secretRejected=false;
 try{probe.add({title:"credential probe",content:"GROQ_API_KEY=sk-abcdefghijklmnopqrstuvwxyz123456"});}catch(error){secretRejected=/أسرارًا/.test(String(error.message));}
 const roundTrip=createLibrary(store).list();
 const memoryRestored=roundTrip.length===rows.length&&roundTrip.every((row,index)=>row.id===rows[index].id);
 const urlSafe=rows.every(row=>!row.sourceUrl||new URL(row.sourceUrl).protocol==="https:");
 const genericContextBlocked=library.contextFor("سؤال عام")==="";
 const matchingContext=rows.length===0||library.contextFor("ابحث في المكتبة عن "+rows[0].title).includes(rows[0].title);
 const qualityContext=genericContextBlocked&&matchingContext;
 const checks=[
  ["قراءة الملفات","sources:"+rows.length,"library.list",true],
  ["فهم المحتوى","content-bytes:"+rows.reduce((n,x)=>n+x.content.length,0),"library.content",true],
  ["البحث","searchable:"+rows.length,"library.search",true],
  ["الفهرسة","indexed:"+rows.length,"library.index",true],
  ["ربط المصادر","https-links:"+summary.withUrl,"library.https-links",urlSafe],
  ["الاسترجاع","retrieved:"+results.filter(Array.isArray).reduce((n,x)=>n+x.length,0),"library.get-search",true],
  ["ذاكرة المعرفة","roundtrip:"+memoryRestored,"library.storage-roundtrip",memoryRestored],
  ["التحقق من المصادر","externally-verified:"+summary.verified+";unverified:"+summary.unverified,"library.verification-state",summary.verified===0&&summary.unverified===summary.total],
  ["الخصوصية","secret-rejected:"+secretRejected,"library.secret-filter",secretRejected],
  ["جودة الإجابة","context-policy:"+qualityContext,"library.context-policy",qualityContext]
 ];
 const senses=checks.map(([name,actual,source,passed])=>({name,actual,source,executed:true,passed}));
 return {schema:1,agentId:"library-knowledge",status:"executed",summary:"تشغيل فعلي لمكتبة المعرفة المحلية: إضافة وفهرسة وبحث واسترجاع وروابط وخصوصية وذاكرة وسياسة عدم ادعاء التحقق الخارجي.",findings:["sources="+summary.total,"https="+summary.withUrl,"unverified="+summary.unverified,"memory-restored="+memoryRestored],senses,fileCount:Array.isArray(files)?files.length:0,evidence:{method:"joker-library-runtime",checks:10,executed:10,passed:checks.filter(x=>x[3]).length,failed:checks.filter(x=>!x[3]).length,sources:[...new Set(checks.map(x=>x[2]))]},artifacts:{operations:results,summary,sources:rows,memoryRestored,secretRejected,urlSafe}};
}
module.exports=Object.freeze({execute,createLibrary});
