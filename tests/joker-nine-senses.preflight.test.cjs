"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");

const root=path.join(__dirname,"..");
const chat=fs.readFileSync(path.join(root,"chat.html"),"utf8");
const runtimeSource=fs.readFileSync(path.join(root,"joker-sensory-runtime.js"),"utf8");
const registrySource=fs.readFileSync(path.join(root,"joker-sensory-registry.js"),"utf8");

function fixture(){
 const storage=new Map();
 const sandbox={Date,Math,JSON,String,Object,Array,RegExp,Set,Map,Promise,Error,console};
 sandbox.globalThis=sandbox;
 sandbox.localStorage={getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,String(value)),removeItem:key=>storage.delete(key)};
 vm.runInNewContext(registrySource,sandbox,{filename:"joker-sensory-registry.js"});
 vm.runInNewContext(runtimeSource,sandbox,{filename:"joker-sensory-runtime.js"});
 sandbox.JokerSensoryRuntime.install();
 return sandbox;
}
const specs=[
 ["العين",["imageInput","source.onload=","joker.image.prepared","joker.vision.cloud_reply"]],
 ["الودن",["navigator.mediaDevices?.getUserMedia","joker.microphone.capture.start","window.SpeechRecognition||window.webkitSpeechRecognition","joker.speech.recognition","joker.microphone.capture.stop"]],
 ["اللمس والتفاعل",['if(!e.isTrusted||state.busy)return;',"joker.chat.send.button","requestSubmit"]],
 ["المكان",["joker.layout.composer.position","getBoundingClientRect","requestAnimationFrame(observeJokerLayout)"]],
 ["الحركة",['addEventListener("pointerdown"',"joker.composer.pointer.travel","distance<8"]],
 ["التوازن والفيزياء",["joker.layout.horizontal.overflow","no horizontal overflow","runtime.observe(\"physics\""]],
 ["الكلام واللغة",["joker.reply.received",'typeof data?.reply==="string"',"nonempty reply"]],
 ["الوقت والإيقاع",["performance.now()","joker.reply.duration","durationMs:elapsed"]],
 ["الجودة",["joker.reply.validation","nonempty cloud text",'typeof reply!=="string"||!reply.trim()']]
];
function senseFor(sandbox,name){
 const data=sandbox.JokerSensoryRegistry.getData();
 return data.agents.find(agent=>agent.id==="joker").senses.find(sense=>sense.name===name);
}
test("all nine planned Joker senses have real chat.html instrumentation",()=>{
 const sandbox=fixture();
 for(const [name,markers] of specs){
  const sense=senseFor(sandbox,name);
  assert.ok(sense,"registry sense missing: "+name);
  assert.equal(sense.status,"planned_not_tested","preflight cannot approve "+name);
  assert.ok(sense.what&&sense.source&&sense.action&&sense.proofTest,"incomplete live-proof definition: "+name);
  for(const marker of markers)assert.ok(chat.includes(marker),"missing real app hook for "+name+": "+marker);
 }
});
test("official catalog remains 73 and exactly nine Joker senses remain unapproved",()=>{
 const sandbox=fixture();
 const joker=sandbox.JokerSensoryRuntime.forAgent("joker");
 assert.equal(joker.senses.length,10);
 assert.equal(joker.senses.filter(s=>s.status==="verified").length,1);
 assert.equal(joker.senses.find(s=>s.name==="الذاكرة").status,"verified");
 assert.equal(joker.senses.filter(s=>s.status==="planned_not_tested").length,9);
 assert.equal(sandbox.JokerSensoryRuntime.snapshot().verifiedCount,73);
});
test("telemetry and a passing browser candidate cannot approve a planned sense",async()=>{
 const sandbox=fixture();
 const before=sandbox.JokerSensoryRuntime.snapshot().verifiedCount;
 const stop=sandbox.JokerSensoryRuntime.registerCheck("joker","العين",async()=>({
  passed:true,source:"preflight.synthetic.candidate",expected:"same",actual:"same"
 }));
 const candidate=await sandbox.JokerSensoryRuntime.runCheck("joker","العين");
 stop();
 assert.equal(candidate.passed,false);
 assert.equal(candidate.candidate,true);
 assert.equal(candidate.reason,"independent_evidence_review_required");
 sandbox.JokerSensoryRuntime.observe("visual",{agentId:"joker",sense:"العين",source:"preflight.telemetry",expected:"same",actual:"same"});
 assert.equal(sandbox.JokerSensoryRuntime.snapshot().verifiedCount,before);
 assert.equal(senseFor(sandbox,"العين").status,"planned_not_tested");
 assert.equal(senseFor(sandbox,"الذاكرة").status,"verified");
});
test("the live-proof checklist covers all nine senses without changing official evidence",async()=>{
 const sandbox=fixture();
 assert.equal(specs.map(([name])=>name).join("|"),sandbox.JokerSensoryRuntime.forAgent("joker").senses.filter(s=>s.status==="planned_not_tested").map(s=>s.name).join("|"));
 for(const [name] of specs){
  const result=await sandbox.JokerSensoryRuntime.runCheck("joker",name);
  assert.equal(result.passed,false);
 }
 assert.equal(sandbox.JokerSensoryRuntime.snapshot().verifiedCount,73);
});
