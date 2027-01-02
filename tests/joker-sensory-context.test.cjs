"use strict";
const assert=require("node:assert/strict");
const test=require("node:test");
require("../joker-sensory-registry.js");
const c=require("../lib/joker-sensory-catalog.js");
const d=globalThis.JokerSensoryRegistry.getData();
const messages=[{role:"user",content:"ما حواس جوكر؟"},{role:"assistant",content:"رد سابق"},{role:"user",content:"الأسماء غلط، صحح الحالات"}];
test("Joker inventory separates browser results from approval",()=>{
 const rows=c.jokerBrowserStatus(d);
 assert.equal(rows.length,10);
 assert.equal(rows.filter(r=>r.playwrightResult==="PASS").length,9);
 assert.equal(rows.filter(r=>r.playwrightResult==="PARTIAL").length,1);
 assert.equal(rows.filter(r=>r.approval==="verified").length,1);
 assert.equal(rows.find(r=>r.id==="senses.earRecognition").name,"الودن");
 assert.equal(rows.find(r=>r.id==="senses.memory").approval,"verified");
 assert.equal(c.summary(d).officialVerifiedCount,73);
});
test("follow-up correction uses same canonical names and pending status",()=>{
 assert.equal(c.sensoryContextIntent(messages),"correction");
 const answer=c.contextualAnswer(d,messages);
 for(const r of c.jokerBrowserStatus(d)){assert.ok(answer.includes(r.name));assert.ok(answer.includes(r.id));}
 assert.match(answer,/المنتظرة للاعتماد/);
 assert.match(answer,/73\/250/);
 assert.equal(c.sensoryContextIntent([{role:"user",content:"صحح كود اللعبة"}]),null);
});
