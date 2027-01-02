"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {runSpecialistBatch}=require("../lib/joker-agent-batch-runner.js");
test("runs world and animal lab specialists concurrently in isolated workers",async()=>{
 const result=await runSpecialistBatch([
  {id:"world",agentId:"staff-3",task:"build world",input:{world:{layers:["terrain"],terrainGrid:[[0,1],[2,3]],locations:[{id:"A",lon:31,lat:30},{id:"B",lon:31.1,lat:30}],paths:[{nodes:["A","B"]}],weather:{type:"clear",temperatureC:20,windKph:4,precipitationMm:0},worldId:"w1",version:"v1",events:[{at:1}]}}},
  {id:"animal",agentId:"staff-4",task:"design animal",input:{animal:{skeleton:[{id:"root",parent:null}],furColors:["#aabbcc"],sounds:[{asset:"sound.wav",kind:"call"}],poses:[{name:"idle",joints:["root"]}],location:{lon:31,lat:30},gaits:[{name:"walk",durationMs:800,frames:20}],supportPolygon:[-1,1],centerOfMassX:0,speciesId:"fox",referenceId:"fox-v1",expressions:["neutral"]}}}
 ],{maxAgents:2});
 assert.equal(result.fulfilled,2);
 assert.equal(result.parallel,true);
 const rows=result.results.map(x=>x.value);
 assert.deepEqual(rows.map(x=>x.agentId),["staff-3","staff-4"]);
 assert.ok(rows.every(x=>x.senses.length===10&&x.senses.every(s=>s.executed&&s.passed)));
 assert.equal(new Set(rows.map(x=>x.execution.threadId)).size,2);
});
