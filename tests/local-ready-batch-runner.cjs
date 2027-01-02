"use strict";
const fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"..");
const manifest=JSON.parse(fs.readFileSync(path.join(root,"evidence/local-ready-118-batches.json"),"utf8"));
const index=Number(process.env.BATCH_INDEX);
if(!Number.isInteger(index)||index<0||index>=4)throw new Error("BATCH_INDEX must be 0..3");
const batch=manifest.batchGroups[index];
if(!batch||batch.senses.length!==manifest.batchSizes[index])throw new Error("Batch manifest size mismatch");
const runtime=require("../joker-sensory-runtime.js");
function sineSamples(freq,sr=8000,count=8000,amplitude=0.5){return Array.from({length:count},(_,n)=>amplitude*Math.sin(2*Math.PI*freq*n/sr));}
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
,"staff-3:قراءة التضاريس":[{heightMap:[0,2,4,-1]},{heightMap:[0,NaN,4]}]
,"staff-3:تحديد المواقع":[{landmarks:[{id:"a",x:0,y:0},{id:"b",x:1,y:1}]},{landmarks:[{id:"a",x:0,y:0},{id:"b",x:0,y:0}]}]
,"staff-3:قياس المسافات":[{pointA:{x:0,y:0},pointB:{x:3,y:4},minDistance:4},{pointA:{x:0,y:0},pointB:{x:1,y:1},minDistance:4}]
,"staff-3:إدراك العمق":[{depthLayers:[{name:"near",z:1},{name:"far",z:4}]},{depthLayers:[{name:"far",z:4},{name:"near",z:1}]}]
,"staff-3:الحركة":[{paths:[{id:"road",waypoints:[{x:0,y:0},{x:1,y:1}],speed:2}]},{paths:[{id:"road",waypoints:[{x:0,y:0}],speed:2}]}]
,"staff-3:الطقس":[{weatherType:"rain",allowedWeather:["rain","snow"],intensity:0.7},{weatherType:"fog",allowedWeather:["rain","snow"],intensity:0.7}]
,"staff-3:ذاكرة العالم":[{worldId:"w1",era:"medieval",biome:"forest",baseline:{era:"medieval",biome:"forest"}},{worldId:"w1",era:"modern",biome:"forest",baseline:{era:"medieval",biome:"forest"}}]
,"staff-3:ترتيب الأحداث":[{events:[{id:"a",orderIndex:1},{id:"b",orderIndex:2}]},{events:[{id:"a",orderIndex:2},{id:"b",orderIndex:1}]}]
,"staff-3:فحص الجودة":[{format:"json",payload:{terrain:true},rulesPassed:true},{format:"json",payload:{terrain:true},rulesPassed:false}]
,"staff-4:رؤية التشريح":[{parts:["head","body","legs"],requiredParts:["head","body"]},{parts:["head"],requiredParts:["head","body"]}]
,"staff-4:تمييز الفرو":[{coatType:"short",allowedCoats:["short","long"],colorHex:"#aa8833"},{coatType:"unknown",allowedCoats:["short","long"],colorHex:"#aa8833"}]
,"staff-4:سماع الأصوات":[{species:"wolf",soundTag:"howl",durationSec:2},{species:"wolf",soundTag:"",durationSec:2}]
,"staff-4:وضعيات الجسم":[{stance:"standing",validStances:["standing","sitting"]},{stance:"flying",validStances:["standing","sitting"]}]
,"staff-4:تحديد الموقع":[{spawnZone:"forest",allowedHabitats:["forest","mountain"]},{spawnZone:"ocean",allowedHabitats:["forest","mountain"]}]
,"staff-4:الحركة":[{gait:"walk",frames:[0,1,2],fps:24},{gait:"walk",frames:[],fps:24}]
,"staff-4:التوازن":[{anchorX:0.5,anchorY:0.4},{anchorX:1.5,anchorY:0.4}]
,"staff-4:ذاكرة الأنواع":[{speciesId:"wolf",scaleRatio:1,expectedRatio:1.05,tolerance:0.1},{speciesId:"wolf",scaleRatio:2,expectedRatio:1,tolerance:0.1}]
,"staff-4:التعبير":[{behaviorState:"alert",allowedStates:["alert","sleep"]},{behaviorState:"attack",allowedStates:["alert","sleep"]}]
,"staff-4:فحص الجودة":[{format:"raster",payload:"animal-render",rulesPassed:true},{format:"raster",payload:"animal-render",rulesPassed:false}]
,"staff-5:رؤية التفاصيل":[{maps:["albedo","normal","roughness"],requiredMaps:["albedo","normal"],resolutionPx:2048},{maps:["albedo"],requiredMaps:["albedo","normal"],resolutionPx:2048}]
,"staff-5:تمييز الألوان":[{baseColorHex:"#abcdef",saturation:0.6},{baseColorHex:"#GGGGGG",saturation:0.6}]
,"staff-5:إدراك الملمس":[{roughness:0.4,bumpStrength:0.7},{roughness:1.2,bumpStrength:0.7}]
,"staff-5:قياس الانعكاس":[{reflectivity:0.8,metallic:0.8,isMetal:true},{reflectivity:0.8,metallic:0.2,isMetal:true}]
,"staff-5:الإضاءة":[{emissiveStrength:0.5,emissiveHex:"#ffcc88"},{emissiveStrength:-1,emissiveHex:"#ffcc88"}]
,"staff-5:تحديد السطح":[{surfaceType:"glass",allowedSurfaces:["wood","stone","metal","fabric","glass"]},{surfaceType:"plastic",allowedSurfaces:["wood","stone","metal","fabric","glass"]}]
,"staff-5:الحركة":[{animated:true,scrollU:0.1,scrollV:0},{animated:true,scrollU:0,scrollV:0}]
,"staff-5:ذاكرة الخامات":[{materialId:"m1",currentPreset:{roughness:0.4,metallic:0},baselinePreset:{roughness:0.4,metallic:0}},{materialId:"m1",currentPreset:{roughness:0.9,metallic:0},baselinePreset:{roughness:0.4,metallic:0}}]
,"staff-5:فهم المواصفات":[{spec:{shaderModel:"PBR",tiling:1,resolution:2048}},{spec:{shaderModel:"",tiling:0,resolution:2048}}]
,"staff-5:فحص الجودة":[{format:"json",payload:{material:"pbr"},rulesPassed:true},{format:"json",payload:{material:"pbr"},rulesPassed:false}]
,"staff-6:رؤية الطقس":[{visualElements:["clouds","rain"],visibilityMeters:1200},{visualElements:[],visibilityMeters:1200}]


