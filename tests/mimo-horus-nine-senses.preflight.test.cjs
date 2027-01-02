"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");

const root=path.join(__dirname,"..");
const read=name=>fs.readFileSync(path.join(root,name),"utf8");
const registrySource=read("joker-sensory-registry.js");
const runtimeSource=read("joker-sensory-runtime.js");
const mimoPage=read("mimo-3d.html");
const mimoState=read("mimo-chat-state.js");
const mimoRig=read("mimo-rig.js");
const mimoVoice=read("mimo-voice.js");
const mimoMemory=read("mimo-memory.js");
const chatPage=read("chat.html");
const horusPage=read("horus-eye.html");
const horusEvidence=read("joker-horus-evidence.js");

function runtime(){
 const storage=new Map();
 const box={Date,Math,JSON,String,Object,Array,RegExp,Set,Map,Promise,Error,console};
 box.globalThis=box;
 box.localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)};
 vm.runInNewContext(registrySource,box,{filename:"joker-sensory-registry.js"});
 vm.runInNewContext(runtimeSource,box,{filename:"joker-sensory-runtime.js"});
 box.JokerSensoryRuntime.install();
 return box;
}
function senses(box,id){return box.JokerSensoryRegistry.getData().agents.find(a=>a.id===id).senses;}
function checkSources(agent, specs){
 for(const [name,files,markers] of specs){
  const sense=senses(runtime(),agent).find(x=>x.name===name);
  assert.ok(sense,"missing registry sense: "+agent+"/"+name);
  assert.ok(sense.what&&sense.source&&sense.action&&sense.proofTest,"incomplete definition: "+agent+"/"+name);
  assert.equal(sense.status,"planned_not_tested","preflight must not approve: "+agent+"/"+name);
  for(let i=0;i<files.length;i++)for(const marker of markers[i])
   assert.ok(read(files[i]).includes(marker),"missing real implementation marker for "+agent+"/"+name+": "+marker);
 }
}

const mimo=[
 ["التعبير",["mimo-chat-state.js","mimo-3d.html"],["LABELS = Object.freeze","<img src=\"./mimo-original-transparent.webp\""]],
 ["الصوت",["mimo-voice.js","chat.html"],["speech.speak(utterance)","JokerMimoVoice?.speak(last.content)"]],
 ["اللمس",["joker-horus-evidence.js"],["mimo.visibility.toggle","sense==='اللمس'"]],
 ["المشهد",["mimo-3d.html"],["radial-gradient","mimo-original-transparent.webp"]],
 ["المكان",["mimo-3d.html"],["width:min(100%,720px)","@media(max-width:480px)"]],
 ["الحالة",["mimo-chat-state.js","mimo-rig.js"],["function startRequest()","Object.hasOwn(labels,state)?state:\"idle\""]],
 ["الذاكرة",["mimo-memory.js","chat.html"],["localStorage?.getItem(KEY)","JokerMimoMemory?.contextFor(prompt)"]],
 ["التوقيت",["mimo-chat-state.js"],["performance?.now?.()","durationMs: elapsed"]],
 ["السلامة",["mimo-rig.js"],["current=Object.hasOwn(labels,state)?state:\"idle\""]]
];
const horus=[
 ["الأخطاء",["horus-eye.html","joker-horus-evidence.js"],["joker.horus.incidents.v1","HTTP ","health-error"]],
 ["الشبكة والمزود",["joker-horus-evidence.js","horus-eye.html"],["fetch('/api/health'","/api/health","keyCheck"]],
 ["الهوية",["horus-eye.html"],["هوية جوكر وميمو","data.commitSha"]],
 ["التوجيه",["joker-horus-evidence.js","horus-eye.html"],["chat.route","horus-nav"]],
 ["الخصوصية",["joker-horus-evidence.js","horus-eye.html"],["دون حفظ النص","حماية الخصوصية ومنع تسجيل المفاتيح أو نص المحادثة"]],
 ["المفاتيح",["horus-eye.html"],["حالة المفاتيح","فحص آمن لحالة المزودات"]],
 ["النشر",["joker-horus-evidence.js","horus-eye.html"],["/api/health","بصمة النشر الحالي"]],
 ["الحماية",["horus-eye.html"],["بوابة الموافقة","لا ينفذ هذا التقرير حذفًا أو تغيير مفاتيح أو نشرًا أو دمجًا"]],
 ["الموظفين",["joker-horus-evidence.js","horus-eye.html"],["ledger?.read()","taskLedgerList"]]
];

