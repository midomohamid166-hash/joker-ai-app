"use strict";
const finite=n=>typeof n==="number"&&Number.isFinite(n);
const HEX=/^#[0-9a-f]{6}$/i;
const check=(name,actual,source,passed)=>({name,actual:String(actual),source,executed:true,passed:!!passed});
function result(agentId,summary,checks,artifacts){return{schema:1,agentId,status:"executed",summary,findings:checks.map(x=>x.name+":"+x.actual),senses:checks,fileCount:0,evidence:{method:"lab-domain-runtime",checks:10,executed:10,passed:checks.filter(x=>x.passed).length,failed:checks.filter(x=>!x.passed).length},artifacts};}
function material(input={}){
 const m=input.material||{},maps=Array.isArray(m.maps)?m.maps:[],palette=Array.isArray(m.palette)?m.palette:[],roughness=Array.isArray(m.roughnessSamples)?m.roughnessSamples:[],reflection=Array.isArray(m.reflectanceSamples)?m.reflectanceSamples:[],lights=Array.isArray(m.lightingSamples)?m.lightingSamples:[],motion=Array.isArray(m.motion)?m.motion:[],specs=Array.isArray(input.requirements)?input.requirements:[];
 const mapTypes=new Set(maps.map(x=>x&&x.type)),mapsValid=["albedo","normal","roughness"].every(x=>mapTypes.has(x))&&maps.every(x=>x&&typeof x.asset==="string"&&finite(x.width)&&finite(x.height)&&x.width>0&&x.height>0);
 const colors=palette.length>0&&palette.every(x=>typeof x==="string"&&HEX.test(x));
 const texture=roughness.length>0&&roughness.every(x=>finite(x)&&x>=0&&x<=1);
 const reflectionValid=reflection.length>0&&reflection.every(x=>finite(x)&&x>=0&&x<=1);
 const lighting=lights.length>0&&lights.every(x=>x&&finite(x.intensity)&&x.intensity>=0&&finite(x.response)&&x.response>=0);
 const surface=typeof m.surfaceType==="string"&&m.surfaceType.length>0&&finite(m.uvScale)&&m.uvScale>0;
 const movement=motion.every(x=>x&&finite(x.durationMs)&&x.durationMs>0&&finite(x.offsetX)&&finite(x.offsetY));
 const memory=typeof m.memoryId==="string"&&m.memoryId.length>0&&Array.isArray(m.versions)&&m.versions.length>0;
 const specsMatch=specs.every(x=>typeof x==="string"&&JSON.stringify(m).toLowerCase().includes(x.toLowerCase()));
 const quality=[mapsValid,colors,texture,reflectionValid,lighting,surface,movement,memory,specsMatch].every(Boolean);
 const checks=[
  check("رؤية التفاصيل","maps:"+maps.length,"material.texture-maps",mapsValid),
  check("تمييز الألوان","palette:"+palette.length,"material.palette",colors),
  check("إدراك الملمس","roughness-samples:"+roughness.length,"material.roughness",texture),
  check("قياس الانعكاس","reflectance-samples:"+reflection.length,"material.reflectance",reflectionValid),
  check("الإضاءة","lighting-samples:"+lights.length,"material.lighting-response",lighting),
  check("تحديد السطح","surface:"+m.surfaceType+";uv:"+m.uvScale,"material.surface-coordinates",surface),
  check("الحركة","motion-keys:"+motion.length,"material.animated-parameters",movement),
  check("ذاكرة الخامات","memory:"+m.memoryId,"material.version-memory",memory),
  check("فهم المواصفات","matched:"+specs.length,"material.requirements",specsMatch),
  check("فحص الجودة","passed:"+quality,"material.quality-gate",quality)
 ];
 return result("staff-5","فاحص الخامات والمواد: خرائط النسيج والألوان والخشونة والانعكاس والاستجابة للضوء والسطح والذاكرة والمواصفات.",checks,{maps:maps.length,palette,roughness,reflectance:reflection,quality});
}
function environment(input={}){
 const e=input.environment||{},weather=e.weather||{},lights=Array.isArray(e.lights)?e.lights:[],sounds=Array.isArray(e.ambientSounds)?e.ambientSounds:[],wind=e.wind||{},location=e.location||{},season=e.season||{},precip=Array.isArray(e.precipitation)?e.precipitation:[],memory=typeof e.climateMemoryId==="string"&&e.climateMemoryId.length>0,events=Array.isArray(e.effects)?e.effects:[];
 const weatherValid=typeof weather.type==="string"&&finite(weather.visibilityKm)&&weather.visibilityKm>=0&&finite(weather.temperatureC);
 const lightValid=lights.length>0&&lights.every(x=>x&&finite(x.intensity)&&x.intensity>=0&&typeof x.kind==="string");
 const soundValid=sounds.length>0&&sounds.every(x=>x&&typeof x.asset==="string"&&typeof x.kind==="string");
 const windValid=finite(wind.speedKph)&&wind.speedKph>=0&&finite(wind.directionDegrees)&&wind.directionDegrees>=0&&wind.directionDegrees<360;
 const locationValid=finite(location.lon)&&location.lon>=-180&&location.lon<=180&&finite(location.lat)&&location.lat>=-90&&location.lat<=90;
 const seasonValid=["spring","summer","autumn","winter"].includes(season.name)&&finite(season.progress)&&season.progress>=0&&season.progress<=1;
 const precipValid=precip.every(x=>x&&["rain","snow","hail","dust"].includes(x.type)&&finite(x.rate)&&x.rate>=0);
 const timing=events.length>0&&events.every(x=>x&&finite(x.atMs)&&x.atMs>=0&&finite(x.durationMs)&&x.durationMs>0);
 const quality=[weatherValid,lightValid,soundValid,windValid,locationValid,seasonValid,precipValid,memory,timing].every(Boolean);
 const checks=[
  check("رؤية الطقس","type:"+weather.type+";visibility:"+weather.visibilityKm,"environment.weather",weatherValid),
  check("تمييز الضوء","lights:"+lights.length,"environment.lighting",lightValid),
  check("سماع البيئة","ambient-sounds:"+sounds.length,"environment.audio",soundValid),
  check("قياس الرياح","speed:"+wind.speedKph+";direction:"+wind.directionDegrees,"environment.wind",windValid),
  check("تحديد المكان","coordinates:"+location.lon+","+location.lat,"environment.location",locationValid),
  check("إدراك الفصول","season:"+season.name+";progress:"+season.progress,"environment.season",seasonValid),
  check("حركة المطر والثلج","precipitation:"+precip.length,"environment.particles",precipValid),
  check("ذاكرة المناخ","memory:"+e.climateMemoryId,"environment.climate-memory",memory),
  check("توقيت المؤثرات","effects:"+events.length,"environment.effect-timeline",timing),
  check("فحص الجودة","passed:"+quality,"environment.quality",quality)
 ];
 return result("staff-6","محرك البيئة والطقس: الرؤية والضوء والصوت والرياح والموقع والفصول والهطول والذاكرة وتوقيت المؤثرات.",checks,{weather,lights,sounds,wind,location,season,precipitation:precip,effects:events,quality});
}
function execute(agentId,task,files,input={}){if(agentId==="staff-5")return material(input);if(agentId==="staff-6")return environment(input);throw new TypeError("Unsupported material/environment lab specialist.");}
module.exports=Object.freeze({execute,material,environment});
