"use strict";
// Keep this suite pinned to the exact draft SHA; no live provider requests.
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const src={chat:read("chat.html"),registry:read("joker-sensory-registry.js"),runtime:read("joker-sensory-runtime.js"),memory:read("joker-memory.js"),understanding:read("joker-understanding.js"),mimoState:read("mimo-chat-state.js"),mimoMemory:read("mimo-memory.js"),mimoVoice:read("mimo-voice.js"),mimoTouch:read("mimo-touch.js"),mimoRig:read("mimo-rig.js"),mimoLayout:read("mimo-layout.js"),horus:read("joker-horus-monitor.js"),avatar:read("assets/mimo-avatar.svg")};
function context(extra={}){const store=new Map();const c={console,Date,Math,JSON,Promise,Set,Map,Object,Array,String,Number,RegExp,Error,TypeError,URL,URLSearchParams,performance:{now:()=>100},localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)},...extra};c.globalThis=c;return vm.createContext(c);}
function run(code,c){vm.runInContext(code,c);return c;}
function target(){const listeners=new Map();return{addEventListener(type,fn){const a=listeners.get(type)||[];a.push(fn);listeners.set(type,a);},removeEventListener(type,fn){listeners.set(type,(listeners.get(type)||[]).filter(x=>x!==fn));},dispatch(type,event={}){for(const fn of listeners.get(type)||[])fn({type,target:this,...event});},count(type){return(listeners.get(type)||[]).length;}};}
function runtimeFixture(pathname="/chat.html"){
 const doc=target(),win=target(),composer={isConnected:true,getBoundingClientRect:()=>({left:0,top:0,right:300,bottom:60,width:300,height:60})};
 doc.readyState="complete";doc.hidden=false;doc.documentElement={};doc.getElementById=id=>id==="composer"?composer:null;
 const c=context({document:doc,location:{pathname,href:"http://localhost"+pathname},innerWidth:320,innerHeight:640});
 c.addEventListener=win.addEventListener.bind(win);c.removeEventListener=win.removeEventListener.bind(win);
 run(src.registry,c);run(src.runtime,c);
 return{c,doc,win,rt:c.JokerSensoryRuntime};
}
function chatScript(needle){return [...src.chat.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).find(x=>x.includes(needle));}
function extract(script,startText,endText){const a=script.indexOf(startText),b=script.indexOf(endText,a);assert.ok(a>=0&&b>a,"handler boundaries");return script.slice(a,b);}

