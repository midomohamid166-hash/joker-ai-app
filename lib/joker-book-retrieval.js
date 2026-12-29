"use strict";
const fs = require("node:fs");
const path = require("node:path");
const JokerLearning = require("../joker-learning.js");

const PRESENT = id => Number.isInteger(Number(id)) && Number(id) >= 1 && Number(id) <= 165;
const isApprovedBook = book => !!book && book.approved === true && PRESENT(book.id);
const RULES = Object.freeze({
  game: /game|gaming|لعبة|ألعاب|العاب|netcode|multiplayer|matchmaking|خادم اللعبة|خوادم الألعاب|game server/i,
  video: /video|streaming|broadcast|transcoding|media processing|فيديو|بث مباشر|ترميز الفيديو/i,
  store: /e-commerce|store|checkout|order management|marketplace|متجر|تجارة إلكترونية|المخزون|الطلبات/i,
  image: /ui design|design system|visual design|graphic|image processing|illustration|تصميم|واجهة المستخدم|الألوان والطباعة|الرسوميات|الصور/i,
  security: /security|cybersecurity|anti-cheat|أمن|أمان|حماية|ثغرات/i,
  quality: /testing|quality assurance|automation|اختبار|اختبارات|ضمان الجودة|جودة البرمجيات/i,
  program: /programming|software|backend|frontend|api engineering|database|android|mobile app|برمجة|تطبيقات|هندسة البرمجيات|قواعد البيانات|تطوير|offline-first|cloud data synchronization/i
});
const EXCLUSIVE = ["game","video","store","security","quality"];
const STOP = new Set(["the","and","for","with","from","this","that","into","using","how","what","when","where","your","you","are","can","من","في","على","الى","إلى","عن","مع","هذا","هذه","كيف","ما","هو","هي","عند","ثم","بعد","قبل","كل","بناء","انشاء","إنشاء","تطبيق","برنامج","عايز","اريد","أريد"]);

