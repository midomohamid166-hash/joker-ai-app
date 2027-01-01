"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const executors=require("../lib/joker-specialist-executors.js");
const task1="صمّم خدمة خلفية لإدارة عناصر المستخدمين عبر API، مع مصادقة وجلسات واستجابات JSON ومهلة اتصال ومعالجة أخطاء والتحقق من سلامة المدخلات.";
const files1={
 "src/backend/routes/items.js":`const express = require("express");
const router = express.Router();
const cors = require("cors");
function authMiddleware(req,res,next) {
 const token = req.headers.authorization;
 if (!verifyToken(token)) return res.status(401).json({error:"unauthorized"});
 req.session = { userId: "u1" };
 next();
}
router.get("/items", authMiddleware, async (req,res) => {
 const response = await fetch("https://service.example/api/items");
 return res.status(200).json(await response.json());
});
router.post("/items", authMiddleware, async (req,res) => {
 if (!validateItem(req.body)) throw new Error("invalid payload");
 const transaction = await saveItem(req.body);
 return res.status(201).json(transaction);
});
module.exports=router;`,
 "src/backend/app.js":`const app=require("express")();
app.use(cors());
app.use(express.json());
app.use("/api",router);
const signal=AbortSignal.timeout(5000);
app.get("/health",(req,res)=>res.status(200).json({ok:true}));`
};
const task2="افحص خدمة API قديمة تعمل كمعالج خلفي، وحدد نقاط ضعف الاستجابة والمهلة والذاكرة قبل اقتراح إصلاح.";
const files2={"src/backend/legacy.js":`async function handler(req,res){
 const response = await fetch("https://old.example");
 res.status(500).json({error:"failure"});
 return res.json({ok:true});
}`,"src/backend/cache.js":"const cache = new Map(); const timeout = setTimeout(()=>{},1000);"};
function run(task,files){return executors.executeSpecialist("backend-services",task,{files});}
const names=["الشبكة","الطلبات","الاستجابات","المصادقة","الجلسات","قواعد الخدمات","الأخطاء","الأداء","الذاكرة","سلامة البيانات"];
const expected1=["matches:2","routes:3","methods:2","markers:5","markers:1","matches:9","handlers:2","timeouts:1","matches:0","matches:3"];
for(let i=0;i<10;i++)test("backend sense "+(i+1)+" — "+names[i]+" returns a concrete result",()=>{
 const out=run(task1,files1);
 assert.equal(out.agentId,"backend-services");
 assert.equal(out.senses.length,10);
 assert.equal(out.senses[i].name,names[i]);
 assert.equal(out.senses[i].actual,expected1[i]);
 assert.equal(out.senses[i].executed,true);
 assert.ok(out.senses[i].source);
});
test("second compound backend audit identifies missing protections and services",()=>{
 const out=run(task2,files2);
 assert.deepEqual(out.senses.map(s=>s.actual),["matches:2","routes:0","methods:0","markers:0","markers:0","matches:1","handlers:1","timeouts:1","matches:1","matches:0"]);
 assert.equal(out.artifacts.routes.length,0);
 assert.equal(out.artifacts.auth,0);
 assert.equal(out.artifacts.cors,0);
 assert.equal(out.artifacts.timeouts,1);
 assert.equal(out.artifacts.errors,1);
});
test("backend evidence remains pending and is excluded from the official verified count",()=>{
 require("../joker-sensory-registry.js");
 const registry=globalThis.JokerSensoryRegistry,agent=registry.getAgent("backend-services");
 assert.equal(agent.senses.length,10);
 assert.ok(agent.senses.every(s=>s.status==="planned_not_tested"&&s.evidence===null));
 const approved=registry.getData().agents.flatMap(a=>a.senses).filter(s=>s.status==="verified"&&s.evidence);
 assert.equal(approved.length,63);
 assert.equal(registry.getPendingEvidence().length,10);
});
