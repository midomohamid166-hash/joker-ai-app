"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {runSpecialistBatch}=require("../lib/joker-agent-batch-runner.js");

test("runs backend, quality, and defensive security specialists in parallel workers with real test suites",async()=>{
 const result=await runSpecialistBatch([
  {id:"backend-suite",agentId:"backend-services",task:"اختبر مسارات HTTP والذاكرة الخلفية",input:{runSuite:true,suite:"core",timeoutMs:90000}},
  {id:"quality-suite",agentId:"quality-testing",task:"شغّل مجموعة اختبارات الجودة الأساسية",input:{runSuite:true,suite:"core",timeoutMs:90000}},
  {id:"security-suite",agentId:"project-security",task:"شغّل فحوص أمن API المسموح بها",input:{runSuite:true,suite:"core",timeoutMs:90000}},
  {id:"map-engine",agentId:"staff-7",task:"احسب مسار الخريطة",input:{map:{nodes:[{id:"A",lon:31,lat:30},{id:"B",lon:31.1,lat:30},{id:"C",lon:31,lat:30.1}],edges:[{from:"A",to:"B",distanceKm:1},{from:"B",to:"C",distanceKm:1},{from:"A",to:"C",distanceKm:3}],start:"A",goal:"C"}}},
  {id:"audio-engine",agentId:"staff-9",task:"حلل مقطع WAV",input:{wavBase64:"UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YSADAAAAAK0VyygVN90+NT8UOFIqjxcCAjrsx9j3yYzBgsD7xjHUlub8+9oRnSXuNPw9tj/oOUAtPxsFBhbwCNw6zIzCIcBExVnR8+L79/UNSiKRMt089z+AOwEw1B4CCgP0bd+xzsrDAcDKw7HObd8D9AIK1B4BMIA79z/dPJEySiL1Dfv38+JZ0UTFIcCMwjrMCNwW8AUGPxtALeg5tj/8Pe40nSXaEfz7luYx1PvGgsCMwffJx9g67AICjxdSKhQ4NT/dPhU3yyitFQAAU+o11+vII8HLwOzHrtVx6P79xhM5Jwk2dD5+PwU5zytqGQQEJu5j2hLLBMJKwBjGwNLB5Pv56g/4I8YzdD3fP7w6py4NHQUIC/K23W/NI8MJwIDE/88s4f71/QuTIE8xNjz/PzY8TzGTIP0L/vUs4f/PgMQJwCPDb8223QvyBQgNHacuvDrfP3Q9xjP4I+oP+/nB5MDSGMZKwATCEstj2ibuBARqGc8rBTl+P3Q+CTY5J8YT/v1x6K7V7MfLwCPB68g111PqAACtFcsoFTfdPjU/FDhSKo8XAgI67MfY98mMwYLA+8Yx1Jbm/PvaEZ0l7jT8PbY/6DlALT8bBQYW8AjcOsyMwiHARMVZ0fPi+/f1DUoikTLdPPc/gDsBMNQeAgoD9G3fsc7KwwHAysOxzm3fA/QCCtQeATCAO/c/3TyRMkoi9Q379/PiWdFExSHAjMI6zAjcFvAFBj8bQC3oObY//D3uNJ0l2hH8+5bmMdT7xoLAjMH3ycfYOuwCAo8XUioUODU/3T4VN8sorRUAAFPqNdfryCPBy8Dsx67Vcej+/cYTOScJNnQ+fj8FOc8rahkEBCbuY9oSywTCSsAYxsDSweT7+eoP+CPGM3Q93z+8OqcuDR0FCAvytt1vzSPDCcCAxP/PLOH+9f0LkyBPMTY8/z82PE8xkyD9C/71LOH/z4DECcAjw2/Ntt0L8gUIDR2nLrw63z90PcYz+CPqD/v5weTA0hjGSsAEwhLLY9om7gQEahnPKwU5fj90Pgk2OSfGE/79ceiu1ezHy8AjwevINddT6g=="}}
 ],{maxAgents:5});
 assert.equal(result.executed,true);
 assert.equal(result.parallel,true);
 assert.equal(result.fulfilled,5);
 assert.equal(result.rejected,0);
 const rows=result.results.map(row=>row.value);
 assert.deepEqual(rows.map(row=>row.agentId),["backend-services","quality-testing","project-security","staff-7","staff-9"]);
 assert.ok(rows.every(row=>row.execution.mode==="worker-thread"));
 assert.equal(new Set(rows.map(row=>row.execution.threadId)).size,5);
 assert.deepEqual(rows[3].artifacts.route,["A","B","C"]);
 assert.ok(Math.abs(rows[4].artifacts.dominantFrequency-440)<30);
 for(const row of rows.slice(0,3)){
  assert.ok(row.artifacts.run&&row.artifacts.run.executed,row.agentId+" suite executed");
  assert.equal(row.artifacts.run.passed,true,row.agentId+" suite passed");
  assert.ok(row.artifacts.run.tests>0,row.agentId+" ran tests");
  assert.equal(row.artifacts.run.failedTests,0,row.agentId+" no failed tests");
 }
});
