"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {executeSpecialist}=require("../lib/joker-specialist-executors.js");
const integrity=require("../lib/joker-project-integrity.js");

test("project management implements all ten registered senses with real task operations",()=>{
 const out=executeSpecialist("project-management","نفّذ إدارة مشروع واختبر المهام والأولويات والتقديرات والتقدم والتوزيع والمخاطر والاعتماديات والذاكرة والجودة",{
  operations:[
   {type:"add",value:{title:"API integration",priority:"low",owner:"Mimo",estimateHours:2}},
   {type:"add",value:{title:"Mobile UI",priority:"critical",owner:"Joker",estimateHours:3,dependencies:["$first"]}},
   {type:"list"},{type:"ready"},{type:"blocked"},{type:"cycles"},{type:"summary"},
   {type:"update",id:"$first",patch:{status:"done"}},
   {type:"ready"},{type:"context",query:"ملخص المشروع"}
  ]
 });
 assert.equal(out.agentId,"project-management");
 assert.equal(out.senses.length,10);
 for(const name of ["قراءة المهام","ترتيب الأولويات","تقدير الوقت","تتبع التقدم","توزيع العمل","كشف المخاطر","إدارة الاعتماديات","الذاكرة","التنسيق","قياس الجودة"]){
  const sense=out.senses.find(x=>x.name===name);assert.ok(sense,"missing "+name);assert.equal(sense.executed,true);assert.equal(sense.passed,true,name+" did not pass");
 }
 assert.equal(out.artifacts.summary.total,2);
 assert.equal(out.artifacts.memoryRestored,true);
});

test("library implements all ten registered knowledge senses with safe CRUD, search, source links and retrieval",()=>{
 const out=executeSpecialist("library-knowledge","اختبر قراءة المحتوى وفهمه والبحث والفهرسة وربط المصادر والاسترجاع والذاكرة والتحقق والخصوصية وجودة الإجابة",{
  operations:[
   {type:"add",value:{title:"Joker API guide",content:"Groq API request validation and response handling for mobile chat",sourceUrl:"https://example.test/joker-api"}},
   {type:"add",value:{title:"Project security",content:"Privacy and secret redaction for safe API requests"}},
   {type:"list"},{type:"search",query:"Groq API response"},{type:"get",id:"$first"},
   {type:"summary"},{type:"context",query:"ابحث في المكتبة عن Groq API"}
  ]
 });
 assert.equal(out.agentId,"library-knowledge");
 assert.equal(out.senses.length,10);
 for(const name of ["قراءة الملفات","فهم المحتوى","البحث","الفهرسة","ربط المصادر","الاسترجاع","ذاكرة المعرفة","التحقق من المصادر","الخصوصية","جودة الإجابة"]){
  const sense=out.senses.find(x=>x.name===name);assert.ok(sense,"missing "+name);assert.equal(sense.executed,true);assert.equal(sense.passed,true,name+" did not pass");
 }
 assert.equal(out.artifacts.summary.total,2);
 assert.equal(out.artifacts.memoryRestored,true);
 assert.equal(out.artifacts.urlSafe,true);
});

test("backend services executes the ten-sense HTTP and memory suite including the memory sense",()=>{
 const out=executeSpecialist("backend-services","شغّل اختبارات الخدمات الخلفية والذاكرة والطلبات والاستجابات والمصادقة والجلسات والأخطاء والأداء وسلامة البيانات",{
  runSuite:true,suite:"core",timeoutMs:90000
 });
 assert.equal(out.senses.length,10);
 assert.equal(out.artifacts.run.passed,true);
 assert.ok(out.senses.find(x=>x.name==="الذاكرة").passed);
 assert.equal(out.senses.every(x=>x.executed&&x.passed),true);
});

test("quality testing proves route and mobile compatibility gates without self-approving a release",()=>{
 const fixture=[
  'test("mobile touch interaction and responsive viewport @media breakpoint", () => {',
  '  const viewport = "mobile"; const responsive = "@media (max-width: 600px)";',
  '  assert.equal(viewport, "mobile"); assert.match(responsive, /@media/);',
  '});'
 ].join("\n");
 const out=executeSpecialist("quality-testing","شغّل اختبارات المسارات والتوافق والتفاعل وإعادة الاختبار واعتماد بوابة الجودة",{
  files:{"tests/mobile-touch-compatibility.test.cjs":fixture},runSuite:true,suite:"core",timeoutMs:90000
 });
 assert.equal(out.artifacts.run.passed,true);
 assert.equal(out.artifacts.qualityGate,true);
 assert.equal(out.senses.find(x=>x.name==="اختبار المسارات").passed,true);
 assert.equal(out.senses.find(x=>x.name==="اختبار التوافق").passed,true);
 const approval=out.senses.find(x=>x.name==="اعتماد الجودة");
 assert.equal(approval.executed,true);
 assert.equal(approval.passed,true);
 assert.equal(out.artifacts.acceptance,"human-review-required");
});

test("project integrity snapshots detect changed, missing and added files",()=>{
 const original=[{path:"api/chat.js",content:"return 'safe';"},{path:"lib/auth.js",content:"verify();"}];
 const snapshot=integrity.createSnapshot(original);
 assert.equal(integrity.verifySnapshot(original,snapshot).ok,true);
 const changed=integrity.verifySnapshot([{path:"api/chat.js",content:"return 'tampered';"},{path:"lib/auth.js",content:"verify();"}],snapshot);
 assert.equal(changed.ok,false);assert.deepEqual(changed.changed,["api/chat.js"]);
 const removed=integrity.verifySnapshot([original[0]],snapshot);
 assert.equal(removed.ok,false);assert.ok(removed.changed.includes("lib/auth.js"));
 const added=integrity.verifySnapshot([...original,{path:"new.js",content:"unexpected"}],snapshot);
 assert.equal(added.ok,false);assert.ok(added.changed.includes("new.js"));
 assert.equal(integrity.selfTest().passed,true);
});

test("project security specialist reports an executed cryptographic tamper-detection check",()=>{
 const fixture=[
  "const crypto = require('node:crypto');",
  "function verifyToken(token) { return Boolean(token); }",
  "const policy = 'ROW LEVEL SECURITY CREATE POLICY permission';",
  "function validate(input) { return input; }",
  "fetch('https://example.test/api');",
  "const checksum = 'sha256 integrity audit commit rollback revoke privacy redact';"
 ].join("\n");
 const out=executeSpecialist("project-security","افحص كشف التهديدات والصلاحيات والمدخلات والأسرار والشبكة والتلاعب والتغييرات والاستجابة والخصوصية",{
  files:{"src/security-review.js":fixture},runSuite:true,suite:"core",timeoutMs:90000
 });
 const tamper=out.senses.find(x=>x.name==="كشف التلاعب");
 assert.equal(tamper.executed,true);assert.equal(tamper.passed,true);
 assert.match(tamper.actual,/self-test:true/);
 assert.equal(out.artifacts.run.passed,true);
});
