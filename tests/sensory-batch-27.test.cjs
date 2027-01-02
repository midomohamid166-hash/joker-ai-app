"use strict";
const {test}=require("node:test");const assert=require("node:assert/strict");const fs=require("node:fs");const vm=require("node:vm");const path=require("node:path");const root=path.resolve(__dirname,"..");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const src={chat:read("chat.html"),runtime:read("joker-sensory-runtime.js"),registry:read("joker-sensory-registry.js"),horus:read("horus-eye.html"),horusMonitor:read("joker-horus-monitor.js"),horusEvidence:read("joker-horus-evidence.js"),horusChecks:read("joker-horus-checks.js"),mimoState:read("mimo-chat-state.js"),mimoTouch:read("mimo-touch.js"),mimoVoice:read("mimo-voice.js"),mimoMemory:read("mimo-memory.js"),mimoRig:read("mimo-rig.js"),mimoLayout:read("mimo-layout.js"),mimoAvatar:read("assets/mimo-avatar.svg"),jokerMemory:read("joker-memory.js"),understanding:read("joker-understanding.js")};
function context(extra={}){const store=new Map();const c={console,Date,Math,JSON,Promise,Set,Map,Object,Array,String,Number,RegExp,Error,TypeError,URLSearchParams,localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)},performance:{now:()=>100},...extra};c.globalThis=c;return vm.createContext(c);}
function run(code,c){vm.runInContext(code,c);return c;}
function eventTarget(){const listeners=new Map();return {addEventListener(type,fn){const a=listeners.get(type)||[];a.push(fn);listeners.set(type,a);},removeEventListener(type,fn){listeners.set(type,(listeners.get(type)||[]).filter(x=>x!==fn));},dispatch(type,event={}){for(const fn of listeners.get(type)||[])fn({type,target:this,...event});}};}
function runtimeFixture(){
 const win=eventTarget(),doc=eventTarget();let rect={left:10,top:10,right:290,bottom:70,width:280,height:60};
 const composer={isConnected:true,getBoundingClientRect:()=>rect};
 doc.readyState="complete";doc.hidden=false;doc.getElementById=id=>id==="composer"?composer:null;
 const agents=[{id:"joker",name:"Joker",role:"assistant",senses:["العين","الودن","اللمس والتفاعل","المكان","الحركة","التوازن والفيزياء","الذاكرة","الكلام واللغة","الوقت والإيقاع","الجودة"].map(name=>({name,status:"planned_not_tested"}))}];
 const c=context({document:doc,location:{pathname:"/chat.html"},innerWidth:320,innerHeight:640,fetch:async()=>({status:200}),JokerSensoryRegistry:{getData:()=>({agents})}});
 c.addEventListener=win.addEventListener.bind(win);c.removeEventListener=win.removeEventListener.bind(win);
 c.dispatch=win.dispatch.bind(win);c.document=doc;c.innerWidth=320;c.innerHeight=640;
 run(src.runtime,c);
 return {c,doc,win,composer,setRect:r=>{rect=r;}};
}

