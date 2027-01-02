"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const Runtime=require("../joker-sensory-runtime.js");
const handlers=require("../joker-api-21-handlers.js").API_21_HANDLERS;
const memoryStore=new Map();
globalThis.localStorage={getItem:k=>memoryStore.get(k)||null,setItem:(k,v)=>memoryStore.set(k,String(v)),removeItem:k=>memoryStore.delete(k)};
const cases=[
["mimo:الذاكرة",{action:"add",text:"معلومة اختبار مستقلة"}],
["horus:النشر",{commitSha:"abcdef1234567890"}],
["backend-services:الشبكة",{url:"https://example.test/api",fetcher:()=>({status:200,ok:true})}],
["backend-services:الطلبات",{method:"POST",url:"https://example.test/api",headers:{"Content-Type":"application/json"},body:{x:1}}],
["backend-services:الاستجابات",{status:200,body:{ok:true}}],
["backend-services:المصادقة",{authorization:"Bearer abc.def_123"}],
["backend-services:الجلسات",{expiresAt:2000,now:1000,requireActive:true}],
["backend-services:قواعد الخدمات",{provider:"groq",endpoint:"https://api.groq.com/openai/v1"}],
["backend-services:الأخطاء",{status:429}],
["backend-services:الأداء",{operation:()=>42}],
["backend-services:سلامة البيانات",{value:{a:1}}],
["project-management:قراءة المهام",{task:"حلل مهام المشروع",operations:[{type:"add",value:{title:"مراجعة اختبارات API",priority:"high",estimateHours:2,owner:"QA"}}]}],
["library-knowledge:ربط المصادر",{task:"اربط مصادر المعرفة",files:{"guide.md":"المصدر https://example.test/docs"}}],
["quality-testing:اختبار المسارات",{suite:"core",timeoutMs:90000}],
["project-security:كشف التهديدات",{suite:"core",timeoutMs:90000}],
["project-security:تحليل الصلاحيات",{accessToken:"invalid.token.value"}],
["project-security:فحص المدخلات",{body:{message:"اختبار صالح"}}],
["project-security:حماية الأسرار",{}],
["project-security:مراقبة الشبكة",{body:{message:"فحص الشبكة"}}],
["project-security:الخصوصية",{}],
["project-security:التحقق الأمني",{suite:"core",timeoutMs:90000}]
];
const passed=new Set(),rejected=new Set();
const successDetails=new Map(),errorDetails=new Map();
function safeSnapshot(value){
 const seen=new WeakSet();
 return JSON.parse(JSON.stringify(value,(key,item)=>{
   if(key && /(authorization|token|secret|password|api.?key|credential)/i.test(key)) return "[REDACTED]";
   if(typeof item==="function") return "[Function]";
   if(item && typeof item==="object"){if(seen.has(item))return "[Circular]";seen.add(item);}
   return item;
 }) ?? "null");
}
test("API 21 inventory matches the audit",()=>{assert.equal(Object.keys(handlers).length,21);assert.deepEqual(Object.keys(handlers).sort(),cases.map(x=>x[0]).sort());});
for(const [senseId,input] of cases){
 test(senseId+" / success",async()=>{
   const started=process.hrtime.bigint();
   const value=await Runtime.executeSense(senseId,input);
   const elapsedNs=String(process.hrtime.bigint()-started);
   assert.equal(value.ok,true);assert.equal(value.senseId,senseId);
   if(senseId==="project-management:قراءة المهام"){assert.ok(value.taskCount>0);assert.ok(value.findings.length>0);}
   if(senseId==="library-knowledge:ربط المصادر")assert.ok(value.links.length>0);
   successDetails.set(senseId,{input:safeSnapshot(input),output:safeSnapshot(value),elapsedNs});
   passed.add(senseId);
 });
 test(senseId+" / error",async()=>{
   let caught=null;
   try{await Runtime.executeSense(senseId,null);}catch(error){caught=error;}
   assert.ok(caught instanceof Error,"expected the handler to reject a null input");
   errorDetails.set(senseId,{input:null,error:{name:caught.name,message:caught.message}});
   rejected.add(senseId);
 });
}
test("write detailed evidence only after all 21 success and 21 error cases pass",()=>{
 assert.equal(passed.size,21);assert.equal(rejected.size,21);
 const report={
   schemaVersion:2,
   commit:process.env.GITHUB_SHA||null,
   passed:passed.size,
   total:cases.length,
   negativeCases:rejected.size,
   results:cases.map(([senseId])=>({
     senseId,
     success:{passed:true,...successDetails.get(senseId)},
     errorTest:{passed:true,...errorDetails.get(senseId)}
   }))
 };
 const dir=path.join(__dirname,"..","evidence");
 fs.mkdirSync(dir,{recursive:true});
 fs.writeFileSync(path.join(dir,"api-21-runtime-evidence.json"),JSON.stringify(report,null,2)+"\n");
});

test("Runtime / document without createElement is safe in Node fixtures",()=>{
 const previous=globalThis.document;
 try{globalThis.document={head:{}};assert.doesNotThrow(()=>Runtime.install());}
 finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

test("project-management rejects semantically empty task extraction",()=>{
 assert.throws(()=>Runtime.executeSense("project-management:قراءة المهام",{task:"اقرأ مهام المشروع",operations:[],files:{}}),/no task records were extracted/);
});
test("library-knowledge rejects source files without links",()=>{
 assert.throws(()=>Runtime.executeSense("library-knowledge:ربط المصادر",{task:"اربط مصادر المعرفة",files:{"notes.md":"هذا نص بلا أي رابط أو مرجع خارجي."}}),/no valid source links extracted/);
});
