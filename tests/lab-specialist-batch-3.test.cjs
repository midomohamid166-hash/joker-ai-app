"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {runSpecialistBatch}=require("../lib/joker-agent-batch-runner.js");

test("runs character and building lab specialists concurrently in separate worker threads",async()=>{
 const character={character:{
  meshes:[{id:"body",vertices:1200}],palette:["#ffffff"],audioCues:[{id:"step",asset:"step.wav"}],
  touchZones:[{x:0,y:0,width:20,height:40}],joints:[{id:"root",parent:null}],
  poses:[{name:"idle",jointValues:[0]}],animations:[{name:"walk",durationMs:800,frameCount:20}],
  supportPolygon:[-1,1],centerOfMassX:0,designMemoryId:"character-v1",referenceVersions:["v1"],expressions:["idle"]
 }};
 const building={building:{
  facades:[{id:"front",area:30}],signs:[{text:"Joker",facadeId:"front"}],
  materials:[{name:"stone",texture:"stone.png"}],dimensions:{width:12,depth:9,height:14},
  location:{lon:31,lat:30},doors:[{id:"entry",openDegrees:90,durationMs:500}],
  lights:[{type:"area",intensity:500}],memoryId:"building-v1",memoryVersions:["v1"]
 },requirements:["stone","front"]};
 const result=await runSpecialistBatch([
  {id:"character-lab",agentId:"staff-1",task:"صمم الشخصية",input:character},
  {id:"building-lab",agentId:"staff-2",task:"صمم المبنى",input:building}
 ],{maxAgents:2});
 assert.equal(result.executed,true);
 assert.equal(result.parallel,true);
 assert.equal(result.fulfilled,2);
 const rows=result.results.map(x=>x.value);
 assert.deepEqual(rows.map(x=>x.agentId),["staff-1","staff-2"]);
 assert.ok(rows.every(x=>x.senses.length===10&&x.senses.every(s=>s.executed&&s.passed)));
 assert.equal(new Set(rows.map(x=>x.execution.threadId)).size,2);
});