function reg(agent,sense){const d=JSON.parse(src.registry.match(/const DATA=(\{[\s\S]*?\});/)[1]);const a=d.agents.find(x=>x.id===agent);assert.ok(a);const s=a.senses.find(x=>x.name===sense);assert.ok(s,agent+" / "+sense);return s;}
test("Runtime / candidate evidence cannot promote official approvals",async()=>{
 const f=runtimeFixture(),rt=f.c.JokerSensoryRuntime;
 const before=rt.snapshot().verifiedCount;
 rt.registerCheck("joker","الذاكرة",()=>({passed:true,source:"test.controlled.behavior",expected:"same",actual:"same",details:"controlled behavioral probe"}));
 const result=await rt.runCheck("joker","الذاكرة");
 assert.equal(result.passed,false);
 assert.equal(result.candidate,true);
 assert.equal(result.reason,"independent_evidence_review_required");
 assert.equal(rt.snapshot().verifiedCount,before);
 assert.equal(rt.forAgent("joker").senses.find(s=>s.name==="الذاكرة").status,"planned_not_tested");
});
test("Runtime / rejects mismatched expected and actual evidence",async()=>{
 const rt=runtimeFixture().c.JokerSensoryRuntime;
 rt.registerCheck("joker","الذاكرة",()=>({passed:true,source:"test.mismatch",expected:"expected",actual:"different"}));
 const result=await rt.runCheck("joker","الذاكرة");
 assert.equal(result.passed,false);
 assert.equal(result.reason,"functional_assertion_failed");
});
const joker=[
 ["العين",()=>{const scripts=[...src.chat.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);const script=scripts.find(x=>x.includes('$("imageInput").addEventListener("change"'));const start=script.indexOf('$("imageInput").addEventListener("change",e=>{'),end=script.indexOf('\n$("prompt").addEventListener("input"',start);assert.ok(start>=0&&end>start);let handler,drawn=null;const events=[];const elements={imageInput:{files:[{type:"image/png",size:1024}],value:"",addEventListener:(n,fn)=>{if(n==="change")handler=fn;}},imagePreview:{hidden:true,replaceChildren(){},append(){}},prompt:{value:""}};class Reader{readAsDataURL(){this.result="data:image/png;base64,AAAA";this.onload();}}class Img{set src(v){this.naturalWidth=2000;this.naturalHeight=1000;this.onload();}}const c=context({pendingImage:null,FileReader:Reader,Image:Img,$:id=>elements[id],document:{createElement:()=>({width:0,height:0,getContext:()=>({drawImage:(img,x,y,w,h)=>drawn={w,h}}),toDataURL:()=>"data:image/jpeg;base64,BBBB"})},setStatus:()=>{},window:{JokerSensoryRuntime:{observe:(ch,m)=>events.push(m)}}});run(script.slice(start,end),c);assert.equal(typeof handler,"function");handler({target:elements.imageInput});assert.equal(c.pendingImage,"data:image/jpeg;base64,BBBB");assert.deepEqual(drawn,{w:1280,h:640});assert.ok(events.some(x=>x.source==="joker.image.prepared"&&x.status==="observed"));}],
 ["الودن",async()=>{const scripts=[...src.chat.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);const script=scripts.find(x=>x.includes("getUserMedia"));const start=script.indexOf('$("voiceBtn").onclick=async()=>{'),end=script.indexOf('\n$("readBtn").onclick=',start);assert.ok(start>=0&&end>start);let rec;const prompt={value:"",focus(){}};const voice={};const events=[];class Recognition{constructor(){rec=this;}start(){this.onstart?.();}}const track={readyState:"live",stop(){this.readyState="ended";}};const c=context({navigator:{mediaDevices:{getUserMedia:async()=>({getAudioTracks:()=>[track],getTracks:()=>[track]})}},window:{SpeechRecognition:Recognition,JokerSensoryRuntime:{observe:(ch,m)=>events.push(m)}},state:{settings:{identity:"joker"}},$:id=>id==="prompt"?prompt:voice,setStatus:()=>{}});c.voiceBtn=voice;run(script.slice(start,end),c);await voice.onclick();rec.onresult({results:[[{transcript:"اختبر السمع العربي"}]]});assert.equal(prompt.value,"اختبر السمع العربي");assert.ok(events.some(x=>x.source==="joker.speech.recognition"&&x.status==="observed"));}],
 ["اللمس والتفاعل",()=>{const f=runtimeFixture();f.doc.dispatch("click",{target:{tagName:"BUTTON"}});const e=f.c.JokerSensoryRuntime.recent().find(x=>x.meta.source==="dom.click");assert.ok(e);assert.equal(e.meta.result,"BUTTON");}],
 ["المكان",()=>{const f=runtimeFixture();const e=f.c.JokerSensoryRuntime.recent().find(x=>x.meta.source==="chat.route");assert.ok(e);assert.equal(e.meta.route,"/chat.html");assert.equal(e.meta.actual,"true");}],
 ["الحركة",()=>{const f=runtimeFixture();f.doc.dispatch("pointerdown",{target:{closest:s=>s==="#composer"},pointerId:7,clientX:10,clientY:10});f.doc.dispatch("pointerup",{pointerId:7,clientX:45,clientY:58});const e=f.c.JokerSensoryRuntime.recent().find(x=>x.meta.source==="joker.composer.drag");assert.ok(e);assert.equal(e.meta.actual,"59 px");}],
 ["التوازن والفيزياء",()=>{const f=runtimeFixture();let e=f.c.JokerSensoryRuntime.recent().find(x=>x.meta.source==="joker.composer.viewport");assert.ok(e);assert.equal(e.meta.actual,"inside");f.setRect({left:-5,top:10,right:295,bottom:70,width:300,height:60});f.win.dispatch("resize");e=f.c.JokerSensoryRuntime.recent().filter(x=>x.meta.source==="joker.composer.viewport").at(-1);assert.equal(e.meta.actual,"outside");}],
 ["الذاكرة",()=>{const c=run(src.jokerMemory,context());const r=c.JokerMemory.create().verifyStorageRoundTrip();assert.equal(r.passed,true);assert.equal(r.expected,r.actual);}],
 ["الكلام واللغة",()=>{const c=run(src.understanding,context());const r=c.JokerUnderstanding.analyze({text:"اعمل تطبيق شات بسيط"});assert.equal(r.intent,"create");assert.equal(r.domain,"program");assert.equal(r.language,"ar");}],
 ["الوقت والإيقاع",async()=>{const scripts=[...src.chat.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);const script=scripts.find(x=>x.includes("jokerReplyStarted"));const start=script.indexOf("const jokerReplyStarted=performance.now();"),end=script.indexOf("const data=routed.result;",start)+"const data=routed.result;".length;assert.ok(start>=0&&end>start);let tick=100;const events=[];const c=context({requestSpeaker:"Joker",requestPersona:"joker",prompt:"اختبار توقيت",messages:[],centralResult:null,mimoRequest:{thinking(){}},brainRouter:{generate:async()=>{tick=187;return{result:{reply:"رد مقاس"}};}},performance:{now:()=>tick},window:{JokerSensoryRuntime:{observe:(ch,m)=>events.push(m)}}});const result=await vm.runInContext("(async()=>{"+script.slice(start,end)+";return data;})()",c);assert.equal(result.reply,"رد مقاس");const e=events.find(x=>x.source==="joker.reply.duration");assert.ok(e);assert.equal(e.durationMs,87);assert.equal(e.actual,"87");}],
 ["الجودة",()=>{const f=runtimeFixture();f.win.dispatch("error",{message:"controlled failure"});const e=f.c.JokerSensoryRuntime.recent().find(x=>x.meta.source==="window.error");assert.ok(e);assert.equal(e.meta.code,"runtime_error");}]
];
for(const [s,f] of joker)test("Joker / "+s,()=>{reg("joker",s);f();});
const mimo=[
 ["التعبير",()=>{const c=run(src.mimoState,context());const states=[];const m=c.createMimoChatState({onState:(s,l)=>{states.push([s,l]);return true;},setTimer:()=>1,clearTimer:()=>{}});const h=m.startRequest();h.thinking();h.reply("رد عربي");assert.deepEqual(states.map(x=>x[0]),["loading","think","talk"]);}],
 ["الصوت",async()=>{let spoken;class U{constructor(t){this.text=t;}}const speech={cancel(){},getVoices:()=>[{lang:"ar-EG"}],speak(u){spoken=u;queueMicrotask(()=>{u.onstart?.();u.onend?.({});});}};const c=run(src.mimoVoice,context({speechSynthesis:speech,SpeechSynthesisUtterance:U}));const r=await c.JokerMimoVoice.speak("اختبار صوت ميمو");assert.equal(spoken.text,"اختبار صوت ميمو");assert.equal(spoken.lang,"ar-EG");assert.equal(r.ok,true);}],
 ["الثبات",()=>{assert.ok(src.mimoAvatar.includes('class="mimo-joint-body" data-joint="body"'));for(const part of ["robe","head","eyes","arm-left","arm-right","crown","feet"])assert.ok(src.mimoAvatar.includes('data-joint="'+part+'"'));for(const animation of ["mimo-breathe","mimo-robe-sway","mimo-head-tilt","mimo-eye-blink","mimo-arm-sway"])assert.ok(src.mimoAvatar.includes("@keyframes "+animation));assert.ok(src.mimoAvatar.includes("animation:mimo-breathe"));assert.ok(src.mimoAvatar.includes("animation:mimo-eye-blink"));assert.ok(src.mimoAvatar.includes("prefers-reduced-motion"));}],
 ["اللمس",()=>{let activated=0,observed=null;const listeners=new Map();const chip={dataset:{},attrs:{},setAttribute(k,v){this.attrs[k]=v;},addEventListener(k,fn){listeners.set(k,fn);},removeEventListener(k){listeners.delete(k);}};const c=context({document:{getElementById:id=>id==="mimoChip"?chip:null},JokerSensoryRuntime:{observe:(channel,meta)=>{observed={channel,meta};}}});run(src.mimoTouch,c);const installed=c.JokerMimoTouch.install({chip,activate:()=>{activated++;return true;}});assert.equal(installed.installed,true);listeners.get("click")();assert.equal(activated,1);assert.equal(observed.channel,"interaction");assert.equal(observed.meta.source,"mimo.touch");assert.equal(observed.meta.sense,"اللمس");assert.equal(observed.meta.actual,observed.meta.expected);assert.equal(chip.attrs.role,"button");installed.destroy();assert.equal(listeners.size,0);}],
 ["المشهد",()=>{assert.ok(src.chat.includes("./assets/mimo-avatar.svg"));assert.ok(src.chat.includes("feed.append(characters)"));assert.ok(src.mimoAvatar.includes('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"'));const img={dataset:{},complete:true,naturalWidth:240,attrs:{src:"./assets/mimo-avatar.svg"},setAttribute(k,v){this.attrs[k]=v;},addEventListener(){}};const doc={readyState:"complete",documentElement:{},querySelectorAll(sel){return sel.includes("assets/mimo-avatar.svg")?[img]:[];}};const c=context({document:doc,MutationObserver:class{observe(){}}});run(src.mimoRig,c);assert.equal(img.dataset.mimoArticulated,"true");assert.equal(img.dataset.mimoScene,"svg");assert.equal(img.dataset.mimoSceneLoaded,"true");}],
 ["المكان",()=>{const stage={dataset:{},style:{values:{},setProperty(k,v){this.values[k]=v;}},getBoundingClientRect:()=>({width:currentWidth})};let currentWidth=360;const listeners=new Map();const doc={readyState:"complete",documentElement:{},querySelectorAll:()=>[stage],addEventListener(){}};const win={document:doc,innerWidth:360,addEventListener:(n,f)=>listeners.set(n,f),MutationObserver:class{observe(){}},ResizeObserver:class{observe(){}},visualViewport:{addEventListener(){}}};win.globalThis=win;const c=context();Object.assign(c,win);c.document=doc;c.innerWidth=360;c.globalThis=c;run(src.mimoLayout,c);assert.equal(stage.dataset.mimoLayout,"compact");currentWidth=768;c.innerWidth=768;listeners.get("resize")();assert.equal(stage.dataset.mimoLayout,"tablet");currentWidth=1280;c.innerWidth=1280;listeners.get("resize")();assert.equal(stage.dataset.mimoLayout,"wide");assert.equal(stage.style.values["--mimo-layout-gap"],"clamp(12px,5vw,38px)");}],
 ["الحالة",()=>{const c=run(src.mimoState,context());let current="";const m=c.createMimoChatState({onState:s=>{current=s;return true;},setTimer:()=>1,clearTimer:()=>{}});const a=m.startRequest(),b=m.startRequest();a.error();assert.equal(current,"loading");b.reply("رد");assert.equal(current,"talk");}],
 ["الذاكرة",()=>{const c=run(src.mimoMemory,context());const m=c.JokerMimoMemory;m.add("تفضيل اختبار ميمو");assert.equal(m.contextFor("تفضيل اختبار").includes("تفضيل اختبار ميمو"),true);assert.throws(()=>m.add("api_key=sk-12345678901234567890"));assert.equal(m.remove("تفضيل اختبار"),true);}],
 ["التوقيت",()=>{let callback,delay,now=100;const c=run(src.mimoState,context({performance:{now:()=>now}}));const m=c.createMimoChatState({onState:()=>true,setTimer:(fn,ms)=>{callback=fn;delay=ms;return 1;},clearTimer:()=>{}});m.startRequest().reply("نص");assert.ok(delay>=1200);now=delay+100;callback();assert.equal(m.state,"success");}],
 ["السلامة",()=>{const c=run(src.mimoState,context());const m=c.createMimoChatState({onState:()=>{throw Error("render failure");},setTimer:()=>1,clearTimer:()=>{}});assert.doesNotThrow(()=>m.startRequest().error());assert.equal(m.state,"sorry");}]
];
for(const [s,f] of mimo)test("Mimo / "+s,async()=>{reg("mimo",s);await f();});
const horus=[
 ["الأخطاء",()=>{const c=context(),events=new Map(),captured=[],target={addEventListener:(n,f)=>events.set(n,f),removeEventListener:n=>events.delete(n)};run(src.horusMonitor,c);const stop=c.JokerHorusMonitor.installErrorCapture(target,x=>captured.push(x));events.get("error")({message:"controlled browser exception"});events.get("unhandledrejection")({reason:Error("async failure")});assert.equal(captured.length,2);assert.equal(captured[0].type,"window.error");assert.equal(captured[1].type,"unhandledrejection");stop();assert.equal(events.size,0);}],
 ["الشبكة والمزود",async()=>{const c=context();run(src.horusMonitor,c);let requested;const r=await c.JokerHorusMonitor.health(async(url,opts)=>{requested={url,opts};return{ok:true,status:200,json:async()=>({ok:true,commitSha:"abcdef1234567",keyCounts:{groq:{configured:2},gemini:{configured:1}},providerHealth:{groq:"ready"}})}});assert.equal(requested.url,"./api/health");assert.equal(requested.opts.method,"GET");assert.equal(r.status,200);assert.equal(r.keyCounts.groq.configured,2);assert.equal(r.keyCounts.openrouter.configured,0);}],
 ["الهوية",()=>{const c=context();run(src.horusMonitor,c);assert.equal(c.JokerHorusMonitor.compareIdentity({dataset:{agentId:"horus",agentName:"عين حورس"}},{id:"horus",name:"عين حورس"}),true);assert.equal(c.JokerHorusMonitor.compareIdentity({dataset:{agentId:"joker",agentName:"جوكر"}},{id:"horus",name:"عين حورس"}),false);}],
 ["التوجيه",()=>{const c=context();run(src.horusMonitor,c);assert.deepEqual(JSON.parse(JSON.stringify(c.JokerHorusMonitor.routeSnapshot({pathname:"/horus-eye.html",search:"?agent=mimo"}))),{path:"/horus-eye.html",agent:"mimo"});}],
 ["الواجهة",()=>{const c=context();run(src.horusMonitor,c);const data=JSON.parse(src.registry.match(/const DATA=(\{[\s\S]*?\});/)[1]),cards=data.agents.map(a=>({dataset:{agentId:a.id,agentName:a.name}})),senses=data.agents.flatMap(a=>a.senses.map(s=>({dataset:{senseName:s.name}}))),board={querySelectorAll:s=>s==="a[data-agent-id]"?cards:[]},host={querySelectorAll:s=>s==="[data-sense-name]"?senses:[]},result=c.JokerHorusMonitor.inspectDashboard(board,{getData:()=>data},host);assert.deepEqual(JSON.parse(JSON.stringify(result)),{passed:true,agents:25,senses:250,renderedAgents:25,renderedSenses:250});}],
 ["الخصوصية",()=>{const c=context();run(src.horusMonitor,c);const safe=c.JokerHorusMonitor.redact({api_key:"gsk_abcdefghijklmnopqrstuvwxyz",note:"Bearer abcdefghijklmnop",nested:{password:"secret",label:"ok"}});assert.equal(safe.api_key,"[REDACTED]");assert.equal(safe.note,"[REDACTED]");assert.equal(safe.nested.password,"[REDACTED]");assert.equal(safe.nested.label,"ok");}],
 ["المفاتيح",async()=>{const c=context();run(src.horusMonitor,c);const r=await c.JokerHorusMonitor.health(async()=>({ok:true,status:200,json:async()=>({ok:true,keyCounts:{groq:{configured:3,key:"gsk_supersecret"},gemini:{configured:1},openrouter:{configured:0},secret:"sk_hiddensecretvalue"}})}));const serialized=JSON.stringify(r);assert.deepEqual(JSON.parse(JSON.stringify(r.keyCounts)),{groq:{configured:3},gemini:{configured:1},openrouter:{configured:0}});assert.equal(/gsk_supersecret|sk_hiddensecret/.test(serialized),false);}]
];
for(const [s,f] of horus)test("Horus / "+s,async()=>{reg("horus",s);await f();});
const specialist=require("../lib/joker-specialist-executors.js");
const seTask="اقرأ الكود وافهم البنية وحلل المتطلبات وتتبع الاعتماديات واكتشف الأخطاء وصمم الحلول وأدر الملفات وراجع الكود والذاكرة التقنية وجودة التنفيذ.";
const seFiles={"src/app.js":"function start(){ return require('./lib'); }\n// TODO verify\n","src/lib.js":"export function run(){return true;}\n","tests/app.test.cjs":"const assert=require('node:assert'); test('app',()=>assert.ok(true));"};
const seNames=["قراءة الكود","فهم البنية","تحليل المتطلبات","تتبع الاعتماديات","اكتشاف الأخطاء","تصميم الحلول","إدارة الملفات","مراجعة الكود","الذاكرة التقنية","جودة التنفيذ"];
const anTask="افحص فهم الواجهة واللمس والتنقل وتوافق الأجهزة ودورة حياة التطبيق والتخزين والشبكة والأذونات والأداء واختبار التطبيق.";
const anFiles={"app/index.html":"<meta name='viewport' content='width=device-width'><button>go</button><input><a href='next.html'>next</a><script>addEventListener('pointerdown',()=>{});localStorage.setItem('a','b');fetch('/api');</script>","app/next.html":"<main>next</main>","tests/android.test.cjs":"test('touch',()=>assert.ok(true));"};
const anNames=["فهم الواجهة","اللمس","التنقل","توافق الأجهزة","دورة حياة التطبيق","التخزين","الشبكة","الأذونات","الأداء","اختبار التطبيق"];
for(const s of seNames)test("Recheck software-engineering / "+s,()=>{const r=specialist.executeSpecialist("software-engineering",seTask,{files:seFiles});const x=r.senses.find(z=>z.name===s);assert.ok(x&&x.executed===true&&String(x.actual).length>0);});
for(const s of anNames)test("Recheck android-apps / "+s,()=>{const r=specialist.executeSpecialist("android-apps",anTask,{files:anFiles});const x=r.senses.find(z=>z.name===s);assert.ok(x&&x.executed===true&&String(x.actual).length>0);});


