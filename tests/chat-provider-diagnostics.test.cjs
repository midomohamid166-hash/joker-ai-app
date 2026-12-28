const test=require("node:test"),assert=require("node:assert/strict"),path=require("node:path");
const fs=require("node:fs");
const chatPageSource=fs.readFileSync(require.resolve("../chat.html"),"utf8");
const localPath=require.resolve("../joker-local-brain.js");
require.cache[localPath]={id:localPath,filename:localPath,loaded:true,exports:{}};
globalThis.JokerLocalBrain={generate:async()=>{throw Error("LOCAL_FALLBACK_UNAVAILABLE")}};
const handler=require("../api/chat.js");
function response(){return{headers:{},statusCode:200,body:null,setHeader(k,v){this.headers[k]=v},status(n){this.statusCode=n;return this},json(v){this.body=v;return this}}}
function request(){return{method:"POST",body:{messages:[{role:"user",content:"اختبار اتصال"}]}}}
test("chat endpoint returns sanitized provider diagnostics without leaking configured keys",async()=>{
 const oldFetch=global.fetch,oldGroq=process.env.GROQ_API_KEY,oldGemini=process.env.GEMINI_API_KEY_1,oldOpenAI=process.env.OPENAI_API_KEY;
 process.env.GROQ_API_KEY="gsk_test_SECRET_123456";delete process.env.GEMINI_API_KEY_1;delete process.env.OPENAI_API_KEY;
 global.fetch=async()=>({ok:false,status:401,headers:{get:()=>null},text:async()=>JSON.stringify({error:{code:"invalid_api_key",message:"Invalid API key gsk_test_SECRET_123456"}})});
 try{const res=response();await handler(request(),res);assert.equal(res.statusCode,503);assert.ok(res.body.details.some(x=>x.includes("HTTP 401")));assert.ok(res.body.details.some(x=>x.includes("invalid_api_key")));assert.ok(!JSON.stringify(res.body).includes("gsk_test_SECRET_123456"));assert.equal(res.body.configured.groq,1);assert.deepEqual(res.body.configured,{groq:1,gemini:0,openrouter:0});}
 finally{global.fetch=oldFetch;if(oldGroq===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=oldGroq;if(oldGemini===undefined)delete process.env.GEMINI_API_KEY_1;else process.env.GEMINI_API_KEY_1=oldGemini;if(oldOpenAI===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=oldOpenAI;}
});
test("chat endpoint still returns a real provider reply on a successful provider response",async()=>{
 const oldFetch=global.fetch,oldGroq=process.env.GROQ_API_KEY,oldGemini=process.env.GEMINI_API_KEY_1,oldOpenAI=process.env.OPENAI_API_KEY;
 process.env.GROQ_API_KEY="gsk_test_VALID";delete process.env.GEMINI_API_KEY_1;delete process.env.OPENAI_API_KEY;
 global.fetch=async()=>({ok:true,status:200,headers:{get:()=>null},text:async()=>JSON.stringify({choices:[{message:{content:"رد تجريبي من Groq"}}]})});
 try{const res=response();await handler(request(),res);assert.equal(res.statusCode,200);assert.equal(res.body.reply,"رد تجريبي من Groq");assert.equal(res.body.provider,"Groq");}
 finally{global.fetch=oldFetch;if(oldGroq===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=oldGroq;if(oldGemini===undefined)delete process.env.GEMINI_API_KEY_1;else process.env.GEMINI_API_KEY_1=oldGemini;if(oldOpenAI===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=oldOpenAI;}
});

test("Groq organization daily quota stops numbered-key retries and preserves the retry delay",async()=>{
 const oldFetch=global.fetch,old=[process.env.GROQ_API_KEY,process.env.GROQ_API_KEY_1,process.env.GROQ_API_KEY_2,process.env.GEMINI_API_KEY_1,process.env.OPENAI_API_KEY];let calls=0;
 process.env.GROQ_API_KEY="gsk_test_A";process.env.GROQ_API_KEY_1="gsk_test_B";process.env.GROQ_API_KEY_2="gsk_test_C";delete process.env.GEMINI_API_KEY_1;delete process.env.OPENAI_API_KEY;
 global.fetch=async()=>{calls++;return{ok:false,status:429,headers:{get:()=>null},text:async()=>JSON.stringify({error:{code:"rate_limit_exceeded",message:"Rate limit reached for requests per day (RPD). Please try again in 14m24s."}})}};
 try{const res=response();await handler(request(),res);assert.equal(res.statusCode,429);assert.equal(calls,1);assert.equal(res.body.code,"GROQ_DAILY_QUOTA_EXHAUSTED");assert.equal(res.body.retryAfter,864);assert.equal(res.headers["Retry-After"],"864");assert.equal(res.body.details.length,1);}
 finally{global.fetch=oldFetch;for(const [i,k] of ["GROQ_API_KEY","GROQ_API_KEY_1","GROQ_API_KEY_2","GEMINI_API_KEY_1","OPENAI_API_KEY"].entries()){if(old[i]===undefined)delete process.env[k];else process.env[k]=old[i];}}
});;

test("chat endpoint injects bounded learning references into the system prompt",async()=>{
 const oldFetch=global.fetch,oldGroq=process.env.GROQ_API_KEY,oldGemini=process.env.GEMINI_API_KEY_1,oldOpenAI=process.env.OPENAI_API_KEY;let sent=null;
 process.env.GROQ_API_KEY="gsk_test_LEARNING";delete process.env.GEMINI_API_KEY_1;delete process.env.OPENAI_API_KEY;
 global.fetch=async(_url,options)=>{sent=JSON.parse(options.body);return{ok:true,status:200,headers:{get:()=>null},text:async()=>JSON.stringify({choices:[{message:{content:"مرجع مقروء"}}]})}};
 try{const res=response();await handler({method:"POST",body:{messages:[{role:"user",content:"اشرح لوحة الإدارة"}],learning_context:"BOOK_REFERENCE_TEST"}},res);assert.equal(res.statusCode,200);assert.ok(sent.messages[0].content.includes("BOOK_REFERENCE_TEST"));assert.ok(sent.messages[0].content.includes("مرجع Joker Learning"));assert.ok(sent.messages[0].content.length<15000);}
 finally{global.fetch=oldFetch;if(oldGroq===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=oldGroq;if(oldGemini===undefined)delete process.env.GEMINI_API_KEY_1;else process.env.GEMINI_API_KEY_1=oldGemini;if(oldOpenAI===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=oldOpenAI;}
});

;

test("provider chain remains Groq then Gemini then OpenRouter when no fallback keys are configured",async()=>{
 const oldFetch=global.fetch,old=[process.env.GROQ_API_KEY,process.env.GEMINI_API_KEY_1,process.env.OPENAI_API_KEY];let urls=[];
 for(const k of Object.keys(process.env))if(k.startsWith("GEMINI_API_KEY_")||k.startsWith("OPENROUTER_API_KEY_"))delete process.env[k];
 process.env.GROQ_API_KEY="gsk_test_ONLY";delete process.env.GEMINI_API_KEY_1;delete process.env.OPENROUTER_API_KEY;process.env.OPENAI_API_KEY="sk_test_ignored";
 global.fetch=async(url)=>{urls.push(String(url));return{ok:false,status:401,headers:{get:()=>null},text:async()=>JSON.stringify({error:{code:"invalid_api_key",message:"test"}})}};
 try{const res=response();await handler(request(),res);assert.equal(res.statusCode,503);assert.deepEqual(urls,["https://api.groq.com/openai/v1/chat/completions"]);assert.equal(res.body.configured.groq,1);assert.equal(res.body.configured.gemini,0);assert.equal(res.body.configured.openrouter,0);assert.ok(res.body.details.every(item=>item.startsWith("Groq "))); }
 finally{global.fetch=oldFetch;for(const [i,k] of ["GROQ_API_KEY","GEMINI_API_KEY_1","OPENAI_API_KEY"].entries()){if(old[i]===undefined)delete process.env[k];else process.env[k]=old[i];}}
});

test("Groq daily quota returns a clearly labeled local answer when local brain is available",async()=>{
 const oldFetch=global.fetch,oldGenerate=globalThis.JokerLocalBrain.generate,oldGroq=process.env.GROQ_API_KEY;
 process.env.GROQ_API_KEY="gsk_test_LOCAL_FALLBACK";
 globalThis.JokerLocalBrain.generate=async()=>({reply:"إجابة محلية للاختبار",provider:"Joker Local"});
 global.fetch=async()=>({ok:false,status:429,headers:{get:()=>null},text:async()=>JSON.stringify({error:{code:"rate_limit_exceeded",message:"requests per day (RPD) exhausted; try again in 14m24s"}})});
 try{const res=response();await handler(request(),res);assert.equal(res.statusCode,200);assert.equal(res.body.reply,"إجابة محلية للاختبار");assert.equal(res.body.fallback,true);assert.match(res.body.diagnostics.notice,/انتهت الحصة اليومية/);assert.equal(res.body.retryAfter,864);}
 finally{global.fetch=oldFetch;globalThis.JokerLocalBrain.generate=oldGenerate;if(oldGroq===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=oldGroq;}
});

test("Groq daily quota returns a local answer with an Arabic retry-delay notice",async()=>{
 const oldFetch=global.fetch,oldGroq=process.env.GROQ_API_KEY,oldGenerate=globalThis.JokerLocalBrain.generate;
 process.env.GROQ_API_KEY="gsk_test_LOCAL_FALLBACK";
 globalThis.JokerLocalBrain.generate=async()=>({reply:"إجابة محلية للاختبار",provider:"Joker Local"});
 global.fetch=async()=>({ok:false,status:429,headers:{get:()=>null},text:async()=>JSON.stringify({error:{code:"rate_limit_exceeded",message:"Rate limit reached for requests per day (RPD). Please try again in 14m24s."}})});
 try{const res=response();await handler(request(),res);assert.equal(res.statusCode,200);assert.equal(res.body.fallback,true);assert.equal(res.body.retryAfter,864);assert.match(res.body.diagnostics.notice,/انتهت الحصة اليومية لـ Groq/);assert.match(res.body.diagnostics.notice,/864 ثانية/);assert.equal(res.body.reply,"إجابة محلية للاختبار");}
 finally{global.fetch=oldFetch;globalThis.JokerLocalBrain.generate=oldGenerate;if(oldGroq===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=oldGroq;}
});

test("Groq daily quota returns a local reply with a clear Arabic notice and retry delay",async()=>{
 const oldFetch=global.fetch,oldGenerate=globalThis.JokerLocalBrain.generate,oldGroq=process.env.GROQ_API_KEY;
 process.env.GROQ_API_KEY="gsk_test_QUOTA";globalThis.JokerLocalBrain.generate=async()=>({reply:"هذه إجابة محلية للاختبار"});
 global.fetch=async()=>({ok:false,status:429,headers:{get:()=>null},text:async()=>JSON.stringify({error:{code:"rate_limit_exceeded",message:"Rate limit reached for requests per day (RPD). Please try again in 14m24s."}})});
 try{const res=response();await handler(request(),res);assert.equal(res.statusCode,200);assert.equal(res.body.reply,"هذه إجابة محلية للاختبار");assert.equal(res.body.fallback,true);assert.equal(res.body.retryAfter,864);assert.equal(res.headers["Retry-After"],"864");assert.match(res.body.diagnostics.notice,/انتهت الحصة اليومية لـ Groq/);assert.match(res.body.diagnostics.notice,/864 ثانية/);}
 finally{global.fetch=oldFetch;globalThis.JokerLocalBrain.generate=oldGenerate;if(oldGroq===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=oldGroq;}
});



test("Gemini Flash-Lite is used only after Groq daily quota is exhausted",async()=>{
 const oldFetch=global.fetch,old=[process.env.GROQ_API_KEY,process.env.GEMINI_API_KEY_1,process.env.GEMINI_MODEL,process.env.OPENAI_API_KEY];const calls=[];
 process.env.GROQ_API_KEY="gsk_test_QUOTA_TO_GEMINI";process.env.GEMINI_API_KEY_1="AIza_test_GEMINI_FALLBACK";delete process.env.GEMINI_MODEL;delete process.env.OPENAI_API_KEY;
 global.fetch=async(url,options)=>{
  calls.push({url:String(url),headers:options.headers,body:JSON.parse(options.body)});
  if(String(url).includes("api.groq.com"))return{ok:false,status:429,headers:{get:()=>null},text:async()=>JSON.stringify({error:{code:"rate_limit_exceeded",message:"Rate limit reached for requests per day (RPD)."}})};
  return{ok:true,status:200,headers:{get:()=>null},text:async()=>JSON.stringify({candidates:[{content:{parts:[{text:"رد حقيقي تجريبي من Gemini. المصدر: الكتاب 165 — Advanced Cybersecurity Guide."}]}}]})};
 };
 try{
  const res=response();await handler({method:"POST",body:{persona:"mimo",messages:[{role:"user",content:"اشرح محتوى الكتاب 165"}],learning_context:"الكتاب المرجعي: 165 — Advanced Cybersecurity Guide\\nمصدر المعرفة: 165 — knowledge/books/165.md"}},res);
  assert.equal(res.statusCode,200);assert.equal(res.body.provider,"Gemini");assert.equal(res.body.model,"gemini-3.5-flash-lite");assert.equal(res.body.fallback,true);assert.equal(res.body.fallbackFrom,"Groq");
  assert.equal(res.body.learning_reference.id,165);assert.match(res.body.reply,/الكتاب 165/);
  assert.equal(calls.length,2);assert.match(calls[0].url,/api.groq.com/);assert.match(calls[1].url,/gemini-3.5-flash-lite:generateContent/);
  assert.equal(calls[1].headers["x-goog-api-key"],"AIza_test_GEMINI_FALLBACK");
  assert.ok(calls[1].body.systemInstruction.parts[0].text.includes("أنت Mimo"));
  assert.ok(!JSON.stringify(res.body).includes("AIza_test_GEMINI_FALLBACK"));
 }finally{
  global.fetch=oldFetch;for(const [i,k] of ["GROQ_API_KEY","GEMINI_API_KEY_1","GEMINI_MODEL","OPENAI_API_KEY"].entries()){if(old[i]===undefined)delete process.env[k];else process.env[k]=old[i];}
 }
});

test("server keeps Joker and Mimo as separate provider personas and carries verified book metadata",async()=>{
 const oldFetch=global.fetch,oldGroq=process.env.GROQ_API_KEY;const requests=[];
 process.env.GROQ_API_KEY="gsk_test_PERSONA_BOOK";
 global.fetch=async(_url,options)=>{const sent=JSON.parse(options.body);requests.push(sent);const isMimo=sent.messages[0].content.includes("أنت Mimo");return{ok:true,status:200,headers:{get:()=>null},text:async()=>JSON.stringify({choices:[{message:{content:isMimo?"أنا ميمو. المصدر: الكتاب 165 — Advanced Cybersecurity Guide.":"أنا جوكر. المصدر: الكتاب 165 — Advanced Cybersecurity Guide."}}]})};};
 const learning_context="الكتاب المرجعي: 165 — Advanced Cybersecurity Guide\nمصدر المعرفة: 165 — knowledge/books/165.md\n";
 try{
  const joker=response();await handler({method:"POST",body:{persona:"helpful",messages:[{role:"user",content:"اذكر قاعدة الدفاع متعدد الطبقات من المرجع."}],learning_context}},joker);
  const mimo=response();await handler({method:"POST",body:{persona:"mimo",messages:[{role:"user",content:"اشرح لي قاعدة الدفاع متعدد الطبقات من المرجع."}],learning_context}},mimo);
  assert.equal(joker.statusCode,200);assert.equal(mimo.statusCode,200);
  assert.equal(joker.body.provider,"Groq");assert.equal(mimo.body.provider,"Groq");
  assert.equal(joker.body.learning_reference.id,165);assert.equal(mimo.body.learning_reference.id,165);
  assert.equal(joker.body.learning_reference.path,"knowledge/books/165.md");assert.equal(mimo.body.learning_reference.path,"knowledge/books/165.md");
  assert.ok(requests[0].messages[0].content.includes("أنت Joker"));
  assert.ok(requests[1].messages[0].content.includes("أنت Mimo"));
  assert.match(requests[1].messages[0].content,/شخصية محادثة مميزة وودودة/);
  assert.match(chatPageSource,/value="mimo"/);
  assert.match(chatPageSource,/mimo-reply/);
  assert.match(chatPageSource,/textContent=speaker/);
  assert.match(chatPageSource,/requestPersona==="mimo"\?mimoChat\.startRequest\(\):null/);
  assert.match(chatPageSource,/if\(mimoRequest\)mimoRequest\.reply/);
  assert.notEqual(requests[0].messages[0].content,requests[1].messages[0].content);
  assert.ok(requests.every(item=>item.messages[0].content.includes("المصدر: الكتاب 165")));
 }finally{global.fetch=oldFetch;if(oldGroq===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=oldGroq;}
});


for (const persona of ["helpful","mimo"]) {
 test("OpenRouter is the third fallback after Groq and Gemini fail for "+persona+" and preserves book 165",async()=>{
  const names=["GROQ_API_KEY","GEMINI_API_KEY_1","OPENROUTER_API_KEY_1","OPENROUTER_API_KEY_2","OPENROUTER_API_KEY_3","OPENROUTER_API_KEY_4"];
  const old=names.map(k=>process.env[k]),oldFetch=global.fetch,calls=[];
  process.env.GROQ_API_KEY="gsk_test_chain";
  process.env.GEMINI_API_KEY_1="AIza_test_chain";
  names.slice(2).forEach((k,i)=>process.env[k]="or_test_key_"+(i+1));
  global.fetch=async(url,options)=>{
   calls.push({url:String(url),headers:options.headers,body:JSON.parse(options.body)});
   if(String(url).includes("api.groq.com"))return{ok:false,status:429,headers:{get:()=>null},text:async()=>JSON.stringify({error:{code:"rate_limit_exceeded",message:"requests per day (RPD)"}})};
   if(String(url).includes("generativelanguage.googleapis.com"))return{ok:false,status:429,headers:{get:()=>null},text:async()=>JSON.stringify({error:{code:429,message:"Gemini quota exhausted"}})};
   if(calls.filter(x=>x.url.includes("openrouter.ai")).length===1)return{ok:false,status:429,headers:{get:()=>null},text:async()=>JSON.stringify({error:{code:429,message:"key rate limited"}})};
   return{ok:true,status:200,headers:{get:()=>null},text:async()=>JSON.stringify({choices:[{message:{content:persona==="mimo"?"أنا ميمو. أشرح الدفاع متعدد الطبقات. المصدر: الكتاب 165 — Advanced Cybersecurity Guide.":"أنا جوكر. أشرح الدفاع متعدد الطبقات. المصدر: الكتاب 165 — Advanced Cybersecurity Guide."}}]})};
  };
  const learning_context="الكتاب المرجعي: 165 — Advanced Cybersecurity Guide\\nمصدر المعرفة: 165 — knowledge/books/165.md";
  try{
   const res=response();await handler({method:"POST",body:{persona,messages:[{role:"user",content:"اشرح الدفاع متعدد الطبقات من الكتاب 165"}],learning_context}},res);
   assert.equal(res.statusCode,200);assert.equal(res.body.provider,"OpenRouter");assert.equal(res.body.model,"prime-intellect/intellect-4:free");
   assert.equal(res.body.fallback,true);assert.equal(res.body.learning_reference.id,165);assert.match(res.body.reply,/الكتاب 165/);
   assert.equal(calls.length,4);assert.match(calls[0].url,/api.groq.com/);assert.match(calls[1].url,/generativelanguage.googleapis.com/);
   assert.match(calls[2].url,/openrouter.ai/);assert.match(calls[3].url,/openrouter.ai/);
   const firstKey=persona==="mimo"?2:1;const secondKey=firstKey%4+1;assert.equal(calls[2].headers.Authorization,"Bearer or_test_key_"+firstKey);assert.equal(calls[3].headers.Authorization,"Bearer or_test_key_"+secondKey);
   assert.ok(calls[3].body.messages[0].content.includes(persona==="mimo"?"أنت Mimo":"أنت Joker"));
   assert.ok(!JSON.stringify(res.body).includes("or_test_key_"));
  }finally{
   global.fetch=oldFetch;names.forEach((k,i)=>{if(old[i]===undefined)delete process.env[k];else process.env[k]=old[i];});
  }
 });
}
