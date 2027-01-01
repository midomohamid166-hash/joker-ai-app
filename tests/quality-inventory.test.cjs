"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {executeSpecialist}=require("../lib/joker-specialist-executors.js");
test("inventory reports cases and assertions without claiming execution",()=>{
 const a=executeSpecialist("quality-testing","Check navigation behavior",{files:{"tests/nav.test.cjs":'test("navigation behavior",()=>{ assert.equal(1,1); });'}}).artifacts;
 assert.equal(a.tests.length,1);assert.equal(a.cases.length,1);assert.equal(a.assertions,1);assert.equal(a.execution,"not_run");
});
test("no test files means no fabricated evidence",()=>{
 const a=executeSpecialist("quality-testing","Check navigation behavior",{files:{"app.js":"const x=1;"}}).artifacts;
 assert.equal(a.tests.length,0);assert.equal(a.cases.length,0);assert.equal(a.execution,"not_run");
});