test("Negative / Joker / العين",()=>{
 const script=chatScript('$("imageInput").addEventListener("change"');
 const code=extract(script,'$("imageInput").addEventListener("change",e=>{','\n$("prompt").addEventListener("input"');
 let handler,status=null;const input={files:[{type:"text/plain",size:12}],value:"bad",addEventListener:(n,fn)=>{if(n==="change")handler=fn;}};
 const c=context({pendingImage:null,$:id=>id==="imageInput"?input:{},setStatus:(m,ok)=>status={m,ok},window:{JokerSensoryRuntime:{observe(){}}}});
 run(code,c);handler({target:input});assert.equal(c.pendingImage,null);assert.equal(input.value,"");assert.equal(status.ok,false);
});
test("Negative / Joker / الودن",async()=>{
 const script=chatScript("getUserMedia");
 const code=extract(script,'$("voiceBtn").onclick=async()=>{','\n$("readBtn").onclick=');
 const voice={},events=[];let status;
 const c=context({navigator:{mediaDevices:{getUserMedia:async()=>{const e=Error("permission denied");e.name="NotAllowedError";throw e;}}},window:{JokerSensoryRuntime:{observe:(ch,m)=>events.push(m)}},state:{settings:{identity:"joker"}},$:()=>voice,setStatus:(m,ok)=>status={m,ok}});
 run(code,c);await voice.onclick();assert.equal(status.ok,false);assert.ok(events.some(e=>e.source==="joker.microphone.capture.error"&&e.status==="mismatch"));
});
test("Negative / Joker / اللمس والتفاعل",async()=>{
 const f=runtimeFixture();f.rt.registerCheck("joker","اللمس والتفاعل",()=>({passed:true,source:"negative.touch",expected:"trusted button",actual:"untrusted div"}));
 const r=await f.rt.runCheck("joker","اللمس والتفاعل");assert.equal(r.passed,false);assert.equal(r.reason,"functional_assertion_failed");
});
test("Negative / Joker / المكان",()=>{
 const f=runtimeFixture("/not-a-joker-route");
 assert.equal(f.rt.recent().some(e=>e.meta.source==="joker.route.pathname"),false);
});
test("Negative / Joker / الحركة",()=>{
 const f=runtimeFixture();f.doc.dispatch("pointerdown",{target:{closest:s=>s==="#composer"},pointerId:1,clientX:10,clientY:10});
 f.doc.dispatch("pointerup",{pointerId:1,clientX:12,clientY:11});
 assert.equal(f.rt.recent().some(e=>e.meta.source==="joker.composer.drag"),false);
});
test("Negative / Joker / الذاكرة",()=>{
 const storage={getItem:()=>"{" ,setItem(){throw Error("read-only");}};
 const c=run(src.memory,context({localStorage:storage}));const m=c.JokerMemory.create();assert.deepEqual(JSON.parse(JSON.stringify(m.list())),[]);
 assert.throws(()=>m.remember("   "),/اكتب معلومة/);
});
test("Negative / Joker / الكلام واللغة",()=>{
 const c=run(src.understanding,context());const r=c.JokerUnderstanding.analyze({text:" \u0000 "});
 assert.equal(r.intent,"converse");assert.equal(r.domain,"general");assert.equal(r.actionRequired,false);
});
test("Negative / Joker / الوقت والإيقاع",async()=>{
 const f=runtimeFixture();f.rt.registerCheck("joker","الوقت والإيقاع",()=>({passed:true,source:"negative.timing",expected:"duration >= 0",actual:"-1"}));
 const r=await f.rt.runCheck("joker","الوقت والإيقاع");assert.equal(r.passed,false);assert.equal(r.reason,"functional_assertion_failed");
});
test("Negative / Joker / الجودة",async()=>{
 const f=runtimeFixture();f.rt.registerCheck("joker","الجودة",()=>{throw Error("controlled quality failure");});
 const r=await f.rt.runCheck("joker","الجودة");assert.equal(r.passed,false);assert.equal(r.reason,"check_threw");
});
test("Negative / Mimo / التعبير",()=>{
 const events=[],rendered=[];const c=run(src.mimoState,context({JokerSensoryRuntime:{observe:(ch,m)=>events.push(m)}}));
 const m=c.createMimoChatState({onState:(state)=>{rendered.push(state);return false;},setTimer:()=>1,clearTimer(){}});
 assert.doesNotThrow(()=>m.startRequest().error());assert.equal(m.state,"sorry");
 assert.deepEqual(rendered,["loading","sorry"]);
 assert.equal(events.some(e=>e.source==="mimo.chat.state.render"),false,"failed render must not be recorded as a rendered expression");
});
test("Negative / Mimo / الصوت",async()=>{
 const c=run(src.mimoVoice,context());await assert.rejects(c.JokerMimoVoice.speak(""),/لا يوجد نص صوتي/);
 await assert.rejects(c.JokerMimoVoice.speak("اختبار"),/غير مدعوم/);
});
test("Negative / Mimo / الثبات",()=>{
 const c=run(src.mimoRig,context({document:{readyState:"complete",documentElement:{},querySelectorAll:()=>[]},MutationObserver:class{observe(){}}}));
 assert.equal(c.JokerMimoRig.set("broken-state"),"idle");assert.equal(c.JokerMimoRig.state,"idle");
});
test("Negative / Mimo / اللمس",()=>{
 const c=run(src.mimoTouch,context());let called=0;
 assert.equal(c.JokerMimoTouch.install({activate:()=>called++}).installed,false);assert.equal(called,0);
});
test("Negative / Mimo / المشهد",()=>{
 const img={dataset:{},complete:true,naturalWidth:0,addEventListener(){},setAttribute(){}};
 const c=run(src.mimoRig,context({document:{readyState:"complete",documentElement:{},querySelectorAll:()=>[img]},MutationObserver:class{observe(){}}}));
 assert.equal(img.dataset.mimoArticulated,"true");assert.equal(img.dataset.mimoSceneLoaded,undefined);
});
test("Negative / Mimo / المكان",()=>{
 const c=run(src.mimoLayout,context({document:{readyState:"complete",documentElement:{},querySelectorAll:()=>[]},addEventListener(){},MutationObserver:class{observe(){}}}));
 assert.equal(c.JokerMimoLayout.classify(0),"compact");assert.equal(c.JokerMimoLayout.classify(-1),"compact");
});
test("Negative / Mimo / التوقيت",()=>{
 let callback;const events=[];let now=500;
 const c=run(src.mimoState,context({performance:{now:()=>now},JokerSensoryRuntime:{observe:(ch,m)=>events.push(m)}}));
 const m=c.createMimoChatState({onState:()=>true,setTimer:fn=>{callback=fn;return 1;},clearTimer(){}});
 m.startRequest().reply("x");now=100;callback();
 const e=events.find(x=>x.source==="mimo.chat.state.hold");assert.equal(e.durationMs,0);assert.equal(e.status,"observed");
});
test("Negative / Horus / الأخطاء",()=>{
 const c=run(src.horus,context());let called=0;const stop=c.JokerHorusMonitor.installErrorCapture(null,()=>called++);
 assert.equal(typeof stop,"function");stop();assert.equal(called,0);
});
test("Negative / Horus / الشبكة والمزود",async()=>{
 const c=run(src.horus,context());await assert.rejects(c.JokerHorusMonitor.health(async()=>({ok:false,status:503,json:async()=>({ok:false})})) ,/HTTP 503/);
});
test("Negative / Horus / التوجيه",()=>{
 const c=run(src.horus,context());const r=c.JokerHorusMonitor.routeSnapshot({pathname:"",search:""});
 assert.deepEqual(JSON.parse(JSON.stringify(r)),{path:"/",agent:null});
});
test("Negative / Horus / الواجهة",()=>{
 const c=run(src.horus,context());const r=c.JokerHorusMonitor.inspectDashboard(null,{getData:()=>({agents:[]})});
 assert.equal(r.passed,false);assert.equal(r.renderedAgents,0);assert.equal(r.renderedSenses,0);
});

