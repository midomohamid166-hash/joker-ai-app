"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const ledger=require("../docs/sensory-approval-ledger.json");
const registry=require("../joker-sensory-registry.js");
test("reconciled ledger maps exactly 73 approved senses to registry evidence without changing the official count",()=>{
 const data=globalThis.JokerSensoryRegistry.getData();
 assert.equal(ledger.official.verifiedSenses,73);
 assert.equal(ledger.approved.length,73);
 assert.equal(ledger.official.remainingUnverified,177);
 assert.equal(ledger.pending.length,10);
 assert.equal(ledger.after.strong,10);
 assert.equal(ledger.after.limited,63);
 assert.equal(ledger.after.officialVerifiedSenses,73);
 const keys=new Set();
 for(const row of ledger.approved){
  const key=row.agentId+"::"+row.sense;
  assert.ok(!keys.has(key),key);keys.add(key);
  assert.ok(row.evidence&&row.evidence.length>20,key+" evidence");
  const agent=data.agents.find(a=>a.id===row.agentId);
  assert.ok(agent,key+" agent");
  assert.ok(agent.senses.some(s=>s.name===row.sense),key+" canonical sense");
 }
 assert.equal(ledger.approved.filter(x=>x.classification==="strong").length,10);
 assert.ok(ledger.approved.filter(x=>x.classification==="strong").every(x=>x.agentId==="databases"));
 assert.ok(ledger.pending.every(x=>x.agentId==="backend-services"&&x.status==="pending_independent_approval"));
});
test("all 73 evidence references are nonempty and the 10 backend records remain pending",()=>{
 assert.equal(ledger.approved.filter(x=>x.status==="verified").length,73);
 assert.equal(ledger.pending.length,10);
 assert.equal(ledger.official.plannedSenses,250);
 assert.equal(ledger.official.verifiedSenses+ledger.official.remainingUnverified,250);
});
