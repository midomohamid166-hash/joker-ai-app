"use strict";
const test=require("node:test");const assert=require("node:assert/strict");const fs=require("node:fs");const path=require("node:path");
const Runtime=require("../joker-sensory-runtime.js");const handlers=require("../joker-api-21-handlers.js").API_21_HANDLERS;
const memoryStore=new Map();globalThis.localStorage={getItem:k=>memoryStore.get(k)||null,setItem:(k,v)=>memoryStore.set(k,String(v)),removeItem:k=>memoryStore.delete(k)};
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
["project-management:قراءة المهام",{task:"حلل مهام المشروع",files:{"tasks.md":"- [ ] مراجعة الاختبارات"}}],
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
test("API 21 inventory matches the audit",()=>{assert.equal(Object.keys(handlers).length,21);assert.deepEqual(Object.keys(handlers).sort(),cases.map(x=>x[0]).sort());});
for(const [senseId,input] of cases){
 test(senseId+" / success",async()=>{const value=await Runtime.executeSense(senseId,input);assert.equal(value.ok,true);assert.equal(value.senseId,senseId);passed.add(senseId);});
 test(senseId+" / error",async()=>{await assert.rejects(Promise.resolve().then(()=>Runtime.executeSense(senseId,null)),Error);rejected.add(senseId);});
}
test("write evidence only after all 21 success and 21 error cases pass",()=>{assert.equal(passed.size,21);assert.equal(rejected.size,21);const report={schemaVersion:1,commit:process.env.GITHUB_SHA||null,passed:21,total:21,negativeCases:21,results:cases.map(([senseId])=>({senseId,success:true,error:true}))};const dir=path.join(__dirname,"..","evidence");fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,"api-21-runtime-evidence.json"),JSON.stringify(report,null,2)+"\n");});

test("Runtime / document without createElement is safe in Node fixtures",()=>{const previous=globalThis.document;try{globalThis.document={head:{}};assert.doesNotThrow(()=>Runtime.install());}finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}});
