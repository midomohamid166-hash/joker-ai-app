"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {executeSpecialist}=require("../lib/joker-specialist-executors.js");

const run=(files,task="راجع الكود والبنية والمتطلبات والاعتماديات")=>
  executeSpecialist("software-engineering",task,{files});

test("sense 1 — reads real declarations and line counts from workspace files",()=>{
  const out=run({"src/a.js":"export function alpha(){}\nconst beta=1;"});
  assert.deepEqual(out.artifacts.declarations.map(x=>x.name),["alpha","beta"]);
  assert.equal(out.artifacts.fileIndex[0].lines,2);
});
test("sense 2 — reconstructs module structure from real workspace paths",()=>{
  const out=run({"src/a.js":"function alpha(){}","lib/b.js":"function beta(){}","README.md":"# project"});
  assert.deepEqual(out.artifacts.modules,["(root)","lib","src"]);
  assert.equal(out.artifacts.fileIndex.length,3);
});
test("sense 3 — extracts explicit requirements from the actual assigned task",()=>{
  const out=run({"src/a.js":"function run(){}"},"المطلوب: لازم يحفظ البيانات\nAcceptance: must validate input");
  assert.equal(out.artifacts.requirements.length,2);
  assert.match(out.artifacts.requirements[0],/لازم/);
});
test("sense 4 — resolves relative imports against the importing file directory",()=>{
  const broken=run({"src/a.js":"import x from './missing.js';"});
  const fixed=run({"src/a.js":"import x from './util.js';","src/util.js":"export default 1;"});
  assert.equal(broken.artifacts.missing.length,1);
  assert.equal(fixed.artifacts.missing.length,0);
  assert.equal(fixed.artifacts.imports[0].resolved,"src/util.js");
});
test("sense 5 — detects actual unresolved imports and unfinished-code diagnostics",()=>{
  const out=run({"src/a.js":"import x from './gone.js';\n// TODO: handle timeout"});
  assert.equal(out.artifacts.missing[0],"./gone.js");
  assert.equal(out.artifacts.todos.length,1);
  assert.equal(out.artifacts.recommendations.length,3);
});
test("sense 6 — generates actionable recommendations from concrete project defects",()=>{
  const out=run({"src/a.js":"import x from './gone.js';"});
  assert.equal(out.artifacts.recommendations[0].reason,"unresolved-relative-imports");
  assert.deepEqual(out.artifacts.recommendations[0].items[0],{file:"src/a.js",specifier:"./gone.js"});
});
test("sense 7 — indexes safe workspace files and rejects traversal and absolute paths",()=>{
  const out=run({"../secret.js":"unsafe","/etc/passwd":"unsafe","src/ok.js":"const safe=1;"});
  assert.equal(out.artifacts.fileIndex.length,1);
  assert.equal(out.artifacts.fileIndex[0].path,"src/ok.js");
});
test("sense 8 — reviews real test files and counts executable assertion markers",()=>{
  const reviewed=run({"src/a.js":"function save(){}","tests/a.test.js":"test('save',()=>assert.equal(save(),1));"});
  const unreviewed=run({"src/a.js":"function save(){}"});
  assert.deepEqual(reviewed.artifacts.testFiles,["tests/a.test.js"]);
  assert.equal(reviewed.artifacts.assertions,2);
  assert.equal(unreviewed.artifacts.testFiles.length,0);
});
test("sense 9 — builds a reproducible project-context snapshot from actual files",()=>{
  const files={"src/a.js":"function alpha(){}","lib/b.js":"class Beta{}"};
  const first=run(files),second=run(files);
  assert.deepEqual(first.artifacts.contextSnapshot,second.artifacts.contextSnapshot);
  assert.equal(first.artifacts.contextSnapshot.files.length,2);
  assert.notDeepEqual(first.artifacts.contextSnapshot,run({"src/a.js":"function changed(){}"}).artifacts.contextSnapshot);
});
test("sense 10 — quality gate fails on defects and passes only with tests and clean dependencies",()=>{
  const blocked=run({"src/a.js":"import x from './gone.js';\n// TODO: fix"});
  const passed=run({"src/a.js":"import x from './util.js';","src/util.js":"export default 1;","tests/a.test.js":"test('works',()=>assert.equal(1,1));"});
  assert.equal(blocked.artifacts.quality.passed,false);
  assert.equal(passed.artifacts.quality.passed,true);
});

test("registry publishes only the ten CI-backed software-engineering proofs",()=>{
  require("../joker-sensory-registry.js");
  const agent=globalThis.JokerSensoryRegistry.getAgent("software-engineering");
  assert.equal(agent.senses.length,10);
  assert.ok(agent.senses.every((sense,index)=>sense.status==="verified"&&sense.evidence?.kind==="functional-ci"&&sense.evidence?.commit==="0bbfd15be5abca16f66328376d15c4107d1750a7"&&sense.evidence?.case==="sense-"+(index+1)));
});
