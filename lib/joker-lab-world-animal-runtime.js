"use strict";
const finite=n=>typeof n==="number"&&Number.isFinite(n);
const HEX=/^#[0-9a-f]{6}$/i;
const check=(name,actual,source,passed)=>({name,actual:String(actual),source,executed:true,passed:!!passed});
function build(agentId,summary,checks,artifacts){return{schema:1,agentId,status:"executed",summary,findings:checks.map(x=>x.name+":"+x.actual),senses:checks,fileCount:0,evidence:{method:"lab-domain-runtime",checks:10,executed:10,passed:checks.filter(x=>x.passed).length,failed:checks.filter(x=>!x.passed).length},artifacts};}
function world(input={}){
 const w=input.world||{},grid=Array.isArray(w.terrainGrid)?w.terrainGrid:[],locations=Array.isArray(w.locations)?w.locations:[],paths=Array.isArray(w.paths)?w.paths:[],events=Array.isArray(w.events)?w.events:[],weather=w.weather||{};
 const gridValid=grid.length>0&&grid.every(row=>Array.isArray(row)&&row.length>0&&row.every(finite));
 const heights=gridValid?grid.flat():[],minHeight=heights.length?Math.min(...heights):null,maxHeight=heights.length?Math.max(...heights):null;
 const locationsValid=locations.length>0&&locations.every(x=>x&&typeof x.id==="string"&&finite(x.lon)&&x.lon>=-180&&x.lon<=180&&finite(x.lat)&&x.lat>=-90&&x.lat<=90);
 const distances=locations.slice(1).map((x,i)=>{const a=locations[i],r=Math.PI/180,dLat=(x.lat-a.lat)*r,dLon=(x.lon-a.lon)*r,h=Math.sin(dLat/2)**2+Math.cos(a.lat*r)*Math.cos(x.lat*r)*Math.sin(dLon/2)**2;return 12742.0176*Math.asin(Math.min(1,Math.sqrt(h)));});
 const pathValid=paths.length>0&&paths.every(p=>Array.isArray(p.nodes)&&p.nodes.length>=2&&p.nodes.every(id=>locations.some(x=>x.id===id)));
 const weatherValid=typeof weather.type==="string"&&finite(weather.temperatureC)&&finite(weather.windKph)&&weather.windKph>=0&&finite(weather.precipitationMm)&&weather.precipitationMm>=0;
 const memory=typeof w.worldId==="string"&&w.worldId.length>0&&typeof w.version==="string"&&w.version.length>0;
 const eventTimes=events.map(e=>e&&e.at).filter(finite),eventOrder=eventTimes.length===events.length&&eventTimes.every((t,i)=>i===0||t>=eventTimes[i-1]);
 const layers=Array.isArray(w.layers)?w.layers:[];
 const checks=[
  check("رؤية المشهد","layers:"+layers.length,"world.scene-layers",layers.length>0),
  check("قراءة التضاريس","grid:"+grid.length+"x"+(grid[0]?.length||0),"world.terrain-grid",gridValid),
  check("تحديد المواقع","locations:"+locations.length,"world.coordinates",locationsValid),
  check("قياس المسافات","segments:"+distances.length,"world.haversine",distances.every(finite)),
  check("إدراك العمق","relief:"+((maxHeight??0)-(minHeight??0)),"world.terrain-relief",heights.length>0&&maxHeight>=minHeight),
  check("الحركة","paths:"+paths.length,"world.path-graph",pathValid),
  check("الطقس","type:"+weather.type+";wind:"+weather.windKph,"world.weather-model",weatherValid),
  check("ذاكرة العالم","world:"+w.worldId+";version:"+w.version,"world.version-memory",memory),
  check("ترتيب الأحداث","ordered:"+eventOrder,"world.event-timeline",eventOrder),
  check("فحص الجودة","all-valid:"+[gridValid,locationsValid,pathValid,weatherValid,memory,eventOrder].every(Boolean),"world.quality",gridValid&&locationsValid&&pathValid&&weatherValid&&memory&&eventOrder)
 ];
 return build("staff-3","محلل العوالم والمدن: تضاريس وارتفاعات وإحداثيات ومسارات وطقس وذاكرة وإيقاع أحداث.",checks,{layers,gridRows:grid.length,gridColumns:grid[0]?.length||0,minHeight,maxHeight,distances,paths,weather,eventOrder});
}
function animal(input={}){
 const a=input.animal||{},joints=Array.isArray(a.skeleton)?a.skeleton:[],fur=Array.isArray(a.furColors)?a.furColors:[],sounds=Array.isArray(a.sounds)?a.sounds:[],poses=Array.isArray(a.poses)?a.poses:[],gaits=Array.isArray(a.gaits)?a.gaits:[],expressions=Array.isArray(a.expressions)?a.expressions:[];
 const anatomy=joints.length>0&&joints.every(x=>x&&typeof x.id==="string")&&new Set(joints.map(x=>x.id)).size===joints.length&&joints.every(x=>x.parent==null||joints.some(p=>p.id===x.parent));
 const furValid=fur.length>0&&fur.every(x=>typeof x==="string"&&HEX.test(x));
 const soundValid=sounds.length>0&&sounds.every(x=>x&&typeof x.asset==="string"&&typeof x.kind==="string");
 const poseValid=poses.length>0&&poses.every(x=>x&&typeof x.name==="string"&&Array.isArray(x.joints));
 const location=a.location||{},locationValid=finite(location.lon)&&location.lon>=-180&&location.lon<=180&&finite(location.lat)&&location.lat>=-90&&location.lat<=90;
 const gaitValid=gaits.length>0&&gaits.every(x=>x&&typeof x.name==="string"&&finite(x.durationMs)&&x.durationMs>0&&finite(x.frames)&&x.frames>1);
 const support=Array.isArray(a.supportPolygon)?a.supportPolygon:[],balance=support.length>=2&&finite(a.centerOfMassX)&&a.centerOfMassX>=Math.min(...support)&&a.centerOfMassX<=Math.max(...support);
 const memory=typeof a.speciesId==="string"&&a.speciesId.length>0&&typeof a.referenceId==="string"&&a.referenceId.length>0;
 const expression=expressions.length>0&&expressions.every(x=>typeof x==="string");
 const checks=[
  check("رؤية التشريح","joints:"+joints.length,"animal.skeleton",anatomy),
  check("تمييز الفرو","colors:"+fur.length,"animal.fur-palette",furValid),
  check("سماع الأصوات","sounds:"+sounds.length,"animal.sound-library",soundValid),
  check("وضعيات الجسم","poses:"+poses.length,"animal.pose-library",poseValid),
  check("تحديد الموقع","coordinates:"+location.lon+","+location.lat,"animal.location",locationValid),
  check("الحركة","gaits:"+gaits.length,"animal.gait-cycles",gaitValid),
  check("التوازن","center:"+a.centerOfMassX,"animal.balance",balance),
  check("ذاكرة الأنواع","species:"+a.speciesId,"animal.species-memory",memory),
  check("التعبير","expressions:"+expressions.length,"animal.expression-states",expression),
  check("فحص الجودة","all-valid:"+[anatomy,furValid,soundValid,poseValid,locationValid,gaitValid,balance,memory,expression].every(Boolean),"animal.quality",anatomy&&[furValid,soundValid,poseValid,locationValid,gaitValid,balance,memory,expression].every(Boolean))
 ];
 return build("staff-4","فاحص تصميم الحيوانات: هيكل عظمي وفرو وأصوات ووضعيات وموقع ومشية وتوازن وذاكرة الأنواع والتعبير.",checks,{joints:joints.length,poses:poses.length,gaits:gaits.length,furColors:fur.length});
}
function execute(agentId,task,files,input={}){if(agentId==="staff-3")return world(input);if(agentId==="staff-4")return animal(input);throw new TypeError("Unsupported world/animal lab specialist.");}
module.exports=Object.freeze({execute,world,animal});
