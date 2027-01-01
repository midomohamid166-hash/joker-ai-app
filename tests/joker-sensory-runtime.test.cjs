"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
function fixture(){
 const store=new Map(),sandbox={Date,Math,JSON,String,Object,Array,RegExp,Set,Map,Promise,Error,console};
 sandbox.globalThis=sandbox;sandbox.localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,String(v))};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,"..","joker-sensory-registry.js"),"utf8"),sandbox);
 const data=sandbox.JokerSensoryRegistry.getData();
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,"..","joker-sensory-runtime.js"),"utf8"),sandbox);
 return {api:sandbox.JokerSensoryRuntime,data,store};
}
test("runtime indexes every specialist and all 250 tailored senses without falsely verifying them",()=>{
 const {api,data}=fixture();api.install();
 const s=api.snapshot();assert.equal(s.agentCount,25);assert.equal(s.senseCount,250);
 const senses=data.agents.flatMap(agent=>agent.senses.map(sense=>({agentId:agent.id,...sense})));
 assert.equal(senses.length,250);
 const verified=senses.filter(x=>x.status==="verified");
 assert.equal(verified.length,73);
 for(const [agentId,name] of [["joker","الذاكرة"],["horus","الواجهة"]]){
  const sense=verified.find(x=>x.agentId===agentId&&x.name===name);
  assert.ok(sense,agentId+" "+name);
  assert.ok(sense.evidence.includes("ab06b05cef79b9e164c8bea5d63a18a1d6afc16b"));
  assert.ok(sense.evidence.includes("https://github.com/midomohamid166-hash/joker-ai-app/actions/runs/53076327521/artifacts/18375962030"));
 }
 const mimo=verified.find(x=>x.agentId==="mimo"&&x.name==="الثبات");
 assert.ok(mimo);
 assert.ok(mimo.evidence.includes("53142311474"));
 assert.ok(mimo.evidence.includes("18402302615"));
 assert.equal(senses.filter(x=>x.status==="planned_not_tested").length,177);
 const softwareEngineering=senses.filter(x=>x.agentId==="software-engineering");
 assert.equal(softwareEngineering.length,10);
 assert.ok(softwareEngineering.every(x=>x.status==="verified"&&x.evidence.includes("53143106319")&&x.evidence.includes("اختبار متصفح فعلي داخل chat.html")));
 const android=senses.filter(x=>x.agentId==="android-apps");
 assert.equal(android.length,10);
 assert.ok(android.every(x=>x.status==="verified"&&x.evidence.includes("53143106319")&&x.evidence.includes("اختبار متصفح فعلي داخل chat.html")));
 const game=senses.filter(x=>x.agentId==="game-development");
 assert.equal(game.length,10);
 assert.ok(game.every(x=>x.status==="verified"&&x.evidence.includes("53144586309")&&x.evidence.includes("اختبار متصفح فعلي داخل chat.html")));
 const ui=senses.filter(x=>x.agentId==="ui-design");
 assert.equal(ui.length,10);
 assert.ok(ui.every(x=>x.status==="verified"&&x.evidence.includes("53145275394")&&x.evidence.includes("اختبار متصفح فعلي داخل chat.html")));
 const backend=senses.filter(x=>x.agentId==="backend-services");
 assert.equal(backend.length,10);
 assert.ok(backend.every(x=>x.status==="planned_not_tested"&&x.evidence===null));
 const database=senses.filter(x=>x.agentId==="databases");
 assert.equal(database.length,10);
 assert.ok(database.every(x=>x.status==="verified"&&x.evidence.includes("53153588719")&&x.evidence.includes("28ef6938a461ed18d3581bae7a23982ee20b419f")));
 const ai=senses.filter(x=>x.agentId==="artificial-intelligence");
 assert.equal(ai.length,10);
 assert.ok(ai.every(x=>x.status==="verified"&&x.evidence.includes("53153204160")&&x.evidence.includes("53153203911")));
 assert.equal(api.snapshot().verifiedCount,0);
 assert.equal(api.forAgent("software-engineering").senses.length,10);
 assert.equal(api.forAgent("project-security").senses.length,10);
 for(const agent of data.agents){const row=api.forAgent(agent.id);assert.equal(row.senses.length,10);}
});
test("real app observations update only matching agent sense channels and retain safe metadata",()=>{
 const {api}=fixture();api.install();
 api.observe("interaction",{agentId:"joker",sense:"اللمس والتفاعل",source:"chat.send",result:"button"});
 api.observe("network",{agentId:"horus",sense:"الشبكة والمزود",source:"fetch",route:"/api/chat",status:200,durationMs:42,authorization:"SECRET",body:"private message"});
 api.observe("memory",{agentId:"joker",sense:"الذاكرة",source:"storage",result:"conversation"});
 const joker=api.forAgent("joker"),horus=api.forAgent("horus");
 assert.ok(joker.senses.find(x=>x.name==="اللمس والتفاعل").count>0);
 assert.ok(joker.senses.find(x=>x.name==="الذاكرة").count>0);
 assert.ok(horus.senses.find(x=>x.name==="الشبكة والمزود").count>0);
 const events=api.snapshot().events;assert.equal(events,3);
 const raw=JSON.stringify(api.snapshot());assert.doesNotMatch(raw,/SECRET|private message|authorization/);
});
test("unsupported specialized channels remain visibly unobserved rather than being marked passed",()=>{
 const {api}=fixture();api.install();
 const before=api.forAgent("staff-8").senses.find(x=>x.name==="الفيزياء").count;
 api.observe("interaction",{source:"button"});
 const after=api.forAgent("staff-8").senses.find(x=>x.name==="الفيزياء").count;
 assert.equal(before,0);assert.equal(after,0);
 api.observe("physics",{agentId:"staff-8",sense:"الفيزياء",source:"game.physics.collision",result:"collision_checked"});
 assert.equal(api.forAgent("staff-8").senses.find(x=>x.name==="الفيزياء").count,1);
});
test("subscription and cleanup are deterministic",()=>{
 const {api}=fixture();api.install();let seen=0;const off=api.subscribe(()=>seen++);
 api.observe("timing",{source:"test"});off();api.observe("timing",{source:"test"});
 assert.equal(seen,1);
});

