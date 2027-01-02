"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {runSpecialistBatch}=require("../lib/joker-agent-batch-runner.js");
test("runs animation and QA lab specialists concurrently with independent evidence",async()=>{
 const result=await runSpecialistBatch([
  {id:"animation",agentId:"staff-8",task:"animate rig",input:{rig:{joints:[{id:"root",parent:null}],clips:[{name:"idle",durationMs:500,frames:24}],jointLimits:[{joint:"root",min:-10,max:10}],audioCues:[{asset:"a.wav",atMs:10}],interactionZones:[{width:20,height:20}],supportPolygon:[-1,1],centerOfMassX:0,physics:{mass:1,gravity:9.8,friction:0.5,collisions:[]},motionMemoryId:"r1",savedClips:["idle"],syncMarkers:[{atMs:10}],targetFps:60,frameBudgetMs:16}}},
  {id:"qa",agentId:"staff-10",task:"run quality gate",input:{report:{defects:[],errors:[],interactions:[{expected:1,actual:1}],routes:[{expected:"/","actual":"/"}],movements:[{positions:[{x:0,y:0},{x:1,y:1}]}],physics:[{expected:1,actual:1,tolerance:0}],memorySnapshots:[{saved:"x",restored:"x"}],languageChecks:[{expected:"ok",actual:"ok"}],timings:[{actualMs:10,budgetMs:16}]}}}
 ],{maxAgents:2});
 assert.equal(result.fulfilled,2);assert.equal(result.parallel,true);
 const rows=result.results.map(x=>x.value);
 assert.deepEqual(rows.map(x=>x.agentId),["staff-8","staff-10"]);
 assert.ok(rows.every(x=>x.senses.length===10&&x.senses.every(s=>s.executed&&s.passed)));
 assert.equal(new Set(rows.map(x=>x.execution.threadId)).size,2);
});
