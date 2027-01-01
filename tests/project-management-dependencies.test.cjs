"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {executeSpecialist}=require("../lib/joker-specialist-executors.js");
function plan(text){return executeSpecialist("project-management","Analyze project tasks",{files:{"plan.md":text}}).artifacts;}
test("completed dependencies unblock tasks, missing dependencies block them",()=>{
 const a=plan("- [x] [A] done\n- [ ] [B] next dependsOn: [A]\n- [ ] [C] later dependsOn: [B]\n- [ ] [D] missing dependsOn: [Z]");
 assert.deepEqual(a.ready.map(x=>x.id),["B"]);
 assert.deepEqual(a.blocked.map(x=>x.id),["C","D"]);
 assert.deepEqual(a.missing,[{task:"D",dependency:"Z"}]);
 assert.equal(a.done,1);
});
test("detect cycles and duplicate identifiers",()=>{
 const a=plan("- [ ] [A] first dependsOn: [B]\n- [ ] [B] second dependsOn: [A]\n- [ ] [A] duplicate");
 assert.ok(a.cycles.length>0);
 assert.deepEqual(a.duplicates,["A"]);
 assert.equal(a.ready.length,1);
});
test("empty plan is not fabricated",()=>{
 const a=plan("# Notes\nNo tasks");assert.equal(a.tasks.length,0);assert.equal(a.ready.length,0);
});
