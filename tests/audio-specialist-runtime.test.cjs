"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {execute,analyze}=require("../../lib/joker-audio-specialist-runtime.js");
const {executeSpecialist}=require("../../lib/joker-specialist-executors.js");

function wavBase64({frequency=440,sampleRate=8000,duration=0.25,amplitudes=[0.5]}={}){
 const channels=amplitudes.length,frames=Math.floor(sampleRate*duration),dataBytes=frames*channels*2;
 const b=Buffer.alloc(44+dataBytes);
 b.write("RIFF",0);b.writeUInt32LE(36+dataBytes,4);b.write("WAVE",8);b.write("fmt ",12);b.writeUInt32LE(16,16);
 b.writeUInt16LE(1,20);b.writeUInt16LE(channels,22);b.writeUInt32LE(sampleRate,24);
 b.writeUInt32LE(sampleRate*channels*2,28);b.writeUInt16LE(channels*2,32);b.writeUInt16LE(16,34);
 b.write("data",36);b.writeUInt32LE(dataBytes,40);
 for(let i=0;i<frames;i++)for(let ch=0;ch<channels;ch++){
  const sample=Math.round(amplitudes[ch]*Math.sin(2*Math.PI*frequency*i/sampleRate)*32767);
  b.writeInt16LE(sample,(i*channels+ch)*2+44);
 }
 return b.toString("base64");
}

test("executes ten audio engineer senses on real PCM samples and measures a 440 Hz tone",()=>{
 const result=execute("analyze audio",[],{wavBase64:wavBase64(),clipId:"clip-1",memory:["clip-1"],syncMarks:[0.05,0.1,0.2],transcript:"مرحبا كيف الحال"});
 assert.equal(result.agentId,"staff-9");
 assert.equal(result.senses.length,10);
 assert.ok(result.senses.every(s=>s.executed));
 assert.ok(Math.abs(result.artifacts.dominantFrequency-440)<15);
 assert.ok(Math.abs(result.artifacts.rms-0.3535)<0.03);
 assert.ok(Math.abs(result.artifacts.peak-0.5)<0.02);
 assert.equal(result.artifacts.format.sampleRate,8000);
 assert.equal(result.artifacts.durationSeconds,0.25);
 assert.equal(result.artifacts.memoryMatch,true);
 assert.equal(result.artifacts.transcriptWordCount,3);
 assert.equal(result.artifacts.quality.valid,true);
});

test("detects stereo direction, clipping, and invalid synchronization marks",()=>{
 const stereo=analyze(Buffer.from(wavBase64({amplitudes:[0.7,0.2]}),"base64"),{syncMarks:[0.1,0.2]});
 assert.equal(stereo.direction,"left");
 const clipped=analyze(Buffer.from(wavBase64({amplitudes:[1]}),"base64"),{syncMarks:[0.5]});
 assert.ok(clipped.clippedSamples>0);
 assert.equal(clipped.syncValid,false);
 assert.equal(clipped.quality.valid,false);
});

test("rejects malformed and unsupported audio files",()=>{
 assert.throws(()=>execute("bad",[],{wavBase64:Buffer.from("not wav").toString("base64")}),/RIFF\/WAVE/);
 const base=Buffer.from(wavBase64(),"base64");
 base.writeUInt16LE(3,20);
 assert.throws(()=>analyze(base),/16-bit PCM/);
});

test("staff-9 executor runs the actual PCM analyzer",()=>{
 const result=executeSpecialist("staff-9","حلل المقطع الصوتي",{wavBase64:wavBase64()});
 assert.equal(result.agentId,"staff-9");
 assert.equal(result.senses.length,10);
 assert.ok(Math.abs(result.artifacts.dominantFrequency-440)<15);
});
