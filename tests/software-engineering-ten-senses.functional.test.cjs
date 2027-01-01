"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {executeSpecialist}=require("../lib/joker-specialist-executors.js");

const run=(files,task="راجع الكود والبنية والمتطلبات والاعتماديات")=>
  executeSpecialist("software-engineering",task,{files});

test("sense 1 — reads executable source and counts declarations from file content",()=>{
  const out=run({"src/a.js":"export function alpha(){}\nconst beta=1;"});
  assert.equal(out.artifacts.declarations,2);
  assert.equal(out.artifacts.imports,0);
  assert.equal(out.fileCount,1);
});
test("sense 2 — resolves project structure and reports a missing relative dependency",()=>{
  const out=run({"src/a.js":"import x from './missing.js';"});
  assert.deepEqual(out.artifacts.missing,["./missing.js"]);
  const fixed=run({"src/a.js":"import x from './util.js';","src/util.js":"export default 1;"});
  assert.deepEqual(fixed.artifacts.missing,[]);
});
test("sense 3 — extracts explicit requirement language from the task without inventing files",()=>{
  const out=run({"src/a.js":"function run(){}"},"المطلوب: لازم يحفظ البيانات؛ acceptance: must validate input");
  assert.ok(out.senses.find(x=>x.name==="تحليل المتطلبات").actual.length>0);
  const noReq=run({"src/a.js":"function run(){}"},"راجع الكود فقط");
  assert.notEqual(out.senses.find(x=>x.name==="تحليل المتطلبات").actual,noReq.senses.find(x=>x.name==="تحليل المتطلبات").actual);
});
test("sense 4 — dependency analysis changes when an import target is added or removed",()=>{
  const broken=run({"src/a.js":"const x=require('./b');"});
  const healthy=run({"src/a.js":"const x=require('./b');","src/b.js":"module.exports=1;"});
  assert.equal(broken.artifacts.missing.length,1);
  assert.equal(healthy.artifacts.missing.length,0);
});
test("sense 5 — detects TODO/FIXME debt and does not report it after removal",()=>{
  const debt=run({"src/a.js":"// TODO: handle timeout\n// FIXME: close stream"});
  const clean=run({"src/a.js":"function run(){return true;}"});
  assert.equal(debt.artifacts.todos.length,2);
  assert.equal(clean.artifacts.todos.length,0);
});
test("sense 6 — solution structure reflects actual declarations, not a constant score",()=>{
  const small=run({"src/a.js":"function a(){}"});
  const large=run({"src/a.js":"function a(){}\nclass B{}\nconst c=1;"});
  assert.ok(large.artifacts.declarations>small.artifacts.declarations);
});
test("sense 7 — workspace indexing rejects traversal and absolute paths",()=>{
  const out=run({"../secret.js":"unsafe","/etc/passwd":"unsafe","src/ok.js":"const safe=1;"});
  assert.equal(out.fileCount,1);
  assert.equal(out.findings[0],"files=1");
});
test("sense 8 — code review output identifies test and assertion coverage markers",()=>{
  const reviewed=run({"src/a.js":"function save(){}","tests/a.test.js":"test('save',()=>assert.equal(save(),1));"});
  const unreviewed=run({"src/a.js":"function save(){}"});
  assert.notEqual(reviewed.senses.find(x=>x.name==="مراجعة الكود").actual,unreviewed.senses.find(x=>x.name==="مراجعة الكود").actual);
});
test("sense 9 — technical-memory markers are derived from supplied project files",()=>{
  const withMemory=run({"src/cache.js":"const memoryCache = new Map();"});
  const withoutMemory=run({"src/plain.js":"const value = 1;"});
  assert.notEqual(withMemory.senses.find(x=>x.name==="الذاكرة التقنية").actual,withoutMemory.senses.find(x=>x.name==="الذاكرة التقنية").actual);
});
test("sense 10 — quality markers change with real validation and test artifacts",()=>{
  const checked=run({"src/a.js":"function save(){}","tests/a.test.js":"test('save',()=>assert.equal(save(),1));","src/schema.js":"validate(input);"});
  const unchecked=run({"src/a.js":"function save(){}"});
  assert.notEqual(checked.senses.find(x=>x.name==="جودة التنفيذ").actual,unchecked.senses.find(x=>x.name==="جودة التنفيذ").actual);
});
