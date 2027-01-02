"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {material,environment}=require("../lib/joker-lab-material-environment-runtime.js");
const {executeSpecialist}=require("../lib/joker-specialist-executors.js");
const materialInput={material:{
 maps:[{type:"albedo",asset:"albedo.png",width:1024,height:1024},{type:"normal",asset:"normal.png",width:1024,height:1024},{type:"roughness",asset:"rough.png",width:1024,height:1024}],
 palette:["#885522","#332211"],roughnessSamples:[0.2,0.4],reflectanceSamples:[0.3,0.5],
 lightingSamples:[{intensity:100,response:0.8}],surfaceType:"wood",uvScale:1,
 motion:[{durationMs:1000,offsetX:1,offsetY:0}],memoryId:"wood-v1",versions:["v1"]
},requirements:["wood"]};
const environmentInput={environment:{
 weather:{type:"clear",visibilityKm:20,temperatureC:25},lights:[{kind:"sun",intensity:500}],
 ambientSounds:[{kind:"wind",asset:"wind.wav"}],wind:{speedKph:10,directionDegrees:90},
 location:{lon:31,lat:30},season:{name:"summer",progress:0.4},precipitation:[],
 climateMemoryId:"climate-v1",effects:[{atMs:100,durationMs:200}]
}};

test("material artist runs ten measurable texture, color, roughness, reflectance, light and memory checks",()=>{
 const r=material("create wood material",[],materialInput);
 assert.equal(r.agentId,"staff-5");assert.equal(r.senses.length,10);
 assert.ok(r.senses.every(s=>s.executed&&s.passed),JSON.stringify(r.senses.filter(s=>!s.passed)));assert.equal(r.evidence.passed,10);
});

test("environment artist validates weather, light, ambient audio, wind, location, season and timed effects",()=>{
 const r=environment("create environment",[],environmentInput);
 assert.equal(r.agentId,"staff-6");assert.equal(r.senses.length,10);
 assert.ok(r.senses.every(s=>s.executed&&s.passed),JSON.stringify(r.senses.filter(s=>!s.passed)));assert.equal(r.evidence.passed,10);
});

test("specialist executor routes staff-5 and staff-6 to real domain runtimes",()=>{
 assert.equal(executeSpecialist("staff-5","material",materialInput).senses.length,10);
 assert.equal(executeSpecialist("staff-6","environment",environmentInput).senses.length,10);
});

test("rejects invalid texture maps, reflectance, weather and wind data",()=>{
 const badMaterial=material("bad",[],{material:{...materialInput.material,maps:[],reflectanceSamples:[1.4]}});
 assert.equal(badMaterial.senses.find(s=>s.name==="رؤية التفاصيل").passed,false);
 assert.equal(badMaterial.senses.find(s=>s.name==="قياس الانعكاس").passed,false);
 const badEnvironment=environment("bad",[],{environment:{...environmentInput.environment,wind:{speedKph:-1,directionDegrees:500},weather:{type:"x",visibilityKm:-1,temperatureC:0}}});
 assert.equal(badEnvironment.senses.find(s=>s.name==="قياس الرياح").passed,false);
 assert.equal(badEnvironment.senses.find(s=>s.name==="رؤية الطقس").passed,false);
});
