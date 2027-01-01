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
