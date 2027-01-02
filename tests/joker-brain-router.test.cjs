const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");

function loadModule(file,globalName){
  const sandbox={Date,Math,Set,Map,JSON,String,Error,Object,Array};
  sandbox.globalThis=sandbox;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"..",file),"utf8"),sandbox,{filename:file});
  return sandbox[globalName];
}
const Router=loadModule("joker-brain-router.js","JokerBrainRouter");
const Memory=loadModule("joker-memory.js","JokerMemory");

test("uses cloud while internet is available and reports the chosen provider",async()=>{
  const router=Router.create({
    isOnline:()=>true,
    cloud:async()=>({reply:"وصل",provider:"Gemini",model:"flash-lite"}),
    local:async()=>({reply:"محلي"})
  });
  const result=await router.generate({messages:[{role:"user",content:"اختبار"}]});
  assert.equal(result.provider,"Gemini");
  assert.equal(result.result.reply,"وصل");
  assert.equal(router.status().lastRoute.reason,"cloud_success");
});

test("simulates Groq outage and automatically switches to another cloud brain",async()=>{
  const calls=[];
  const router=Router.create({
    isOnline:()=>true,
    cloud:async()=>{
      calls.push("Groq");
      try{throw new Error("Groq HTTP 429");}
      catch(error){assert.match(error.message,/429/);calls.push("Gemini");}
      return {reply:"البديل السحابي رد",provider:"Gemini"};
    },
    local:async()=>({reply:"محلي"})
  });
  const result=await router.generate({messages:[{role:"user",content:"كمل"}]});
  assert.deepEqual(calls,["Groq","Gemini"]);
  assert.equal(result.provider,"Gemini");
  assert.equal(result.result.reply,"البديل السحابي رد");
});

test("treats a successful Gemini or OpenRouter fallback as cloud success, including vision",async()=>{
  for(const provider of ["Gemini","OpenRouter","Groq"]){
    let localCalls=0;
    const router=Router.create({
      isOnline:()=>true,
      cloud:async({task})=>({reply:"تم تحليل الصورة بنجاح",provider,model:"free-fallback-model",fallback:true,task}),
      local:async()=>{localCalls++;return {reply:"محلي",provider:"Local"};}
    });
    const result=await router.generate({messages:[{role:"user",content:"ما لون المربع؟",image:"data:image/png;base64,AA=="}]});
    assert.equal(result.provider,provider);
    assert.equal(result.result.reply,"تم تحليل الصورة بنجاح");
    assert.equal(result.result.task,"vision");
    assert.equal(result.cloudError,undefined);
    assert.equal(localCalls,0);
    assert.equal(router.status().cloudAvailable,true);
    assert.equal(router.status().lastRoute.reason,"cloud_provider_fallback");
  }
});

test("switches to the local brain when the internet is cut and preserves the same conversation",async()=>{
  let connected=true;
  const storage=new Map();
  const memory=Memory.create({storage:{
    getItem:key=>storage.has(key)?storage.get(key):null,
    setItem:(key,value)=>storage.set(key,String(value))
  },now:()=>1234});
  memory.remember("اسم المشروع جوكر والذاكرة مستقلة عن مزود الذكاء الاصطناعي");
  const messages=[{role:"user",content:"افتكر اسم المشروع"}];
  const router=Router.create({
    isOnline:()=>connected,
    cloud:async()=>({reply:"سحابي"}),
    local:async({messages:received})=>({reply:"المشروع اسمه جوكر: "+received[0].content,provider:"Local"})
  });
  const online=await router.generate({messages});
  assert.equal(online.provider,"cloud");
  connected=false;
  const offline=await router.generate({messages});
  assert.equal(offline.provider,"Local");
  assert.match(offline.result.reply,/جوكر/);
  assert.equal(memory.list().length,1);
  assert.match(memory.list()[0].text,/مستقلة/);
  assert.equal(messages.length,1);
  assert.equal(router.status().lastRoute.reason,"offline_local");
});

