"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {runSpecialistBatch}=require("../lib/joker-agent-batch-runner.js");

test("runs backend, quality, and defensive security specialists in parallel workers with real test suites",async()=>{
 const result=await runSpecialistBatch([
  {id:"backend-suite",agentId:"backend-services",task:"اختبر مسارات HTTP والذاكرة الخلفية",input:{runSuite:true,suite:"core",timeoutMs:90000}},
  {id:"quality-suite",agentId:"quality-testing",task:"شغّل مجموعة اختبارات الجودة الأساسية",input:{runSuite:true,suite:"core",timeoutMs:90000}},
  {id:"security-suite",agentId:"project-security",task:"شغّل فحوص أمن API المسموح بها",input:{runSuite:true,suite:"core",timeoutMs:90000}}
 ],{maxAgents:3});
 assert.equal(result.executed,true);
 assert.equal(result.parallel,true);
 assert.equal(result.fulfilled,3);
 assert.equal(result.rejected,0);
 const rows=result.results.map(row=>row.value);
 assert.deepEqual(rows.map(row=>row.agentId),["backend-services","quality-testing","project-security"]);
 assert.ok(rows.every(row=>row.execution.mode==="worker-thread"));
 assert.equal(new Set(rows.map(row=>row.execution.threadId)).size,3);
 for(const row of rows){
  assert.ok(row.artifacts.run&&row.artifacts.run.executed,row.agentId+" suite executed");
  assert.equal(row.artifacts.run.passed,true,row.agentId+" suite passed");
  assert.ok(row.artifacts.run.tests>0,row.agentId+" ran tests");
  assert.equal(row.artifacts.run.failedTests,0,row.agentId+" no failed tests");
 }
});
