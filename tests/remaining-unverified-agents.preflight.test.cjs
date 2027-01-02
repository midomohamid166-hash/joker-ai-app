"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const {executeSpecialist}=require("../lib/joker-specialist-executors.js");
const root=path.join(__dirname,"..");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const registry=require("../joker-sensory-registry.js");
const runtime=require("../joker-sensory-runtime.js");
runtime.install();
const data=globalThis.JokerSensoryRegistry.getData();
const pending=["joker","mimo","horus","backend-services","project-management","library-knowledge","quality-testing","project-security","staff-1","staff-2","staff-3","staff-4","staff-5","staff-6","staff-7","staff-8","staff-9","staff-10"];
const approved=data.agents.flatMap(a=>a.senses).filter(s=>s.status==="verified");

test("official baseline remains exactly 73 and only the seven approved agents contribute to it",()=>{
 assert.equal(data.approvalAudit.verifiedSenses,73);
 assert.equal(approved.length,73);
 assert.deepEqual(data.approvalAudit.verifiedAgentIds,["data-analysis","software-engineering","android-apps","game-development","ui-design","databases","artificial-intelligence"]);
 assert.deepEqual(data.approvalAudit.verifiedAgentIds,["data-analysis","software-engineering","android-apps","game-development","ui-design","databases","artificial-intelligence"]);
});
test("all uncounted agents have ten complete definitions and remain unapproved",()=>{
 for(const id of pending){
  const agent=data.agents.find(a=>a.id===id);assert.ok(agent,id);
  assert.equal(agent.senses.length,10,id);
  for(const sense of agent.senses){
   assert.ok(sense.what&&sense.source&&sense.action&&sense.proofTest,id+"/"+sense.name);
   if(sense.status==="verified"){assert.ok(sense.evidence,id+"/"+sense.name);}else{assert.equal(sense.status,"planned_not_tested",id+"/"+sense.name);assert.equal(sense.evidence,null,id+"/"+sense.name);}
  }
 }
});
test("project-management executor extracts actual task states, priorities, estimates and dependencies",()=>{
 const out=executeSpecialist("project-management","حلل الخطة", {files:{"plan.md":"- [x] [A] done\n- [ ] [B] next dependsOn: [A] priority: high owner: sam estimate: 2h\n- [ ] [C] blocked dependsOn: [Z]"}});
 assert.equal(out.senses.length,10);
 assert.equal(out.artifacts.done,1);
 assert.deepEqual(out.artifacts.ready.map(x=>x.id),["B"]);
 assert.deepEqual(out.artifacts.blocked.map(x=>x.id),["C"]);
 assert.deepEqual(out.artifacts.missing,[{task:"C",dependency:"Z"}]);
 assert.equal(out.artifacts.executionMode,"static-inspection-only");
 assert.ok(out.senses.every(s=>s.executed===false));
});
test("library-knowledge retrieves only matching source lines and exposes unsupported capabilities",()=>{
 const out=executeSpecialist("library-knowledge","planet orbit", {files:{"guide.md":"# Planet\nplanet orbit https://example.org"}});
 assert.equal(out.senses.length,10);
 assert.equal(out.artifacts.search[0].path,"guide.md");
 assert.equal(out.artifacts.search[0].line,2);
 assert.equal(out.senses.find(s=>s.name==="ذاكرة المعرفة").executed,false);
 assert.equal(out.senses.find(s=>s.name==="التحقق من المصادر").executed,false);
 assert.equal(out.senses.find(s=>s.name==="الخصوصية").executed,false);
 assert.equal(out.senses.find(s=>s.name==="جودة الإجابة").executed,false);
});
test("quality-testing inventories test files but never reports tests as executed",()=>{
 const out=executeSpecialist("quality-testing","اختبر التنقل والتوافق", {files:{"tests/nav.test.cjs":"test('navigation',()=>{ assert.equal(1,1); });"}});
 assert.equal(out.senses.length,10);
 assert.equal(out.artifacts.tests.length,1);
 assert.equal(out.artifacts.cases.length,1);
 assert.equal(out.artifacts.assertions,1);
 assert.equal(out.artifacts.execution,"not_run");
 assert.ok(out.senses.filter(s=>!s.executed).length>=6);
});
test("project-security detects only bounded static patterns and disclaims penetration testing",()=>{
 const out=executeSpecialist("project-security","افحص المشروع", {files:{"app.js":"const x = req.body; element.innerHTML = x; eval(x); Access-Control-Allow-Origin: '*';"}});
 assert.equal(out.agentId,"project-security");
 assert.equal(out.artifacts.counts["unsafe-html-sink"],1);
 assert.equal(out.artifacts.counts["unsafe-eval"],1);
 assert.equal(out.artifacts.counts["wildcard-cors"],1);
 assert.match(out.artifacts.disclaimer,/Static scan only/);
 assert.equal(out.senses.length,10);
 assert.ok(out.senses.every(s=>s.executed===true&&s.source));
 assert.equal(out.evidence.method,"deterministic-domain-executor");
});
test("ten game-lab workers are distinct and output validators reject fake raster/JSON deliverables",()=>{
 const sandbox={window:{}};vm.runInNewContext(read("joker-game-art-bridge.js"),sandbox);
 const bridge=sandbox.window.JokerGameArt;
 assert.equal(bridge.specialists.length,10);
 assert.deepEqual(Array.from(bridge.specialists,x=>x.id),["character","buildings","world","animals","materials","weather","maps","motion","audio","qa"]);
 assert.throws(()=>bridge.validate.raster("<svg/>"),/PNG\/WebP\/JPEG/);
 assert.throws(()=>bridge.validate.json("{}", "motion"),/animations/);
 assert.throws(()=>bridge.validate.json("{}", "audio"),/sounds/);
 assert.throws(()=>bridge.validate.json("{}", "qa"),/checks/);
});
test("library page reads indexed books and uses textContent for retrieved content",()=>{
 const html=read("library.html");
 assert.match(html,/JokerLearning\?\.books\(\)/);
 assert.match(html,/readerText\.textContent=content/);
 assert.match(html,/Number\(b\.id\)<=165/);
 assert.doesNotMatch(html,/readerText\.innerHTML\s*=/);
});
test("preflight, telemetry, and synthetic checks cannot promote any uncounted sense",async()=>{
 const JokerSensoryRuntime=runtime;
 const baseline=approved.length;assert.equal(baseline,73);
 const stop=JokerSensoryRuntime.registerCheck("project-management","قراءة المهام",async()=>({passed:true,source:"synthetic",expected:"ok",actual:"ok"}));
 const result=await JokerSensoryRuntime.runCheck("project-management","قراءة المهام");stop();
 assert.equal(result.passed,false);assert.equal(result.candidate,true);
 JokerSensoryRuntime.observe("domain",{agentId:"project-security",sense:"كشف التهديدات",source:"synthetic.telemetry"});
 assert.equal(globalThis.JokerSensoryRegistry.getData().approvalAudit.verifiedSenses,73);
});
