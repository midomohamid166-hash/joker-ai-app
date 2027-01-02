"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {runSpecialistBatch}=require("../lib/joker-agent-batch-runner.js");
test("runs material and environment artists concurrently in isolated worker threads",async()=>{
 const result=await runSpecialistBatch([
  {id:"material",agentId:"staff-5",task:"material analysis",input:{material:{maps:[{type:"albedo",asset:"a.png",width:512,height:512},{type:"normal",asset:"n.png",width:512,height:512},{type:"roughness",asset:"r.png",width:512,height:512}],palette:["#112233"],roughnessSamples:[0.2],reflectanceSamples:[0.4],lightingSamples:[{intensity:20,response:0.8}],surfaceType:"metal",uvScale:1,memoryId:"m1",versions:["v1"]}}},
  {id:"environment",agentId:"staff-6",task:"environment analysis",input:{environment:{weather:{type:"clear",visibilityKm:10,temperatureC:20},lights:[{kind:"sun",intensity:300}],ambientSounds:[{kind:"wind",asset:"wind.wav"}],wind:{speedKph:5,directionDegrees:45},location:{lon:31,lat:30},season:{name:"spring",progress:0.2},precipitation:[],climateMemoryId:"c1",effects:[{atMs:0,durationMs:100}]}}}
 ],{maxAgents:2});
 assert.equal(result.fulfilled,2);assert.equal(result.parallel,true);
 const rows=result.results.map(x=>x.value);
 assert.deepEqual(rows.map(x=>x.agentId),["staff-5","staff-6"]);
 assert.ok(rows.every(x=>x.senses.length===10&&x.senses.every(s=>s.executed&&s.passed)));
 assert.equal(new Set(rows.map(x=>x.execution.threadId)).size,2);
});
