"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {executeSpecialist,listExecutors}=require("../lib/joker-specialist-executors.js");
const files={
 "src/app.js":'import React from "react";\nexport function App(){ return <button aria-label="save">Save</button>; }\n// TODO: improve layout',
 "src/api.js":'router.post("/items", authMiddleware, handler); setTimeout(run,100);',
 "src/db.sql":"CREATE TABLE users(id UUID PRIMARY KEY, name TEXT NOT NULL); CREATE INDEX users_name_idx ON users(name); ALTER TABLE users ENABLE ROW LEVEL SECURITY; CREATE POLICY own_rows ON users USING (auth.uid()=id);",
 "src/game.js":"const game = new Phaser.Game({}); class PlayScene extends Phaser.Scene { create(){ this.physics.add.collider(a,b); this.input.on('pointerdown',go); this.sound.add('hit').play(); } }",
 "src/layout.css":"@media(max-width:600px){.x{width:100%;color:#123456}} button:focus-visible{outline:2px solid red}",
 "tests/app.test.cjs":"test('app',()=>assert.equal(1,1));",
 "README.md":"# Project\n## Setup\nSee https://example.com/docs"
};
const tasks=[
 ["software-engineering","راجع كود المشروع والاعتماديات","imports="],
 ["android-apps","افحص تطبيق أندرويد واللمس والتخزين","touch-events="],
 ["game-development","افحص اللعبة والفيزياء والتصادم","physics="],
 ["ui-design","راجع الواجهة والألوان والأبعاد","colors="],
 ["backend-services","راجع API والمصادقة والجلسات","routes="],
 ["databases","افحص قاعدة البيانات SQL والفهارس","tables="],
 ["artificial-intelligence","راجع الذكاء الاصطناعي والذاكرة والأدوات","intent="],
 ["data-analysis","حلل بيانات CSV والاتجاهات","rows="],
 ["project-management","رتب مهام المشروع والأولويات","tasks="],
 ["library-knowledge","ابحث في الملفات والمراجع","sources="],
 ["quality-testing","اختبر الجودة والاختبارات","assertions="],
 ["project-security","افحص أمان المشروع والثغرات","possible-secret="]
];
test("all twelve core specialist executors and ten lab workers are registered",()=>{
 const expected=[...tasks.map(x=>x[0]),...Array.from({length:10},(_,i)=>"staff-"+(i+1))].sort();
 assert.deepEqual(listExecutors().sort(),expected);
 for(const [id,task,expected] of tasks){
  const out=executeSpecialist(id,task,{files,csv:"name,value\nA,2\nB,4\nC,6"});
  assert.equal(out.agentId,id);assert.equal(out.fileCount,7);assert.ok(out.findings.length>0);assert.equal(out.senses.length,10);
  if(["databases","backend-services"].includes(id)){
   assert.ok(out.senses.every(sense=>sense.executed===false),id+" source inspection must not be misreported as runtime execution");
   assert.equal(out.artifacts.executionMode,"static-inspection-only");
  }else if(id==="quality-testing"){
   assert.ok(out.senses.some(sense=>sense.executed===true),"inventory checks are explicitly executed");
   assert.ok(out.senses.some(sense=>sense.executed===false),"unrun test suites remain unexecuted");
   assert.equal(out.artifacts.executionMode,"static-inspection-only");
  }else if(id==="project-security"){
   assert.ok(out.senses.slice(0,9).every(sense=>sense.executed===true),"source audit checks actually run");
   assert.equal(out.senses[9].executed,false,"runtime API suite remains unrun");
   assert.equal(out.artifacts.executionMode,"source-audit-only");
  }else if(id==="project-management"||id==="library-knowledge"){
   assert.ok(out.senses.every(sense=>sense.executed===true),id+" local runtime must execute its ten measured checks");
  }else if(["game-development","ui-design"].includes(id)){
   assert.ok(out.senses.some(sense=>sense.executed===true));
   assert.ok(out.senses.some(sense=>sense.executed===false),"unavailable capabilities must not be reported as executed");
  }else{
   assert.ok(out.senses.every(sense=>sense.executed===true),id+" must execute all ten deterministic senses");
  }
  assert.ok(out.evidence.checks>=4);assert.ok(out.evidence.sources.length>0);
  assert.ok(out.findings.join(" ").includes(expected),id+" output should expose a domain measurement");
 }
});
test("CSV specialist calculates real numeric statistics",()=>{
 const out=executeSpecialist("data-analysis","حلل CSV",{csv:"name,value\nA,2\nB,4\nC,6"});
 assert.equal(out.artifacts.rowCount,3);assert.equal(out.artifacts.columns[0].mean,null);
 assert.equal(out.artifacts.columns[1].mean,4);assert.equal(out.artifacts.columns[1].median,4);
});
test("security specialist redacts secret values and reports only pattern counts",()=>{
 const secret="gsk_abcdefghijklmnopqrstuvwxyz1234567890";
 const out=executeSpecialist("project-security","افحص الأسرار",{files:{"src/config.js":"const key='"+secret+"';"}});
 assert.match(out.findings.join(" "),/possible-secret=1/);assert.doesNotMatch(JSON.stringify(out),new RegExp(secret));
});
test("workspace paths reject traversal and absolute paths",()=>{
 const out=executeSpecialist("software-engineering","حلل الملفات",{files:{"../secret.js":"unsafe","/root/file.js":"unsafe","src/good.js":"function good(){}"}});
 assert.equal(out.fileCount,1);assert.match(out.findings.join(" "),/files=1/);
});
test("unknown specialists and invalid tasks fail closed",()=>{
 assert.throws(()=>executeSpecialist("unknown","task"),/Unknown specialist/);
 assert.throws(()=>executeSpecialist("ui-design",""),/non-empty task/);
});