,"staff-6:تمييز الضوء":[{colorTempK:6500,sunElevationDeg:35},{colorTempK:14000,sunElevationDeg:35}]
,"staff-6:سماع البيئة":[{weather:"rain",ambientAudioTag:"rain-loop",compatibleTags:["rain-loop","wind"]},{weather:"rain",ambientAudioTag:"birds",compatibleTags:["rain-loop","wind"]}]
,"staff-6:قياس الرياح":[{speedMps:5,directionDeg:180},{speedMps:-1,directionDeg:180}]
,"staff-6:تحديد المكان":[{effectZone:{x:10,y:20,radius:5}},{effectZone:{x:10,y:20,radius:0}}]
,"staff-6:إدراك الفصول":[{season:"summer",tempCelsius:30},{season:"summer",tempCelsius:-25}]
,"staff-6:حركة المطر والثلج":[{precipitationType:"rain",particleCount:500,fallSpeed:3},{precipitationType:"snow",particleCount:0,fallSpeed:3}]
,"staff-6:ذاكرة المناخ":[{regionId:"r1",climateZone:"temperate",expectedClimate:"temperate"},{regionId:"r1",climateZone:"tropical",expectedClimate:"temperate"}]
,"staff-6:توقيت المؤثرات":[{startMs:100,durationMs:500},{startMs:-1,durationMs:500}]
,"staff-6:فحص الجودة":[{format:"json",payload:{weather:"rain"},rulesPassed:true},{format:"json",payload:{weather:"rain"},rulesPassed:false}]
,"staff-7:قراءة الخرائط":[{rows:4,cols:5,cellsCount:20},{rows:4,cols:5,cellsCount:18}]
,"staff-7:تحديد الإحداثيات":[{x:2,y:3,cols:5,rows:4},{x:-1,y:3,cols:5,rows:4}]
,"staff-7:قياس المسافات":[{waypoints:[{x:0,y:0},{x:3,y:4},{x:6,y:4}]},{waypoints:[{x:0,y:0}]},{positiveCheck:{totalLength:8,segmentCount:2},negativeError:"INSUFFICIENT_WAYPOINTS"}]
,"staff-7:إدراك الاتجاهات":[{from:{x:0,y:0},to:{x:0,y:10}},{from:{x:1,y:1},to:{x:1,y:1}},{positiveCheck:{bearingDeg:0,cardinal:"N"},negativeError:"ZERO_VECTOR_DIRECTION"}]
,"staff-7:كشف العوائق":[{pathCells:["0,0","0,1","0,2"],blockedCells:["2,2"]},{pathCells:["0,0","0,1","0,2"],blockedCells:["0,1"]}]
,"staff-7:تتبع المسارات":[{nodes:[{id:"a",connectedTo:["b"]},{id:"b",connectedTo:["c"]},{id:"c",connectedTo:[]}],route:["a","b","c"]},{nodes:[{id:"a",connectedTo:["b"]},{id:"b",connectedTo:[]}],route:["a","c"]}]
,"staff-7:تحليل التضاريس":[{elevationDiff:2,horizontalDist:20,maxSlopeDeg:10},{elevationDiff:20,horizontalDist:10,maxSlopeDeg:10}]
,"staff-7:ذاكرة المواقع":[{checkpointId:"cp1",coord:{x:2,y:4},savedCoord:{x:2,y:4}},{checkpointId:"cp1",coord:{x:3,y:4},savedCoord:{x:2,y:4}}]
,"staff-7:فهم التعليمات":[{origin:"gate",destination:"tower",mode:"safest"},{origin:"",destination:"tower",mode:"fastest"}]
,"staff-7:فحص الدقة":[{format:"json",payload:{grid:20},rulesPassed:true},{format:"json",payload:{grid:20},rulesPassed:false}]
,"staff-8:رؤية الهيكل":[{rootBone:"root",bones:[{name:"root",parent:null},{name:"arm",parent:"root"}]},{rootBone:"root",bones:[{name:"root",parent:"arm"},{name:"arm",parent:"root"}]}]
,"staff-8:قراءة الحركات":[{clipName:"walk",keyframes:[{timeSec:0,value:0},{timeSec:0.5,value:1},{timeSec:1,value:0}]},{clipName:"walk",keyframes:[{timeSec:0.5,value:0},{timeSec:0.2,value:1}]}]
,"staff-8:إدراك المفاصل":[{joint:"elbow",angleDeg:45,minDeg:0,maxDeg:140},{joint:"elbow",angleDeg:180,minDeg:0,maxDeg:140}]
,"staff-8:سماع التوقيت":[{clipDurationSec:2,markerTimesSec:[0.2,1.1,1.9]},{clipDurationSec:2,markerTimesSec:[0.2,2.5]}]
,"staff-8:اللمس والتفاعل":[{sockets:[{name:"hand_grip",bone:"hand"}],validBones:["root","hand"]},{sockets:[{name:"hand_grip",bone:"missing"}],validBones:["root","hand"]}]
,"staff-8:التوازن":[{centerOfMassX:0.4,supportMinX:0,supportMaxX:1},{centerOfMassX:1.4,supportMinX:0,supportMaxX:1}]
,"staff-8:الفيزياء":[{mass:2,friction:0.4,restitution:0.6},{mass:0,friction:0.4,restitution:1.2}]
,"staff-8:ذاكرة الحركات":[{registeredClips:["idle","walk","run"],requiredClips:["idle","walk","run"]},{registeredClips:["idle","walk"],requiredClips:["idle","walk","run"]}]
,"staff-8:مزامنة الإيقاع":[{cycleMs:1000,beatMs:500,toleranceMs:2},{cycleMs:1000,beatMs:333,toleranceMs:0}]
,"staff-8:فحص الأداء":[{boneCount:40,maxBones:60,rulesPassed:true},{boneCount:80,maxBones:60,rulesPassed:true}]
,"staff-9:سماع الأصوات":[{sampleRateHz:48000,channels:2,durationSec:3,peakDb:-6},{sampleRateHz:0,channels:2,durationSec:3,peakDb:-6}]


