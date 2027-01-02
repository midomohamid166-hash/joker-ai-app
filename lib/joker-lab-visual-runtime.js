"use strict";
const HEX=/^#[0-9a-f]{6}$/i;
const finite=n=>typeof n==="number"&&Number.isFinite(n);
function check(name,actual,source,passed){return{name,actual:String(actual),source,executed:true,passed:!!passed};}
function character(input={}){
 const a=input.character||{},meshes=Array.isArray(a.meshes)?a.meshes:[],palette=Array.isArray(a.palette)?a.palette:[],cues=Array.isArray(a.audioCues)?a.audioCues:[],zones=Array.isArray(a.touchZones)?a.touchZones:[],joints=Array.isArray(a.joints)?a.joints:[],poses=Array.isArray(a.poses)?a.poses:[],clips=Array.isArray(a.animations)?a.animations:[],supports=a.supportPolygon,states=Array.isArray(a.expressions)?a.expressions:[];
 const details=meshes.length>0&&meshes.every(x=>x&&typeof x.id==="string"&&finite(x.vertices)&&x.vertices>0);
 const colors=palette.length>0&&palette.every(x=>typeof x==="string"&&HEX.test(x));
 const sound=cues.length>0&&cues.every(x=>x&&typeof x.id==="string"&&typeof x.asset==="string");
 const touch=zones.length>0&&zones.every(x=>x&&finite(x.x)&&finite(x.y)&&finite(x.width)&&finite(x.height)&&x.width>0&&x.height>0);
 const hierarchy=joints.length>0&&joints.every(x=>x&&typeof x.id==="string")&&new Set(joints.map(x=>x.id)).size===joints.length&&joints.every(x=>x.parent==null||joints.some(p=>p.id===x.parent));
 const poseValid=poses.length>0&&poses.every(x=>x&&typeof x.name==="string"&&Array.isArray(x.jointValues));
 const movement=clips.length>0&&clips.every(x=>x&&typeof x.name==="string"&&finite(x.durationMs)&&x.durationMs>0&&finite(x.frameCount)&&x.frameCount>1);
 const balance=Array.isArray(supports)&&supports.length>=2&&finite(a.centerOfMassX)&&a.centerOfMassX>=Math.min(...supports)&&a.centerOfMassX<=Math.max(...supports);
 const memory=typeof a.designMemoryId==="string"&&a.designMemoryId.length>0&&Array.isArray(a.referenceVersions)&&a.referenceVersions.length>0;
 const expression=states.length>0&&states.every(x=>typeof x==="string");
 const checks=[
  check("رؤية التفاصيل","meshes:"+meshes.length,"character.mesh-geometry",details),
  check("تمييز الألوان","valid-colors:"+palette.filter(x=>typeof x==="string"&&HEX.test(x)).length,"character.palette",colors),
  check("سماع الصوت","audio-cues:"+cues.length,"character.audio-cues",sound),
  check("اللمس","touch-zones:"+zones.length,"character.hit-zones",touch),
  check("الوضعيات","poses:"+poses.length,"character.pose-data",poseValid),
  check("الحركة","animation-clips:"+clips.length,"character.animation-clips",movement),
  check("التوازن","center-of-mass:"+a.centerOfMassX,"character.support-polygon",balance),
  check("ذاكرة التصميم","memory:"+!!a.designMemoryId,"character.design-memory",memory),
  check("التعبير","expressions:"+states.length,"character.expression-states",expression),
  check("فحص الجودة","hierarchy:"+hierarchy+";all:"+[details,colors,sound,touch,poseValid,movement,balance,memory,expression].every(Boolean),"character.quality-gate",hierarchy&&[details,colors,sound,touch,poseValid,movement,balance,memory,expression].every(Boolean))
 ];
 return make("staff-1","فحص شخصية ثلاثية الأبعاد: هندسة الهيكل والألوان ومناطق التفاعل والوضعيات والحركة والتوازن والذاكرة والتعبيرات.",checks,{meshes:meshes.length,joints:joints.length,poses:poses.length,animations:clips.length});
}
function building(input={}){
 const b=input.building||{},facades=Array.isArray(b.facades)?b.facades:[],signs=Array.isArray(b.signs)?b.signs:[],materials=Array.isArray(b.materials)?b.materials:[],d=b.dimensions||{},doors=Array.isArray(b.doors)?b.doors:[],lights=Array.isArray(b.lights)?b.lights:[],coords=b.location||{},memory=Array.isArray(b.memoryVersions)?b.memoryVersions:[],requirements=Array.isArray(input.requirements)?input.requirements:[];
 const facade=facades.length>0&&facades.every(x=>x&&typeof x.id==="string"&&finite(x.area)&&x.area>0);
 const signage=signs.length>0&&signs.every(x=>x&&typeof x.text==="string"&&x.text.trim().length>0&&typeof x.facadeId==="string"&&facades.some(f=>f.id===x.facadeId));
 const material=materials.length>0&&materials.every(x=>x&&typeof x.name==="string"&&typeof x.texture==="string"&&x.texture.length>0);
 const dimensions=["width","depth","height"].every(k=>finite(d[k])&&d[k]>0);
 const location=finite(coords.lon)&&coords.lon>=-180&&coords.lon<=180&&finite(coords.lat)&&coords.lat>=-90&&coords.lat<=90;
 const doorMotion=doors.length>0&&doors.every(x=>x&&typeof x.id==="string"&&finite(x.openDegrees)&&x.openDegrees>=0&&x.openDegrees<=180&&finite(x.durationMs)&&x.durationMs>0);
 const lighting=lights.length>0&&lights.every(x=>x&&finite(x.intensity)&&x.intensity>=0&&x.intensity<=100000&&typeof x.type==="string");
 const memoryOk=typeof b.memoryId==="string"&&b.memoryId.length>0&&memory.length>0;
 const requestMatch=requirements.every(r=>typeof r==="string"&&[...facades,...materials].some(x=>JSON.stringify(x).toLowerCase().includes(r.toLowerCase())));
 const quality=[facade,signage,material,dimensions,location,doorMotion,lighting,memoryOk,requestMatch].every(Boolean);
 const checks=[
  check("رؤية الواجهات","facades:"+facades.length,"building.facades",facade),
  check("قراءة اللافتات","signs:"+signs.length,"building.signage",signage),
  check("تمييز الخامات","materials:"+materials.length,"building.materials",material),
  check("قياس الأبعاد","dimensions:"+[d.width,d.depth,d.height].join("x"),"building.dimensions",dimensions),
  check("تحديد الموقع","coordinates:"+coords.lon+","+coords.lat,"building.location",location),
  check("حركة الأبواب","doors:"+doors.length,"building.door-animation",doorMotion),
  check("الإضاءة","lights:"+lights.length,"building.lighting",lighting),
  check("ذاكرة المباني","memory-versions:"+memory.length,"building.design-memory",memoryOk),
  check("فهم الطلب","matched-requirements:"+requirements.length,"building.requirements",requestMatch),
  check("فحص الجودة","passed:"+quality,"building.quality-gate",quality)
 ];
 return make("staff-2","فحص مبنى وواجهاته: اللافتات والخامات والأبعاد والإحداثيات وحركة الأبواب والإضاءة وذاكرة التصميم ومتطلبات المهمة.",checks,{facades:facades.length,signs:signs.length,materials:materials.length,doors:doors.length,lights:lights.length});
}
function make(agentId,summary,checks,artifacts){return{schema:1,agentId,status:"executed",summary,findings:checks.map(x=>x.name+":"+x.actual),senses:checks,fileCount:0,evidence:{method:"lab-domain-runtime",checks:10,executed:10,passed:checks.filter(x=>x.passed).length,failed:checks.filter(x=>!x.passed).length},artifacts};}
function execute(agentId,task,files,input={}){if(agentId==="staff-1")return character(input);if(agentId==="staff-2")return building(input);throw new TypeError("Unsupported visual lab specialist.");}
module.exports=Object.freeze({execute,character,building});
