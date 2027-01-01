(function(root){"use strict";
const WORKERS=Object.freeze([
{id:"character",agentId:"staff-1",name:"رسام الشخصيات",kind:"raster",senses:["فحص الجودة"]},
{id:"buildings",agentId:"staff-2",name:"رسام المباني",kind:"raster",senses:["فحص الجودة"]},
{id:"world",agentId:"staff-3",name:"رسام المدن والعوالم",kind:"raster",senses:["فحص الجودة"]},
{id:"animals",agentId:"staff-4",name:"رسام الحيوانات",kind:"raster",senses:["فحص الجودة"]},
{id:"materials",agentId:"staff-5",name:"فنان الخامات",kind:"raster",senses:["فحص الجودة"]},
{id:"weather",agentId:"staff-6",name:"فنان الطبيعة والطقس",kind:"raster",senses:["فحص الجودة"]},
{id:"maps",agentId:"staff-7",name:"رسام الخرائط",kind:"raster",senses:["فحص الجودة"]},
{id:"motion",agentId:"staff-8",name:"محرك الشخصيات",kind:"motion",senses:["قراءة الحركات"]},
{id:"audio",agentId:"staff-9",name:"مهندس الصوت",kind:"audio",senses:["فهم الكلام"]},
{id:"qa",agentId:"staff-10",name:"المراجع والمختبر",kind:"qa",senses:["فهم المتطلبات","اعتماد الجودة"]}
]);
const active=new Map();let sequence=0;
function worker(id){return WORKERS.find(item=>item.id===id)||null;}
function begin(id,idea){const selected=worker(id);if(!selected)throw new TypeError("Unknown lab worker: "+id);if(typeof idea!=="string"||!idea.trim())throw new TypeError("Lab idea is required");const ticket=Object.freeze({id:++sequence,workerId:id,agentId:selected.agentId,startedAt:Date.now(),ideaLength:idea.length});active.set(ticket.id,{ticket,worker:selected});return ticket;}
function rasterEvidence(value){if(typeof value!=="string")throw new TypeError("Raster output must be a data URL");const m=value.match(/^data:image\/(png|webp|jpeg);base64,([A-Za-z0-9+/=]+)$/i);if(!m)throw new TypeError("Unsupported raster data URL");const bytes=Math.floor(m[2].length*3/4);if(bytes<4096||bytes>8*1024*1024)throw new RangeError("Raster output size is outside the accepted range");const type=m[1].toLowerCase(),payload=m[2];const signature=type==="png"?payload.startsWith("iVBORw0KGgo"):type==="jpeg"?payload.startsWith("/9j/"):payload.startsWith("UklGR");if(!signature)throw new TypeError("Raster signature does not match its declared format");return{format:type,bytes,signatureValid:true};}
function structuredEvidence(id,value){if(!value||typeof value!=="object"||Array.isArray(value))throw new TypeError("Structured worker output must be an object");if(id==="motion"){if(!Array.isArray(value.animations)||!value.animations.length)throw new TypeError("Motion worker must return non-empty animations");if(!("collision" in value)||!("gravity" in value))throw new TypeError("Motion worker omitted collision or gravity");return{animations:value.animations.length,collisionPresent:true,gravityPresent:true};}
if(id==="audio"){if(!Array.isArray(value.sounds)||!value.sounds.length)throw new TypeError("Audio worker must return a non-empty sound list");if(!value.generation||typeof value.generation!=="object"||!value.inspection||typeof value.inspection!=="object")throw new TypeError("Audio worker omitted generation or inspection contract");return{sounds:value.sounds.length,generationContract:true,inspectionContract:true};}
if(id==="qa"){if(!Array.isArray(value.checks)||!value.checks.length)throw new TypeError("QA worker must return non-empty checks");if(typeof value.acceptance!=="string"||!value.acceptance.trim()||typeof value.rejection!=="string"||!value.rejection.trim())throw new TypeError("QA worker omitted acceptance or rejection criteria");return{checks:value.checks.length,acceptancePresent:true,rejectionPresent:true};}
throw new TypeError("No structured validator for lab worker");}
function complete(ticket,output){const state=ticket&&active.get(ticket.id);if(!state||state.ticket!==ticket)throw new Error("Lab ticket is unknown or already completed");const {worker:selected}=state;let measurements;
try{measurements=selected.kind==="raster"?rasterEvidence(output):structuredEvidence(selected.id,output);}catch(error){active.delete(ticket.id);throw error;}
const observations=[];
if(selected.kind==="raster")observations.push({sense:"فحص الجودة",channel:"quality",source:"joker.lab."+selected.id+".raster-validation",expected:"valid-raster",actual:"valid-raster",details:measurements.format+" "+measurements.bytes+" bytes"});
if(selected.id==="motion")observations.push({sense:"قراءة الحركات",channel:"motion",source:"joker.lab.motion.animations",expected:"animations-present",actual:"animations-present",details:String(measurements.animations)+" animation entries"});
if(selected.id==="audio")observations.push({sense:"فهم الكلام",channel:"language",source:"joker.lab.audio.sound-list",expected:"sound-list-present",actual:"sound-list-present",details:String(measurements.sounds)+" sound entries"});
if(selected.id==="qa"){observations.push({sense:"فهم المتطلبات",channel:"quality",source:"joker.lab.qa.check-list",expected:"checks-present",actual:"checks-present",details:String(measurements.checks)+" checks"});observations.push({sense:"اعتماد الجودة",channel:"quality",source:"joker.lab.qa.acceptance-gates",expected:"acceptance-and-rejection-defined",actual:"acceptance-and-rejection-defined",details:"Both acceptance and rejection criteria exist"});}
for(const item of observations)root.JokerSensoryRuntime?.observe(item.channel,{agentId:selected.agentId,sense:item.sense,source:item.source,expected:item.expected,actual:item.actual,status:"executed",details:item.details});
active.delete(ticket.id);
return Object.freeze({workerId:selected.id,agentId:selected.agentId,status:"executed",valid:true,measurements,senseObservations:observations,source:"joker-lab-orchestrator"});
}
function fail(ticket,error){const state=ticket&&active.get(ticket.id);if(!state)return false;active.delete(ticket.id);root.JokerSensoryRuntime?.observe("quality",{agentId:state.worker.agentId,source:"joker.lab."+state.worker.id+".failed",status:"failed",reason:String(error?.message||error).slice(0,180)});return true;}
function snapshot(){return Object.freeze({workerCount:WORKERS.length,activeTasks:active.size,workers:WORKERS.map(w=>({id:w.id,agentId:w.agentId,name:w.name,kind:w.kind,senses:w.senses.slice()}))});}
root.JokerLabOrchestrator=Object.freeze({workers:WORKERS,begin,complete,fail,snapshot,validate:{raster:rasterEvidence,structured:structuredEvidence}});
})(globalThis);
