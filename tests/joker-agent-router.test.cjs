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
