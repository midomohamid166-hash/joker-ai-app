"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const source=fs.readFileSync(require("node:path").join(__dirname,"../../mimo-voice.js"),"utf8");
function harness(){
 const spoken=[],events=[],cancelled={count:0};
 class Utterance{constructor(text){this.text=text;this.lang="";this.rate=0;this.pitch=0;this.volume=0;}}
 const speech={getVoices:()=>[{lang:"en-US"},{lang:"ar-EG"}],cancel(){cancelled.count++;},speak(u){spoken.push(u);}};
 const context={SpeechSynthesisUtterance:Utterance,speechSynthesis:speech,JokerSensoryRuntime:{observe:(channel,meta)=>events.push({channel,meta})}};
 vm.runInNewContext(source,context);
 return {api:context.JokerMimoVoice,spoken,events,cancelled};
}
test("Mimo voice sends the actual reply to browser speech synthesis in Arabic and completes",async()=>{
 const h=harness(),p=h.api.speak("أهلًا، أنا ميمو");
 assert.equal(h.spoken.length,1);
 const u=h.spoken[0];
 assert.equal(u.text,"أهلًا، أنا ميمو");assert.equal(u.lang,"ar-EG");
 assert.equal(u.rate,1);assert.equal(u.pitch,1);assert.equal(u.volume,1);
 assert.equal(u.voice.lang,"ar-EG");assert.equal(h.cancelled.count,1);
 u.onstart();u.onend({});
 const result=await p;
 assert.equal(result.ok,true);assert.equal(result.lang,"ar-EG");
 assert.deepEqual(h.events.map(x=>x.meta.source),["mimo.speech.started","mimo.speech.completed"]);
});
test("Mimo voice rejects empty text and unavailable speech engines",async()=>{
 const h=harness();await assert.rejects(h.api.speak("   "),/لا يوجد نص/);
 const context={};vm.runInNewContext(source,context);
 await assert.rejects(context.JokerMimoVoice.speak("اختبار"),/غير مدعوم/);
});
test("Mimo voice reports synthesis errors instead of claiming success",async()=>{
 const h=harness(),p=h.api.speak("اختبار صوت ميمو");
 h.spoken[0].onerror({error:"audio-busy"});
 await assert.rejects(p,/audio-busy/);
 assert.equal(h.events.at(-1).meta.status,"mismatch");
});
test("Mimo stop cancels queued speech",()=>{
 const h=harness();h.api.stop();assert.equal(h.cancelled.count,1);
});