test("agent-scoped observations never leak across specialist identities",()=>{
 const {api}=fixture();api.install();
 api.observe("language",{agentId:"mimo",sense:"التعبير",source:"mimo.expression"});
 assert.ok(api.forAgent("mimo").senses.some(x=>x.count===1));
 assert.ok(api.forAgent("joker").senses.every(x=>x.count===0));
});

test("speech and rhythm are classified separately from audio and movement",()=>{
 const {api}=fixture();api.install();
 api.observe("language",{agentId:"joker",sense:"الكلام واللغة",source:"api.chat.intent"});
 api.observe("timing",{agentId:"mimo",sense:"التوقيت",source:"mimo.clock"});
 assert.ok(api.forAgent("joker").senses.find(x=>x.name==="الكلام واللغة").count===1);
 assert.ok(api.forAgent("joker").senses.find(x=>x.name==="الودن").count===0);
 assert.ok(api.forAgent("mimo").senses.find(x=>x.name==="التوقيت").count===1);
 assert.ok(api.forAgent("mimo").senses.find(x=>x.name==="الثبات").count===0);
});

test("all ten lab specialists emit scoped task, language, and output-validation observations",()=>{
 const bridge=fs.readFileSync(path.join(__dirname,"..","joker-game-art-bridge.js"),"utf8");
 for(const id of ["staff-1","staff-2","staff-3","staff-4","staff-5","staff-6","staff-7","staff-8","staff-9","staff-10"])assert.ok(bridge.includes(id),id);
 assert.match(bridge,/joker-game-lab\.task\.started/);
 assert.match(bridge,/joker-game-lab\.prompt/);
 assert.match(bridge,/joker-game-lab\.output\.validation/);
});

test("specialist sense names map to their actual disciplines rather than generic substring collisions",()=>{
 const {api}=fixture();api.install();
 const cases=[
  ["staff-3","إدراك العمق","spatial"],
  ["staff-5","إدراك الملمس","interaction"],
  ["staff-7","قراءة الخرائط","spatial"],
  ["staff-7","كشف العوائق","spatial"],
  ["staff-8","ذاكرة الحركات","memory"],
  ["staff-10","فحص الموقع","spatial"],
  ["staff-10","فحص اللغة","language"],
  ["staff-10","قياس التوقيت","timing"],
  ["mimo","السلامة","quality"],
  ["horus","النشر","deployment"]
 ];
 for(const [id,name,channel] of cases)assert.equal(api.forAgent(id).senses.find(x=>x.name===name).channel,channel,id+" "+name);
});

test("Mimo rendered state observation is scoped to its exact state sense",()=>{
 const {api}=fixture();api.install();
 api.observe("domain",{agentId:"mimo",sense:"الحالة",source:"mimo.chat.state.render",status:"observed"});
 const senses=api.forAgent("mimo").senses;
 assert.equal(senses.find(s=>s.name==="الحالة").count,1);
 assert.equal(senses.find(s=>s.name==="الحالة").status,"planned_not_tested");
 assert.ok(senses.filter(s=>s.name!=="الحالة").every(s=>s.count===0));
 assert.ok(api.forAgent("joker").senses.every(s=>s.count===0));
});

