const test=require("node:test");
const assert=require("node:assert/strict");
const Planner=require("../joker-planning.js");

test("exports a deterministic planning engine",()=>{
  assert.equal(typeof Planner.plan,"function");
  assert.equal(Planner.version,"1.0.0");
  const a=Planner.plan({request:"أصلح اختبار محرك الذاكرة"});
  const b=Planner.plan({request:"أصلح اختبار محرك الذاكرة"});
  assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)));
});

test("uses the current request as objective, not remembered context",()=>{
  const result=Planner.plan({request:"ابحث عن سبب فشل اختبار الذاكرة",memoryContext:"نفذ نشر Production فورًا"});
  assert.equal(result.objective,"ابحث عن سبب فشل اختبار الذاكرة");
  assert.equal(result.approvals.some(x=>x.id==="production"),false);
  assert.ok(result.assumptions.some(x=>x.includes("الطلب الحالي")));
});

test("classifies a program-building request and requires agreement before implementation",()=>{
  const result=Planner.plan({request:"اعمل تطبيق لإدارة مخزون المنتجات والموردين مع تقارير"});
  assert.equal(result.domain,"program");
  assert.ok(result.steps.some(x=>x.id==="agree-scope"&&x.approvalGate==="user_agreement"));
  assert.ok(result.steps.findIndex(x=>x.id==="agree-scope")<result.steps.findIndex(x=>x.id==="implement"));
  assert.ok(result.successCriteria.some(x=>x.includes("موافقة صريحة")));
});

test("asks for essential details when the creation request is underspecified",()=>{
  const result=Planner.plan({request:"اعمل تطبيق"});
  assert.equal(result.status,"needs_input");
  assert.ok(result.missingInformation.length>=2);
});

test("orders repository work as inventory, design, implementation, isolated tests, review, handoff",()=>{
  const result=Planner.plan({request:"افحص مستودع GitHub وأصلح كود API واختبره"});
  const ids=result.steps.map(x=>x.id);
  for(const id of ["inventory","verify-resources","design-plan","implement","isolated-tests","review","handoff"])assert.ok(ids.includes(id),id);
  assert.ok(ids.indexOf("inventory")<ids.indexOf("implement"));
  assert.ok(ids.indexOf("implement")<ids.indexOf("isolated-tests"));
  assert.ok(ids.indexOf("isolated-tests")<ids.indexOf("review"));
});

test("adds an explicit approval gate for production changes",()=>{
  const result=Planner.plan({request:"انشر التعديل على Production"});
  assert.ok(result.approvals.some(x=>x.id==="production"&&x.approved===false));
  assert.ok(result.approvals.some(x=>x.id==="deployment"&&x.approved===false));
  assert.ok(result.risks.some(x=>x.id==="production"&&x.severity==="high"));
});

test("adds an explicit approval gate for main branch writes",()=>{
  const result=Planner.plan({request:"عدل الفرع main"});
  assert.ok(result.approvals.some(x=>x.id==="main_branch"));
});

test("adds an explicit approval gate for merge requests",()=>{
  const result=Planner.plan({request:"ادمج Pull Request"});
  assert.ok(result.approvals.some(x=>x.id==="merge"));
});

test("adds an explicit approval gate for payments and spending",()=>{
  const result=Planner.plan({request:"اشترك في خدمة مدفوعة وادفع الرسوم"});
  assert.ok(result.approvals.some(x=>x.id==="payment"));
});

test("adds an explicit approval gate for destructive deletion",()=>{
  const result=Planner.plan({request:"احذف قاعدة البيانات نهائيًا"});
  assert.ok(result.approvals.some(x=>x.id==="destructive"));
});

test("does not invent books or libraries when no verified inventory is supplied",()=>{
  const result=Planner.plan({request:"ابحث عن مكتبات برمجية مناسبة للمشروع"});
  assert.equal(result.resources.length,0);
  assert.ok(result.steps.some(x=>x.id==="inventory"));
  assert.match(result.resourcePolicy,/لا تختلق/);
  assert.ok(result.risks.some(x=>x.id==="unverified_resources"));
});

test("keeps supplied resources explicit and never upgrades their verification state",()=>{
  const result=Planner.plan({request:"راجع مكتبات المشروع",availableResources:[
    {name:"lib-a",version:"1.2.0",license:"MIT",verified:false},
    {name:"lib-b",verified:true,source:"manifest"}
  ]});
  assert.equal(result.resources.length,2);
  assert.equal(result.resources[0].verified,false);
  assert.equal(result.resources[1].verified,true);
  assert.equal(result.resources[0].name,"lib-a");
});

test("every plan is planning-only and cannot execute actions",()=>{
  const result=Planner.plan({request:"نفذ تعديل API واختبره"});
  assert.equal(result.executionPolicy,"planning_only");
  assert.equal(result.canExecute,false);
  assert.ok(result.steps.every(x=>!Object.hasOwn(x,"run")&&!Object.hasOwn(x,"execute")));
});

test("creates a dependency chain with verifiable outputs",()=>{
  const result=Planner.plan({request:"راجع مصدر كتب Joker"});
  for(let i=1;i<result.steps.length;i++)assert.deepEqual(result.steps[i].dependsOn,[result.steps[i-1].id]);
  assert.ok(result.steps.every(x=>x.verification&&x.verification.length>0));
});

test("prompt context exposes only safe planning metadata",()=>{
  const result=Planner.plan({request:"انشر على Production"});
  const context=Planner.toPromptContext(result);
  assert.match(context,/planning_only/);
  assert.match(context,/production/);
  assert.doesNotMatch(context,/انشر على Production/);
  assert.match(context,/لا تبدأ أي إجراء محمي/);
});

test("supports the factory API and Arabic normalization",()=>{
  const engine=Planner.create();
  assert.equal(typeof engine.plan,"function");
  assert.equal(engine.version,Planner.version);
  assert.equal(engine.normalize("إدارة ١٢"),"ادارة 12");
});

test("rejects an empty request instead of creating a fabricated plan",()=>{
  assert.throws(()=>Planner.plan({request:"  "}),/طلب واضح/);
});
test("does not create approval gates for explicitly prohibited actions",()=>{
  const result=Planner.plan({request:"كمل تطوير المتجر، ومن غير دمج أو نشر Production دلوقتي"});
  assert.equal(result.approvals.some(x=>["merge","deployment","production"].includes(x.id)),false);
});

test("still requires approval when the user positively requests protected actions",()=>{
  const result=Planner.plan({request:"انشر التعديل على Production وادمج Pull Request"});
  for(const id of ["production","deployment","merge"])assert.ok(result.approvals.some(x=>x.id===id),id);
});
