const test=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..");
function boot(disk){
  const sandbox={Date,Math,Set,Map,JSON,String,Error,Object,Array,RegExp};
  sandbox.localStorage=disk;sandbox.globalThis=sandbox;
  for(const file of ["joker-memory.js","joker-evolution-engine.js"])vm.runInNewContext(fs.readFileSync(path.join(root,file),"utf8"),sandbox,{filename:file});
  return {memory:sandbox.JokerMemory.create({storage:disk}),engine:sandbox.JokerEvolutionEngine.create({memory:sandbox.JokerMemory.create({storage:disk}),now:()=>1700000000000})};
}
function durableStore(){const map=new Map();return {getItem:k=>map.has(k)?map.get(k):null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};}
test("invent a skill, persist it in existing Joker memory, restart, and reuse it on a second hard task",()=>{
  const disk=durableStore();
  const first=boot(disk);
  assert.deepEqual(first.engine.listSkills(),[]);
  const invented=first.engine.inventSkill({
    name:"Project Brief Decomposer",
    purpose:"Classify complex project requirements and convert each into a testable acceptance check.",
    sourceTask:"Plan a secure multi-user marketplace release.",
    examples:[
      {label:"security",input:"Protect customer accounts, encrypt private records, validate access permissions, prevent unauthorized data exposure."},
      {label:"data",input:"Persist orders and inventory records, preserve data consistency, recover backups, prevent duplicate transactions."},
      {label:"experience",input:"Make mobile navigation accessible, simplify checkout forms, provide clear error messages and loading feedback."},
      {label:"reliability",input:"Handle network failures, retry safe requests, monitor service health, recover gracefully after interruption."}
    ]
  });
  assert.equal(invented.name,"Project Brief Decomposer");
  assert.ok(disk.getItem("joker.memory.v1"),"skill must be stored in the project's existing durable memory key");
  assert.match(disk.getItem("joker.memory.v1"),/JOKER_EVOLUTION_SKILL::/);
  const restarted=boot(disk);
  assert.equal(restarted.engine.listSkills().length,1,"skill must survive a fresh engine and memory instance");
  const secondTask="The clinic portal must restrict patient files to authorized clinicians. "+
    "Appointment and billing records must be backed up and protected against duplicate charges. "+
    "The phone interface needs readable forms and clear validation feedback. "+
    "The service must recover safely after temporary network interruptions.";
  const applied=restarted.engine.useSkill("Project Brief Decomposer",secondTask);
  assert.equal(applied.usedPersistedSkill,true);
  assert.deepEqual(Array.from(applied.items,x=>x.category),["security","data","experience","reliability"]);
  assert.equal(applied.summary.classified,4);
  assert.ok(applied.items.every(x=>x.acceptanceCheck.includes("تحقق من تنفيذ")));
  assert.equal(restarted.engine.listSkills()[0].uses,1,"skill usage must also be persisted");
});
test("does not invent a skill when examples are too weak",()=>{
  const {engine}=boot(durableStore());
  assert.throws(()=>engine.inventSkill({name:"weak",purpose:"x",examples:[{label:"one",input:"a"}]}));
  assert.deepEqual(engine.listSkills(),[]);
});
