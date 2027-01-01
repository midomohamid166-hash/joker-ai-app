"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const executors=require("../lib/joker-specialist-executors.js");
const task1="صمّم واجهة لوحة تحكم للهاتف تعرض المشاريع والإحصاءات مع ألوان واضحة وتخطيط مرن وعناصر قابلة للمس وإرشادات استخدام.";
const files1={
 "index.html":'<main><button aria-label="Save">Save</button><input aria-label="Search"><label for="name">Name</label></main>',
 "styles.css":":root{--primary:#336699;--surface:rgba(255,255,255,.9);--spacing:12px;--radius:8px;} .panel{display:grid;grid-template-columns:1fr 1fr;width:100%;height:200px;padding:12px;margin:8px;gap:10px;transition:opacity .2s;transform:translateY(0)} @media(max-width:600px){.panel{display:flex}}",
 "tests/ui.test.js":"test('contrast',()=>assert.ok(true));"
};
const task2="راجع واجهة تسجيل دخول قديمة وحدد مشاكل الترتيب والأبعاد والألوان والتوافق وإمكانية الاستخدام قبل اقتراح تحديث محدود.";
const files2={"login.html":"<main><input><button>Go</button></main>","legacy.css":".panel{width:300px;height:400px;margin:4px;padding:8px;}","README.md":"# Legacy"};
function run(task,files){return executors.executeSpecialist("ui-design",task,{files});}
test("UI source audit locates interface evidence without claiming visual validation",()=>{
 const out=run(task1,files1);
 assert.equal(out.agentId,"ui-design");
 assert.equal(out.senses.length,10);
 for(const key of ["elements","labels","responsive","touch","colors","dimensions"]) assert.ok(out.artifacts[key].length>0,key);
 for(const name of ["فهم الترتيب","الحركة البصرية","ذاكرة التصميم","فحص الجودة"]) assert.equal(out.senses.find(s=>s.name===name).executed,false);
 assert.equal(out.artifacts.execution,"static-inspection-only");
});
test("legacy UI audit distinguishes missing source evidence",()=>{
 const out=run(task2,files2);
 assert.ok(out.artifacts.elements.length>0);
 assert.equal(out.artifacts.labels.length,0);
 assert.equal(out.artifacts.responsive.length,0);
 assert.equal(out.artifacts.colors.length,0);
});
test("UI design registry records all ten mobile workbench proofs",()=>{
 require("../joker-sensory-registry.js");
 const agent=globalThis.JokerSensoryRegistry.getAgent("ui-design");
 assert.equal(agent.senses.length,10);
 assert.ok(agent.senses.every(s=>s.status==="verified"&&s.evidence.includes("53145275394")&&s.evidence.includes("اختبار متصفح فعلي داخل chat.html")));
});