function normalize(value) {
  return String(value || "").toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}_-]+/gu, " ").trim();
}
function tokens(value) {
  return normalize(value).split(/\s+/u).filter(t => t.length > 1 && !STOP.has(t));
}
function metadataText(book) {
  return [book.title,book.topic,book.summary, ...(book.sections || [])].filter(Boolean).join(" ");
}
function categories(book) {
  const id=Number(book.id), title=normalize([book.title,book.topic].filter(Boolean).join(" "));
  const found=[];
  if ((id>=179&&id<=190) || id===8 || /\b(game|gaming|multiplayer game|game server)\b|العاب|لعبه/.test(title)) found.push("game");
  if ((id>=199&&id<=204) || /\b(video|streaming|broadcast|transcoding|media processing|webrtc)\b|فيديو|بث مباشر|ترميز الفيديو/.test(title)) found.push("video");
  if (id===174 || /e commerce|store order|marketplace|checkout|inventory management|متجر|تجاره الكترونيه/.test(title)) found.push("store");
  if (id===19 || id===194 || /ui design|design system|visual design|graphic design|image processing|illustration|واجهة المستخدم|تصميم واجهات|معالجه الصور|الرسوميات|الصور/.test(title)) found.push("image");
  if (id===198 || id===190 || /software testing|quality assurance|test automation|ضمان الجوده|اختبار البرمجيات/.test(title)) found.push("quality");
  if (id===185 || /cybersecurity|application security|security engineering|امن التطبيقات|الامن السيبراني/.test(title)) found.push("security");
  if ([176,177,178,191,192,193,195,196,197,205,206,207,208,209,210].includes(id) ||
      (/software|programming|backend|frontend|api engineering|database|application development|cloud native|distributed systems|mobile app|برمجه|هندسه البرمجيات|قواعد البيانات|تطوير التطبيقات/.test(title) && !found.includes("game") && !found.includes("video"))) found.push("program");
  return found;
}
function explicitBookId(query) {
  const normalized=String(query||"").replace(/[٠-٩۰-۹]/g,c=>String(c>="۰"?"۰۱۲۳۴۵۶۷۸۹".indexOf(c):"٠١٢٣٤٥٦٧٨٩".indexOf(c)));
  const match=normalized.match(/(?:الكتاب|كتاب|book)\s*(?:رقم\s*)?#?\s*(\d{1,3})/i);
  return match?Number(match[1]):null;
}
function inferTargetAgent(query) {
  const text=String(query||"");
  for (const id of ["game","video","image","security","quality","store","program"]) {
    if (RULES[id].test(text)) return id;
  }
  return null;
}
function safeBookPath(rootDir, relative) {
  if (typeof relative!=="string") return null;
  const normalized=relative.replace(/\\/g,"/");
  if ((!normalized.startsWith("knowledge/books/")&&!normalized.startsWith("docs/books/")) || normalized.split("/").includes("..")) return null;
  const absolute=path.resolve(rootDir,normalized);
  const root=path.resolve(rootDir)+path.sep;
  return absolute.startsWith(root)?absolute:null;
}
function parseParagraphs(markdown) {
  const lines=String(markdown||"").split(/\r?\n/);
  const output=[];
  let section="مقدمة", buffer=[], start=1;
  const flush=end=>{
    const text=buffer.join("\n").trim();
    if(text) output.push({section,text,lineStart:start,lineEnd:end});
    buffer=[];
  };
  for(let i=0;i<lines.length;i++){
    const line=lines[i];
    const heading=line.match(/^#{1,6}\s+(.+?)\s*#*$/);
    if(heading){flush(i);section=heading[1].trim();start=i+2;}
    else if(!line.trim()){flush(i);start=i+2;}
    else{if(!buffer.length)start=i+1;buffer.push(line);}
  }
  flush(lines.length);
  return output.filter(p=>!/^Book\s+\d+\s*[—-]/i.test(p.text));
}
function scoreParagraph(queryTokens, paragraph, metadata) {
  const text=normalize(paragraph), meta=normalize(metadata);
  const words=new Set(text.split(/\s+/u));
  let score=0, contentMatches=0;
  for(const term of queryTokens){
    if(words.has(term)){contentMatches++;score+=2;}
  }
  if(contentMatches===0)return 0;
  for(const term of queryTokens)if(meta.includes(term))score+=0.35;
  const normalizedQuery=normalize(queryTokens.join(" "));
  if(normalizedQuery.length>5&&text.includes(normalizedQuery))score+=4;
  return Number(score.toFixed(2));
}
function createRetriever(options={}) {
  const rootDir=options.rootDir||path.resolve(__dirname,"..");
  const books=options.books||JokerLearning.books();
  const cache=options.cache||new Map();
  function load(book) {
    const file=safeBookPath(rootDir,book.path);
    if(!file)return null;
    if(cache.has(file))return cache.get(file);
    try{
      const stat=fs.statSync(file);
      if(!stat.isFile()||stat.size>2_000_000)return null;
      const content=fs.readFileSync(file,"utf8");
      if(!content.trim())return null;
      const result={content,paragraphs:parseParagraphs(content)};
      cache.set(file,result);
      return result;
    }catch(_){return null;}
  }
  function retrieveForAgent(query,agentId,opts={}) {
    const requested=String(agentId||"knowledge");
    const targetAgent=requested==="knowledge"?inferTargetAgent(query):requested;
    const scope=targetAgent&&targetAgent!=="knowledge"?targetAgent:"all";
    const knowledgeSearch=requested==="knowledge";
    let candidates=books.filter(book=>isApprovedBook(book)&&(knowledgeSearch||scope==="all"||categories(book).includes(scope)));\n    const explicitId=explicitBookId(query);\n    if(explicitId!==null){\n      const selected=books.find(book=>isApprovedBook(book)&&Number(book.id)===explicitId);\n      if(!selected)return {status:"no_evidence",agentId:requested,targetAgent,scope,checkedBooks:0,indexedBooks:0,sources:[]};\n      candidates=[selected];\n    }
    const bookById=new Map(candidates.map(book=>[Number(book.id),book]));
    const terms=tokens(query);
    if(!terms.length)return {status:"no_evidence",agentId:requested,targetAgent,scope,checkedBooks:0,indexedBooks:candidates.length,sources:[]};
    const ranked=[];
    let checkedBooks=0,missingFiles=0;
    for(const book of candidates){
      const loaded=load(book);
      if(!loaded){missingFiles++;continue;}
      checkedBooks++;
      const meta=metadataText(book);
      for(const paragraph of loaded.paragraphs){
        const score=scoreParagraph(terms,paragraph.text,meta);
        if(score>0)ranked.push({bookId:Number(book.id),title:book.title,section:paragraph.section,excerpt:paragraph.text.slice(0,1400),score,path:book.path,lineStart:paragraph.lineStart,lineEnd:paragraph.lineEnd});
      }
    }
    ranked.sort((a,b)=>b.score-a.score||a.bookId-b.bookId||a.lineStart-b.lineStart);
    const targetRanked=knowledgeSearch&&targetAgent?ranked.filter(item=>categories(bookById.get(item.bookId)||{}).includes(targetAgent)):ranked;
    const sources=targetRanked.slice(0,Math.max(1,Math.min(8,Number(opts.limit)||5)));
    return {status:sources.length?"evidence_found":"no_evidence",agentId:requested,targetAgent,scope:knowledgeSearch?"all":scope,checkedBooks,indexedBooks:candidates.length,missingFiles,sources};
  }
  return Object.freeze({retrieveForAgent,books:()=>books.filter(isApprovedBook).slice(),clearCache:()=>cache.clear()});
}
const defaultRetriever=createRetriever();
module.exports=Object.freeze({PRESENT,isApprovedBook,normalize,tokens,categories,inferTargetAgent,parseParagraphs,retrieveForAgent:defaultRetriever.retrieveForAgent,books:defaultRetriever.books,createRetriever});
