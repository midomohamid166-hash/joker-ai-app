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

function runtimeFixture(){
 const storage=new Map();
 const sandbox={Date,Math,JSON,String,Object,Array,RegExp,Set,Map,Promise,Error,console};
 sandbox.globalThis=sandbox;
 sandbox.localStorage={getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,String(value)),removeItem:key=>storage.delete(key)};
 vm.runInNewContext(registrySource,sandbox);
 vm.runInNewContext(runtimeSource,sandbox);
 sandbox.JokerSensoryRuntime.install();
 return sandbox;
}
function assertWired(sense,channel,sourceMarkers){
 const sandbox=runtimeFixture();
 const agent=sandbox.JokerSensoryRegistry.getData().agents.find(item=>item.id==="joker");
 const item=agent.senses.find(entry=>entry.name===sense);
 assert.ok(item,"missing Joker sense: "+sense);
 assert.equal(item.status,"planned_not_tested","preflight must not approve "+sense);
 for(const marker of sourceMarkers)assert.ok(chat.includes(marker),"missing live app instrumentation for "+sense+": "+marker);
 const before=sandbox.JokerSensoryRuntime.snapshot().verifiedCount;
 sandbox.JokerSensoryRuntime.observe(channel,{agentId:"joker",sense,source:"preflight.contract.only",expected:"contract event",actual:"contract event",status:"observed"});
 const after=sandbox.JokerSensoryRuntime.snapshot().verifiedCount;
 assert.equal(after,before,"telemetry must never approve "+sense);
 assert.equal(sandbox.JokerSensoryRuntime.forAgent("joker").senses.find(entry=>entry.name===sense).status,"planned_not_tested");
}

test("Joker visual sense is wired to image decoding and cloud vision response",()=>{
 assertWired("العين","visual",[
  'addEventListener("change"',
  "source.onload=",
  "joker.image.prepared",
  "joker.vision.cloud_reply"
 ]);
});
test("Joker audio sense is wired to user-approved microphone and Arabic speech recognition",()=>{
 assertWired("الودن","audio",[
  "navigator.mediaDevices.getUserMedia",
  "joker.microphone.capture.start",
  "window.SpeechRecognition||window.webkitSpeechRecognition",
  "joker.speech.recognition",
  "joker.microphone.capture.stop"
 ]);
});
test("Joker interaction sense requires trusted user input in the real composer",()=>{
 assertWired("اللمس والتفاعل","interaction",[
  'if(!e.isTrusted||state.busy)return;',
  "joker.chat.send.button",
  'const eligible=e.isTrusted&&!state.busy',
  "joker.chat.composer"
 ]);
});
test("Joker location sense observes the actual route and composer geometry",()=>{
 assertWired("المكان","spatial",[
  "joker.layout.composer.position",
  "joker.route.pathname",
  "chat.route"
 ]);
});
test("Joker motion sense measures trusted pointer displacement",()=>{
 assertWired("الحركة","motion",[
  'addEventListener("pointerdown"',
  'addEventListener("pointerup"',
  "joker.composer.pointer.travel",
  "distance<8"
 ]);
});
test("Joker balance and physics sense checks actual composer bounds and overflow",()=>{
 assertWired("التوازن والفيزياء","physics",[
  "joker.layout.horizontal.overflow",
  "no horizontal overflow",
  'runtime.observe("physics"'
 ]);
});
test("Joker memory sense is connected to real saved context and search operations",()=>{
 assertWired("الذاكرة","memory",[
  "joker.chat.memory.context",
  "joker.memory.search",
  "joker.memory."
 ]);
});
test("Joker language sense observes nonempty assistant responses",()=>{
 assertWired("الكلام واللغة","language",[
  "joker.reply.received",
  "joker.chat.reply.language",
  'typeof data?.reply==="string"'
 ]);
});
test("Joker timing sense measures actual reply latency",()=>{
 assertWired("الوقت والإيقاع","timing",[
  "const requestStartedAt=performance.now()",
  "joker.reply.duration",
  "durationMs:elapsed",
  "joker.chat.reply.duration"
 ]);
});
test("Joker quality sense validates a nonempty cloud reply without claiming broader quality",()=>{
 assertWired("الجودة","quality",[
  "joker.reply.validation",
  'routed.cloudError||data.provider==="Joker Local"',
  'typeof reply!=="string"||!reply.trim()'
 ]);
});
test("Joker preflight remains nine planned senses and preserves the official 73 count",()=>{
 const sandbox=runtimeFixture();
 const joker=sandbox.JokerSensoryRuntime.forAgent("joker");
 assert.equal(joker.senses.length,10);
 assert.equal(joker.senses.filter(item=>item.status==="verified").length,1);
 assert.equal(joker.senses.filter(item=>item.status==="planned_not_tested").length,9);
 assert.equal(sandbox.JokerSensoryRuntime.snapshot().verifiedCount,73);
});
