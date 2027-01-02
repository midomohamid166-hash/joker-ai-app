"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {execute}=require("../../lib/joker-project-management-runtime.js");
const {executeSpecialist}=require("../../lib/joker-specialist-executors.js");

test("executes all ten project management senses against persisted task operations",()=>{
 const result=execute("manage project tasks",[],{operations:[
  {type:"add",value:{title:"Build API",priority:"high",owner:"Alice",estimateHours:2}},
  {type:"add",value:{title:"Build UI",priority:"critical",owner:"Bob",estimateHours:1,dependencies:["$first"]}},
  {type:"update",id:"$first",patch:{status:"done"}},
  {type:"summary"}
 ]});
 assert.equal(result.agentId,"project-management");
 assert.equal(result.senses.length,10);
 assert.ok(result.senses.every(s=>s.executed));
 assert.equal(result.evidence.executed,10);
 assert.equal(result.evidence.failed,0);
 assert.equal(result.artifacts.summary.total,2);
 assert.equal(result.artifacts.summary.done,1);
 assert.equal(result.artifacts.summary.progress,50);
 assert.equal(result.artifacts.summary.estimatedHours,3);
 assert.equal(result.artifacts.summary.owners.length,2);
 assert.equal(result.artifacts.ready.length,1);
 assert.equal(result.artifacts.ready[0].title,"Build UI");
 assert.equal(result.artifacts.memoryRestored,true);
});

test("detects dependency cycles and blocks quality acceptance instead of hiding risk",()=>{
 const result=execute("dependency integrity",[],{operations:[
  {type:"add",value:{title:"Task A"}},
  {type:"add",value:{title:"Task B",dependencies:["$first"]}},
  {type:"update",id:"$first",patch:{dependencies:["$last"]}},
  {type:"cycles"}
 ]});
 assert.equal(result.artifacts.cycles.length,1);
 assert.equal(result.artifacts.summary.quality.valid,false);
 assert.ok(result.senses.find(s=>s.name==="قياس الجودة").actual.includes("valid:false"));
});

test("specialist executor routes to the real project manager runtime",()=>{
 const result=executeSpecialist("project-management","افحص المهام",{
  operations:[{type:"add",value:{title:"Regression test",priority:"critical"}}]
 });
 assert.equal(result.agentId,"project-management");
 assert.equal(result.senses.length,10);
 assert.equal(result.artifacts.summary.total,1);
});

test("rejects unsafe and excessive project operation batches",()=>{
 assert.throws(()=>execute("tasks",[],{operations:Array(101).fill({type:"list"})}),/limit/);
 assert.throws(()=>execute("tasks",[],{operations:[{type:"exec",code:"bad"}]}),/Unsupported/);
 assert.throws(()=>execute("tasks",[],{operations:[{type:"add",value:{title:"API_KEY=sk-abcdefghijklmnopqrstuvwxyz123456"}}]}),/سرية/);
});
