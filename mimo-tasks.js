(function(root){
"use strict";
const KEY="joker.mimo.tasks.v1",MAX=200;
function clean(value,max=180){return String(value==null?"":value).replace(/[\\u0000-\\u001f\\u007f]/g," ").replace(/\\s+/g," ").trim().slice(0,max);}
function read(){try{const value=JSON.parse(root.localStorage.getItem(KEY)||"[]");if(!Array.isArray(value))return[];return value.filter(x=>x&&typeof x.id==="string"&&typeof x.title==="string"&&["open","in_progress","done"].includes(x.status)).slice(-MAX);}catch{return[];}}
function write(items){try{root.localStorage.setItem(KEY,JSON.stringify(items.slice(-MAX)));return true;}catch{return false;}}
function list(){return read().sort((a,b)=>({open:0,in_progress:1,done:2}[a.status]-({open:0,in_progress:1,done:2}[b.status]))||String(a.dueDate||"9999").localeCompare(String(b.dueDate||"9999"))||Number(b.updatedAt)-Number(a.updatedAt));}
function add(title,dueDate=""){const name=clean(title);if(!name)throw Error("اكتب عنوان المهمة.");const items=read();const duplicate=items.find(x=>x.status!=="done"&&clean(x.title).toLocaleLowerCase("ar")===name.toLocaleLowerCase("ar"));if(duplicate)return {...duplicate,duplicate:true};const now=Date.now(),item={id:"mimo-"+now.toString(36)+"-"+Math.random().toString(36).slice(2,7),title:name,dueDate:/^\\d{4}-\\d{2}-\\d{2}$/.test(dueDate)?dueDate:"",status:"open",createdAt:now,updatedAt:now};items.push(item);if(!write(items))throw Error("تعذر حفظ المهمة على هذا الجهاز.");return item;}
function update(id,status){if(!["open","in_progress","done"].includes(status))throw Error("حالة المهمة غير صالحة.");const items=read(),item=items.find(x=>x.id===id);if(!item)return null;item.status=status;item.updatedAt=Date.now();return write(items)?{...item}:null;}
function remove(id){const items=read(),next=items.filter(x=>x.id!==id);return next.length!==items.length&&write(next);}
function find(query){const q=clean(query).toLocaleLowerCase("ar");return list().find(x=>x.title.toLocaleLowerCase("ar").includes(q));}
function context(){const items=list();if(!items.length)return "لا توجد مهام مسجلة في قائمة ميمو المحلية.";const labels={open:"مفتوحة",in_progress:"قيد التنفيذ",done:"مكتملة"};return "قائمة مهام ميمو المحلية (ليست حالة نشر أو نتيجة خدمة):\\n"+items.slice(0,30).map((x,i)=>(i+1)+". "+x.title+" — "+labels[x.status]+(x.dueDate?" — موعد: "+x.dueDate:"")).join("\\n");}
function handleCommand(text){const value=clean(text,1000);let m;
 if((m=value.match(/^(?:سجلي|سجل|أضيفي|اضيفي|أضف|ضيفي)\\s+(?:مهمة|مهمه)\\s*[:：]?\\s*(.+)$/u))){const item=add(m[1]);return {handled:true,reply:item.duplicate?"المهمة دي مسجلة بالفعل ولسه مفتوحة: "+item.title:"سجلت المهمة عندي: "+item.title+"، وهتظهر في قائمة مهام ميمو على الجهاز ده."};}
 if(/^(?:اعرضي|اعرض|وريني|ورّيني|اظهري|أظهري)\\s+(?:مهامي|المهام)(?:\\s+المسجلة)?$/u.test(value)){const items=list();return {handled:true,reply:items.length?context():"لسه مفيش مهام مسجلة. قولي: سجلي مهمة: وبعدها اكتبي المهمة."};}
 if((m=value.match(/^(?:أنهي|انهي|خلصي|علّمي|علمي)\\s+(?:المهمة|مهمة)\\s*[:：]?\\s*(.+)$/u))){const item=find(m[1]);if(!item)return {handled:true,reply:"مش لاقية مهمة بالاسم ده في القائمة المحلية."};const done=update(item.id,"done");return {handled:true,reply:done?"تم تعليم المهمة كمكتملة: "+done.title:"تعذر تحديث المهمة."};}
 if((m=value.match(/^(?:ابدئي|ابدأ|ابدئي تنفيذ|شغلي)\\s+(?:المهمة|مهمة)\\s*[:：]?\\s*(.+)$/u))){const item=find(m[1]);if(!item)return {handled:true,reply:"مش لاقية مهمة بالاسم ده في القائمة المحلية."};const next=update(item.id,"in_progress");return {handled:true,reply:next?"بدأت متابعة المهمة: "+next.title:"تعذر تحديث المهمة."};}
 return {handled:false};
}
root.JokerMimoTasks=Object.freeze({list,add,update,remove,find,context,handleCommand,key:KEY});
})(globalThis);
