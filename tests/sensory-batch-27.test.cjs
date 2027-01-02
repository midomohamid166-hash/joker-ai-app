"use strict";
const {test}=require("node:test");const assert=require("node:assert/strict");const fs=require("node:fs");const vm=require("node:vm");const path=require("node:path");const root=path.resolve(__dirname,"..");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const src={chat:read("chat.html"),runtime:read("joker-sensory-runtime.js"),registry:read("joker-sensory-registry.js"),horus:read("horus-eye.html"),horusEvidence:read("joker-horus-evidence.js"),horusChecks:read("joker-horus-checks.js"),mimoState:read("mimo-chat-state.js"),mimoVoice:read("mimo-voice.js"),mimoMemory:read("mimo-memory.js"),mimoRig:read("mimo-rig.js"),jokerMemory:read("joker-memory.js"),understanding:read("joker-understanding.js")};
function context(extra={}){const store=new Map();const c={console,Date,Math,JSON,Promise,Set,Map,Object,Array,String,Number,RegExp,Error,TypeError,localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)},performance:{now:()=>100},...extra};c.globalThis=c;return vm.createContext(c);}
function run(code,c){vm.runInContext(code,c);return c;}
function reg(agent,sense){const d=JSON.parse(src.registry.match(/const DATA=(\{[\s\S]*?\});/)[1]);const a=d.agents.find(x=>x.id===agent);assert.ok(a);const s=a.senses.find(x=>x.name===sense);assert.ok(s,agent+" / "+sense);return s;}
const joker=[
 ["العين",()=>assert.fail("NOT PROVEN: no image is supplied, processed, or compared against an expected visual result")],
 ["الودن",()=>assert.fail("NOT PROVEN: SpeechRecognition is not invoked and a recognized transcript is not asserted")],
 ["اللمس والتفاعل",()=>assert.fail("NOT PROVEN: no click/submit event is dispatched and resulting application state is not asserted")],
 ["المكان",()=>assert.fail("NOT PROVEN: no route transition is executed and observed")],
 ["الحركة",()=>assert.fail("NOT PROVEN: no drag event is dispatched and resulting position is asserted")],
 ["التوازن والفيزياء",()=>assert.fail("NOT PROVEN: no geometry change is applied and bounds are asserted")],
 ["الذاكرة",()=>{const c=run(src.jokerMemory,context());const r=c.JokerMemory.create().verifyStorageRoundTrip();assert.equal(r.passed,true);assert.equal(r.expected,r.actual);}],
 ["الكلام واللغة",()=>{const c=run(src.understanding,context());const r=c.JokerUnderstanding.analyze({text:"اعمل تطبيق شات بسيط"});assert.equal(r.intent,"create");assert.equal(r.domain,"program");assert.equal(r.language,"ar");}],
 ["الوقت والإيقاع",()=>assert.fail("NOT PROVEN: no reply is timed and compared with a measured duration")],
 ["الجودة",()=>assert.fail("NOT PROVEN: no invalid/valid reply is submitted to the actual quality gate")]
];
for(const [s,f] of joker)test("Joker / "+s,()=>{reg("joker",s);f();});
const mimo=[
 ["التعبير",()=>{const c=run(src.mimoState,context());const states=[];const m=c.createMimoChatState({onState:(s,l)=>{states.push([s,l]);return true;},setTimer:()=>1,clearTimer:()=>{}});const h=m.startRequest();h.thinking();h.reply("رد عربي");assert.deepEqual(states.map(x=>x[0]),["loading","think","talk"]);}],
 ["الصوت",async()=>{let spoken;class U{constructor(t){this.text=t;}}const speech={cancel(){},getVoices:()=>[{lang:"ar-EG"}],speak(u){spoken=u;queueMicrotask(()=>{u.onstart?.();u.onend?.({});});}};const c=run(src.mimoVoice,context({speechSynthesis:speech,SpeechSynthesisUtterance:U}));const r=await c.JokerMimoVoice.speak("اختبار صوت ميمو");assert.equal(spoken.text,"اختبار صوت ميمو");assert.equal(spoken.lang,"ar-EG");assert.equal(r.ok,true);}],
 ["الثبات",()=>assert.fail("NOT PROVEN: implementation explicitly disables all animation; no articulated rig or motion can be asserted")],
 ["اللمس",()=>assert.fail("NOT PROVEN: no touch/click action is wired to Mimo; the former test passed while documenting the missing handler")],
 ["المشهد",()=>assert.fail("NOT PROVEN: checking a static image URL does not render or validate Mimo's visual scene")],
 ["المكان",()=>assert.fail("NOT PROVEN: responsive CSS markers do not exercise layout at multiple viewport sizes")],
 ["الحالة",()=>{const c=run(src.mimoState,context());let current="";const m=c.createMimoChatState({onState:s=>{current=s;return true;},setTimer:()=>1,clearTimer:()=>{}});const a=m.startRequest(),b=m.startRequest();a.error();assert.equal(current,"loading");b.reply("رد");assert.equal(current,"talk");}],
 ["الذاكرة",()=>{const c=run(src.mimoMemory,context());const m=c.JokerMimoMemory;m.add("تفضيل اختبار ميمو");assert.equal(m.contextFor("تفضيل اختبار").includes("تفضيل اختبار ميمو"),true);assert.throws(()=>m.add("api_key=sk-12345678901234567890"));assert.equal(m.remove("تفضيل اختبار"),true);}],
 ["التوقيت",()=>{let callback,delay,now=100;const c=run(src.mimoState,context({performance:{now:()=>now}}));const m=c.createMimoChatState({onState:()=>true,setTimer:(fn,ms)=>{callback=fn;delay=ms;return 1;},clearTimer:()=>{}});m.startRequest().reply("نص");assert.ok(delay>=1200);now=delay+100;callback();assert.equal(m.state,"success");}],
 ["السلامة",()=>{const c=run(src.mimoState,context());const m=c.createMimoChatState({onState:()=>{throw Error("render failure");},setTimer:()=>1,clearTimer:()=>{}});assert.doesNotThrow(()=>m.startRequest().error());assert.equal(m.state,"sorry");}]
];
for(const [s,f] of mimo)test("Mimo / "+s,async()=>{reg("mimo",s);await f();});
const horus=[
 ["الأخطاء",()=>assert.fail("NOT PROVEN: no real browser error is injected and captured by the Horus observer")],
 ["الشبكة والمزود",()=>assert.fail("NOT PROVEN: no HTTP health request is executed and its telemetry/result asserted")],
 ["الهوية",()=>assert.fail("NOT PROVEN: no rendered Horus identity card is compared with the registry")],
 ["التوجيه",()=>assert.fail("NOT PROVEN: no browser navigation is performed and observed")],
 ["الواجهة",()=>assert.fail("NOT PROVEN: no rendered dashboard is checked for all 25 agents and 250 senses")],
 ["الخصوصية",()=>assert.fail("NOT PROVEN: no secret-bearing DOM fixture is scanned and verified as redacted")],
 ["المفاتيح",()=>assert.fail("NOT PROVEN: no health response with configured key counts is validated against secret leakage")]
];
for(const [s,f] of horus)test("Horus / "+s,()=>{reg("horus",s);f();});
const specialist=require("../lib/joker-specialist-executors.js");
const seTask="اقرأ الكود وافهم البنية وحلل المتطلبات وتتبع الاعتماديات واكتشف الأخطاء وصمم الحلول وأدر الملفات وراجع الكود والذاكرة التقنية وجودة التنفيذ.";
const seFiles={"src/app.js":"function start(){ return require('./lib'); }\n// TODO verify\n","src/lib.js":"export function run(){return true;}\n","tests/app.test.cjs":"const assert=require('node:assert'); test('app',()=>assert.ok(true));"};
const seNames=["قراءة الكود","فهم البنية","تحليل المتطلبات","تتبع الاعتماديات","اكتشاف الأخطاء","تصميم الحلول","إدارة الملفات","مراجعة الكود","الذاكرة التقنية","جودة التنفيذ"];
const anTask="افحص فهم الواجهة واللمس والتنقل وتوافق الأجهزة ودورة حياة التطبيق والتخزين والشبكة والأذونات والأداء واختبار التطبيق.";
const anFiles={"app/index.html":"<meta name='viewport' content='width=device-width'><button>go</button><input><a href='next.html'>next</a><script>addEventListener('pointerdown',()=>{});localStorage.setItem('a','b');fetch('/api');</script>","app/next.html":"<main>next</main>","tests/android.test.cjs":"test('touch',()=>assert.ok(true));"};
const anNames=["فهم الواجهة","اللمس","التنقل","توافق الأجهزة","دورة حياة التطبيق","التخزين","الشبكة","الأذونات","الأداء","اختبار التطبيق"];
for(const s of seNames)test("Recheck software-engineering / "+s,()=>{const r=specialist.executeSpecialist("software-engineering",seTask,{files:seFiles});const x=r.senses.find(z=>z.name===s);assert.ok(x&&x.executed===true&&String(x.actual).length>0);});
for(const s of anNames)test("Recheck android-apps / "+s,()=>{const r=specialist.executeSpecialist("android-apps",anTask,{files:anFiles});const x=r.senses.find(z=>z.name===s);assert.ok(x&&x.executed===true&&String(x.actual).length>0);});
