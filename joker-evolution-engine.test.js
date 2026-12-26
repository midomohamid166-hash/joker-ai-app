const test=require("node:test");
const assert=require("node:assert/strict");
const {create,storageKey}=require("./joker-evolution-engine.js");

function durableStore(){
  const data=new Map();
  return {getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k),has:k=>data.has(k)};
}

test("Joker invents a reusable skill, persists it, restarts, and applies it to a second hard task",()=>{
  const disk=durableStore();
  const firstBoot=create({storage:disk,now:()=>1700000000000});
  assert.deepEqual(firstBoot.listSkills(),[],"the skill must not exist before the challenge");

  // Challenge 1: turn a complex product brief into a reusable risk/requirement triage method.
  const invented=firstBoot.inventSkill({
    name:"Project Brief Decomposer",
    purpose:"Classify requirements from a new project brief and turn each into a verifiable acceptance check.",
    sourceTask:"Design a safe release plan for a multi-user marketplace with private customer data.",
    examples:[
      {label:"security",input:"Protect customer accounts, encrypt private records, validate access permissions, prevent unauthorized data exposure."},
      {label:"data",input:"Persist orders and inventory records, preserve data consistency, recover backups, prevent duplicate transactions."},
      {label:"experience",input:"Make mobile navigation accessible, simplify checkout forms, provide clear error messages and loading feedback."},
      {label:"reliability",input:"Handle network failures, retry safe requests, monitor service health, recover gracefully after interruption."}
    ]
  });
  assert.ok(invented.categories.security.keywords.length>=4);
  assert.ok(disk.has(storageKey),"invented skill must be written to durable storage");

  // Simulate a real new process: discard the first engine instance and load from storage.
  const rebooted=create({storage:disk,now:()=>1700000001000});
  assert.equal(rebooted.listSkills().length,1,"skill must survive engine restart");
  assert.equal(rebooted.listSkills()[0].name,"Project Brief Decomposer");

  // Challenge 2: a different domain/project; only the persisted skill is available.
  const result=rebooted.useSkill("Project Brief Decomposer",
    "The clinic portal must restrict patient files to authorized clinicians. "+
    "Appointment and billing records must be backed up and protected against duplicate charges. "+
    "The phone interface needs readable forms and clear validation feedback. "+
    "The service must recover safely after temporary network interruptions.");
  assert.equal(result.usedPersistedSkill,true);
  assert.equal(result.summary.total,4);
  assert.equal(result.summary.classified,4);
  assert.deepEqual(result.items.map(x=>x.category),["security","data","experience","reliability"]);
  assert.ok(result.items.every(x=>x.acceptanceCheck.startsWith("تحقق من تنفيذ")));
  assert.equal(rebooted.listSkills()[0].uses,1);
  assert.equal(disk.has(storageKey),true);
});
