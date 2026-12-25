(function(root){
  "use strict";
  const VERSION=1, MAX_ITEMS=100, MAX_TEXT=1200;
  const clamp=n=>Math.max(1,Math.min(5,Number.isFinite(Number(n))?Math.round(Number(n)):3));
  const clean=s=>String(s??"").trim().slice(0,MAX_TEXT);
  function normalize(input){
    if(!input||typeof input!=="object") throw Error("بيانات الفرصة غير صالحة");
    const problem=clean(input.problem), audience=clean(input.audience);
    if(problem.length<8) throw Error("اكتب المشكلة بتفصيل أوضح (8 أحرف على الأقل)");
    if(audience.length<2) throw Error("حدد الفئة المستفيدة");
    const sources=(Array.isArray(input.sources)?input.sources:[]).slice(0,8).map(s=>{
      const title=clean(s?.title), notes=clean(s?.notes), raw=clean(s?.url);
      let url="";
      if(raw){try{const u=new URL(raw);if(!["https:","http:"].includes(u.protocol))throw 0;url=u.href;}catch{throw Error("رابط المصدر يجب أن يبدأ بـ http أو https");}}
      if(!title&&!url&&!notes) return null;
      if(!title||!url) throw Error("كل مصدر يحتاج عنوانًا ورابطًا صحيحًا");
      return {title,url,notes};
    }).filter(Boolean);
    const scores={impact:clamp(input.impact),frequency:clamp(input.frequency),urgency:clamp(input.urgency),feasibility:clamp(input.feasibility),novelty:clamp(input.novelty)};
    const score=Math.round((scores.impact*25+scores.frequency*20+scores.urgency*15+scores.feasibility*25+scores.novelty*15)/5);
    return {problem,audience,scores,score,sources,evidence:sources.length?"sources-added":"hypothesis",createdAt:input.createdAt||new Date().toISOString()};
  }
  function create(input){
    const item=normalize(input);
    return Object.freeze({...item,id:"opp-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8),status:"candidate",version:VERSION});
  }
  function rank(items){
    if(!Array.isArray(items)) return [];
    return items.slice().sort((a,b)=>(Number(b.score)||0)-(Number(a.score)||0)||String(a.createdAt).localeCompare(String(b.createdAt)));
  }
  function transition(item,next){
    const allowed={candidate:["researching","paused"],researching:["candidate","prototype","paused"],prototype:["researching","review","paused"],review:["prototype","approved","paused"],approved:["archived"],paused:["candidate","researching","archived"],archived:[]};
    if(!item||!allowed[item.status]?.includes(next)) throw Error("انتقال الحالة غير مسموح");
    return {...item,status:next,updatedAt:new Date().toISOString()};
  }
  function summarize(item){
    return {id:item.id,score:item.score,evidence:item.evidence,status:item.status,problem:item.problem,audience:item.audience,sources:(item.sources||[]).length};
  }
  root.JokerDiscovery=Object.freeze({create,normalize,rank,transition,summarize,MAX_ITEMS});
})(globalThis);
