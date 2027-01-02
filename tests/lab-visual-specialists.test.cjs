"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {character,building}=require("../lib/joker-lab-visual-runtime.js");
const {executeSpecialist}=require("../lib/joker-specialist-executors.js");

const characterInput={character:{
 meshes:[{id:"body",vertices:1200}],palette:["#ffffff","#111111"],
 audioCues:[{id:"step",asset:"step.wav"}],touchZones:[{x:0,y:0,width:40,height:80}],
 joints:[{id:"root",parent:null},{id:"hand",parent:"root"}],
 poses:[{name:"idle",jointValues:[0,0]}],animations:[{name:"walk",durationMs:1000,frameCount:24}],
 supportPolygon:[-1,1],centerOfMassX:0,designMemoryId:"mimo-style",referenceVersions:["v1","v2"],
 expressions:["idle","happy","surprised"]
}};
const buildingInput={building:{
 facades:[{id:"front",area:20}],signs:[{text:"JOKER",facadeId:"front"}],
 materials:[{name:"brick",texture:"brick.png"}],dimensions:{width:10,depth:8,height:12},
 location:{lon:31,lat:30},doors:[{id:"main",openDegrees:90,durationMs:500}],
 lights:[{type:"point",intensity:120}],memoryId:"building-1",memoryVersions:["v1"]
},requirements:["brick","front"]};

test("character artist executes ten geometry, palette, interaction, pose, motion, balance, memory and expression checks",()=>{
 const result=character("design character",[],characterInput);
 assert.equal(result.agentId,"staff-1");
 assert.equal(result.senses.length,10);
 assert.ok(result.senses.every(s=>s.executed&&s.passed),JSON.stringify(result.senses.filter(s=>!s.passed)));
 assert.equal(result.evidence.passed,10);
 assert.equal(result.artifacts.joints,2);
});

test("building artist validates facades, signage, materials, dimensions, location, doors, lighting and memory",()=>{
 const result=building("design building",[],buildingInput);
 assert.equal(result.agentId,"staff-2");
 assert.equal(result.senses.length,10);
 assert.ok(result.senses.every(s=>s.executed&&s.passed),JSON.stringify(result.senses.filter(s=>!s.passed)));
 assert.equal(result.evidence.passed,10);
});

test("specialist router invokes the two real lab runtimes",()=>{
 const a=executeSpecialist("staff-1","character",characterInput);
 const b=executeSpecialist("staff-2","building",buildingInput);
 assert.equal(a.senses.length,10);assert.equal(b.senses.length,10);
 assert.equal(a.agentId,"staff-1");assert.equal(b.agentId,"staff-2");
});

test("rejects incomplete character/building specifications through measurable failed checks",()=>{
 const badCharacter=character("bad",[],{character:{meshes:[],palette:["red"],joints:[],poses:[],animations:[],centerOfMassX:100}});
 assert.equal(badCharacter.senses.find(s=>s.name==="رؤية التفاصيل").passed,false);
 assert.equal(badCharacter.senses.find(s=>s.name==="التوازن").passed,false);
 const badBuilding=building("bad",[],{building:{facades:[],materials:[],dimensions:{width:-1,depth:0,height:2},location:{lon:500,lat:100}}});
 assert.equal(badBuilding.senses.find(s=>s.name==="قياس الأبعاد").passed,false);
 assert.equal(badBuilding.senses.find(s=>s.name==="تحديد الموقع").passed,false);
});