test("Mimo nine-sense definitions match the current static artwork and chat-state implementation",()=>{
 const box=runtime();checkSources("mimo",mimo);
 assert.equal(senses(box,"mimo").length,10);
 assert.equal(senses(box,"mimo").filter(x=>x.status==="planned_not_tested").length,9);
 assert.equal(senses(box,"mimo").find(x=>x.name==="الثبات").status,"verified");
});
test("Horus nine-sense definitions match current dashboard, health, incident and approval code",()=>{
 const box=runtime();checkSources("horus",horus);
 assert.equal(senses(box,"horus").length,10);
 assert.equal(senses(box,"horus").filter(x=>x.status==="planned_not_tested").length,9);
 assert.equal(senses(box,"horus").find(x=>x.name==="الواجهة").status,"verified");
});
test("registry definitions explicitly describe implemented behavior and unsupported capabilities",()=>{
 const box=runtime(),m=senses(box,"mimo"),h=senses(box,"horus");
 assert.match(m.find(x=>x.name==="التعبير").what,/لا تعبيرًا بصريًا مستقلًا/);
 assert.match(m.find(x=>x.name==="الصوت").action,/SpeechSynthesisUtterance/);
 assert.match(m.find(x=>x.name==="الذاكرة").what,/localStorage/);
 assert.match(h.find(x=>x.name==="الهوية").what,/تعريفات الوكلاء وأدوارهم/);
 assert.match(h.find(x=>x.name==="النشر").action,/commitSha/);
 assert.equal(m.find(x=>x.name==="الثبات").status,"verified");
 assert.equal(h.find(x=>x.name==="الواجهة").status,"verified");
});
test("Mimo audio and persistent local memory are implemented while genuine character rigging remains unavailable",()=>{
 assert.match(mimoVoice,/speech\.speak\(utterance\)/);
 assert.match(mimoMemory,/localStorage\?\.setItem/);
 assert.match(chatPage,/JokerMimoVoice\?\.speak\(last\.content\)/);
 assert.match(chatPage,/JokerMimoMemory\?\.contextFor\(prompt\)/);
 assert.match(mimoRig,/static-only/);
 assert.equal(fs.existsSync(path.join(root,"assets/mimo/mimo.glb")),false);
});
test("Horus live-health and deployment proof require the actual app endpoint and commit SHA",()=>{
 assert.match(horusEvidence,/fetch\('\/api\/health'/);
 assert.match(horusEvidence,/d\.commitSha/);
 assert.match(horusEvidence,/غير متحققة/);
});
test("preflight, telemetry, and synthetic candidates cannot increase the official 73 count",async()=>{
 const box=runtime(),before=box.JokerSensoryRuntime.snapshot().verifiedCount;
 assert.equal(before,73);
 const stop=box.JokerSensoryRuntime.registerCheck("mimo","الثبات",async()=>({passed:true,source:"synthetic.preflight",expected:"x",actual:"x"}));
 const result=await box.JokerSensoryRuntime.runCheck("mimo","الثبات");stop();
 assert.equal(result.passed,false);
 assert.equal(result.candidate,true);
 assert.equal(result.reason,"independent_evidence_review_required");
 box.JokerSensoryRuntime.observe("domain",{agentId:"horus",sense:"الواجهة",source:"synthetic.telemetry",expected:"x",actual:"x"});
 assert.equal(box.JokerSensoryRuntime.snapshot().verifiedCount,73);
 for(const [id,baseline] of [["mimo","الثبات"],["horus","الواجهة"]])for(const s of senses(box,id))assert.equal(s.status,s.name===baseline?"verified":"planned_not_tested");
});
