const test=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const fs=require("node:fs");
const path=require("node:path");
const sandbox={URL,Date,Math,Object,Array,String,Number,Error};
sandbox.globalThis=sandbox;
vm.runInNewContext(fs.readFileSync(path.join(__dirname,"..","joker-discovery.js"),"utf8"),sandbox);
const discovery=sandbox.JokerDiscovery;
const base={problem:"الطلاب يجدون صعوبة في تنظيم الواجبات والمواعيد",audience:"طلاب المدارس",impact:5,frequency:4,urgency:3,feasibility:5,novelty:4};
test("creates a scored opportunity and labels unsourced ideas as hypotheses",()=>{
 const item=discovery.create(base);
 assert.equal(item.score,87);
 assert.equal(item.evidence,"hypothesis");
 assert.equal(item.status,"candidate");
});
test("accepts only HTTP(S) evidence links and requires a source title",()=>{
 assert.throws(()=>discovery.create({...base,sources:[{title:"مصدر",url:"javascript:alert(1)"}]}),/رابط المصدر/);
 assert.throws(()=>discovery.create({...base,sources:[{title:"",url:"https://example.com"}]}),/عنوانًا ورابطًا/);
 const item=discovery.create({...base,sources:[{title:"استبيان منشور",url:"https://example.com/report",notes:"ملاحظة"}]});
 assert.equal(item.evidence,"sources-added");
});
test("rejects vague problem statements and missing audiences",()=>{
 assert.throws(()=>discovery.create({...base,problem:"مشكلة"}),/تفصيل/);
 assert.throws(()=>discovery.create({...base,audience:""}),/الفئة/);
});
test("ranks opportunities by transparent weighted score",()=>{
 const low=discovery.create({...base,impact:1,frequency:1,urgency:1,feasibility:1,novelty:1});
 const high=discovery.create(base);
 assert.equal(discovery.rank([low,high])[0].id,high.id);
});
test("enforces a reviewable invention pipeline",()=>{
 const item=discovery.create(base);
 assert.throws(()=>discovery.transition(item,"approved"),/غير مسموح/);
 const researching=discovery.transition(item,"researching");
 const prototype=discovery.transition(researching,"prototype");
 const review=discovery.transition(prototype,"review");
 const approved=discovery.transition(review,"approved");
 assert.equal(approved.status,"approved");
 assert.equal(discovery.summarize(approved).score,87);
});

test("groups recurring problem descriptions without presenting them as proven demand",()=>{
 const a=discovery.create({...base,problem:"أصحاب المتاجر الصغيرة يواجهون صعوبة في متابعة المخزون"});
 const b=discovery.create({...base,problem:"المتاجر الصغيرة تعاني من صعوبة متابعة المخزون",sources:[{title:"نقاش عام",url:"https://example.com/discussion"}]});
 const c=discovery.create({...base,problem:"الطلاب يجدون صعوبة في تنظيم الواجبات والمواعيد",audience:"طلاب المدارس"});
 const groups=discovery.analyzePatterns([a,b,c]);
 assert.equal(groups.length,1);
 assert.equal(groups[0].count,2);
 assert.equal(groups[0].evidenceCount,1);
 assert.equal(groups[0].sourceCount,1);
 assert.match(groups[0].evidenceLabel,/تحتاج مراجعة/);
});
test("pattern analysis is bounded and ignores unrelated singletons",()=>{
 const a=discovery.create(base);
 const b=discovery.create({...base,problem:"الطقس والمناخ وتوقعات الأمطار للمزارعين"});
 assert.equal(discovery.analyzePatterns([a,b]).length,0);
 assert.equal(discovery.analyzePatterns("invalid").length,0);
});

test("builds an app prototype specification with measurable acceptance and safe boundaries",()=>{
 const item=discovery.create({...base,sources:[{title:"نقاش عام",url:"https://example.com/topic"}]});
 const spec=discovery.buildPrototypeSpec(item,"app");
 assert.equal(spec.type,"app");
 assert.equal(spec.audience,"طلاب المدارس");
 assert.ok(spec.features.length>=3);
 assert.ok(spec.acceptance.some(x=>x.includes("هاتف")));
 assert.match(spec.prompt,/لا تجمع بيانات شخصية/);
 assert.equal(spec.evidence.length,1);
});
test("builds a playable game-loop specification and rejects invalid inputs",()=>{
 const spec=discovery.buildPrototypeSpec(discovery.create(base),"game");
 assert.equal(spec.type,"game");
 assert.ok(spec.flow.some(x=>x.includes("جولة")));
 assert.ok(spec.tests.some(x=>x.includes("اللمس")));
 assert.match(spec.evidenceNote,/فرضية/);
 assert.throws(()=>discovery.buildPrototypeSpec(null,"app"),/مواصفات/);
 assert.throws(()=>discovery.buildPrototypeSpec(discovery.create(base),"website"),/غير مدعوم/);
});
