(function(root){
  "use strict";
  const PREFIX="JOKER_EVOLUTION_SKILL::";
  function create(options){
    options=options||{};
    const memory=options.memory||(root.JokerMemory&&root.JokerMemory.create());
    const now=options.now||(()=>Date.now());
    if(!memory||typeof memory.remember!=="function"||typeof memory.list!=="function")throw new Error("Joker Evolution needs the existing JokerMemory store.");
    const clean=s=>String(s==null?"":s).replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim().slice(0,3000);
    const stop=new Set(["على","من","في","إلى","عن","مع","هذا","هذه","التي","الذي","أن","إن","هو","هي","the","and","for","with","from","that","this"]);
    const words=s=>(clean(s).toLocaleLowerCase().match(/[\p{L}\p{N}]{2,}/gu)||[]).filter(w=>!stop.has(w));
    const unique=a=>Array.from(new Set(a));
    function records(){return memory.list(100).filter(x=>x.text.startsWith(PREFIX)).map(x=>{try{return {record:x,skill:JSON.parse(x.text.slice(PREFIX.length))}}catch(_){return null}}).filter(Boolean);}
    function listSkills(){const seen=new Set(),out=[];for(const x of records()){if(!seen.has(x.skill.name)){seen.add(x.skill.name);out.push({id:x.skill.id,name:x.skill.name,purpose:x.skill.purpose,uses:x.skill.uses||0,createdAt:x.skill.createdAt})}}return out;}
    function inventSkill(input){
      if(!input||!clean(input.name)||!clean(input.purpose)||!Array.isArray(input.examples)||input.examples.length<2)throw new Error("A skill needs a name, purpose, and at least two examples.");
      const categories={};
      for(const ex of input.examples){const label=clean(ex&&ex.label),sample=clean(ex&&ex.input);if(!label||!sample)continue;const bucket=categories[label]||(categories[label]={keywords:[],examples:0});bucket.keywords=unique(bucket.keywords.concat(words(sample))).slice(0,40);bucket.examples++;}
      const usable=Object.entries(categories).filter(([,v])=>v.keywords.length>=2);
      if(usable.length<2)throw new Error("Not enough distinct examples to generalize a reusable skill.");
      const skill={id:"skill-"+now().toString(36)+"-"+words(input.name).join("-").slice(0,24),name:clean(input.name),purpose:clean(input.purpose),sourceTask:clean(input.sourceTask||"unspecified"),createdAt:now(),uses:0,method:"learned-keyword-overlap-classifier",categories:Object.fromEntries(usable)};
      const prior=records().filter(x=>x.skill.name===skill.name);prior.forEach(x=>memory.remove(x.record.id));
      const saved=memory.remember(PREFIX+JSON.stringify(skill));
      if(!saved)throw new Error("The existing Joker memory store could not persist the new skill.");
      return JSON.parse(JSON.stringify(skill));
    }
    function useSkill(name,task){
      const found=records().find(x=>x.skill.name===clean(name));
      if(!found)throw new Error("Skill not found in persistent Joker memory: "+clean(name));
      const skill=found.skill;
      const sentences=clean(task).split(/(?<=[.!؟?؛;])\s+|\n+/).map(clean).filter(Boolean);
      const items=sentences.map(sentence=>{const ws=unique(words(sentence));let best=null,bestScore=0;for(const [label,rule] of Object.entries(skill.categories)){const hits=ws.filter(w=>rule.keywords.includes(w)).length;const score=hits/Math.max(1,Math.min(ws.length,rule.keywords.length));if(hits&&score>bestScore){best={label,hits,score:Number(score.toFixed(3))};bestScore=score;}}return {requirement:sentence,category:best?best.label:"unclassified",confidence:best?best.score:0,acceptanceCheck:"تحقق من تنفيذ المتطلب واختبره: "+sentence};});
      skill.uses=(skill.uses||0)+1;
      const updated=memory.remember(PREFIX+JSON.stringify(skill));
      if(!updated)throw new Error("Skill was used but its updated usage count could not be persisted.");
      memory.remove(found.record.id);
      return {skill:skill.name,usedPersistedSkill:true,items,summary:{total:items.length,classified:items.filter(x=>x.category!=="unclassified").length,unclassified:items.filter(x=>x.category==="unclassified").length}};
    }
    return Object.freeze({inventSkill,useSkill,listSkills,storageKey:"joker.memory.v1"});
  }
  const api=Object.freeze({create,prefix:PREFIX});
  root.JokerEvolutionEngine=api;
  if(typeof module==="object"&&module.exports)module.exports=api;
})(globalThis);
