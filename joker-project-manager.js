(function(root){
"use strict";
const KEY="joker.project.tasks.v1",VERSION=1,LIMIT=200;
const priorities=["critical","high","medium","low"],statuses=["planned","in_progress","done","blocked"];
const clean=(v,n=240)=>String(v==null?"":v).replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim().slice(0,n);
const secret=v=>/(?:gsk_[A-Za-z0-9_-]{16,}|AIza[0-9A-Za-z_-]{20,}|sk-[A-Za-z0-9_-]{16,}|service[_ -]?role|password\s*[:=]|api[_ -]?key\s*[:=])/i.test(v);
function read(){try{const x=JSON.parse(root.localStorage?.getItem(KEY)||"null");return x?.version===VERSION&&Array.isArray(x.tasks)?x.tasks.filter(t=>t&&typeof t.id==="string"&&typeof t.title==="string").slice(-LIMIT):[]}catch(_){return[]}}
function write(tasks){try{root.localStorage?.setItem(KEY,JSON.stringify({version:VERSION,tasks:tasks.slice(-LIMIT)}));return true}catch(_){return false}}
function validatePatch(patch,base){
 const next={...base};
 if(Object.hasOwn(patch,"title")){const v=clean(patch.title);if(!v)throw Error("عنوان المهمة مطلوب.");if(secret(v))throw Error("لن أحفظ بيانات سرية داخل مهام المشروع.");next.title=v;}
 if(Object.hasOwn(patch,"priority")){if(!priorities.includes(patch.priority))throw Error("الأولوية غير صالحة.");next.priority=patch.priority;}
 if(Object.hasOwn(patch,"status")){if(!statuses.includes(patch.status))throw Error("حالة المهمة غير صالحة.");next.status=patch.status;}
 if(Object.hasOwn(patch,"owner"))next.owner=clean(patch.owner,80);
 if(Object.hasOwn(patch,"estimateHours")){const n=Number(patch.estimateHours);if(!Number.isFinite(n)||n<0||n>10000)throw Error("تقدير الساعات غير صالح.");next.estimateHours=n;}
 if(Object.hasOwn(patch,"dependencies")){if(!Array.isArray(patch.dependencies))throw Error("الاعتماديات يجب أن تكون قائمة.");next.dependencies=[...new Set(patch.dependencies.map(x=>clean(x,60)).filter(Boolean))].filter(x=>x!==base.id);}
 return next;
}
function add(input){
 const title=clean(input?.title);if(!title)throw Error("عنوان المهمة مطلوب.");if(secret(title))throw Error("لن أحفظ بيانات سرية داخل مهام المشروع.");
 const tasks=read();if(tasks.length>=LIMIT)throw Error("وصل سجل المشروع إلى الحد الأقصى؛ أرشف المهام القديمة أولًا.");
 const id="P-"+Date.now().toString(36).toUpperCase()+"-"+(tasks.length+1).toString(36).toUpperCase();
 const item=validatePatch(input||{},{id,title,priority:"medium",status:"planned",owner:"",estimateHours:null,dependencies:[],createdAt:Date.now(),updatedAt:Date.now()});
 if(item.estimateHours===null)delete item.estimateHours;
 if(!write([...tasks,item]))throw Error("تعذر حفظ مهام المشروع على هذا الجهاز.");
 return item;
}
function update(id,patch){const tasks=read(),i=tasks.findIndex(t=>t.id===clean(id,60));if(i<0)return null;const next=validatePatch(patch||{},tasks[i]);next.updatedAt=Date.now();tasks[i]=next;if(!write(tasks))throw Error("تعذر تحديث المهمة.");return next;}
function cycles(){
 const tasks=read(),byId=new Map(tasks.map(t=>[t.id,t])),visiting=new Set(),visited=new Set(),found=[];
 function visit(id,path){if(visiting.has(id)){found.push([...path,id]);return;}if(visited.has(id))return;visiting.add(id);for(const dep of byId.get(id)?.dependencies||[])if(byId.has(dep))visit(dep,[...path,id]);visiting.delete(id);visited.add(id);}
 for(const task of tasks)visit(task.id,[]);return found;
}
function blocked(){const tasks=read(),ids=new Set(tasks.map(t=>t.id)),cycleIds=new Set(cycles().flat());return tasks.filter(t=>t.status!=="done"&&(cycleIds.has(t.id)||t.dependencies.some(d=>!ids.has(d)||tasks.find(x=>x.id===d)?.status!=="done"))).map(t=>({...t,blockReasons:t.dependencies.filter(d=>!ids.has(d)||tasks.find(x=>x.id===d)?.status!=="done")}));}
function ready(){const tasks=read(),blockedIds=new Set(blocked().map(t=>t.id));const rank={critical:0,high:1,medium:2,low:3};return tasks.filter(t=>t.status!=="done"&&t.status!=="blocked"&&!blockedIds.has(t.id)).sort((a,b)=>rank[a.priority]-rank[b.priority]||a.createdAt-b.createdAt);}
function summary(){
 const tasks=read(),done=tasks.filter(t=>t.status==="done").length,active=tasks.filter(t=>t.status==="in_progress").length,blockedRows=blocked(),readyRows=ready(),estimated=tasks.filter(t=>Number.isFinite(t.estimateHours));
 const owners=[...new Set(tasks.map(t=>t.owner).filter(Boolean))],warnings=[];
 for(const t of tasks)for(const dep of t.dependencies)if(!tasks.some(x=>x.id===dep))warnings.push({task:t.id,type:"missing_dependency",dependency:dep});
 for(const cycle of cycles())warnings.push({type:"dependency_cycle",cycle});
 return {total:tasks.length,done,active,blocked:blockedRows.length,ready:readyRows.length,progress:tasks.length?Math.round(done/tasks.length*100):0,estimatedHours:estimated.reduce((n,t)=>n+t.estimateHours,0),estimatedCount:estimated.length,owners,quality:{warnings,valid:warnings.length===0}};
}
function list(){return read().slice().sort((a,b)=>b.createdAt-a.createdAt);}
function handleCommand(input){
 const text=clean(input,1000);let m;
 if((m=text.match(/^(?:أضف|اضف|سجل|سجّل)\s+مهمة\s+(?:للمشروع|في المشروع)\s*[:：]?\s*(.+)$/u))){const t=add({title:m[1]});return{handled:true,reply:"سجلت المهمة "+t.id+" بالأولوية المتوسطة والحالة المخططة."};}
 if(/^(?:اعرض|اعرضي|وريني)\s+(?:مهام|خطة)\s+المشروع$/u.test(text)){const rows=list();return{handled:true,reply:rows.length?rows.map(t=>t.id+" · "+t.title+" · "+t.status+" · "+t.priority+(t.owner?" · "+t.owner:"")).join("\n"):"لا توجد مهام محفوظة للمشروع."};}
 if((m=text.match(/^(?:أكمل|اكمل|أنهِ|انهي)\s+مهمة\s+(?:المشروع\s*)?[:：]?\s*(P-[A-Z0-9-]+)$/iu))){const t=update(m[1],{status:"done"});return{handled:true,reply:t?"تم تعليم المهمة "+t.id+" كمكتملة.":"لم أجد رقم المهمة."};}
 if((m=text.match(/^أولوية\s+المهمة\s+(P-[A-Z0-9-]+)\s*[:：]?\s*(عاجلة|حرجة|عالية|متوسطة|منخفضة|critical|high|medium|low)$/iu))){const p=({"عاجلة":"critical","حرجة":"critical","عالية":"high","متوسطة":"medium","منخفضة":"low"})[m[2]]||m[2].toLowerCase();const t=update(m[1],{priority:p});return{handled:true,reply:t?"تم تحديث أولوية "+t.id+" إلى "+p+".":"لم أجد رقم المهمة."};}
 if(/^(?:ملخص|تقرير)\s+المشروع$/u.test(text)){const x=summary();return{handled:true,reply:"المهام: "+x.total+" · مكتملة: "+x.done+" · نشطة: "+x.active+" · جاهزة: "+x.ready+" · متوقفة: "+x.blocked+" · التقدم: "+x.progress+"% · التقدير: "+x.estimatedHours+" ساعة · مشاكل الاعتماديات: "+x.quality.warnings.length};}
 return{handled:false};
}
function contextFor(query){if(!/(?:المشروع|مهام|خطة العمل|project|tasks)/iu.test(String(query||"")))return"";const x=summary();return "حالة المهام المحلية للمشروع على هذا الجهاز: إجمالي "+x.total+"، مكتملة "+x.done+"، نشطة "+x.active+"، جاهزة "+x.ready+"، متوقفة "+x.blocked+"، التقدم "+x.progress+"%، التقدير "+x.estimatedHours+" ساعة. هذه بيانات محلية وليست مزامنة سحابية.";}
root.JokerProjectManager=Object.freeze({add,update,list,ready,blocked,cycles,summary,handleCommand,contextFor,key:KEY});
})(globalThis);