test("Mimo state hold reports elapsed time only after timer completes",()=>{
 const events=[],states=[];let callback,clock=0;
 const sandbox={globalThis:null,Date,Math,String,Object,performance:{now:()=>clock},JokerSensoryRuntime:{observe:(channel,meta)=>events.push({channel,meta})}};
 sandbox.globalThis=sandbox;
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,"..","mimo-chat-state.js"),"utf8"),sandbox);
 const mimo=sandbox.createMimoChatState({onState:(state,label)=>{states.push([state,label]);return true;},setTimer:fn=>{callback=fn;return 1;},clearTimer:()=>{callback=null;}});
 const request=mimo.startRequest();request.reply("مرحبا");
 assert.equal(mimo.state,"talk");assert.equal(events.filter(e=>e.meta.sense==="التوقيت").length,0);
 clock=1250;callback();assert.equal(mimo.state,"success");
 const timing=events.find(e=>e.meta.sense==="التوقيت");assert.equal(timing.meta.durationMs,1250);
 const successTimer=callback;clock=3050;successTimer();assert.equal(mimo.state,"idle");
 assert.ok(events.some(e=>e.meta.sense==="الحالة"));
 assert.ok(!events.some(e=>e.channel==="audio"));
 assert.equal(states.at(-1)[0],"idle");
});

test("retained observations restore only their own sense counts after reload",()=>{
 const {api,store}=fixture();api.install();
 api.observe("memory",{agentId:"joker",sense:"الذاكرة",source:"chat.history",status:"observed"});
 api.observe("interaction",{agentId:"joker",sense:"اللمس والتفاعل",source:"chat.send",status:"observed"});
 const sandbox={Date,Math,JSON,String,Object,Array,RegExp,Set,Map,Promise,Error,console};
 sandbox.globalThis=sandbox;sandbox.localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,String(v))};
 for(const file of ["joker-sensory-registry.js","joker-sensory-runtime.js"])vm.runInNewContext(fs.readFileSync(path.join(__dirname,"..",file),"utf8"),sandbox);
 sandbox.JokerSensoryRuntime.install();
 const senses=sandbox.JokerSensoryRuntime.forAgent("joker").senses;
 assert.equal(senses.find(s=>s.name==="الذاكرة").count,1);
 assert.equal(senses.find(s=>s.name==="اللمس والتفاعل").count,1);
 assert.equal(senses.find(s=>s.name==="الودن").count,0);
 assert.ok(sandbox.JokerSensoryRuntime.forAgent("mimo").senses.every(s=>s.count===0));
});

test("registered functional checks alone can create runtime verification evidence",async()=>{
 const {api}=fixture();api.install();
 const sense="الثبات";
 assert.equal((await api.runCheck("mimo",sense)).passed,false);
 const off=api.registerCheck("mimo",sense,()=>({passed:true,source:"mimo.rig.computed-style",expected:"animation:none;transform:none",actual:"animation:none;transform:none",details:"all joints inspected"}));
 const result=await api.runCheck("mimo",sense);
 assert.equal(result.passed,true);
 assert.equal(api.snapshot().verifiedCount,1);
 assert.equal(api.forAgent("mimo").senses.find(x=>x.name===sense).status,"verified");
 off();
});
test("functional proofs persist across a fresh runtime only when schema and live registry match",async()=>{
 const {api,store}=fixture();api.install();
 api.registerCheck("joker","الذاكرة",()=>({passed:true,source:"joker.memory.storage-round-trip",expected:"saved and restored",actual:"saved and restored"}));
 assert.equal((await api.runCheck("joker","الذاكرة")).passed,true);
 const sandbox={Date,Math,JSON,String,Object,Array,RegExp,Set,Map,Promise,Error,console};
 sandbox.globalThis=sandbox;sandbox.localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,String(v))};
 for(const file of ["joker-sensory-registry.js","joker-sensory-runtime.js"])vm.runInNewContext(fs.readFileSync(path.join(__dirname,"..",file),"utf8"),sandbox);
 sandbox.JokerSensoryRuntime.install();
 assert.equal(sandbox.JokerSensoryRuntime.snapshot().verifiedCount,1);
 assert.equal(sandbox.JokerSensoryRuntime.forAgent("joker").senses.find(x=>x.name==="الذاكرة").status,"verified");
 const persisted=JSON.parse(store.get("joker.sensory.proofs.v1"));
 persisted["joker::الودن"]={schema:0,agentId:"joker",sense:"الودن",source:"legacy",expected:"x",actual:"x"};
 store.set("joker.sensory.proofs.v1",JSON.stringify(persisted));
 const again={Date,Math,JSON,String,Object,Array,RegExp,Set,Map,Promise,Error,console};again.globalThis=again;
 again.localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,String(v))};
 for(const file of ["joker-sensory-registry.js","joker-sensory-runtime.js"])vm.runInNewContext(fs.readFileSync(path.join(__dirname,"..",file),"utf8"),again);
 again.JokerSensoryRuntime.install();
 assert.equal(again.JokerSensoryRuntime.snapshot().verifiedCount,1,"legacy or wrong-schema proofs are ignored");
});
test("Mimo registry has no movement sense and rig forcibly disables motion",()=>{
 const {data}=fixture();
 const mimo=data.agents.find(a=>a.id==="mimo");
 assert.ok(mimo.senses.some(s=>s.name==="الثبات"));
 assert.ok(!mimo.senses.some(s=>s.name==="الحركة"));
 const rig=fs.readFileSync(path.join(__dirname,"..","mimo-rig.js"),"utf8");
 assert.match(rig,/animation:none!important;transition:none!important;transform:none!important/);
});
