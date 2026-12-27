"use strict";
// Deterministic project-to-book mapping. IDs are fixed; this module never edits books.
const PLATFORM={
 android:["001","016","017","018","019","021","022","131","150"],
 web:["004","005","006","076","077","079","080","131","150"]
};
const FEATURES={
 accounts:["072","078","086","105","108","131"],
 chat:["068","076","078","079","085","086","026","105","131"],
 store:["009","076","078","079","080","086","087","136","074","131","150"],
 maps:["027","078","137","105","131"],
 media:["027","028","029","087","131","150"],
 admin:["009","059","072","076","079","080","086","105","131","150"]
};
function classify(description){
 const q=String(description||"").toLowerCase();
 const platform=/\bandroid\b|\bkotlin\b|اندرويد|أندرويد|كوتلن/.test(q)?"android":"web";
 const features=[];
 if(/login|sign.?up|auth|account|profile|session|تسجيل الدخول|حساب|ملف شخصي|مصادقة/.test(q))features.push("accounts");
 if(/chat|messag|conversation|websocket|دردشة|محادث|رسائل/.test(q))features.push("chat");
 if(/store|shop|e.?commerce|cart|checkout|order|payment|product catalog|متجر|سلة|طلب|منتج|دفع|شراء/.test(q))features.push("store");
 if(/map|location|gps|places|خرائط|موقع جغرافي|أماكن|اماكن/.test(q))features.push("maps");
 if(/camera|photo|image upload|video|audio|media|كاميرا|تصوير|صور|فيديو|صوت|رفع ملفات/.test(q))features.push("media");
 if(/admin|dashboard|role|rbac|moderation|لوحة تحكم|مدير|صلاحيات|إدارة المستخدمين|ادارة المستخدمين/.test(q))features.push("admin");
 return {platform,projectType:platform==="android"?"android-app":"web-app",features};
}
function requiredIds(description){
 const kind=classify(description),ids=new Set(PLATFORM[kind.platform]);
 for(const feature of kind.features)for(const id of FEATURES[feature])ids.add(id);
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
