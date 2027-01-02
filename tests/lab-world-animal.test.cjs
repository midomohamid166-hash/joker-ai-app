"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {world,animal}=require("../lib/joker-lab-world-animal-runtime.js");
const {executeSpecialist}=require("../lib/joker-specialist-executors.js");
const worldInput={world:{
 layers:["terrain","buildings"],terrainGrid:[[1,2],[3,4]],
 locations:[{id:"A",lon:31,lat:30},{id:"B",lon:31.1,lat:30}],
 paths:[{nodes:["A","B"]}],weather:{type:"rain",temperatureC:15,windKph:10,precipitationMm:2},
 worldId:"city-alpha",version:"v1",events:[{at:10},{at:20}]
}};
const animalInput={animal:{
 skeleton:[{id:"root",parent:null},{id:"leg",parent:"root"}],
 furColors:["#aa8844","#332211"],sounds:[{asset:"growl.wav",kind:"growl"}],
 poses:[{name:"stand",joints:["root","leg"]}],location:{lon:31,lat:30},
 gaits:[{name:"walk",durationMs:1000,frames:24}],supportPolygon:[-1,1],centerOfMassX:0,
 speciesId:"lion",referenceId:"lion-v1",expressions:["neutral","alert"]
}};

test("world builder validates ten scene, terrain, location, route, weather, memory and event senses",()=>{
 const result=world("build world",[],worldInput);
 assert.equal(result.agentId,"staff-3");
 assert.equal(result.senses.length,10);
 assert.ok(result.senses.every(s=>s.executed&&s.passed),JSON.stringify(result.senses.filter(s=>!s.passed)));
 assert.equal(result.artifacts.minHeight,1);
 assert.equal(result.artifacts.maxHeight,4);
 assert.equal(result.artifacts.distances.length,1);
});

test("animal artist validates anatomy, fur, audio, poses, movement, balance and species memory",()=>{
 const result=animal("design animal",[],animalInput);
 assert.equal(result.agentId,"staff-4");
 assert.equal(result.senses.length,10);
 assert.ok(result.senses.every(s=>s.executed&&s.passed),JSON.stringify(result.senses.filter(s=>!s.passed)));
 assert.equal(result.evidence.passed,10);
});

test("specialist routing executes world and animal runtime functions",()=>{
 assert.equal(executeSpecialist("staff-3","world",worldInput).senses.length,10);
 assert.equal(executeSpecialist("staff-4","animal",animalInput).senses.length,10);
});

test("invalid terrain, event ordering, animal hierarchy and coordinates fail their relevant checks",()=>{
 const badWorld=world("bad",[],{world:{...worldInput.world,terrainGrid:[[1,"x"]],events:[{at:2},{at:1}] }});
 assert.equal(badWorld.senses.find(s=>s.name==="قراءة التضاريس").passed,false);
 assert.equal(badWorld.senses.find(s=>s.name==="ترتيب الأحداث").passed,false);
 const badAnimal=animal("bad",[],{animal:{...animalInput.animal,location:{lon:400,lat:100},skeleton:[{id:"root",parent:"missing"}]}});
 assert.equal(badAnimal.senses.find(s=>s.name==="رؤية التشريح").passed,false);
 assert.equal(badAnimal.senses.find(s=>s.name==="تحديد الموقع").passed,false);
});
