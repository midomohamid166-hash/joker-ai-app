"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),runner=require("../../lib/joker-security-runner.js"),executors=require("../../lib/joker-specialist-executors.js");
test("security runner executes only the allowlisted real API security suite",()=>{
 const r=runner.runSuite("core",{timeoutMs:30000});assert.equal(r.executed,true);assert.equal(r.passed,true);assert.ok(r.tests>=3);assert.equal(r.failedTests,0);assert.ok(r.files.includes("server/tests/project-security-runtime.test.cjs"));
});
test("security runner rejects unknown suites",()=>assert.throws(()=>runner.runSuite("arbitrary"),/Unknown allowlisted/));

test("project-security specialist can execute the allowlisted runtime suite and reports real results",()=>{
 const result=executors.executeSpecialist("project-security","اختبر أمان API ومسارات الشبكة",{runSuite:true,timeoutMs:30000});
 const metric=result.senses.find(x=>x.name==="اختبار API حي");assert.ok(metric);assert.equal(metric.executed,true);assert.match(metric.actual,/tests:/);assert.equal(result.artifacts.run.passed,true);
});
