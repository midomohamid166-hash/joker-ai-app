"use strict";
const finite=n=>typeof n==="number"&&Number.isFinite(n);
const check=(name,actual,source,passed)=>({name,actual:String(actual),source,executed:true,passed:!!passed});
function pack(agentId,summary,checks,artifacts){return{schema:1,agentId,status:"executed",summary,findings:checks.map(x=>x.name+":"+x.actual),senses:checks,fileCount:0,evidence:{method:"lab-domain-runtime",checks:10,executed:10,passed:checks.filter(x=>x.passed).length,failed:checks.filter(x=>!x.passed).length},artifacts};}
function animator(input={}){
 const r=input.rig||{},joints=Array.isArray(r.joints)?r.joints:[],clips=Array.isArray(r.clips)?r.clips:[],limits=Array.isArray(r.jointLimits)?r.jointLimits:[],audio=Array.isArray(r.audioCues)?r.audioCues:[],zones=Array.isArray(r.interactionZones)?r.interactionZones:[],support=Array.isArray(r.supportPolygon)?r.supportPolygon:[],physics=r.physics||{},markers=Array.isArray(r.syncMarkers)?r.syncMarkers:[];
 const hierarchy=joints.length>0&&joints.every(x=>x&&typeof x.id==="string")&&new Set(joints.map(x=>x.id)).size===joints.length&&joints.every(x=>x.parent==null||joints.some(p=>p.id===x.parent));
 const motion=clips.length>0&&clips.every(x=>x&&typeof x.name==="string"&&finite(x.durationMs)&&x.durationMs>0&&finite(x.frames)&&x.frames>1);
 const jointLimits=limits.length>0&&limits.every(x=>x&&typeof x.joint==="string"&&finite(x.min)&&finite(x.max)&&x.min<x.max&&joints.some(j=>j.id===x.joint));
 const audioSync=audio.length>0&&audio.every(x=>x&&typeof x.asset==="string"&&finite(x.atMs)&&x.atMs>=0&&clips.some(c=>x.atMs<=c.durationMs));
 const touch=zones.length>0&&zones.every(x=>x&&finite(x.width)&&finite(x.height)&&x.width>0&&x.height>0);
 const balance=support.length>=2&&finite(r.centerOfMassX)&&r.centerOfMassX>=Math.min(...support)&&r.centerOfMassX<=Math.max(...support);
 const physicsValid=finite(physics.mass)&&physics.mass>0&&finite(physics.gravity)&&physics.gravity>=0&&finite(physics.friction)&&physics.friction>=0&&physics.friction<=1&&Array.isArray(physics.collisions)&&physics.collisions.every(x=>x&&typeof x.a==="string"&&typeof x.b==="string"&&typeof x.result==="boolean");
 const memory=typeof r.motionMemoryId==="string"&&r.motionMemoryId.length>0&&Array.isArray(r.savedClips)&&r.savedClips.length>0;
 const sync=markers.length>0&&markers.every((x,i)=>finite(x.atMs)&&x.atMs>=0&&clips.some(c=>x.atMs<=c.durationMs)&&(i===0||x.atMs>=markers[i-1].atMs));
 const fps=finite(r.targetFps)&&r.targetFps>=24&&finite(r.frameBudgetMs)&&r.frameBudgetMs>0&&r.frameBudgetMs<=1000/r.targetFps;
 const checks=[
  check("رؤية الهيكل","joints:"+joints.length,"animation.rig-hierarchy",hierarchy),
  check("قراءة الحركات","clips:"+clips.length,"animation.clips",motion),
  check("إدراك المفاصل","limits:"+limits.length,"animation.joint-limits",jointLimits),
  check("سماع التوقيت","audio-cues:"+audio.length,"animation.audio-cues",audioSync),
  check("اللمس والتفاعل","zones:"+zones.length,"animation.interaction-zones",touch),
  check("التوازن","center:"+r.centerOfMassX,"animation.balance",balance),
  check("الفيزياء","mass:"+physics.mass+";collisions:"+((physics.collisions||[]).length),"animation.physics",physicsValid),
  check("ذاكرة الحركات","memory:"+r.motionMemoryId,"animation.motion-memory",memory),
  check("مزامنة الإيقاع","markers:"+markers.length,"animation.sync-markers",sync),
  check("فحص الأداء","fps:"+r.targetFps+";budget:"+r.frameBudgetMs,"animation.performance",fps)
 ];
 return pack("staff-8","محرك تحريك وفحص Rig: تسلسل المفاصل والحركات والحدود والتفاعل والاتزان والفيزياء والذاكرة والمزامنة والأداء.",checks,{joints:joints.length,clips,limits,audio,zones,physics,markers,targetFps:r.targetFps,frameBudgetMs:r.frameBudgetMs});
}
function qa(input={}){
 const r=input.report||{},defects=Array.isArray(r.defects)?r.defects:[],errors=Array.isArray(r.errors)?r.errors:[],interactions=Array.isArray(r.interactions)?r.interactions:[],routes=Array.isArray(r.routes)?r.routes:[],movements=Array.isArray(r.movements)?r.movements:[],physics=Array.isArray(r.physics)?r.physics:[],memory=Array.isArray(r.memorySnapshots)?r.memorySnapshots:[],language=Array.isArray(r.languageChecks)?r.languageChecks:[],timings=Array.isArray(r.timings)?r.timings:[];
 const defectFree=defects.every(x=>x&&x.resolved===true);
 const errorsClear=errors.every(x=>x&&x.handled===true);
 const interactionPass=interactions.length>0&&interactions.every(x=>x&&x.expected===x.actual);
 const routesPass=routes.length>0&&routes.every(x=>x&&x.expected===x.actual);
 const movementPass=movements.length>0&&movements.every(x=>x&&Array.isArray(x.positions)&&x.positions.length>1&&x.positions.every(p=>p&&finite(p.x)&&finite(p.y)));
 const physicsPass=physics.length>0&&physics.every(x=>x&&finite(x.expected)&&finite(x.actual)&&Math.abs(x.expected-x.actual)<=Number(x.tolerance||0));
 const memoryPass=memory.length>0&&memory.every(x=>x&&x.saved===x.restored);
 const languagePass=language.length>0&&language.every(x=>x&&x.expected===x.actual);
 const timingPass=timings.length>0&&timings.every(x=>x&&finite(x.actualMs)&&finite(x.budgetMs)&&x.actualMs<=x.budgetMs);
 const approval=[defectFree,errorsClear,interactionPass,routesPass,movementPass,physicsPass,memoryPass,languagePass,timingPass].every(Boolean);
 const checks=[
  check("رؤية العيوب","defects:"+defects.length+";unresolved:"+defects.filter(x=>!x.resolved).length,"qa.defect-triage",defectFree),
  check("سماع الأخطاء","errors:"+errors.length+";unhandled:"+errors.filter(x=>!x.handled).length,"qa.error-log",errorsClear),
  check("اختبار التفاعل","checks:"+interactions.length,"qa.interaction-traces",interactionPass),
  check("فحص الموقع","routes:"+routes.length,"qa.route-results",routesPass),
  check("تتبع الحركة","traces:"+movements.length,"qa.motion-traces",movementPass),
  check("اختبار الفيزياء","cases:"+physics.length,"qa.physics-tolerances",physicsPass),
  check("استرجاع الذاكرة","snapshots:"+memory.length,"qa.storage-roundtrip",memoryPass),
  check("فحص اللغة","assertions:"+language.length,"qa.localization",languagePass),
  check("قياس التوقيت","samples:"+timings.length,"qa.performance-budget",timingPass),
  check("اعتماد الجودة","approved:"+approval,"qa.release-gate",approval)
 ];
 return pack("staff-10","بوابة مراجعة واختبار شاملة: عيوب وأخطاء وتفاعل ومسارات وحركة وفيزياء وذاكرة ولغة وأداء واعتماد.",checks,{defects,errors,interactions,routes,movements,physics,memorySnapshots:memory,languageChecks:language,timings,approved:approval});
}
function execute(agentId,task,files,input={}){if(agentId==="staff-8")return animator(input);if(agentId==="staff-10")return qa(input);throw new TypeError("Unsupported animation/QA lab specialist.");}
module.exports=Object.freeze({execute,animator,qa});