test("Negative / Joker / التوازن والفيزياء",()=>{
 const f=runtimeFixture();f.c.innerWidth=200;f.win.dispatch("resize");
 const event=f.rt.recent().filter(e=>e.meta.source==="joker.composer.viewport").at(-1);
 assert.ok(event,"viewport geometry check must execute");
 assert.equal(event.meta.status,"mismatch");
 assert.equal(event.meta.actual,"outside");
});
test("Negative / Horus / الهوية",()=>{
 const c=run(src.horus,context());
 assert.equal(c.JokerHorusMonitor.compareIdentity({dataset:{agentId:"joker",agentName:"جوكر"}},{id:"mimo",name:"ميمو"}),false);
});
test("Negative / Horus / الخصوصية",()=>{
 const c=run(src.horus,context());
 const safe=c.JokerHorusMonitor.redact({password:"plain-secret",nested:{token:"Bearer abcdefghijklmnop"}});
 assert.equal(safe.password,"[REDACTED]");
 assert.equal(safe.nested.token,"[REDACTED]");
});
test("Negative / Horus / المفاتيح",()=>{
 const c=run(src.horus,context());
 const safe=c.JokerHorusMonitor.safeKeyCounts({keyCounts:{groq:{configured:-4},gemini:{configured:"not-a-number"},openrouter:{configured:2},secret:{configured:9}}});
 assert.deepEqual(JSON.parse(JSON.stringify(safe)),{groq:{configured:0},gemini:{configured:0},openrouter:{configured:2}});
});




test("Negative / Mimo / الحالة",()=>{
 const c=run(src.mimoState,context());
 const m=c.createMimoChatState({setTimer:()=>1,clearTimer(){}});
 const stale=m.startRequest(),latest=m.startRequest();
 stale.error();
 assert.equal(m.state,"loading","stale request must not replace the latest request state");
 latest.cancel();
 assert.equal(m.state,"idle");
});
test("Negative / Mimo / الذاكرة",()=>{
 const c=run(src.mimoMemory,context());const memory=c.JokerMimoMemory;
 const saved=memory.add("تفضيل واجهة ميمو");
 assert.equal(memory.list().length,1);
 assert.throws(()=>memory.add("api_key=sk-abcdefghijklmnop"),/لن أحفظ/);
 assert.equal(memory.remove("تفضيل واجهة ميمو"),true);
 assert.equal(memory.list().length,0);
});
test("Negative / Mimo / السلامة",()=>{
 const events=[];const c=run(src.mimoState,context({JokerSensoryRuntime:{observe:(ch,m)=>events.push(m)}}));
 const m=c.createMimoChatState({onState:()=>{throw Error("renderer unavailable");},setTimer:()=>1,clearTimer(){}});
 assert.doesNotThrow(()=>m.startRequest().error());
 assert.equal(m.state,"sorry");
 assert.equal(events.some(e=>e.source==="mimo.chat.state.render"),false);
});
