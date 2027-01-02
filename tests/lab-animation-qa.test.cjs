"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {animator,qa}=require("../lib/joker-lab-animation-qa-runtime.js");
const {executeSpecialist}=require("../lib/joker-specialist-executors.js");
const rigInput={rig:{
 joints:[{id:"root",parent:null},{id:"arm",parent:"root"}],
 clips:[{name:"walk",durationMs:1000,frames:24}],
 jointLimits:[{joint:"arm",min:-90,max:90}],
 audioCues:[{asset:"step.wav",atMs:100}],interactionZones:[{width:40,height:60}],
 supportPolygon:[-1,1],centerOfMassX:0,
 physics:{mass:1,gravity:9.8,friction:0.5,collisions:[{a:"foot",b:"ground",result:true}]},
 motionMemoryId:"rig-v1",savedClips:["walk"],syncMarkers:[{atMs:100},{atMs:500}],
 targetFps:60,frameBudgetMs:16.6
}};
const qaInput={report:{
 defects:[{id:"D1",resolved:true}],errors:[{id:"E1",handled:true}],
 interactions:[{expected:"opened",actual:"opened"}],routes:[{expected:"/store",actual:"/store"}],
 movements:[{positions:[{x:0,y:0},{x:1,y:1}]}],
 physics:[{expected:9.8,actual:9.81,tolerance:0.02}],
 memorySnapshots:[{saved:"state-1",restored:"state-1"}],
 languageChecks:[{expected:"ابدأ",actual:"ابدأ"}],
 timings:[{actualMs:12,budgetMs:16.7}]
}};

test("animation engineer validates rig, clips, joint limits, interaction, physics, memory, sync and frame budget",()=>{
 const r=animator("animate",[],rigInput);
 assert.equal(r.agentId,"staff-8");assert.equal(r.senses.length,10);
 assert.ok(r.senses.every(s=>s.executed&&s.passed));assert.equal(r.evidence.passed,10);
});

test("QA reviewer checks ten evidence groups and issues a passing quality gate",()=>{
 const r=qa("review",[],qaInput);
 assert.equal(r.agentId,"staff-10");assert.equal(r.senses.length,10);
 assert.ok(r.senses.every(s=>s.executed&&s.passed));assert.equal(r.artifacts.approved,true);
});

test("specialist routing invokes animation and QA runtimes",()=>{
 assert.equal(executeSpecialist("staff-8","animate",rigInput).senses.length,10);
 assert.equal(executeSpecialist("staff-10","review",qaInput).senses.length,10);
});

test("failed physics, timing, and QA traces block release approval",()=>{
 const badRig=animator("bad",[],{rig:{...rigInput.rig,frameBudgetMs:30}});
 assert.equal(badRig.senses.find(s=>s.name==="فحص الأداء").passed,false);
 const badQa=qa("bad",[],{report:{...qaInput.report,timings:[{actualMs:40,budgetMs:16}],physics:[{expected:9.8,actual:20,tolerance:0.1}]}});
 assert.equal(badQa.artifacts.approved,false);
 assert.equal(badQa.senses.find(s=>s.name==="اعتماد الجودة").passed,false);
});
