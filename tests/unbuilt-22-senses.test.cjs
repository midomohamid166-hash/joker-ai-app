"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const runtime=require("../joker-sensory-runtime.js");
const {UNBUILT_22_SENSE_IDS}=require("../joker-unbuilt-22-handlers.js");
const cases=[{"input":{"action":"set","key":"x","value":1},"bad":{"action":"bad","key":"x"}},{"input":{"tasks":[{"title":"A","impact":3,"urgency":2,"effort":1}]},"bad":{"tasks":[{"title":"A","impact":0,"urgency":2,"effort":1}]}},{"input":{"items":[{"baseMinutes":10,"complexity":"high"}]},"bad":{"items":[{"baseMinutes":0}]}},{"input":{"total":10,"completed":4},"bad":{"total":0,"completed":0}},{"input":{"agents":[{"name":"A","capacity":1,"skills":["js"]}],"tasks":[{"title":"T","requiredSkill":"js"}]},"bad":{"agents":[],"tasks":[]}},{"input":{"signals":[{"metric":"latency","value":12,"threshold":10}]},"bad":{"signals":[{"metric":"latency","value":1,"threshold":0}]}},{"input":{"nodes":[{"id":"a","dependsOn":[]},{"id":"b","dependsOn":["a"]}]},"bad":{"nodes":[{"id":"a","dependsOn":["missing"]}]}},{"input":{"action":"record","projectId":"p","decision":"ship"},"bad":{"action":"record","projectId":"p"}},{"input":{"handoffs":[{"from":"a","to":"b","payload":{"task":1}}]},"bad":{"handoffs":[{"from":"a","to":"a","payload":{"x":1}}]}},{"input":{"passed":10,"failed":0,"skipped":2,"evidenceProvided":true,"reviewCompleted":true},"bad":{"passed":0,"failed":0}},{"input":{"fileName":"notes.md","rawContent":"one\ntwo"},"bad":{"fileName":"../secret.md","rawContent":"x"}},{"input":{"text":"هذه جملة مفيدة. وهذه ثانية."},"bad":{"text":"   "}},{"input":{"query":"hello","documents":[{"id":"d1","content":"Hello world"}]},"bad":{"query":"x","documents":[{"id":"d"}]}},{"input":{"docId":"d1","content":"alpha beta alpha"},"bad":{"docId":"d1","content":"!!!"}},{"input":{"docId":"d1"},"bad":{"docId":"missing"}},{"input":{"action":"add","topic":"t","fact":"fact"},"bad":{"action":"add","topic":"t"}},{"input":{"claim":"The service is available","sources":[{"supportsClaim":true,"evidenceExcerpt":"A verified status report","rationale":"Direct authoritative confirmation"}]},"bad":{"claim":"x","sources":[{"supportsClaim":true}]}},{"input":{"text":"token sk-12345678901234567890 and contact a@b.com"},"bad":{"text":4}},{"input":{"question":"How does the system work?","answer":"The system processes validated requests and returns structured results."},"bad":{"question":"Q","answer":"TODO"}},{"input":{"agentId":"agent","senseName":"الحاسة","output":{"ok":true,"senseId":"agent:الحاسة"}},"bad":{"agentId":"agent","senseName":"الحاسة","output":{"ok":false,"senseId":"wrong"}}},{"input":{"testsPassed":true,"securityPassed":true,"evidenceProvided":true,"reviewCompleted":true,"scopeCompliant":true},"bad":{"testsPassed":true}},{"input":{"payloadText":"ordinary safe user content"},"bad":{"payloadText":42}}];
const ids=["backend-services:الذاكرة","project-management:ترتيب الأولويات","project-management:تقدير الوقت","project-management:تتبع التقدم","project-management:توزيع العمل","project-management:كشف المخاطر","project-management:إدارة الاعتماديات","project-management:الذاكرة","project-management:التنسيق","project-management:قياس الجودة","library-knowledge:قراءة الملفات","library-knowledge:فهم المحتوى","library-knowledge:البحث","library-knowledge:الفهرسة","library-knowledge:الاسترجاع","library-knowledge:ذاكرة المعرفة","library-knowledge:التحقق من المصادر","library-knowledge:الخصوصية","library-knowledge:جودة الإجابة","quality-testing:اختبار التوافق","quality-testing:اعتماد الجودة","project-security:كشف التلاعب"];
assert.deepEqual(UNBUILT_22_SENSE_IDS,ids,"exact 22 sense IDs");
const evidence={test:"unbuilt-22-runtime",generatedAt:new Date().toISOString(),branch:"batch/joker-matrix-five-groups",total:ids.length,results:[]};
for(let n=0;n<ids.length;n++){
 const senseId=ids[n],c=cases[n];
 const ok=runtime.executeSense(senseId,c.input);
 assert.equal(ok.ok,true,senseId+" happy path ok");
 assert.equal(ok.senseId,senseId,senseId+" happy path senseId");
 assert.throws(()=>runtime.executeSense(senseId,c.bad),Error,senseId+" negative path");
 evidence.results.push({senseId,success:true,negativeTest:"throws Error"});
}
assert.equal(evidence.results.length,22);
const dir=path.join(__dirname,"..","evidence");
fs.mkdirSync(dir,{recursive:true});
const target=path.join(dir,"unbuilt-22-runtime-evidence.json");
fs.writeFileSync(target,JSON.stringify(evidence,null,2)+"\n","utf8");
process.stdout.write("PASS: 22/22 happy paths; 22/22 negative paths; evidence written to evidence/unbuilt-22-runtime-evidence.json\n");