test("does not pretend offline intelligence exists when no local model is installed",async()=>{
  const router=Router.create({isOnline:()=>false,cloud:async()=>({reply:"cloud"})});
  await assert.rejects(
    router.generate({messages:[{role:"user",content:"مرحبا"}]}),
    error=>error.code==="BRAIN_UNAVAILABLE"&&/Local model is not installed/.test(error.message)
  );
});

test("falls back locally after a cloud outage and temporarily opens the cloud circuit",async()=>{
  let clock=1000,cloudCalls=0,localCalls=0;
  const router=Router.create({
    isOnline:()=>true,now:()=>clock,cooldownMs:5000,
    cloud:async()=>{cloudCalls++;throw new Error("provider down");},
    local:async()=>{localCalls++;return {reply:"local"};}
  });
  assert.equal((await router.generate({messages:[]})).provider,"Local");
  assert.equal((await router.generate({messages:[]})).provider,"Local");
  assert.equal(cloudCalls,1);
  assert.equal(localCalls,2);
  clock+=6000;
  await router.generate({messages:[]});
  assert.equal(cloudCalls,2);
});

test("retries cloud immediately after internet returns, even during cooldown",async()=>{
  let connected=true,clock=5000,cloudCalls=0;
  const router=Router.create({
    isOnline:()=>connected,now:()=>clock,cooldownMs:30000,
    cloud:async()=>{cloudCalls++;if(cloudCalls===1)throw new Error("cloud down");return {reply:"رجع السحابي",provider:"Cloud"};},
    local:async()=>({reply:"محلي"})
  });
  assert.equal((await router.generate({messages:[]})).provider,"Local");
  connected=false;
  assert.equal((await router.generate({messages:[]})).provider,"Local");
  connected=true;
  assert.equal((await router.generate({messages:[]})).provider,"Cloud");
  assert.equal(cloudCalls,2);
});

test("a user-cancelled cloud stream does not cool down the next real-provider request",async()=>{
  let calls=0,clock=1000;
  const router=Router.create({
    isOnline:()=>true,now:()=>clock,cooldownMs:60000,local:null,
    cloud:async()=>{
      calls++;
      if(calls===1){const error=new Error("user stopped stream");error.name="AbortError";throw error;}
      return {reply:"عاد الرد السحابي",provider:"Gemini",model:"flash-lite"};
    }
  });
  await assert.rejects(router.generate({messages:[{role:"user",content:"أوقف"}]}),error=>error.name==="AbortError");
  assert.equal(router.status().lastRoute.reason,"user_cancelled");
  const result=await router.generate({messages:[{role:"user",content:"تابع"}]});
  assert.equal(calls,2);
  assert.equal(result.provider,"Gemini");
  assert.equal(result.result.reply,"عاد الرد السحابي");
});


test("accepts an explicitly local Ollama response returned by the same-origin chat API", async () => {
  let localCalls = 0;
  const router = Router.create({
    isOnline: () => true,
    cloud: async () => ({
      reply: "حماية البيانات تمنع الوصول غير المصرح به.",
      provider: "Ollama Local",
      model: "qwen2.5:0.5b",
      fallback: true,
      local: true
    }),
    local: async () => { localCalls++; return { reply: "unrelated fallback", provider: "Local" }; }
  });
  const result = await router.generate({ messages: [{ role: "user", content: "اشرح حماية البيانات" }] });
  assert.equal(result.provider, "Ollama Local");
  assert.equal(result.result.reply, "حماية البيانات تمنع الوصول غير المصرح به.");
  assert.equal(result.result.model, "qwen2.5:0.5b");
  assert.equal(localCalls, 0);
  assert.equal(router.status().lastRoute.reason, "server_local_fallback");
});

test("does not trust an Ollama-labelled fallback unless the server marks it local", async () => {
  const router = Router.create({
    isOnline: () => true,
    cloud: async () => ({ reply: "untrusted", provider: "Ollama Local", fallback: true }),
    local: async () => ({ reply: "real local fallback", provider: "Local" })
  });
  const result = await router.generate({ messages: [{ role: "user", content: "test" }] });
  assert.equal(result.provider, "Local");
  assert.equal(result.result.reply, "real local fallback");
});
