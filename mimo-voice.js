(function(root){
"use strict";
const api={
 speak(text,options={}){
  const value=String(text==null?"":text).trim();
  if(!value)return Promise.reject(new Error("لا يوجد نص صوتي لميمو."));
  if(!root.speechSynthesis||typeof root.SpeechSynthesisUtterance!=="function")return Promise.reject(new Error("إخراج الصوت غير مدعوم في هذا المتصفح."));
  const speech=root.speechSynthesis;
  speech.cancel();
  const utterance=new root.SpeechSynthesisUtterance(value);
  utterance.lang=options.lang||"ar-EG";
  utterance.rate=1;
  utterance.pitch=1;
  utterance.volume=1;
  try{
   const voices=speech.getVoices?.()||[];
   const voice=voices.find(v=>/^ar-EG$/i.test(v.lang))||voices.find(v=>/^ar(?:-|$)/i.test(v.lang));
   if(voice)utterance.voice=voice;
  }catch(_){}
  return new Promise((resolve,reject)=>{
   let settled=false;
   const finish=(ok,result)=>{
    if(settled)return;settled=true;
    if(ok)resolve(result);else reject(result instanceof Error?result:new Error(String(result||"تعذر تشغيل صوت ميمو.")));
   };
   utterance.onstart=()=>{try{root.JokerSensoryRuntime?.observe("audio",{agentId:"mimo",sense:"الصوت",source:"mimo.speech.started",expected:"speech synthesis started",actual:"started",status:"observed"});options.onStart?.();}catch(_){}};
   utterance.onend=event=>{try{root.JokerSensoryRuntime?.observe("audio",{agentId:"mimo",sense:"الصوت",source:"mimo.speech.completed",expected:"speech synthesis completed",actual:"completed",status:"observed"});options.onEnd?.(event);}catch(_){}finish(true,{ok:true,lang:utterance.lang,chars:value.length});};
   utterance.onerror=event=>{const error=new Error("فشل إخراج صوت ميمو: "+String(event?.error||"speech_error"));try{root.JokerSensoryRuntime?.observe("audio",{agentId:"mimo",sense:"الصوت",source:"mimo.speech.error",expected:"speech synthesis completed",actual:String(event?.error||"error"),status:"mismatch"});options.onError?.(event);}catch(_){}finish(false,error);};
   try{speech.speak(utterance);}catch(error){finish(false,error);}
  });
 },
 stop(){if(root.speechSynthesis)root.speechSynthesis.cancel();}
};
root.JokerMimoVoice=Object.freeze(api);
})(globalThis);
