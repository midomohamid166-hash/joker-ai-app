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
const names=["رؤية العناصر","تمييز الألوان","قياس الأبعاد","فهم الترتيب","اللمس","الحركة البصرية","التوافق","سهولة الاستخدام","ذاكرة التصميم","فحص الجودة"];
const expected1=["html:1","tokens:2","rules:3","matches:2","buttons:1","matches:2","rules:1","labels:3","matches:4","matches:3"];
for(let i=0;i<10;i++)test("UI design sense "+(i+1)+" — "+names[i]+" returns a concrete result",()=>{
 const out=run(task1,files1);
 assert.equal(out.agentId,"ui-design");
 assert.equal(out.senses.length,10);
 assert.equal(out.senses[i].name,names[i]);
 assert.equal(out.senses[i].actual,expected1[i]);
 assert.equal(out.senses[i].executed,true);
 assert.ok(out.senses[i].source);
});
test("second compound UI audit distinguishes available and missing design features",()=>{
 const out=run(task2,files2);
 assert.deepEqual(out.senses.map(s=>s.actual),["html:1","tokens:0","rules:2","matches:0","buttons:1","matches:0","rules:0","labels:0","matches:0","matches:0"]);
 assert.equal(out.artifacts.html.length,1);
 assert.equal(out.artifacts.css.length,1);
 assert.equal(out.artifacts.buttons,1);
 assert.equal(out.artifacts.aria,0);
 assert.equal(out.artifacts.responsive,0);
});
test("UI design registry records all ten mobile workbench proofs",()=>{
 require("../joker-sensory-registry.js");
 const agent=globalThis.JokerSensoryRegistry.getAgent("ui-design");
 assert.equal(agent.senses.length,10);
 assert.ok(agent.senses.every(s=>s.status==="verified"&&s.evidence.includes("53145275394")&&s.evidence.includes("اختبار متصفح فعلي داخل chat.html")));
});
