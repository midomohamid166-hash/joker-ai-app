(function(root){
"use strict";
const KEY="joker.library.v1",VERSION=1,LIMIT=100,MAX_TEXT=5000;
const clean=(v,n=MAX_TEXT)=>String(v==null?"":v).replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim().slice(0,n);
const secret=v=>/(?:gsk_[A-Za-z0-9_-]{16,}|AIza[0-9A-Za-z_-]{20,}|sk-[A-Za-z0-9_-]{16,}|service[_ -]?role|password\s*[:=]|api[_ -]?key\s*[:=])/i.test(v);
const normalize=v=>clean(v).toLocaleLowerCase("ar").replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/[\u064B-\u065F\u0670]/g,"");
const tokens=v=>new Set(normalize(v).match(/[\p{L}\p{N}]{2,}/gu)||[]);
function read(){try{const x=JSON.parse(root.localStorage?.getItem(KEY)||"null");return x?.version===VERSION&&Array.isArray(x.items)?x.items.filter(v=>v&&typeof v.id==="string"&&typeof v.title==="string"&&typeof v.content==="string").slice(-LIMIT):[]}catch(_){return[]}}
function write(items){try{root.localStorage?.setItem(KEY,JSON.stringify({version:VERSION,items:items.slice(-LIMIT)}));return true}catch(_){return false}}
function add(input){
 const title=clean(input?.title,180),content=clean(input?.content);
 if(!title||!content)throw Error("عنوان المصدر ومحتواه مطلوبان.");
 if(secret(title+" "+content))throw Error("لن أحفظ أسرارًا أو مفاتيح أو كلمات مرور في المكتبة.");
 let sourceUrl="";if(input?.sourceUrl){try{const u=new URL(String(input.sourceUrl));if(u.protocol!=="https:")throw Error();sourceUrl=u.href;}catch(_){throw Error("رابط المصدر يجب أن يكون HTTPS صالحًا.");}}
 const items=read();if(items.length>=LIMIT)throw Error("وصلت المكتبة إلى 100 مصدر؛ احذف مصدرًا قبل الإضافة.");
 const id="K-"+Date.now().toString(36).toUpperCase()+"-"+(items.length+1).toString(36).toUpperCase();
 const item={id,title,content,sourceUrl,verification:"unverified",createdAt:Date.now()};
 if(!write([...items,item]))throw Error("تعذر حفظ المصدر على هذا الجهاز.");return item;
}
function list(){return read().slice().reverse()}
function get(id){return read().find(x=>x.id===clean(id,60))||null}
function remove(id){const rows=read(),next=rows.filter(x=>x.id!==clean(id,60));return next.length!==rows.length&&write(next)}
function search(query,limit=5){
 const wanted=tokens(query);if(!wanted.size)return[];
 const rows=read().map(item=>{const words=tokens(item.title+" "+item.content),hits=[...wanted].filter(t=>words.has(t)),score=hits.length/wanted.size;return{item,score,hits};}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||b.item.createdAt-a.item.createdAt);
 return rows.slice(0,Math.max(1,Math.min(10,Number(limit)||5))).map(x=>({id:x.item.id,title:x.item.title,excerpt:x.item.content.slice(0,600),sourceUrl:x.item.sourceUrl,verification:x.item.verification,score:Math.round(x.score*100),matchedTerms:x.hits}));
}
function summary(){const rows=read();return{total:rows.length,withUrl:rows.filter(x=>x.sourceUrl).length,verified:rows.filter(x=>x.verification==="verified").length,unverified:rows.filter(x=>x.verification!=="verified").length,storage:"device-local"}}
function contextFor(query){if(!/(?:المكتبة|في المكتبة|مصادري|المراجع|library|sources)/iu.test(String(query||"")))return"";const found=search(query,4);if(!found.length)return"";return"مقتطفات مطابقة من مكتبة المستخدم المحلية. لا تعتبر الروابط أو المصادر غير متحققة خارجيًا حتى يتم فحصها؛ استخدم المعرفات التالية فقط عند الإشارة إليها:\n"+found.map(x=>"- ["+x.id+"] "+x.title+" (مطابقة "+x.score+"%، المصدر "+(x.sourceUrl||"نص محلي")+", الحالة "+x.verification+")\n"+x.excerpt).join("\n").slice(0,9000)}
function handleCommand(input){const text=clean(input,7000);let m;
 if((m=text.match(/^(?:أضف|اضف|احفظ)\s+(?:إلى|ل)?\s*المكتبة\s*[:：]?\s*([^|]+)\|([\s\S]+)$/u))){const item=add({title:m[1],content:m[2]});return{handled:true,reply:"أضفت المصدر "+item.id+" إلى مكتبتك المحلية. حالة التحقق الخارجي: غير متحقق."};}
 if((m=text.match(/^(?:ابحث|دوّر|دور)\s+في\s+المكتبة\s*[:：]?\s*(.+)$/u))){const rows=search(m[1],5);return{handled:true,reply:rows.length?rows.map(x=>"["+x.id+"] "+x.title+" · مطابقة "+x.score+"% · "+x.excerpt).join("\n"):"لم أجد تطابقًا في مكتبتك المحلية."};}
 if(/^(?:اعرض|اعرضي|وريني)\s+(?:فهرس\s+)?المكتبة$/u.test(text)){const rows=list();return{handled:true,reply:rows.length?rows.map(x=>"["+x.id+"] "+x.title+" · "+x.verification).join("\n"):"المكتبة المحلية فارغة."};}
 if((m=text.match(/^(?:احذف|امسح)\s+من\s+المكتبة\s*[:：]?\s*(K-[A-Z0-9-]+)$/iu))){return{handled:true,reply:remove(m[1])?"حذفت المصدر من مكتبتك المحلية.":"لم أجد معرف المصدر."};}
 if(/^(?:ملخص|إحصاء)\s+المكتبة$/u.test(text)){const x=summary();return{handled:true,reply:"المصادر: "+x.total+" · روابط HTTPS: "+x.withUrl+" · متحقق خارجيًا: "+x.verified+" · غير متحقق: "+x.unverified+" · التخزين: على هذا الجهاز فقط."};}
 return{handled:false};
}
root.JokerLibrary=Object.freeze({add,list,get,remove,search,summary,contextFor,handleCommand,key:KEY});
})(globalThis);
