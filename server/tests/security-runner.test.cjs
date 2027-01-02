"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),runner=require("../../lib/joker-security-runner.js");
test("security runner executes only the allowlisted real API security suite",()=>{
 const r=runner.runSuite("core",{timeoutMs:30000});assert.equal(r.executed,true);assert.equal(r.passed,true);assert.ok(r.tests>=3);assert.equal(r.failedTests,0);assert.ok(r.files.includes("server/tests/project-security-runtime.test.cjs"));
});
test("security runner rejects unknown suites",()=>assert.throws(()=>runner.runSuite("arbitrary"),/Unknown allowlisted/));
