"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
require("../joker-sensory-registry.js");
const catalog=require("../lib/joker-sensory-catalog.js");
const data=globalThis.JokerSensoryRegistry.getData();
test("catalog defines every one of the 73 registered verified senses with distinct measurable contracts",()=>{
 const rows=catalog.build(data);
 assert.equal(rows.length,73);
 for(const row of rows){
  assert.ok(row.function&&row.function!=="غير محدد",row.agentId+"/"+row.sense+" function");\n  assert.ok(row.operationalState,row.agentId+"/"+row.sense+" operational state");\n  assert.ok(row.input&&row.input!=="غير محدد",row.agentId+"/"+row.sense+" input");
  assert.ok(row.output&&row.output!=="غير محدد",row.agentId+"/"+row.sense+" output");
  assert.ok(row.success&&row.success!=="غير محدد",row.agentId+"/"+row.sense+" success");
  assert.ok(row.evidence&&row.evidence.length>0,row.agentId+"/"+row.sense+" evidence");
  assert.notEqual(row.input,row.output);
  assert.ok(row.success.length>=25,row.agentId+"/"+row.sense+" measurable criterion");
 }
 const keys=new Set(rows.map(r=>r.agentId+"::"+r.sense));
 assert.equal(keys.size,73);
});
test("classification preserves official 73 count and distinguishes strong from limited evidence",()=>{
 const report=catalog.report(data);
 assert.equal(report.summary.officialVerifiedCount,73);
 assert.equal(report.summary.plannedCount,250);
 assert.equal(report.summary.classifiedCount,73);
 assert.deepEqual(report.summary.counts,{strong:10,limited:63,incomplete:0});
 assert.ok(report.senses.filter(r=>r.classification==="strong").every(r=>r.agentId==="databases"));
 assert.ok(report.senses.filter(r=>r.classification==="limited").every(r=>r.agentId!=="databases"));
});
test("Joker chat answer is registry-derived and does not claim all ten Joker senses are verified",()=>{
 const answer=catalog.answer(data);
 assert.match(answer,/73\/250/);
 assert.match(answer,/10 إثبات قوي، 63 إثبات محدود، 0 ناقصة/);
 assert.match(answer,/جوكر: 1 من 10 حواس ضمن العدد/);\n assert.match(answer,/الذاكرة — إثبات محدود/);
});
test("missing definition or missing evidence is classified incomplete and cannot inflate count",()=>{
 const clone=JSON.parse(JSON.stringify(data));
 const sense=clone.agents.find(a=>a.id==="joker").senses.find(s=>s.name==="الذاكرة");
 sense.evidence=null;
 const rows=catalog.build(clone);
 assert.equal(rows.find(r=>r.agentId==="joker"&&r.sense==="الذاكرة").classification,"incomplete");
 assert.equal(catalog.summary(clone).officialVerifiedCount,73);
});
test("chat prompt reads the catalog and no longer falls back to legacy lab sensory names",()=>{
 const fs=require("node:fs");
 const chat=fs.readFileSync(require("node:path").join(__dirname,"..","api","chat.js"),"utf8");
 assert.match(chat,/JokerSensoryCatalog\.report\(sensoryData\)/);\n assert.match(chat,/JokerSensoryCatalog\.answer\(sensoryData\)/);\n assert.match(chat,/Joker Sensory Registry/);
 assert.match(chat,/الحواس تُقرأ حصريًا من joker-sensory-registry\.js/);
 assert.doesNotMatch(chat,/تعريف الحواس غير مكتمل في السجل؛ لا تخترع أسماء أو عددًا/);
});
