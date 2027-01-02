"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),runner=require("../../lib/joker-backend-runner.js"),executors=require("../../lib/joker-specialist-executors.js");
test("backend runner executes actual HTTP route, owner-session, health and security tests",()=>{
 const r=runner.runSuite("core",{timeoutMs:30000});assert.equal(r.executed,true);assert.equal(r.passed,true);assert.ok(r.tests>=7);assert.equal(r.failedTests,0);
});
test("backend specialist exposes only the senses actually covered by runtime tests",()=>{
 const r=executors.executeSpecialist("backend-services","اختبر API والصحة والمصادقة",{runSuite:true,timeoutMs:30000});
 const byName=new Map(r.senses.map(x=>[x.name,x]));for(const name of ["الشبكة","الطلبات","الاستجابات","المصادقة","الجلسات","قواعد الخدمات","الأخطاء","الأداء","سلامة البيانات"])assert.equal(byName.get(name).executed,true,name);
 assert.equal(byName.get("الذاكرة").executed,true);assert.equal(byName.get("الذاكرة").source,"runtime.backend.memory-cache");assert.equal(r.artifacts.executionMode,"runtime-tests-plus-static-inspection");assert.equal(r.artifacts.run.passed,true);
});
test("backend runner rejects unknown suites",()=>assert.throws(()=>runner.runSuite("arbitrary"),/Unknown allowlisted/));
