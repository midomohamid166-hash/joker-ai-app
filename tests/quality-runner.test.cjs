"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {runSuite,listSuites}=require("../lib/joker-quality-runner.js");
const {executeSpecialist}=require("../lib/joker-specialist-executors.js");
test("quality runner executes only the fixed core test allowlist",()=>{
 assert.deepEqual(listSuites(),["core"]);const result=runSuite("core",{timeoutMs:90000});
 assert.equal(result.executed,true);assert.equal(result.passed,true);assert.ok(result.tests>=15);assert.equal(result.failedTests,0);
 assert.ok(result.files.every(p=>p.startsWith("server/tests/")));
});
test("quality runner refuses arbitrary commands and unknown suite names",()=>{
 assert.throws(()=>runSuite("../../etc/passwd"),/allowlisted/);
 assert.throws(()=>runSuite("shell"),/allowlisted/);
});
test("quality specialist reports real test execution rather than inventory-only mode",()=>{
 const out=executeSpecialist("quality-testing","Run the core regression tests",{runSuite:true,suite:"core"});
 assert.equal(out.artifacts.execution,"executed");
 assert.equal(out.artifacts.run.passed,true);
 assert.ok(out.senses.find(x=>x.name==="إعادة الاختبار").executed);
 assert.ok(out.senses.find(x=>x.name==="رؤية العيوب").executed);
 assert.equal(out.senses.find(x=>x.name==="اعتماد الجودة").executed,false);
});
