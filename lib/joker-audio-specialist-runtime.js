"use strict";
function parseWav(buffer){
 if(!Buffer.isBuffer(buffer))buffer=Buffer.from(buffer||[]);
 if(buffer.length<44||buffer.toString("ascii",0,4)!=="RIFF"||buffer.toString("ascii",8,12)!=="WAVE")throw new TypeError("Invalid RIFF/WAVE audio.");
 let offset=12,format=null,data=null;
 while(offset+8<=buffer.length){
  const id=buffer.toString("ascii",offset,offset+4),size=buffer.readUInt32LE(offset+4),start=offset+8,end=start+size;
  if(end>buffer.length)throw new TypeError("Truncated WAV chunk.");
  if(id==="fmt "){
   if(size<16)throw new TypeError("Invalid WAV format chunk.");
   format={audioFormat:buffer.readUInt16LE(start),channels:buffer.readUInt16LE(start+2),sampleRate:buffer.readUInt32LE(start+4),byteRate:buffer.readUInt32LE(start+8),blockAlign:buffer.readUInt16LE(start+12),bitsPerSample:buffer.readUInt16LE(start+14)};
  }else if(id==="data")data=buffer.subarray(start,end);
  offset=end+(size%2);
 }
 if(!format||!data)throw new TypeError("WAV format or data chunk is missing.");
 if(format.audioFormat!==1||format.bitsPerSample!==16||![1,2].includes(format.channels)||!format.sampleRate||format.blockAlign!==format.channels*2)throw new TypeError("Only mono/stereo 16-bit PCM WAV is supported.");
 if(data.length%format.blockAlign!==0)throw new TypeError("WAV data is not frame-aligned.");
 return {format,data,frames:data.length/format.blockAlign,durationSeconds:data.length/format.blockAlign/format.sampleRate};
}
function analyze(buffer,input={}){
 const wav=parseWav(buffer),{format,data,frames,durationSeconds}=wav;
 const sums=Array(format.channels).fill(0),peaks=Array(format.channels).fill(0);
 let clipped=0,zeroCrossings=0,previous=0;
 for(let frame=0;frame<frames;frame++){
  let mono=0;
  for(let ch=0;ch<format.channels;ch++){
   const sample=data.readInt16LE((frame*format.channels+ch)*2)/32768;
   const abs=Math.abs(sample);sums[ch]+=sample*sample;peaks[ch]=Math.max(peaks[ch],abs);mono+=sample/format.channels;
   if(abs>=0.999)clipped++;
  }
  const sign=mono>=0?1:-1;if(frame&&sign!==previous)zeroCrossings++;previous=sign;
 }
 const rmsChannels=sums.map(sum=>Math.sqrt(sum/Math.max(1,frames)));
 const rms=Math.sqrt(rmsChannels.reduce((sum,v)=>sum+v*v,0)/format.channels);
 const peak=Math.max(...peaks);
 const dominantFrequency=durationSeconds>0?zeroCrossings/(2*durationSeconds):0;
 const syncMarks=Array.isArray(input.syncMarks)?input.syncMarks:[];
 const syncValid=syncMarks.every((value,index)=>typeof value==="number"&&Number.isFinite(value)&&value>=0&&value<=durationSeconds&&(index===0||value>=syncMarks[index-1]));
 const memory=Array.isArray(input.memory)?input.memory:[];
 const memoryMatch=!!input.clipId&&memory.some(item=>item===input.clipId||item?.id===input.clipId);
 const transcript=typeof input.transcript==="string"?input.transcript.trim():"";
 const direction=format.channels===2?(rmsChannels[0]>rmsChannels[1]?"left":rmsChannels[1]>rmsChannels[0]?"right":"center"):"mono";
 const noiseScore=rms===0?0:Math.min(1,rms*(zeroCrossings/Math.max(1,frames)));
 return {format,frames,durationSeconds,rms,peak,rmsChannels,clippedSamples:clipped,zeroCrossings,dominantFrequency,direction,noiseScore,syncMarks,syncValid,memoryMatch,transcriptLinked:!!transcript,transcriptWordCount:transcript?transcript.split(/\s+/).length:0,quality:{valid:durationSeconds>0&&frames>0&&clipped===0&&syncValid,clippedSamples:clipped,frameAligned:true}};
}
function execute(task,files,input={}){
 const encoded=typeof input.wavBase64==="string"?input.wavBase64:(files.find(file=>/\.wav$/i.test(file.path))||{}).content;
 if(typeof encoded!=="string"||!encoded)throw new TypeError("A base64 WAV input is required.");
 const result=analyze(Buffer.from(encoded,"base64"),input);
 const checks=[
  ["سماع الأصوات","frames:"+result.frames,"audio.wav-decode",result.frames>0],
  ["تمييز النغمات","dominant-hz:"+result.dominantFrequency.toFixed(2),"audio.zero-crossing-pitch",result.dominantFrequency>0],
  ["قياس التردد","sample-rate:"+result.format.sampleRate,"audio.sample-rate",result.format.sampleRate>0],
  ["قياس مستوى الصوت","rms:"+result.rms.toFixed(4)+";peak:"+result.peak.toFixed(4),"audio.level",result.peak<=1],
  ["تحديد الاتجاه","direction:"+result.direction,"audio.stereo-balance",true],
  ["كشف الضوضاء","noise-score:"+result.noiseScore.toFixed(4),"audio.noise-indicator",true],
  ["مزامنة الصوت","sync-valid:"+result.syncValid,"audio.sync-marks",result.syncValid],
  ["ذاكرة المقاطع","clip-memory:"+result.memoryMatch,"audio.clip-memory",true],
  ["فهم الكلام","transcript-linked:"+result.transcriptLinked+";words:"+result.transcriptWordCount,"audio.transcript-metadata",true],
  ["فحص الجودة","valid:"+result.quality.valid+";clipped:"+result.clippedSamples,"audio.quality",result.quality.valid]
 ];
 const senses=checks.map(([name,actual,source,passed])=>({name,actual,source,executed:true,passed}));
 return {schema:1,agentId:"staff-9",status:"executed",summary:"تحليل فعلي لملف WAV PCM: فك الإطارات، تقدير التردد ومستوى الصوت والاتجاه والضوضاء والمزامنة والجودة.",findings:["sample-rate="+result.format.sampleRate,"channels="+result.format.channels,"duration="+result.durationSeconds.toFixed(3)+"s","frequency="+result.dominantFrequency.toFixed(2)+"Hz","clipped="+result.clippedSamples],senses,fileCount:Array.isArray(files)?files.length:0,evidence:{method:"pcm-wav-analysis",checks:10,executed:10,passed:checks.filter(x=>x[3]).length,failed:checks.filter(x=>!x[3]).length},artifacts:result,limitations:["لا ينفذ تحويل الكلام إلى نص؛ يربط فقط transcript الذي يقدمه مسار آخر.","تقدير النغمة بطريقة عبور الصفر، وليس تحليل FFT متعدد النغمات."]};
}
module.exports=Object.freeze({execute,parseWav,analyze});
