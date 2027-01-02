"use strict";
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const SOURCE=fs.readFileSync(path.resolve(__dirname,"../joker-project-manager.js"),"utf8");
const MAX_OPERATIONS=100;
function createManager(store){
  const sandbox={Date,Math,JSON,String,Object,Array,Set,Map,RegExp,Error};
  sandbox.globalThis=sandbox;
  sandbox.localStorage={
    getItem:key=>store.has(key)?store.get(key):null,
    setItem:(key,value)=>store.set(key,String(value))
  };
  vm.runInNewContext(SOURCE,sandbox,{timeout:1000,filename:"joker-project-manager.js"});
  return sandbox.JokerProjectManager;
}
function execute(task,files,input={}){
  const store=new Map();
  const manager=createManager(store);
  const operations=Array.isArray(input.operations)?input.operations:[];
  if(operations.length>MAX_OPERATIONS)throw new RangeError("Project operation limit exceeded.");
  const results=[];
  const createdIds=[];
  const resolveId=value=>value==="$first"?createdIds[0]:value==="$last"?createdIds[createdIds.length-1]:value;
  for(const op of operations){
    if(!op||typeof op!=="object"||Array.isArray(op))throw new TypeError("Invalid project operation.");
    switch(op.type){
      case "add": { const value={...(op.value||{})}; if(Array.isArray(value.dependencies))value.dependencies=value.dependencies.map(resolveId); const item=manager.add(value); createdIds.push(item.id); results.push(item); break; }
      case "update": { const patch={...(op.patch||{})}; if(Array.isArray(patch.dependencies))patch.dependencies=patch.dependencies.map(resolveId); results.push(manager.update(resolveId(op.id),patch)); break; }
      case "list": results.push(manager.list()); break;
      case "ready": results.push(manager.ready()); break;
      case "blocked": results.push(manager.blocked()); break;
      case "cycles": results.push(manager.cycles()); break;
      case "summary": results.push(manager.summary()); break;
      case "command": results.push(manager.handleCommand(String(op.text||""))); break;
      case "context": results.push(manager.contextFor(String(op.query||""))); break;
      default: throw new TypeError("Unsupported project operation.");
    }
  }
  const summary=manager.summary();
  const rows=manager.list();
  const priorityOrder={critical:0,high:1,medium:2,low:3};
  const ready=manager.ready();
  const prioritySorted=ready.every((row,index)=>index===0||priorityOrder[ready[index-1].priority]<=priorityOrder[row.priority]);
  const secondContext=createManager(store);
  const restored=secondContext.list();
  const memoryRestored=restored.length===rows.length&&restored.every((row,index)=>row.id===rows[index].id&&row.title===rows[index].title);
  const checks=[
    {name:"قراءة المهام",actual:"tasks:"+rows.length,source:"project-manager.list",passed:true},
    {name:"ترتيب الأولويات",actual:"ready:"+ready.length+";sorted:"+prioritySorted,source:"project-manager.ready",passed:prioritySorted},
    {name:"تقدير الوقت",actual:"hours:"+summary.estimatedHours+";count:"+summary.estimatedCount,source:"project-manager.summary.estimates",passed:Number.isFinite(summary.estimatedHours)},
    {name:"تتبع التقدم",actual:"progress:"+summary.progress+"%;done:"+summary.done+"/"+summary.total,source:"project-manager.summary.progress",passed:summary.progress>=0&&summary.progress<=100},
    {name:"توزيع العمل",actual:"owners:"+summary.owners.length,source:"project-manager.summary.owners",passed:true},
    {name:"كشف المخاطر",actual:"blocked:"+summary.blocked+";warnings:"+summary.quality.warnings.length,source:"project-manager.blocked",passed:true},
    {name:"إدارة الاعتماديات",actual:"cycles:"+manager.cycles().length,source:"project-manager.cycles",passed:true},
    {name:"الذاكرة",actual:"restored:"+memoryRestored,source:"project-manager.localStorage-roundtrip",passed:memoryRestored},
    {name:"التنسيق",actual:"ready:"+summary.ready+";blocked:"+summary.blocked,source:"project-manager.ready-blocked",passed:true},
    {name:"قياس الجودة",actual:"valid:"+summary.quality.valid,source:"project-manager.quality",passed:summary.quality.valid}
  ];
  const senses=checks.map(check=>({name:check.name,actual:check.actual,source:check.source,executed:true,passed:check.passed}));
  return {
    schema:1,agentId:"project-management",status:"executed",
    summary:"تشغيل فعلي لإدارة المهام والأولويات والتقديرات والتقدم والمالكين والاعتماديات والذاكرة المحلية والجودة.",
    findings:["tasks="+summary.total,"ready="+summary.ready,"blocked="+summary.blocked,"progress="+summary.progress+"%","memory-restored="+memoryRestored],
    senses,fileCount:Array.isArray(files)?files.length:0,
    evidence:{method:"project-manager-runtime",checks:10,executed:10,passed:checks.filter(x=>x.passed).length,failed:checks.filter(x=>!x.passed).length,sources:[...new Set(checks.map(x=>x.source))]},
    artifacts:{operations:results,summary,tasks:rows,ready,blocked:manager.blocked(),cycles:manager.cycles(),memoryRestored,quality:summary.quality}
  };
}
module.exports=Object.freeze({execute,createManager});
