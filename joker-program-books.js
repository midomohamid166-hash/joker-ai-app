"use strict";
// Deterministic project-to-book mapping. IDs are fixed; this module never edits books.
const PLATFORM={
 android:["001","016","017","018","019","021","022","131","150","173"],
 web:["004","005","006","076","077","079","080","131","150","173"]
};
const FEATURES={
 accounts:["072","078","086","105","108","131"],
 chat:["068","076","078","079","085","086","026","105","131"],
 store:["009","076","078","079","080","086","087","136","174","074","131","150"],
 maps:["027","078","137","105","131"],
 media:["027","028","029","087","131","150"],
 admin:["009","059","072","076","079","080","086","105","108","131","150","175"],
 backend:["076","077","079","080","086","131","150"],
 offline:["022","024","078","080","090","131","150"],
 notifications:["026","078","079","131","150"]
};
function classify(description){
 const q=String(description||"").normalize("NFKC").toLowerCase();
 const android=/\bandroid\b|\bkotlin\b|اندرويد|أندرويد|كوتلن/.test(q);
 const web=/\bweb\b|website|browser|html|javascript|typescript|react|next\.js|موقع|ويب|متصفح|صفحة ويب/.test(q);
 const backend=/backend|back-end|api server|rest api|node\.js|خادم|سيرفر|واجهة برمجية/.test(q);
 const platform=android&&!web?"android":"web";
 const projectType=android&&!web?"android-app":backend?(web?"full-stack-app":"backend-service"): "web-app";
 const features=[];
 const rules=[
 ["accounts",/login|sign.?up|auth|account|profile|session|تسجيل الدخول|حساب|ملف شخصي|مصادقة/],
 ["chat",/chat|messag|conversation|websocket|دردشة|محادث|رسائل/],
 ["store",/store|shop|e.?commerce|cart|checkout|order|payment|product catalog|متجر|سلة|طلب|منتج|دفع|شراء/],
 ["maps",/map|location|gps|places|خرائط|موقع جغرافي|أماكن|اماكن/],
 ["media",/camera|photo|image upload|video|audio|media|كاميرا|تصوير|صور|فيديو|صوت|رفع ملفات/],
 ["admin",/admin|dashboard|role|rbac|moderation|لوحة تحكم|مدير|صلاحيات|إدارة المستخدمين|ادارة المستخدمين/],
 ["offline",/offline|offline.first|sync|synchroni[sz]|مزامنة|دون اتصال|بدون إنترنت|بدون انترنت/],
 ["notifications",/push notification|notification|تنبيه|إشعار|اشعار|إشعارات|اشعارات/]
 ];
 for(const [name,pattern] of rules)if(pattern.test(q))features.push(name);
 if(backend&&!features.includes("backend"))features.push("backend");
 return {platform,projectType,features};
}
function requiredIds(description){
 const kind=classify(description),ids=new Set(PLATFORM[kind.platform]);
 for(const feature of kind.features)for(const id of FEATURES[feature]||[])ids.add(id);
 return [...ids].sort((a,b)=>Number(a)-Number(b));
}
function sectionsOf(content){
 return String(content||"").split(/\r?\n/).filter(line=>/^#{2,4}\s+/.test(line)).map(line=>line.replace(/^#{2,4}\s+/,"").trim()).filter(Boolean);
}
async function load(description,readBook){
 const kind=classify(description),required=requiredIds(description),books=[],missing=[];
 for(const id of required){
  try{const content=await readBook(id);if(typeof content!=="string"||!content.trim())throw Error("empty");books.push({id,content,sections:sectionsOf(content)});}
  catch{missing.push(id);}
 }
 return {books,report:{mode:missing.length?"blocked":"library",platform:kind.platform,projectType:kind.projectType,features:kind.features,required,read:books.map(b=>b.id),missing,sections:books.map(b=>({id:b.id,headings:b.sections}))}};
}
async function loadFromDisk(description){
 const fs=require("node:fs/promises"),path=require("node:path");
 return load(description,id=>fs.readFile(path.join(__dirname,"knowledge","books",id+".md"),"utf8"));
}
module.exports={classify,requiredIds,sectionsOf,load,loadFromDisk};
