(function(root){
  "use strict";
  const STORE_KEY="joker.evolution.skills.v1";
  const VERSION=1;
  const STOP=new Set(["على","من","في","إلى","عن","مع","هذا","هذه","ذلك","التي","الذي","أن","إن","هو","هي","ثم","أو","و","the","and","for","with","from","that","this","into","must","should"]);
  const clean=s=>String(s==null?"":s).replace(/[\\u0000-\\u001f\\u007f]/g," ").replace(/\\s+/g," ").trim().slice(0,4000);
  const words=s=>(clean(s).toLocaleLowerCase().match(/[\\p{L}\\p{N}]{2,}/gu)||[]).filter(w=>!STOP.has(w));
  const unique=a=>Array.from(new Set(a));
  function create(options){
    options=options||{};
    const storage=options.storage||null;
    const now=options.now||(()=>Date.now());
    function read(){
      try{const x=storage&&JSON.parse(storage.getItem(STORE_KEY)||"null");return x&&x.version===VERSION&&Array.isArray(x.skills)?x.skills:[];}catch(_){return [];}
    }
    function write(skills){
      if(!storage)throw new Error("Joker Evolution requires durable storage.");
      storage.setItem(STORE_KEY,JSON.stringify({version:VERSION,skills:skills.slice(-50)}));
      return true;
    }
    function inventSkill(input){
      if(!input||!clean(input.name)||!clean(input.purpose)||!Array.isArray(input.examples)||input.examples.length<2)throw new Error("A skill needs a name, purpose, and at least two solved examples.");
      const categories={};
      for(const ex of input.examples){
        const label=clean(ex&&ex.label), sample=clean(ex&&ex.input);
        if(!label||!sample)continue;
        const bucket=categories[label]||(categories[label]={keywords:[],examples:0});
        bucket.keywords=unique(bucket.keywords.concat(words(sample))).slice(0,40);
        bucket.examples++;
      }
      const usable=Object.entries(categories).filter(([,v])=>v.keywords.length>=2&&v.examples>0);
      if(usable.length<2)throw new Error("Could not generalize enough distinct patterns to form a reusable skill.");
      const skill={
        id:"skill-"+now().toString(36)+"-"+unique(words(input.name)).join("-").slice(0,24),
        name:clean(input.name),purpose:clean(input.purpose),sourceTask:clean(input.sourceTask||"unspecified"),
        createdAt:now(),uses:0,
        method:"sentence-classification-by-learned-keyword-overlap",
        categories:Object.fromEntries(usable)
      };
      const all=read().filter(s=>s.name!==skill.name);all.push(skill);write(all);
      return JSON.parse(JSON.stringify(skill));
    }
    function useSkill(name, task){
      const skill=read().find(s=>s.name===clean(name));
      if(!skill)throw new Error("Skill not found in persistent memory: "+clean(name));
      const parts=clean(task).split(/(?<=[.!؟?؛;])\\s+|\\n+/).map(clean).filter(Boolean);
      const classified=parts.map(sentence=>{
        const ws=unique(words(sentence));
        let best=null,bestScore=0;
        for(const [label,rule] of Object.entries(skill.categories)){
          const hits=ws.filter(w=>rule.keywords.includes(w)).length;
          const score=hits/Math.max(1,Math.min(ws.length,rule.keywords.length));
          if(hits>=1&&score>bestScore){best={label,hits,score:Number(score.toFixed(3))};bestScore=score;}
        }
        return {requirement:sentence,category:best?best.label:"unclassified",confidence:best?best.score:0,acceptanceCheck:"تحقق من تنفيذ المتطلب التالي واختبره: "+sentence};
      });
      const current=read(),idx=current.findIndex(s=>s.id===skill.id);
      if(idx>=0){current[idx].uses=(current[idx].uses||0)+1;write(current);}
      return {skill:skill.name,usedPersistedSkill:true,items:classified,summary:{total:classified.length,classified:classified.filter(x=>x.category!=="unclassified").length,unclassified:classified.filter(x=>x.category==="unclassified").length}};
    }
    return Object.freeze({inventSkill,useSkill,listSkills:()=>read().map(s=>({id:s.id,name:s.name,purpose:s.purpose,uses:s.uses,createdAt:s.createdAt}))});
  }
  root.JokerEvolutionEngine=Object.freeze({create,version:VERSION,storageKey:STORE_KEY});
  if(typeof module!=="undefined"&&module.exports)module.exports=root.JokerEvolutionEngine;
})(typeof globalThis!=="undefined"?globalThis:this);
