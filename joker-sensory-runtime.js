(function(root,factory){
"use strict";
const api=factory(root);
root.JokerSensoryRuntime=api;
if(typeof module==="object"&&module.exports)module.exports=api;
if(root.document)api.install();
})(globalThis,function(root){
"use strict";
const CHANNELS=["visual","audio","interaction","spatial","motion","physics","memory","language","timing","quality","network","identity","privacy","deployment","environment","domain"];
const MAX_EVENTS=300,KEY="joker.sensory.telemetry.v1",PROOF_KEY="joker.sensory.proofs.v1";
const SENSE_RULES=[
["memory",/ذاكرة|استرجاع|حفظ|مقاطع|أنواع|مناخ/i],
["timing",/وقت|توقيت|إيقاع|زمن|قياس التوقيت|سماع التوقيت/i],
["language",/فهم|تعليمات|تعبير|مواصفات|اللغة|كلام/i],
["audio",/ودن|صوت|سماع|نغم|تردد|ضوضاء/i],
["interaction",/لمس|ملمس|تفاعل|ضغط|سحب/i],
["spatial",/مكان|موقع|إحداث|اتجاه|مساف|مسار|تضاريس|أبعاد|عمق|خرائط|عوائق/i],
["visual",/عين|رؤي|مشهد|لون|تفاصيل|فرو|تشريح|هيكل|واجهة|عيوب|إضاءة|سطح|لافت/i],
["environment",/طقس|بيئة|فصول|مطر|ثلج|رياح|خامات|مواد/i],
["motion",/حرك|وضعيات|مفاصل/i],
["physics",/فيزياء|توازن|انعكاس|تصادم/i],
["deployment",/نشر|إصدار|Production|deployment/i],
["network",/شبكة|مزود|اتصال|مفاتيح/i],
["identity",/هوية|موظفين|صلاحيات/i],
["privacy",/خصوصية|بيانات|أسرار/i],
["quality",/جودة|فحص|اعتماد|اختبار|أداء|دقة|أخطاء|سلامة/i]
];
const state={installed:false,agents:[],events:[],counts:Object.create(null),proofs:Object.create(null),checks:new Map(),listeners:new Set(),cleanup:[],fetchWrapped:false};
function registry(){return root.JokerSensoryRegistry?.getData?.()||null;}
function loadPersisted(){
 try{
  const a=JSON.parse(root.localStorage?.getItem(KEY)||"[]");
  if(!Array.isArray(a))return;
  state.events=a.filter(e=>e&&CHANNELS.includes(e.channel)&&Array.isArray(e.targets)&&e.meta&&typeof e.meta==="object").slice(-MAX_EVENTS);
  state.counts=Object.create(null);
  for(const event of state.events)for(const target of event.targets){
   if(!target||typeof target.agentId!=="string"||typeof target.sense!=="string")continue;
   const agent=state.agents.find(a=>a.id===target.agentId);
   if(!agent?.senses.some(s=>s.name===target.sense))continue;
   const id=target.agentId+"::"+target.sense;
   state.counts[id]=(state.counts[id]||0)+1;
  }
 }catch(_){}
 // Official proofs are deliberately not restored from browser storage.
 // Client-controlled localStorage is untrusted and cannot establish independent review.
 state.proofs=Object.create(null);
 try{root.localStorage?.removeItem(PROOF_KEY);}catch(_){}
}
function safeMeta(meta){meta=meta&&typeof meta==="object"?meta:{};const out={};for(const k of ["status","code","durationMs","route","task","source","result","count","agentId","sense","channel","expected","actual","element","event"]){const v=meta[k];if(["string","number","boolean"].includes(typeof v)){const s=typeof v==="string"?v.slice(0,100):v;if(k!=="route"||!/[?&#]/.test(String(s)))out[k]=s;}}return out;}
function classify(sense){const name=String(sense?.name||"");for(const [channel,re] of SENSE_RULES)if(re.test(name))return channel;return "domain";}
function refreshAgents(){const data=registry();state.agents=Array.isArray(data?.agents)?data.agents.map(a=>({id:a.id,name:a.name,role:a.role,senses:(a.senses||[]).map(s=>({name:s.name,channel:classify(s),status:s.status==="verified"&&typeof s.evidence==="string"&&s.evidence.trim()?"verified":"planned_not_tested",evidence:s.status==="verified"&&typeof s.evidence==="string"&&s.evidence.trim()?s.evidence:null}))})):[];return state.agents;}
function emit(event){for(const fn of state.listeners){try{fn(event);}catch(_){}}}
function record(channel,meta){
 if(!CHANNELS.includes(channel))return null;
 const payload=safeMeta(meta),now=Date.now(),targets=[];
 for(const agent of state.agents){if(payload.agentId&&payload.agentId!==agent.id)continue;if(!payload.agentId&&channel==="interaction"&&agent.id!=="joker")continue;for(const sense of agent.senses){if(!payload.agentId||!payload.sense)continue;if(payload.sense&&payload.sense!==sense.name)continue;if((channel==="domain"&&payload.agentId&&payload.sense)||sense.channel===channel||(channel==="quality"&&["quality","network","identity","privacy","deployment"].includes(sense.channel))){const id=agent.id+"::"+sense.name;state.counts[id]=(state.counts[id]||0)+1;targets.push({agentId:agent.id,sense:sense.name,count:state.counts[id]});}}}
 const event={channel,at:now,meta:payload,targets};state.events.push(event);if(state.events.length>MAX_EVENTS){const removed=state.events.shift();for(const target of removed.targets){const id=target.agentId+"::"+target.sense;state.counts[id]=Math.max(0,(state.counts[id]||0)-1);}}
 try{root.localStorage?.setItem(KEY,JSON.stringify(state.events));}catch(_){}
 emit(event);return event;
}
function observe(type,meta){return record(type,meta);}
function proofId(agentId,sense){return agentId+"::"+sense;}
function registerCheck(agentId,sense,check){
 const agent=state.agents.find(a=>a.id===agentId);
 if(!agent||!agent.senses.some(s=>s.name===sense)||typeof check!=="function")throw new TypeError("Unknown agent/sense or invalid check");
 state.checks.set(proofId(agentId,sense),check);
 return ()=>state.checks.delete(proofId(agentId,sense));
}
async function runCheck(agentId,sense){
 const id=proofId(agentId,sense),check=state.checks.get(id);
 if(!check)return {passed:false,reason:"no_functional_check_registered"};
 let result;
 try{result=await check();}catch(error){return {passed:false,reason:"check_threw",message:String(error?.message||error).slice(0,160)};}
 const valid=result&&result.passed===true&&typeof result.expected==="string"&&typeof result.actual==="string"&&result.expected===result.actual&&typeof result.source==="string"&&result.source.length>0;
 if(!valid)return {passed:false,reason:"functional_assertion_failed",diagnostic:result&&typeof result==="object"?{source:result.source||null,expected:result.expected||null,actual:result.actual||null,details:result.details||null}:null};
 // A browser-side assertion is only a candidate. Official verification requires an independently
 // reviewed evidence bundle; client code must never write the official verified-proof store.
 return {passed:false,candidate:true,reason:"independent_evidence_review_required",agentId,sense,source:result.source,expected:result.expected,actual:result.actual,details:typeof result.details==="string"?result.details.slice(0,300):""};
}
function executeSense(senseId,input){
 const apiHandlers=typeof require==="function"?require("./joker-api-21-handlers.js").API_21_HANDLERS:root.API_21_HANDLERS;
 const unbuilt=typeof require==="function"?require("./joker-unbuilt-22-handlers.js").UNBUILT_22_HANDLERS:root.UNBUILT_22_HANDLERS;
 const localHandlers=typeof require==="function"?require("./lib/joker-local-sense-handlers.js").LOCAL_SENSE_HANDLERS:root.JokerLocalSenseHandlers;
 const handler=localHandlers?.[senseId]||apiHandlers?.[senseId]||unbuilt?.[senseId];
 if(typeof handler!=="function")throw new Error("Unknown or unavailable sensory handler: "+senseId);
 return handler(input);
}
function snapshot(){return Object.freeze({installed:state.installed,agentCount:state.agents.length,senseCount:state.agents.reduce((n,a)=>n+a.senses.length,0),events:state.events.length,telemetryCounts:{...state.counts},verifiedCount:state.agents.reduce((n,a)=>n+a.senses.filter(s=>s.status==="verified"&&typeof s.evidence==="string"&&s.evidence.length>0).length,0),channels:CHANNELS.slice()});}
function forAgent(id){const agent=state.agents.find(a=>a.id===id);if(!agent)return null;return {id:agent.id,name:agent.name,senses:agent.senses.map(s=>({name:s.name,channel:s.channel,count:state.counts[agent.id+"::"+s.name]||0,status:s.status,evidence:s.evidence}))};}
function subscribe(fn){if(typeof fn!=="function")return()=>{};state.listeners.add(fn);return()=>state.listeners.delete(fn);}
function listen(target,type,fn,opts){if(!target?.addEventListener)return;target.addEventListener(type,fn,opts);state.cleanup.push(()=>target.removeEventListener(type,fn,opts));}
function install(){
 if(state.installed)return api;
 refreshAgents();loadPersisted();
 if(!root.document)return api;
 if(!root.JokerLocalSenseHandlers && typeof root.document.createElement==="function" && root.document.head && typeof root.document.head.appendChild==="function"){const localScript=root.document.createElement("script");localScript.src="./lib/joker-local-sense-handlers.js";localScript.async=true;root.document.head.appendChild(localScript);}
 if(!root.UNBUILT_22_HANDLERS && typeof root.document.createElement==="function" && root.document.head && typeof root.document.head.appendChild==="function"){const handlerScript=root.document.createElement("script");handlerScript.src="./joker-unbuilt-22-handlers.js";handlerScript.async=true;root.document.head.appendChild(handlerScript);}
 if(!registry()){if(typeof root.document.createElement!=="function" || !root.document.head || typeof root.document.head.appendChild!=="function")return api;const script=root.document.createElement("script");script.src="./joker-sensory-registry.js";script.onload=()=>{refreshAgents();loadPersisted();state.installed=true;installObservers();};root.document.head.appendChild(script);return api;}
 state.installed=true;installObservers();return api;
}
function installObservers(){
 if(state.observersInstalled)return;state.observersInstalled=true;
 listen(root,"error",e=>record("quality",{source:"window.error",code:e?.message?"runtime_error":"resource_error"}),true);
 listen(root,"unhandledrejection",()=>record("quality",{source:"unhandledrejection",code:"promise_rejection"}));
 listen(root,"online",()=>record("network",{source:"navigator",status:"online"}));
 listen(root,"offline",()=>record("network",{source:"navigator",status:"offline"}));
 listen(root.document,"visibilitychange",()=>record("timing",{source:"visibility",status:root.document.hidden?"hidden":"visible"}));
 listen(root.document,"click",e=>record("interaction",{source:"dom.click",result:e?.target?.tagName||"element"}),true);
 listen(root.document,"pointerup",e=>record("interaction",{source:"pointer",result:e?.pointerType||"pointer"}),true);
 listen(root,"resize",()=>record("spatial",{source:"viewport.resize"}));
 listen(root,"storage",e=>record("memory",{source:"storage",result:e?.key||"storage"}));
 // The Joker place sense is the active app route, not geographic GPS.
 const recordRoute=()=>{
  const route=root.location?.pathname||"";
  if(!(route.endsWith("/home.html")||route.endsWith("/chat.html")))return;
  record("spatial",{agentId:"joker",sense:"المكان",source:"joker.route.pathname",route,expected:"active Joker app route",actual:route,status:"observed"});
 };
 recordRoute();
 listen(root,"pageshow",recordRoute);
 listen(root,"popstate",recordRoute);
 listen(root,"hashchange",recordRoute);
 // Measure a real pointer drag in the chat composer; no coordinates or text retained.
 if(root.location?.pathname?.endsWith("/chat.html")){
  let start=null;
  listen(root.document,"pointerdown",e=>{if(e.target?.closest?.("#composer"))start={id:e.pointerId,x:e.clientX,y:e.clientY};},true);
  listen(root.document,"pointercancel",()=>{start=null;},true);
  listen(root.document,"pointerup",e=>{if(!start||start.id!==e.pointerId)return;
   const distance=Math.round(Math.hypot(e.clientX-start.x,e.clientY-start.y));start=null;
   if(distance>=8)record("motion",{agentId:"joker",sense:"الحركة",source:"joker.composer.drag",expected:"pointer displacement",actual:distance+" px",status:"observed"});
  },true);
 }
 // Check actual composer geometry against the viewport, not a physics simulation.
 if(root.location?.pathname?.endsWith("/chat.html")){
  const geometry=()=>{const el=root.document.getElementById("composer");if(!el)return;
   const r=el.getBoundingClientRect(),inside=r.width>0&&r.height>0&&r.left>=0&&r.top>=0&&r.right<=root.innerWidth&&r.bottom<=root.innerHeight;
   record("physics",{agentId:"joker",sense:"التوازن والفيزياء",source:"joker.composer.viewport",expected:"composer inside viewport",actual:inside?"inside":"outside",status:inside?"observed":"mismatch"});
  };
  if(root.document.readyState==="loading")listen(root.document,"DOMContentLoaded",geometry,{once:true});else geometry();
  listen(root,"resize",geometry);
 }
 // Joker's location sense: compare the real chat route with its mounted composer.
 if(root.location?.pathname?.endsWith("/chat.html")){
  const check=()=>{const path=root.location.pathname, composer=root.document.getElementById("composer");
   const actual=!!composer&&composer.isConnected;
   record("spatial",{agentId:"joker",sense:"المكان",source:"chat.route",route:path,expected:"chat composer mounted",actual:String(actual),status:actual?"observed":"mismatch"});
  };
  if(root.document.readyState==="loading")listen(root.document,"DOMContentLoaded",check,{once:true});else check();
 }
 if(!state.fetchWrapped&&typeof root.fetch==="function"){
  const original=root.fetch.bind(root);
  root.fetch=function(...args){const started=Date.now();const url=typeof args[0]==="string"?args[0]:args[0]?.url||"";let route="";try{route=new URL(String(url),root.location?.href||"http://localhost/").pathname.slice(0,100);}catch(_){route=String(url).split("?")[0].slice(0,100);}return original(...args).then(response=>{record("network",{source:"fetch",route,status:response.status,durationMs:Date.now()-started});return response;},error=>{record("network",{source:"fetch",route,code:"network_error",durationMs:Date.now()-started});throw error;});};
  state.cleanup.push(()=>{root.fetch=original;});state.fetchWrapped=true;
 }
}
function destroy(){for(const fn of state.cleanup.splice(0)){try{fn();}catch(_){}}state.installed=false;state.observersInstalled=false;state.fetchWrapped=false;}
refreshAgents();
const recent=()=>state.events.map(e=>({channel:e.channel,at:e.at,meta:{...e.meta},targets:e.targets.map(t=>({...t}))}));
const api={install,record,observe,snapshot,forAgent,subscribe,destroy,recent,registerCheck,runCheck,executeSense,channels:CHANNELS.slice()};
return Object.freeze(api);
});
