"use strict";
// Fixed catalog IDs, independent of keyword retrieval. Never modifies books.
const BASE=["033","034","039","043"];
const RULES=[
 ["037",/2\s*d\b|two.dimensional|platform|منصات|بلاتفورم|ثنائي|ثنائية|ثنائيه/i],
 ["038",/3\s*d\b|three.dimensional|ثلاثي|ثلاثية|ثلاثيه/i],
 ["040",/multiplayer|multi.player|co.op|لعب جماعي|متعددة اللاعبين|متعدده اللاعبين|متعدد اللاعبين/i],
 ["041",/enemy|enemies|enemy ai|ذكاء الأعداء|ذكاء الاعداء|أعداء|اعداء|خصوم/i],
 ["036",/physics|gravity|jump|rigidbody|collider|impulse|collision|falling|bounc(e|ing)|platformer|\bplatform game\b|فيزياء|جاذبية|قفز|تصادم|ارتداد|سقوط|منصات/i],
 ["035",/character|characters|شخصيات|شخصية|شخصيه/i],
 ["044",/pixel art|pixel-art|بيكسل|بكسل/i],
 ["045",/sprite|animation|animate|تحريك|رسوم متحركة|رسوم متحركه/i]
];
function positiveText(description){
 const text=String(description||"").normalize("NFKC").toLowerCase();
 const clauses=text.split(/[،,;؛.!?؟\n]+|\b(?:but|however|with)\b|(?:ولكن|لكن|بل)\s+/i);
 return clauses.map(clause=>{
  const neg=/(?:\b(?:without|no|not|excluding|exclude)\b|بدون|بلا|دون|لا\s+تريد|مش\s+عايز|مش\s+عاوز)/i;
  const match=neg.exec(clause);return match?clause.slice(0,match.index):clause;
 }).join(" ");
}
function requiredIds(description){
 const text=positiveText(description),ids=new Set(BASE);
 for(const [id,pattern] of RULES)if(pattern.test(text))ids.add(id);
 return [...ids].sort();
}
function sectionsOf(content){
 return String(content||"").split(/\r?\n/).filter(line=>/^#{2,4}\s+/.test(line)).map(line=>line.replace(/^#{2,4}\s+/,"").trim()).filter(Boolean);
}
async function load(description,readBook){
 const required=requiredIds(description),books=[],missing=[];
 for(const id of required){
  try{const content=await readBook(id);if(typeof content!=="string"||!content.trim())throw Error("empty");books.push({id,content,sections:sectionsOf(content)});}
  catch{missing.push(id);}
 }
 return {books,report:{required,read:books.map(b=>b.id),missing,mode:missing.length?"blocked":"library",sections:books.map(b=>({id:b.id,headings:b.sections}))}};
}
async function loadFromDisk(description){
 const fs=require("node:fs/promises"),path=require("node:path");
 return load(description,id=>fs.readFile(path.join(__dirname,"knowledge","books",id+".md"),"utf8"));
}
module.exports={requiredIds,sectionsOf,load,loadFromDisk};
