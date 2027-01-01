const test=require("node:test");
const assert=require("node:assert/strict");
const {executeSpecialist}=require("../lib/joker-specialist-executors.js");
test("UI specialist reports source locations and does not claim visual runtime checks",()=>{
 const out=executeSpecialist("ui-design","Review interface",{files:{"view.html":'<main>\n<button aria-label="Save">Save</button>\n</main>',"style.css":"@media(max-width:600px){button{width:100%;color:#123456}}" }});
 assert.deepEqual(out.artifacts.elements,[{file:"view.html",line:1},{file:"view.html",line:2}]);
 assert.deepEqual(out.artifacts.labels,[{file:"view.html",line:2}]);
 assert.equal(out.artifacts.responsive.length,1);
 assert.ok(out.artifacts.colors.includes("#123456"));
 assert.equal(out.senses.find(s=>s.name==="فحص الجودة").executed,false);
 assert.equal(out.artifacts.execution,"static-inspection-only");
});
