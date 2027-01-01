"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {executeSpecialist}=require("../lib/joker-specialist-executors.js");
test("quality inventory matches whole Unicode tokens",()=>{
 const out=executeSpecialist("quality-testing","قراءة الملفات. cat orbit",{files:{"tests/sample.test.cjs":'test("قراءة الملفات", fn);\ntest("category orbit", fn);'}});
 assert.deepEqual(out.artifacts.unmatched,["cat orbit"]);
});
test("quality inventory does not claim runtime execution",()=>{
 const out=executeSpecialist("quality-testing","check behavior",{files:{}});
 assert.equal(out.artifacts.execution,"not_run");
 assert.equal(out.senses.find(s=>s.name==="اعتماد الجودة").executed,false);
});
