"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const router=require("../lib/joker-agent-router.js");
test("routes each specialist domain to exactly one AI agent",()=>{
 const cases=[
  ["حلل معنى الطلب","understanding"],["استرجع الذاكرة","memory"],["اعمل خطة تنفيذ","planning"],
  ["ابني تطبيق إدارة","program"],["API backend idempotency transaction","program"],["صمم لعبة مراحل","game"],["صمم صورة جديدة","image"],
  ["اعمل فيديو قصير","video"],["ابحث عن مصادر","research"],["اختبر أمان المشروع","security"],
  ["اختبر الأداء والسرعة","quality"],["طور المتجر والسلة","store"],["راجع الكتب والمراجع","knowledge"]
 ];
 for(const [text,id] of cases){const result=router.route(text);assert.equal(result.id,id,text);assert.equal(result.parallelAgents,0);assert.equal(result.execution,"server");}
});
test("routes all twelve named specialist agents to their own ten-sense profile",()=>{
 const cases=[
  ["راجع كود المشروع والاعتماديات","software-engineering"],
  ["ابني تطبيق أندرويد APK","android-apps"],
  ["صمم لعبة مراحل وتحكم","game-development"],
  ["صمم واجهة المستخدم والألوان","ui-design"],
  ["راجع backend API والخدمات الخلفية","backend-services"],
  ["افحص قاعدة البيانات SQL والفهارس","databases"],
  ["أنشئ مخطط قاعدة بيانات SQL مع خطة الأداء","databases"],
  ["استخدم الذكاء الاصطناعي ونموذج متعدد الوسائط","artificial-intelligence"],
  ["حلل بيانات CSV والاتجاهات","data-analysis"],
  ["رتب مهام المشروع والأولويات","project-management"],
  ["ابحث في الكتب والمراجع","library-knowledge"],
  ["اختبر الجودة والأداء","quality-testing"],
  ["راجع أمان المشروع والثغرات","project-security"]
 ];
 assert.equal(Object.keys(router.SPECIALISTS).length,12);
 for(const [request,id] of cases){
  const result=router.route(request);
  assert.equal(result.specialistId,id,request);
  assert.equal(result.specialist.senses.length,10,id);
  assert.equal(result.manager,"joker",id);
  assert.equal(result.parallelAgents,0,id);
  const instruction=router.systemInstruction(result);
  assert.ok(instruction.includes(result.specialist.name),id);
  for(const sense of result.specialist.senses)assert.ok(instruction.includes(sense),id+":"+sense);
 }
});
test("each routed specialist is the only active specialist and receives its own function and ten capabilities",()=>{
 for(const [request,id] of [
  ["راجع كود المشروع","software-engineering"],
  ["ابني تطبيق أندرويد","android-apps"],
  ["صمم لعبة","game-development"],
  ["صمم واجهة","ui-design"],
  ["راجع خدمات backend","backend-services"],
  ["افحص قاعدة بيانات SQL","databases"],
  ["استخدم الذكاء الاصطناعي","artificial-intelligence"],
  ["حلل بيانات CSV","data-analysis"],
  ["رتب مهام المشروع","project-management"],
  ["راجع كتابًا ومرجعًا","library-knowledge"],
  ["اختبر الجودة","quality-testing"],
  ["افحص حماية المشروع","project-security"]
 ]){
  const selected=router.route(request);
  assert.equal(selected.specialistId,id);
  assert.equal(selected.parallelAgents,0);
  assert.equal(selected.manager,"joker");
  const instruction=router.systemInstruction(selected);
  assert.ok(instruction.includes(selected.specialist.role));
  assert.equal(selected.specialist.senses.length,10);
 }
});
test("keeps general requests with Joker manager only",()=>{
 const result=router.route("اشرح لي الفكرة ببساطة");
 assert.equal(result.id,"joker-manager");assert.equal(result.parallelAgents,0);
});
test("specialist instruction prohibits parallel agent activation",()=>{
 const instruction=router.systemInstruction(router.route("ابني تطبيق"));
 assert.match(instruction,/وكيل متخصص واحد فقط/);assert.match(instruction,/على الخادم/);
});
test("routing performance stays bounded for repeated requests",()=>{
 const samples=20000,started=process.hrtime.bigint();
 for(let i=0;i<samples;i++)router.route("ابني تطبيق متجر فيه حسابات وبحث");
 const elapsedMs=Number(process.hrtime.bigint()-started)/1e6;
 assert.ok(elapsedMs<1500,"routing took "+elapsedMs.toFixed(2)+"ms");
});
