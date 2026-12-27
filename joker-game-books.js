"use strict";
// Fixed catalog IDs, independent of keyword retrieval. Never modifies books.
const BASE=["033","034","039","043"];
const RULES=[
 ["037",/2\s*d\b|two.dimensional|platform|منصات|بلاتفورم|ثنائي|ثنائية|ثنائيه/i],
 ["038",/3\s*d\b|three.dimensional|ثلاثي|ثلاثية|ثلاثيه/i],
 ["040",/multiplayer|multi.player|co.op|لعب جماعي|متعددة اللاعبين|متعدده اللاعبين|متعدد اللاعبين/i],
 ["041",/enemy|enemies|enemy ai|ذكاء الأعداء|ذكاء الاعداء|أعداء|اعداء|خصوم/i],
 ["036",/physics|gravity|jump|platform|منصات|بلاتفورم|فيزياء|جاذبية|قفز/i],
 ["035",/character|characters|شخصيات|شخصية|شخصيه/i],
 ["044",/pixel art|pixel-art|بيكسل|بكسل/i],
 ["045",/sprite|animation|animate|تحريك|رسوم متحركة|رسوم متحركه/i]
];
function requiredIds(description){
 const text=String(description||"").normalize("NFKC");
 const ids=new Set(BASE);
 for(const [id,pattern] of RULES)if(pattern.test(text))ids.add(id);
 return [...ids].sort();
}
async function load(description,readBook){
 const required=requiredIds(description),books=[],missing=[];
 for(const id of required){
  try{
   const content=await readBook(id);
   if(typeof content!=="string"||!content.trim())throw Error("empty");
   books.push({id,content});
  }catch{missing.push(id);}
 }
 return {books,report:{required,read:books.map(b=>b.id),missing,mode:missing.length?"blocked":"library"}};
}
async function loadFromDisk(description){
 const fs=require("node:fs/promises"),path=require("node:path");
 return load(description,id=>fs.readFile(path.join(__dirname,"knowledge","books",id+".md"),"utf8"));
}
module.exports={requiredIds,load,loadFromDisk};
