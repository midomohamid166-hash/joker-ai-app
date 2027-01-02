"use strict";
const fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"..");
const manifest=JSON.parse(fs.readFileSync(path.join(root,"evidence/local-ready-118-batches.json"),"utf8"));
const index=Number(process.env.BATCH_INDEX);
if(!Number.isInteger(index)||index<0||index>=4)throw new Error("BATCH_INDEX must be 0..3");
const batch=manifest.batchGroups[index];
if(!batch||batch.senses.length!==manifest.batchSizes[index])throw new Error("Batch manifest size mismatch");
const runtime=require("../joker-sensory-runtime.js");
const cases={
"joker:الوقت والإيقاع":[{startedAtMs:100,endedAtMs:180,maxLatencyMs:100},{startedAtMs:180,endedAtMs:100,maxLatencyMs:100}],
"joker:الجودة":[{requiredChecks:["unit","integration"],results:[{name:"unit",passed:true},{name:"integration",passed:true}]},{requiredChecks:["unit","integration"],results:[{name:"unit",passed:true},{name:"integration",passed:false}]}],
"mimo:الصوت":[{text:"مرحباً بك",lang:"ar-EG"},{text:"",lang:"ar-EG"}],
"mimo:اللمس":[{action:"toggle",visible:true,enabled:true},{action:"toggle",visible:false,enabled:true}],
"mimo:المكان":[{containerWidth:400,containerHeight:700,contentWidth:360,contentHeight:650},{containerWidth:400,containerHeight:700,contentWidth:420,contentHeight:650}],
"mimo:التوقيت":[{startMs:10,endMs:1510,minDurationMs:1000,maxDurationMs:3000},{startMs:1510,endMs:10,minDurationMs:1000,maxDurationMs:3000}],
"mimo:السلامة":[{state:"idle",allowedStates:["idle","think","talk"]},{state:"unsafe",allowedStates:["idle","think","talk"]}],
"horus:الموظفين":[{tasks:[{id:"t-1",status:"completed",startedAt:100,endedAt:200}]},{tasks:[{id:"t-1",status:"completed",startedAt:200,endedAt:100}]}],
"horus:الحماية":[{action:"deploy",approvalGranted:true,protectedActions:["deploy","delete"]},{action:"deploy",approvalGranted:false,protectedActions:["deploy","delete"]}],
"staff-1:رؤية التفاصيل":[{briefDetails:{hat:"gold",robe:"purple"},parsedOutput:{hat:"gold",robe:"purple"}},{briefDetails:{hat:"gold",robe:"purple"},parsedOutput:{hat:"gold"}}],
"staff-1:تمييز الألوان":[{palette:["#ffffff","#123abc"],requiredCount:2},{palette:["#ffffff","#GGGGGG"],requiredCount:2}],
"staff-1:سماع الصوت":[{voiceCue:{tone:"cheerful",durationSec:1.2}},{voiceCue:{tone:"",durationSec:1.2}}],
"staff-1:اللمس":[{hitboxes:[{id:"head",w:20,h:30},{id:"hand",w:10,h:10}]},{hitboxes:[{id:"head",w:0,h:30}]}],
"staff-1:الوضعيات":[{pose:"idle",allowedPoses:["idle","walk"]},{pose:"fly",allowedPoses:["idle","walk"]}],
"staff-1:الحركة":[{frames:[0,1,2],fps:24},{frames:[],fps:24}],
"staff-1:التوازن":[{pivotX:0.5,pivotY:0.6},{pivotX:1.2,pivotY:0.6}],
"staff-1:ذاكرة التصميم":[{characterId:"mimo",currentTraits:{crown:"gold",robe:"purple"},baselineTraits:{crown:"gold",robe:"purple"}},{characterId:"mimo",currentTraits:{crown:"silver",robe:"purple"},baselineTraits:{crown:"gold",robe:"purple"}}],
"staff-1:التعبير":[{expression:"happy",supportedExpressions:["idle","happy"]},{expression:"angry",supportedExpressions:["idle","happy"]}],
"staff-1:فحص الجودة":[{format:"json",payload:{layers:2},rulesPassed:true},{format:"json",payload:{layers:2},rulesPassed:false}],
"staff-2:رؤية الواجهات":[{facadeElements:["door","window","roof"],requiredElements:["door","window"]},{facadeElements:["door"],requiredElements:["door","window"]}],
"staff-2:قراءة اللافتات":[{signText:"JOKER",maxLength:20},{signText:"",maxLength:20}],
"staff-2:تمييز الخامات":[{materials:["brick","glass"],allowedMaterials:["brick","glass","wood"]},{materials:["brick","plastic"],allowedMaterials:["brick","glass","wood"]}],
"staff-2:قياس الأبعاد":[{width:10,height:8,depth:6,maxDimension:20},{width:-1,height:8,depth:6,maxDimension:20}],
"staff-2:تحديد الموقع":[{x:5,z:7,lotBounds:{minX:0,maxX:10,minZ:0,maxZ:10}},{x:15,z:7,lotBounds:{minX:0,maxX:10,minZ:0,maxZ:10}}],
"staff-2:حركة الأبواب":[{doorType:"swing",openValue:0.8,clearanceBlocked:false},{doorType:"swing",openValue:0.8,clearanceBlocked:true}],
"staff-2:الإضاءة":[{intensity:0.8,lightColorHex:"#ffaa66"},{intensity:1.2,lightColorHex:"#ffaa66"}],
"staff-2:ذاكرة المباني":[{buildingId:"b1",current:{floors:2,style:"modern"},baseline:{floors:2,style:"modern"}},{buildingId:"b1",current:{floors:3,style:"modern"},baseline:{floors:2,style:"modern"}}],
"staff-2:فهم الطلب":[{brief:{buildingType:"house",style:"modern",scale:"1:100"}},{brief:{buildingType:"house",style:"modern"}}],
"staff-2:فحص الجودة":[{format:"raster",payload:"image/png;base64,valid",rulesPassed:true},{format:"raster",payload:"",rulesPassed:true}],
"staff-3:رؤية المشهد":[{layers:["terrain","sky","water"],requiredLayers:["terrain","sky"]},{layers:["terrain"],requiredLayers:["terrain","sky"]}]
};
const results=[];
for(const sense of batch.senses){
 const pair=cases[sense.senseId];
 if(!pair) {results.push({senseId:sense.senseId,status:"blocked_missing_case"});continue;}
 const [good,bad]=pair;
 let goodResult,badResult,error=null;
 try{goodResult=runtime.executeSense(sense.senseId,good);badResult=runtime.executeSense(sense.senseId,bad);}catch(e){error=String(e?.stack||e);}
 const verdictKey=goodResult&&Object.keys(goodResult).find(k=>typeof goodResult[k]==="boolean");
 const pass=!!verdictKey&&goodResult[verdictKey]===true&&!!badResult&&badResult[verdictKey]===false;
 results.push({senseId:sense.senseId,status:pass?"passed":"failed",successInput:good,successOutput:goodResult||null,rejectionInput:bad,rejectionOutput:badResult||null,error});
}
const passed=results.filter(x=>x.status==="passed").length,failed=results.filter(x=>x.status!=="passed").length;
const evidence={schemaVersion:2,batch:batch.batch,batchId:batch.batchId,branch:manifest.branch,testedCommit:process.env.GITHUB_SHA||null,startedAt:new Date().toISOString(),completedAt:new Date().toISOString(),senseCount:batch.senses.length,passed,failed,officialVerifiedCount:73,officialCountChanged:false,noMocksOrStubs:true,scope:"Direct deterministic execution of local input validators through JokerSensoryRuntime.executeSense. Browser/device-only behavior is not claimed by these validator checks.",senses:results};
const dir=path.join(root,"test-results");fs.mkdirSync(dir,{recursive:true});
const file=path.join(dir,batch.batchId+"-runtime-evidence.json");fs.writeFileSync(file,JSON.stringify(evidence,null,2)+"\n");
console.log(JSON.stringify({batch:batch.batch,batchId:batch.batchId,senseCount:batch.senses.length,passed,failed,evidence:file}));
if(failed)process.exitCode=1;