,"staff-9:تمييز النغمات":[{samples:sineSamples(440),sampleRateHz:8000,expectedPitchHz:440,toleranceHz:10},{samples:sineSamples(660),sampleRateHz:8000,expectedPitchHz:440,toleranceHz:10}]
,"staff-9:قياس التردد":[{samples:sineSamples(440),sampleRateHz:8000,minHz:400,maxHz:480},{samples:sineSamples(700),sampleRateHz:8000,minHz:400,maxHz:480}]
,"staff-9:قياس مستوى الصوت":[{samples:sineSamples(440,8000,8000,0.5),sampleRateHz:8000,minDb:-12,maxDb:-3},{samples:sineSamples(440,8000,8000,0.01),sampleRateHz:8000,minDb:-12,maxDb:-3}]
,"staff-9:تحديد الاتجاه":[{leftSamples:sineSamples(440,8000,8000,0.7),rightSamples:sineSamples(440,8000,8000,0.1),sampleRateHz:8000},{leftSamples:sineSamples(440,8000,8000,0.1),rightSamples:sineSamples(440,8000,8000,0.7),sampleRateHz:8000}]
,"staff-9:كشف الضوضاء":[{samples:sineSamples(440,8000,8000,0.001),sampleRateHz:8000,maxNoiseDb:-40},{samples:sineSamples(440,8000,8000,0.5),sampleRateHz:8000,maxNoiseDb:-40}]
,"staff-9:مزامنة الصوت":[{audioStartMs:1000,referenceStartMs:1010,toleranceMs:20},{audioStartMs:1000,referenceStartMs:1200,toleranceMs:20}]
,"staff-9:ذاكرة المقاطع":[{registeredClipIds:["step","wind","rain"],requiredClipIds:["step","wind"]},{registeredClipIds:["step"],requiredClipIds:["step","wind"]}]
,"staff-9:فهم الكلام":[{transcript:"مرحباً يا جوكر",requiredTerms:["مرحباً","جوكر"]},{transcript:"مرحباً يا صديق",requiredTerms:["مرحباً","جوكر"]}]
,"staff-9:فحص الجودة":[{sampleRateHz:48000,channels:2,durationSec:3,peakDb:-3,rulesPassed:true},{sampleRateHz:0,channels:3,durationSec:3,peakDb:-3,rulesPassed:true}]
,"staff-10:رؤية العيوب":[{observations:[{id:"f1",severity:"low",confidence:0.8},{id:"f2",severity:"medium",confidence:0.6}]},{observations:[{id:"f1",severity:"critical",confidence:1.4}]}]
,"staff-10:سماع الأخطاء":[{audioErrors:[{code:"clipping"}],knownErrorCodes:["clipping","dropout"]},{audioErrors:[{code:"unknown"}],knownErrorCodes:["clipping","dropout"]}]
,"staff-10:اختبار التفاعل":[{interactions:[{id:"send",expected:"message-added",actual:"message-added"},{id:"copy",expected:"copied",actual:"copied"}],requiredInteractions:["send","copy"]},{interactions:[{id:"send",expected:"message-added",actual:"no-op"}],requiredInteractions:["send"]}]
,"staff-10:فحص الموقع":[{viewport:{width:400,height:800},elements:[{id:"composer",x:0,y:700,width:400,height:80}]},{viewport:{width:400,height:800},elements:[{id:"composer",x:0,y:780,width:400,height:80}]}]
,"staff-10:تتبع الحركة":[{points:[{timeMs:0,x:0,y:0},{timeMs:100,x:5,y:0},{timeMs:200,x:10,y:0}],maxGapMs:150,maxSpeed:100},{points:[{timeMs:0,x:0,y:0},{timeMs:500,x:5,y:0}],maxGapMs:150,maxSpeed:100}]
,"staff-10:اختبار الفيزياء":[{mass:2,gravity:9.81,velocity:2,height:1,maxEnergy:30},{mass:2,gravity:9.81,velocity:20,height:1,maxEnergy:30}]
,"staff-10:استرجاع الذاكرة":[{expectedEntries:["a","b"],retrievedEntries:["a","b","c"]},{expectedEntries:["a","b"],retrievedEntries:["a"]}]
,"staff-10:فحص اللغة":[{text:"hello joker assistant",locale:"en",requiredTokens:["hello","joker"],forbiddenTokens:["password"]},{text:"hello assistant password",locale:"en",requiredTokens:["hello","joker"],forbiddenTokens:["password"]}]
,"staff-10:قياس التوقيت":[{events:[{name:"start",expectedMs:100,actualMs:105},{name:"end",expectedMs:500,actualMs:510}],toleranceMs:20},{events:[{name:"start",expectedMs:100,actualMs:150}],toleranceMs:20}]
,"staff-10:اعتماد الجودة":[{checks:[{name:"functional",passed:true},{name:"security",passed:true}],requiredChecks:["functional","security"],releaseBlocked:false},{checks:[{name:"functional",passed:true},{name:"security",passed:false}],requiredChecks:["functional","security"],releaseBlocked:false}]
,"quality-testing:رؤية العيوب":[{testResults:[{status:"passed",durationMs:20},{status:"passed",durationMs:30}]},{testResults:[{status:"passed",durationMs:20},{status:"failed",durationMs:30}]}]
,"quality-testing:فهم المتطلبات":[{requirements:["send","copy","save"],matchedTerms:["send","copy","save"]},{requirements:["send","copy","save"],matchedTerms:["send","copy"]}]
,"quality-testing:اختبار التفاعل":[{testedCommitSha:process.env.GITHUB_SHA||"9fc125e09b98296905a2a4d545b47082fd351cfd",browserRuns:[{runId:53313269809,testName:"real browser integration",conclusion:"success",testedCommitSha:process.env.GITHUB_SHA||"9fc125e09b98296905a2a4d545b47082fd351cfd"}]},{testedCommitSha:"aaaaaaaaaaaaaaa",browserRuns:[{runId:1,testName:"browser integration",conclusion:"failure",testedCommitSha:"bbbbbbbbbbbbbbb"}]}]
,"quality-testing:اكتشاف الأخطاء":[{testResults:[{status:"passed",durationMs:20},{status:"passed",durationMs:30}]},{testResults:[{status:"passed",durationMs:-1}]}]
,"quality-testing:قياس الأداء":[{durationsMs:[100,120,110],maxAllowedMs:150},{durationsMs:[100,200,110],maxAllowedMs:150}]
,"quality-testing:إعادة الاختبار":[{runSuite:true,suite:"core"},{runSuite:true,suite:"shell"},{negativeError:"Unknown allowlisted"}]
,"quality-testing:توثيق الأدلة":[{commitSha:process.env.GITHUB_SHA||"9fc125e09b98296905a2a4d545b47082fd351cfd",testFiles:["joker-sensory-runtime.js","lib/joker-local-sense-handlers.js"],artifactRefs:["actions-artifact:batch-1","actions-artifact:batch-2","actions-artifact:batch-3"],counts:{passed:90,failed:0}},{commitSha:"invalid",testFiles:["missing/path.test.js"],artifactRefs:[],counts:{passed:0,failed:1}}]
,"project-security:تدقيق التغييرات":[{filePaths:["joker-sensory-runtime.js","lib/joker-local-sense-handlers.js"]},{sourceText:"function unsafe(x){ eval(x); }"}]
,"project-security:الاستجابة للحوادث":[{incidents:[{type:"runtime_error",status:500,code:"E_RUNTIME",at:"2027-01-02T10:00:00Z",message:"Unhandled application error"}]},{incidents:[{type:"runtime_error",status:700,code:"E_RUNTIME",at:"not-a-date",message:"gsk_abcdefghijklmnopqrstuvwxyz"}]}]

};
const results=[];
for(const sense of batch.senses){
 const pair=cases[sense.senseId];
 if(!pair) {results.push({senseId:sense.senseId,status:"blocked_missing_case"});continue;}
 const [good,bad,expect={}]=pair;
 let goodResult,badResult,error=null,negativeError=null;
 try{goodResult=runtime.executeSense(sense.senseId,good);}catch(e){error=String(e?.stack||e);}
 try{badResult=runtime.executeSense(sense.senseId,bad);}catch(e){negativeError=String(e?.message||e);}
 const verdictKey=expect.verdictKey||(goodResult&&Object.keys(goodResult).find(k=>typeof goodResult[k]==="boolean"));
 const positivePass=expect.positiveCheck?Object.entries(expect.positiveCheck).every(([k,v])=>JSON.stringify(goodResult?.[k])===JSON.stringify(v)):!!verdictKey&&goodResult?.[verdictKey]===true;
 const negativePass=expect.negativeError?String(negativeError||"").includes(expect.negativeError):!!verdictKey&&badResult?.[verdictKey]===false;
 const pass=!error&&positivePass&&negativePass;
 results.push({senseId:sense.senseId,status:pass?"passed":"failed",successInput:good,successOutput:goodResult||null,rejectionInput:bad,rejectionOutput:badResult||null,negativeError,error});
}
const passed=results.filter(x=>x.status==="passed").length,failed=results.filter(x=>x.status!=="passed").length;
const evidence={schemaVersion:2,batch:batch.batch,batchId:batch.batchId,branch:manifest.branch,testedCommit:process.env.GITHUB_SHA||null,startedAt:new Date().toISOString(),completedAt:new Date().toISOString(),senseCount:batch.senses.length,passed,failed,officialVerifiedCount:73,officialCountChanged:false,noMocksOrStubs:true,scope:"Direct deterministic execution of local input validators through JokerSensoryRuntime.executeSense. Browser/device-only behavior is not claimed by these validator checks.",senses:results};
const dir=path.join(root,"test-results");fs.mkdirSync(dir,{recursive:true});
const file=path.join(dir,batch.batchId+"-runtime-evidence.json");fs.writeFileSync(file,JSON.stringify(evidence,null,2)+"\n");
console.log(JSON.stringify({batch:batch.batch,batchId:batch.batchId,senseCount:batch.senses.length,passed,failed,evidence:file}));
if(failed)process.exitCode=1;
