"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {executeSpecialist}=require("../lib/joker-specialist-executors.js");
test("ready tasks ordered by priority with owner and estimate",()=>{
 const out=executeSpecialist("project-management","Plan work",{files:{"plan.md":"- [ ] [A] low priority: low owner: sam estimate: 2h\n- [ ] [B] urgent priority: high owner: lee estimate: 1.5h\n- [ ] [C] blocked dependsOn: [A] priority: critical"}});
 assert.deepEqual(out.artifacts.ready.map(x=>x.id),["B","A"]);
 assert.equal(out.artifacts.ready[0].owner,"lee");
 assert.equal(out.artifacts.ready[0].estimateHours,1.5);
 assert.deepEqual(out.artifacts.blocked.map(x=>x.id),["C"]);
});

test("project management exposes ten distinct static-analysis senses without claiming live execution",()=>{
 const out=executeSpecialist("project-management","Analyze tasks, priorities, estimates, owners, dependencies, memory and quality",{files:{
  "plan.md":"- [x] [A] completed priority: high owner: sam estimate: 2h\\n- [ ] [B] next dependsOn: [A] priority: urgent owner: lee estimate: 1.5h\\n- [ ] [C] blocked dependsOn: [Z] priority: critical"
 }});
 assert.equal(out.senses.length,10);
 assert.deepEqual(out.senses.map(s=>s.name),[
  "قراءة المهام","ترتيب الأولويات","تقدير الوقت","تتبع التقدم","توزيع العمل",
  "كشف المخاطر","إدارة الاعتماديات","الذاكرة","التنسيق","قياس الجودة"
 ]);
 assert.ok(out.senses.every(s=>s.executed===false&&s.source));
 assert.equal(out.artifacts.executionMode,"static-inspection-only");
 assert.equal(out.artifacts.estimated.length,2);
 assert.equal(out.artifacts.estimated.reduce((n,r)=>n+r.estimateHours,0),3.5);
 assert.equal(out.artifacts.owners.length,2);
 assert.equal(out.artifacts.done,1);
 assert.equal(out.artifacts.missing.length,1);
});
