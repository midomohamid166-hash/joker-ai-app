const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");

function loadBrain(){
  const values=new Map();
  const storage={
    getItem(key){return values.has(key)?values.get(key):null;},
    setItem(key,value){values.set(key,String(value));},
    removeItem(key){values.delete(key);}
  };
  const sandbox={localStorage:storage,Date,Math,Set,Map,JSON,String,Error,Object,Array,RegExp};
  sandbox.globalThis=sandbox;
  for(const file of ["joker-understanding.js","joker-memory.js","joker-planning.js","joker-central-brain.js"]){
    vm.runInNewContext(fs.readFileSync(path.join(__dirname,"..",file),"utf8"),sandbox,{filename:file});
  }
  const memory=sandbox.JokerMemory.create({storage,now:(()=>{let n=1000;return()=>++n;})()});
  const central=sandbox.JokerCentralBrain.create({
    understanding:sandbox.JokerUnderstanding,
    memory,
    planning:sandbox.JokerPlanning
  });
  return {central,memory,sandbox};
}

test("one multi-turn conversation flows through understanding, memory retrieval, and planning",()=>{
  const {central,memory}=loadBrain();
  memory.rememberProjectSnapshot({
    project:"Joker AI مشروع متكامل.",
    decisions:[
      {key:"store",text:"اتفقنا أن متجر Joker متجر رقمي للألعاب والتطبيقات والبرامج. المرحلة التجريبية ببيانات وأسعار وهمية ولا يوجد دفع حقيقي. ممنوع تعديل main أو Production أو الدمج أو النشر دون موافقة صريحة."},
      {key:"quality",text:"يجب جرد الملفات والمكتبات الموجودة فعليًا، ثم بناء الوظائف المتفق عليها واختبارها قبل التسليم."}
    ]
  });
  const conversation=[
    {role:"user",content:"خلينا نراجع اتفاق تطوير المتجر الرقمي في Joker."},
    {role:"assistant",content:"المتجر رقمي، والمرحلة الحالية تجريبية دون مدفوعات حقيقية."},
    {role:"user",content:"طيب كمل الموضوع ده لتطوير متجر Joker الرقمي. راجع ملفات ومكتبات المتجر، ورتب تطوير الوظائف واختبرها، ومن غير دمج أو نشر Production دلوقتي."}
  ];
  const result=central.process({messages:conversation});
  assert.equal(result.engines.join(","),"understanding,memory,planning");
  assert.equal(result.understanding.intent,"continue");
  assert.equal(result.understanding.domain,"store");
  assert.equal(result.understanding.hasReference,true);
  assert.match(result.memory.context,/متجر Joker متجر رقمي/);
  assert.match(result.memory.context,/لا يوجد دفع حقيقي/);
  assert.equal(result.planning.objective,conversation[2].content);
  assert.equal(result.planning.domain,"store");
  const ids=result.planning.steps.map(step=>step.id);
  for(const id of ["inventory","verify-resources","design-plan","implement","isolated-tests","review","handoff"])assert.ok(ids.includes(id),id);
  assert.ok(ids.indexOf("inventory")<ids.indexOf("implement"));
  assert.ok(ids.indexOf("implement")<ids.indexOf("isolated-tests"));
  assert.ok(ids.indexOf("isolated-tests")<ids.indexOf("review"));
  assert.equal(result.planning.approvals.some(item=>["merge","deployment","production"].includes(item.id)),false);
  assert.equal(result.executionPolicy,"planning_only");
  assert.equal(result.canExecute,false);
  assert.match(result.promptContext,/مؤشرات فهم Joker/);
  assert.match(result.promptContext,/سياق ذاكرة Joker المسترجع/);
  assert.match(result.promptContext,/خطة Joker المقترحة/);
});

test("conversation history resolves a short follow-up without changing the user's current request",()=>{
  const {central}=loadBrain();
  const result=central.process({messages:[
    {role:"user",content:"عايز أراجع متجر Joker الرقمي"},
    {role:"assistant",content:"نراجع المتجر الرقمي."},
    {role:"user",content:"طيب كمل ده"}
  ]});
  assert.equal(result.understanding.intent,"continue");
  assert.equal(result.understanding.domain,"store");
  assert.equal(result.planning.objective,"طيب كمل ده");
});

test("the chat page loads and invokes the central brain, then forwards its context to the API",()=>{
  const html=fs.readFileSync(path.join(__dirname,"..","chat.html"),"utf8");
  assert.ok(html.indexOf('<script src="./joker-understanding.js"></script>')>=0);
  assert.ok(html.indexOf('<script src="./joker-planning.js"></script>')>=0);
  assert.ok(html.indexOf('<script src="./joker-central-brain.js"></script>')>=0);
  assert.match(html,/jokerCentralBrain\?\.process\(\{messages/);
  assert.match(html,/centralContext:centralResult\?\.promptContext/);
  assert.match(html,/central_context:typeof centralContext/);
});

test("the chat API adds the central context as advisory system context",()=>{
  const api=fs.readFileSync(path.join(__dirname,"..","api","chat.js"),"utf8");
  assert.match(api,/body\.central_context/);
  assert.match(api,/centralResult\.promptContext/);
  assert.match(api,/persona \+ centralInstruction/);
});