test("Horus / الموظفين",()=>{
 const c=context({window:{addEventListener(){}}});
 run(read("joker-task-ledger.js"),c);
 const ledger=c.JokerTaskLedger,events=[];
 const unsubscribe=ledger.subscribe(()=>events.push(ledger.read().map(x=>x.status).join(",")));
 const id=ledger.start("horus","اختبار دورة مهمة محلية");
 assert.equal(ledger.read().find(x=>x.id===id).status,"running");
 ledger.finish(id,"completed","matrix probe");
 const row=ledger.read().find(x=>x.id===id);
 assert.equal(row.status,"completed");
 assert.ok(row.started&&row.ended);
 assert.ok(events.length>=2);
 unsubscribe();
});

test("Horus / النشر",()=>{
 const config=JSON.parse(read("vercel.json"));
 const enabled=config.git?.deploymentEnabled||{};
 assert.equal(enabled["*"],false);
 assert.equal(enabled["main"],false);
 assert.equal(enabled["feature/joker-full-upgrade"],true);
 assert.equal(enabled["batch/joker-matrix-five-groups"]??enabled["*"],false);
});

test("Horus / الحماية",()=>{
 const config=JSON.parse(read("vercel.json"));
 const all=(config.headers||[]).flatMap(x=>x.headers||[]);
 const values=Object.fromEntries(all.map(x=>[x.key.toLowerCase(),x.value]));
 for(const key of ["strict-transport-security","x-content-type-options","referrer-policy","x-frame-options","permissions-policy"]) assert.ok(values[key],key+" missing");
 assert.match(values["x-content-type-options"],/nosniff/i);
 assert.match(values["x-frame-options"],/sameorigin/i);
 const api=(config.headers||[]).find(x=>x.source==="/api/(.*)");
 assert.ok(api?.headers?.some(x=>x.key.toLowerCase()==="cache-control"&&/no-store/.test(x.value)));
});

// Five-way matrix suite: each agent is filtered into its own independent runner.
