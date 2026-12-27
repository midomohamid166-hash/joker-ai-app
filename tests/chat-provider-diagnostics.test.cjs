const test=require("node:test"),assert=require("node:assert/strict"),path=require("node:path");
const localPath=require.resolve("../joker-local-brain.js");
require.cache[localPath]={id:localPath,filename:localPath,loaded:true,exports:{}};
globalThis.JokerLocalBrain={generate:async()=>{throw Error("LOCAL_FALLBACK_UNAVAILABLE")}};
const handler=require("../api/chat.js");
function response(){return{headers:{},statusCode:200,body:null,setHeader(k,v){this.headers[k]=v},status(n){this.statusCode=n;return this},json(v){this.body=v;return this}}}
function request(){return{method:"POST",body:{messages:[{role:"user",content:"اختبار اتصال"}]}}}
test("chat endpoint returns sanitized provider diagnostics without leaking configured keys",async()=>{
 const oldFetch=global.fetch,oldGroq=process.env.GROQ_API_KEY,oldGemini=process.env.GEMINI_API_KEY,oldOpenAI=process.env.OPENAI_API_KEY;
 process.env.GROQ_API_KEY="gsk_test_SECRET_123456";delete process.env.GEMINI_API_KEY;delete process.env.OPENAI_API_KEY;
 global.fetch=async()=>({ok:false,status:401,headers:{get:()=>null},text:async()=>JSON.stringify({error:{code:"invalid_api_key",message:"Invalid API key gsk_test_SECRET_123456"}})});
 try{const res=response();await handler(request(),res);assert.equal(res.statusCode,503);assert.ok(res.body.details.some(x=>x.includes("HTTP 401")));assert.ok(res.body.details.some(x=>x.includes("invalid_api_key")));assert.ok(!JSON.stringify(res.body).includes("gsk_test_SECRET_123456"));assert.equal(res.body.configured.groq,1);assert.deepEqual(res.body.configured,{groq:1});}
 finally{global.fetch=oldFetch;if(oldGroq===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=oldGroq;if(oldGemini===undefined)delete process.env.GEMINI_API_KEY;else process.env.GEMINI_API_KEY=oldGemini;if(oldOpenAI===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=oldOpenAI;}
});
test("chat endpoint still returns a real provider reply on a successful provider response",async()=>{
 const oldFetch=global.fetch,oldGroq=process.env.GROQ_API_KEY,oldGemini=process.env.GEMINI_API_KEY,oldOpenAI=process.env.OPENAI_API_KEY;
 process.env.GROQ_API_KEY="gsk_test_VALID";delete process.env.GEMINI_API_KEY;delete process.env.OPENAI_API_KEY;
 global.fetch=async()=>({ok:true,status:200,headers:{get:()=>null},text:async()=>JSON.stringify({choices:[{message:{content:"رد تجريبي من Groq"}}]})});
 try{const res=response();await handler(request(),res);assert.equal(res.statusCode,200);assert.equal(res.body.reply,"رد تجريبي من Groq");assert.equal(res.body.provider,"Groq");}
 finally{global.fetch=oldFetch;if(oldGroq===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=oldGroq;if(oldGemini===undefined)delete process.env.GEMINI_API_KEY;else process.env.GEMINI_API_KEY=oldGemini;if(oldOpenAI===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=oldOpenAI;}
});

test("Groq organization daily quota stops numbered-key retries and preserves the retry delay",async()=>{
 const oldFetch=global.fetch,old=[process.env.GROQ_API_KEY,process.env.GROQ_API_KEY_1,process.env.GROQ_API_KEY_2,process.env.GEMINI_API_KEY,process.env.OPENAI_API_KEY];let calls=0;
 process.env.GROQ_API_KEY="gsk_test_A";process.env.GROQ_API_KEY_1="gsk_test_B";process.env.GROQ_API_KEY_2="gsk_test_C";delete process.env.GEMINI_API_KEY;delete process.env.OPENAI_API_KEY;
 global.fetch=async()=>{calls++;return{ok:false,status:429,headers:{get:()=>null},text:async()=>JSON.stringify({error:{code:"rate_limit_exceeded",message:"Rate limit reached for requests per day (RPD). Please try again in 14m24s."}})}};
 try{const res=response();await handler(request(),res);assert.equal(res.statusCode,200);assert.equal(calls,1);assert.equal(res.body.fallback,true);assert.equal(res.body.retryAfter,864);assert.equal(res.headers["X-Joker-Cloud-Notice"],"groq_daily_quota_exhausted");assert.equal(res.body.diagnostics.attempts.length,1);}
 finally{global.fetch=oldFetch;for(const [i,k] of ["GROQ_API_KEY","GROQ_API_KEY_1","GROQ_API_KEY_2","GEMINI_API_KEY","OPENAI_API_KEY"].entries()){if(old[i]===undefined)delete process.env[k];else process.env[k]=old[i];}}
});;

test("chat endpoint injects bounded learning references into the system prompt",async()=>{
 const oldFetch=global.fetch,oldGroq=process.env.GROQ_API_KEY,oldGemini=process.env.GEMINI_API_KEY,oldOpenAI=process.env.OPENAI_API_KEY;let sent=null;
 process.env.GROQ_API_KEY="gsk_test_LEARNING";delete process.env.GEMINI_API_KEY;delete process.env.OPENAI_API_KEY;
 global.fetch=async(_url,options)=>{sent=JSON.parse(options.body);return{ok:true,status:200,headers:{get:()=>null},text:async()=>JSON.stringify({choices:[{message:{content:"مرجع مقروء"}}]})}};
 try{const res=response();await handler({method:"POST",body:{messages:[{role:"user",content:"اشرح لوحة الإدارة"}],learning_context:"BOOK_REFERENCE_TEST"}},res);assert.equal(res.statusCode,200);assert.ok(sent.messages[0].content.includes("BOOK_REFERENCE_TEST"));assert.ok(sent.messages[0].content.includes("مرجع Joker Learning"));assert.ok(sent.messages[0].content.length<15000);}
 finally{global.fetch=oldFetch;if(oldGroq===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=oldGroq;if(oldGemini===undefined)delete process.env.GEMINI_API_KEY;else process.env.GEMINI_API_KEY=oldGemini;if(oldOpenAI===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=oldOpenAI;}
});

test("Groq GPT-OSS 20B is tried once when the primary 120B model reaches RPD",async()=>{
 const oldFetch=global.fetch,oldGroq=process.env.GROQ_API_KEY,oldGemini=process.env.GEMINI_API_KEY,oldOpenAI=process.env.OPENAI_API_KEY;const models=[];
 process.env.GROQ_API_KEY="gsk_test_FALLBACK";delete process.env.GEMINI_API_KEY;delete process.env.OPENAI_API_KEY;
 global.fetch=async(_url,options)=>{const model=JSON.parse(options.body).model;models.push(model);if(model==="openai/gpt-oss-120b")return{ok:false,status:429,headers:{get:()=>null},text:async()=>JSON.stringify({error:{code:"rate_limit_exceeded",message:"requests per day (RPD) exhausted"}})};return{ok:true,status:200,headers:{get:()=>null},text:async()=>JSON.stringify({choices:[{message:{content:"رد احتياطي من GPT-OSS 20B"}}]})}};
 try{const res=response();await handler(request(),res);assert.equal(res.statusCode,200);assert.equal(res.body.model,"openai/gpt-oss-20b");assert.equal(res.body.fallbackModel,true);assert.equal(res.body.reply,"رد احتياطي من GPT-OSS 20B");assert.deepEqual(models,["openai/gpt-oss-120b","openai/gpt-oss-20b"]);}
 finally{global.fetch=oldFetch;if(oldGroq===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=oldGroq;if(oldGemini===undefined)delete process.env.GEMINI_API_KEY;else process.env.GEMINI_API_KEY=oldGemini;if(oldOpenAI===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=oldOpenAI;}
});

test("Groq is the only cloud provider even when legacy Gemini or OpenAI keys exist",async()=>{
 const oldFetch=global.fetch,old=[process.env.GROQ_API_KEY,process.env.GEMINI_API_KEY,process.env.OPENAI_API_KEY];let urls=[];
 process.env.GROQ_API_KEY="gsk_test_ONLY";process.env.GEMINI_API_KEY="AIza_test_ignored";process.env.OPENAI_API_KEY="sk_test_ignored";
 global.fetch=async(url)=>{urls.push(String(url));return{ok:false,status:401,headers:{get:()=>null},text:async()=>JSON.stringify({error:{code:"invalid_api_key",message:"test"}})}};
 try{const res=response();await handler(request(),res);assert.equal(res.statusCode,503);assert.deepEqual(urls,["https://api.groq.com/openai/v1/chat/completions"]);assert.deepEqual(res.body.configured,{groq:1});assert.ok(res.body.details.every(item=>item.startsWith("Groq ")));}
 finally{global.fetch=oldFetch;for(const [i,k] of ["GROQ_API_KEY","GEMINI_API_KEY","OPENAI_API_KEY"].entries()){if(old[i]===undefined)delete process.env[k];else process.env[k]=old[i];}}
});
