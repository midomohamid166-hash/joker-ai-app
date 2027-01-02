const test = require("node:test");
const assert = require("node:assert/strict");
const handler = require("../api/chat.js");

test("same-origin chat fails clearly when all real providers are unavailable", async (t) => {
  const names = Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\d+)?$/.test(k));
  const saved = Object.fromEntries(names.map(k => [k, process.env[k]]));
  for (const k of names) delete process.env[k];
  process.env.GROQ_API_KEY = "test-groq";
  t.after(() => {
    for (const k of names) delete process.env[k];
    Object.assign(process.env, saved);
  });
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    calls.push(String(url));
    if (String(url).includes("api.groq.com"))
      return new Response(JSON.stringify({error:{message:"Rate limited"}}), {status:429,headers:{"retry-after":"30"}});
    throw new Error("Unexpected non-Groq provider call");
  });
  const res = {code:0, body:null, headers:{}, setHeader(k,v){this.headers[k.toLowerCase()]=v;}, status(n){this.code=n;return this;}, json(v){this.body=v;return this;}};
  await handler({method:"POST",headers:{},body:{message:"Hi"}},res);
  assert.equal(res.code,429);
  assert.equal(res.body.code,"GROQ_DAILY_QUOTA_EXHAUSTED");
  assert.equal(res.body.reply,undefined);
  assert.equal(res.headers?.["retry-after"],"30");
  assert.equal(calls.length,1);
  assert.ok(calls[0].includes("api.groq.com"));
});


test("Groq key pool tries every configured key in configured order on each request", async (t) => {
  const names = Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\d+)?$/.test(k));
  const saved = Object.fromEntries(names.map(k => [k, process.env[k]]));
  for (const k of names) delete process.env[k];
  process.env.GROQ_API_KEY = "test-groq-0";
  process.env.GROQ_API_KEY_1 = "test-groq-1";
  process.env.GROQ_API_KEY_2 = "test-groq-2";
  process.env.GROQ_API_KEY_3 = "test-groq-3";
  process.env.GROQ_API_KEY_4 = "test-groq-4";
  process.env.GROQ_API_KEY_5 = "test-groq-5";
  process.env.GROQ_API_KEY_6 = "test-groq-6";
  process.env.GROQ_API_KEY_7 = "test-groq-7";
  process.env.GROQ_API_KEY_8 = "test-groq-8";
  process.env.GROQ_API_KEY_9 = "test-groq-9";
  process.env.GROQ_API_KEY_10 = "test-groq-10";
  process.env.GROQ_API_KEY_11 = "test-groq-11";
  t.after(() => {
    for (const k of Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\d+)?$/.test(k))) delete process.env[k];
    Object.assign(process.env, saved);
  });
  const seen = [];
  t.mock.method(globalThis, "fetch", async (_url, options = {}) => {
    seen.push(options.headers?.Authorization || "");
    return new Response(JSON.stringify({ error: { message: "Rate limited" } }), { status: 429, headers: { "retry-after": "0" } });
  });
  for (let i = 0; i < 3; i++) {
    const res = { code: 0, body: null, setHeader() {}, status(n) { this.code = n; return this; }, json(v) { this.body = v; return this; } };
    await handler({ method: "POST", headers: {}, body: { message: "Hi" } }, res);
    assert.equal(res.code, 429);
    assert.equal(res.body.reply, undefined);
    assert.equal(res.body.diagnostics,undefined);
  }
  const expected = Array.from({length:12},(_,i)=>"Bearer test-groq-"+i);
  for(let request=0;request<3;request++){
    const start=request%12;
    assert.deepEqual(seen.slice(request*12,(request+1)*12),expected.map((_,i)=>expected[(start+i)%12]));
  }
  assert.deepEqual([...new Set(seen)].sort(), ["Bearer test-groq-0", "Bearer test-groq-1", "Bearer test-groq-10", "Bearer test-groq-11", "Bearer test-groq-2", "Bearer test-groq-3", "Bearer test-groq-4", "Bearer test-groq-5", "Bearer test-groq-6", "Bearer test-groq-7", "Bearer test-groq-8", "Bearer test-groq-9"]);
});



test("Groq key pool reads and tries the highest supported _12 key", async (t) => {
  const names = Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\d+)?$/.test(k));
  const saved = Object.fromEntries(names.map(k => [k, process.env[k]]));
  for (const k of names) delete process.env[k];
  process.env.GROQ_API_KEY_12 = "test-groq-high-12";
  t.after(() => {
    for (const k of Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\d+)?$/.test(k))) delete process.env[k];
    Object.assign(process.env, saved);
  });

  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options = {}) => {
    calls.push({ url: String(url), authorization: options.headers?.Authorization || "" });
    if (String(url).includes("api.groq.com")) {
      return new Response(JSON.stringify({ error: { message: "Rate limited" } }), { status: 429 });
    }
    throw new Error("Unexpected non-Groq provider call");
  });

  const res = { code: 0, body: null, setHeader() {}, status(n) { this.code = n; return this; }, json(v) { this.body = v; return this; } };
  await handler({ method: "POST", headers: {}, body: { message: "Test high key" } }, res);

  assert.equal(res.code, 429);
  assert.equal(res.body.reply, undefined);
  assert.equal(res.body.diagnostics,undefined);
  assert.equal(calls.length, 1);
  assert.ok(calls.some(call => call.url.includes("api.groq.com") && call.authorization === "Bearer test-groq-high-12"),
    "GROQ_API_KEY_12 must be sent to Groq");
});

test("provider network failures are reported without exposing error details", async (t) => {
  const names = Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\d+)?$/.test(k));
  const saved = Object.fromEntries(names.map(k => [k, process.env[k]]));
  for (const k of names) delete process.env[k];
  process.env.GROQ_API_KEY = "test-secret-not-returned";
  t.after(() => {
    for (const k of Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\d+)?$/.test(k))) delete process.env[k];
    Object.assign(process.env, saved);
  });
  t.mock.method(globalThis, "fetch", async () => { throw new Error("sensitive transport detail"); });
  const res = { code: 0, body: null, setHeader() {}, status(n) { this.code = n; return this; }, json(v) { this.body = v; return this; } };
  await handler({ method: "POST", headers: {}, body: { message: "Hi" } }, res);
  assert.equal(res.code, 503);
  assert.equal(res.body.reply, undefined);
  assert.equal(res.body.diagnostics,undefined);
  assert.equal(res.body.details,undefined);
  assert.equal(res.body.configured,undefined);
  assert.equal(JSON.stringify(res.body).includes("sensitive transport detail"), false);
  assert.equal(JSON.stringify(res.body).includes("test-secret-not-returned"), false);
});


test("Groq answers directly before Gemini or OpenAI are contacted", async (t) => {
  const names = Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\d+)?$/.test(k));
  const saved = Object.fromEntries(names.map(k => [k, process.env[k]]));
  const oldModel = process.env.GROQ_MODEL;
  for (const k of names) delete process.env[k];
  process.env.GROQ_API_KEY = "test-groq-success";
  process.env.GEMINI_API_KEY_1 = "test-gemini-must-not-run";
  process.env.OPENAI_API_KEY = "test-openai-must-not-run";
  delete process.env.GROQ_MODEL;
  t.after(() => {
    for (const k of Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\d+)?$/.test(k))) delete process.env[k];
    Object.assign(process.env, saved);
    if (oldModel === undefined) delete process.env.GROQ_MODEL;
    else process.env.GROQ_MODEL = oldModel;
  });

  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options = {}) => {
    calls.push({ url: String(url), options });
    return new Response(JSON.stringify({ choices: [{ message: { content: "رد Groq التجريبي" } }] }), { status: 200 });
  });
  const res = { code: 0, body: null, headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(n) { this.code = n; return this; }, json(v) { this.body = v; return this; } };
  await handler({ method: "POST", headers: {}, body: { message: "اختبر Groq", persona: "helpful" } }, res);

  assert.equal(res.code, 200);
  assert.equal(res.body.provider, "Groq");
  assert.equal(res.body.model, "openai/gpt-oss-120b");
  assert.equal(res.body.reply, "رد Groq التجريبي");
  assert.equal(calls.length, 1, "successful Groq response must stop provider fallback");
  assert.equal(calls[0].url, "https://api.groq.com/openai/v1/chat/completions");
  assert.equal(calls[0].options.headers.Authorization, "Bearer test-groq-success");
  const payload = JSON.parse(calls[0].options.body);
  assert.equal(payload.model, "openai/gpt-oss-120b");
  assert.equal(payload.messages.at(-1).content, "اختبر Groq");
  assert.equal(JSON.stringify(res.body).includes("test-groq-success"), false);
});


test("Groq receives validated image messages through the vision model", async (t) => {
  const names = Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\d+)?$/.test(k));
  const saved = Object.fromEntries(names.map(k => [k, process.env[k]]));
  for (const k of names) delete process.env[k];
  process.env.GROQ_API_KEY = "test-groq-vision";
  t.after(() => {
    for (const k of Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\d+)?$/.test(k))) delete process.env[k];
    Object.assign(process.env, saved);
  });
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options = {}) => {
    calls.push({ url: String(url), options });
    return new Response(JSON.stringify({ choices: [{ message: { content: "أرى صورة اختبار" } }] }), { status: 200 });
  });
  const image = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j8l8AAAAASUVORK5CYII=";
  const res = { code: 0, body: null, setHeader() {}, status(n) { this.code = n; return this; }, json(v) { this.body = v; return this; } };
  await handler({ method: "POST", headers: {}, body: { messages: [{ role: "user", content: "حلل الصورة", image }] } }, res);
  assert.equal(res.code, 200);
  assert.equal(res.body.provider, "Groq");
  assert.equal(res.body.model, "qwen/qwen3.8-27b");
  assert.equal(res.body.reply, "أرى صورة اختبار");
  assert.equal(calls.length, 1);
  const payload = JSON.parse(calls[0].options.body);
  assert.equal(payload.model, "qwen/qwen3.8-27b");
  assert.equal(payload.messages.at(-1).content[0].text, "حلل الصورة");
  assert.equal(payload.messages.at(-1).content[1].image_url.url, image);
  assert.equal(JSON.stringify(res.body).includes("test-groq-vision"), false);
});

test("chat rejects invalid image MIME types and malformed data URLs", async () => {
  const invalid = [
    "data:image/svg+xml;base64,PHN2Zz4=",
    "data:image/png;base64,not-valid!",
    "https://example.com/image.png"
  ];
  for (const image of invalid) {
    const res = { code: 0, body: null, setHeader() {}, status(n) { this.code = n; return this; }, json(v) { this.body = v; return this; } };
    await handler({ method: "POST", headers: {}, body: { messages: [{ role: "user", content: "حلل الصورة", image }] } }, res);
    assert.equal(res.code, 400);
    assert.equal(res.body.error, "INVALID_FIELD");
  }
});


test("all 32 configured key slots are tried in Groq, Gemini, OpenRouter order", async (t) => {
  const names = ["GROQ_API_KEY", ...Array.from({length:12},(_,i)=>"GROQ_API_KEY_"+(i+1)),
    ...Array.from({length:15},(_,i)=>"GEMINI_API_KEY_"+(i+1)),
    ...Array.from({length:4},(_,i)=>"OPENROUTER_API_KEY_"+(i+1))];
  const saved = Object.fromEntries(names.map(name => [name, process.env[name]]));
  names.forEach(name => { process.env[name] = "test-only-" + name; });
  t.after(() => names.forEach(name => { if(saved[name]===undefined)delete process.env[name];else process.env[name]=saved[name]; }));
  const calls=[];
  t.mock.method(globalThis,"fetch",async(url,options={})=>{
    const endpoint=String(url);
    const provider=endpoint.includes("api.groq.com")?"Groq":endpoint.includes("generativelanguage.googleapis.com")?"Gemini":"OpenRouter";
    calls.push({provider,credential:options.headers?.Authorization||options.headers?.["x-goog-api-key"]||""});
    if(provider==="OpenRouter"&&calls.filter(x=>x.provider==="OpenRouter").length===4)
      return new Response(JSON.stringify({choices:[{message:{content:"OpenRouter fallback success"}}]}),{status:200});
    return new Response(JSON.stringify({error:{code:"invalid_api_key",message:"test failure"}}),{status:401});
  });
  const res={code:0,body:null,headers:{},setHeader(k,v){this.headers[k]=v;},status(n){this.code=n;return this;},json(v){this.body=v;return this;}};
  await handler({method:"POST",headers:{},body:{message:"Test complete provider pool"}},res);
  assert.equal(res.code,200);assert.equal(res.body.provider,"OpenRouter");assert.equal(calls.length,32);
  assert.deepEqual(calls.slice(0,13).map(x=>x.provider),Array(13).fill("Groq"));
  assert.deepEqual(calls.slice(13,28).map(x=>x.provider),Array(15).fill("Gemini"));
  assert.deepEqual(calls.slice(28).map(x=>x.provider),Array(4).fill("OpenRouter"));
  assert.equal(new Set(calls.slice(0,13).map(x=>x.credential)).size,13);
  assert.equal(new Set(calls.slice(13,28).map(x=>x.credential)).size,15);
  assert.equal(new Set(calls.slice(28).map(x=>x.credential)).size,4);
  assert.equal(res.body.diagnostics,undefined);
  assert.equal(JSON.stringify(res.body).includes("test-only-"),false);
});

test("OpenRouter rotates its first key while preserving numeric order and skipping gaps", async (t) => {
 const names=["GROQ_API_KEY","GEMINI_API_KEY_1","OPENROUTER_API_KEY_1","OPENROUTER_API_KEY_2","OPENROUTER_API_KEY_3","OPENROUTER_API_KEY_4"],saved=Object.fromEntries(names.map(k=>[k,process.env[k]]));names.forEach(k=>delete process.env[k]);
 process.env.GROQ_API_KEY="test-groq-rotate";process.env.GEMINI_API_KEY_1="test-gemini-rotate";process.env.OPENROUTER_API_KEY_1="test-openrouter-1";process.env.OPENROUTER_API_KEY_2="test-openrouter-2";process.env.OPENROUTER_API_KEY_4="test-openrouter-4";
 t.after(()=>names.forEach(k=>saved[k]===undefined?delete process.env[k]:process.env[k]=saved[k]));
 const seen=[];t.mock.method(globalThis,"fetch",async(url,options={})=>{const u=String(url);seen.push({url:u,auth:options.headers?.Authorization||options.headers?.["x-goog-api-key"]||""});return new Response(JSON.stringify({error:{code:"invalid_api_key",message:"test failure"}}),{status:401});});
 for(let i=0;i<2;i++){const res={code:0,body:null,setHeader(){},status(n){this.code=n;return this;},json(v){this.body=v;return this;}};await handler({method:"POST",headers:{},body:{message:"Rotate keys"}},res);assert.equal(res.code,503);assert.equal(res.body.reply,undefined);}
 const open=seen.filter(x=>x.url.includes("openrouter.ai")).map(x=>x.auth);
 const first=open.slice(0,3),second=open.slice(3,6),allowed=["Bearer test-openrouter-1","Bearer test-openrouter-2","Bearer test-openrouter-4"];
 assert.equal(open.length,6);assert.ok(allowed.some((_,start)=>first.every((v,i)=>v===allowed[(start+i)%3])),"first batch must preserve circular numeric order and skip _3");
 assert.deepEqual(second,[first[1],first[2],first[0]],"next request must rotate its starting key by one");
});

test("stream mode relays real Groq SSE deltas and completion", async (t) => {
  const names=Object.keys(process.env).filter(k=>/^(GROQ|GEMINI|OPENAI|OPENROUTER)_API_KEY(?:_\d+)?$/.test(k));
  const saved=Object.fromEntries(names.map(k=>[k,process.env[k]]));
  for(const k of names)delete process.env[k];
  process.env.GROQ_API_KEY="test-groq-stream";
  t.after(()=>{for(const k of Object.keys(process.env).filter(k=>/^(GROQ|GEMINI|OPENAI|OPENROUTER)_API_KEY(?:_\d+)?$/.test(k)))delete process.env[k];Object.assign(process.env,saved);});
  let requestPayload;
  t.mock.method(globalThis,"fetch",async(_url,options={})=>{
    requestPayload=JSON.parse(options.body);
    const events=[
      'data: '+JSON.stringify({choices:[{delta:{content:"أهلا "}}]})+'\n\n',
      'data: '+JSON.stringify({choices:[{delta:{content:"بك"}}]})+'\n\n',
      'data: [DONE]\n\n'
    ].join("");
    return new Response(events,{status:200,headers:{"content-type":"text/event-stream"}});
  });
  const chunks=[];
  const res={code:0,headers:{},destroyed:false,setHeader(k,v){this.headers[k.toLowerCase()]=v;return this;},status(n){this.code=n;return this;},write(v){chunks.push(v);return true;},end(){this.ended=true;},on(){},removeListener(){},json(v){this.body=v;return this;}};
  await handler({method:"POST",headers:{},body:{stream:true,messages:[{role:"user",content:"اختبار البث"}]}},res);
  assert.equal(res.code,200);
  assert.equal(res.headers["content-type"],"text/event-stream; charset=utf-8");
  assert.equal(requestPayload.stream,true);
  const output=chunks.join("");
  assert.match(output,/"type":"meta"/);
  assert.match(output,/"text":"أهلا "/);
  assert.match(output,/"text":"بك"/);
  assert.match(output,/"type":"done"/);
  assert.equal(res.ended,true);
});

for (const provider of ["Gemini","OpenRouter"]) {
 test(provider+" real cloud fallback streams tokens without a local reply",async(t)=>{
  const names=Object.keys(process.env).filter(k=>/^(GROQ|GEMINI|OPENROUTER)_API_KEY(?:_\d+)?$/.test(k));
  const saved=Object.fromEntries(names.map(k=>[k,process.env[k]]));
  for(const k of names)delete process.env[k];
  if(provider==="Gemini")process.env.GEMINI_API_KEY="test-gemini-stream";
  else process.env.OPENROUTER_API_KEY_1="test-openrouter-stream";
  t.after(()=>{for(const k of Object.keys(process.env).filter(k=>/^(GROQ|GEMINI|OPENROUTER)_API_KEY(?:_\d+)?$/.test(k)))delete process.env[k];Object.assign(process.env,saved);});
  let requestedUrl="",requestedBody=null;
  t.mock.method(globalThis,"fetch",async(url,options={})=>{
   requestedUrl=String(url);requestedBody=JSON.parse(options.body);
   const event=provider==="Gemini"?{candidates:[{content:{parts:[{text:"رد Gemini "},{text:"متدفق"}]}}]}:{choices:[{delta:{content:"رد OpenRouter متدفق"}}]};
   return new Response("data: "+JSON.stringify(event)+"\n\n"+(provider==="OpenRouter"?"data: [DONE]\n\n":""),{status:200,headers:{"content-type":"text/event-stream"}});
  });
  const chunks=[];
  const res={code:0,headers:{},destroyed:false,setHeader(k,v){this.headers[k.toLowerCase()]=v;},status(n){this.code=n;return this;},write(v){chunks.push(v);return true;},end(){this.ended=true;},on(){},removeListener(){}};
  await handler({method:"POST",headers:{},body:{stream:true,message:"اختبار البث البديل"}},res);
  assert.equal(res.code,200);assert.equal(res.headers["content-type"],"text/event-stream; charset=utf-8");
  assert.ok(requestedUrl.includes(provider==="Gemini"?":streamGenerateContent":"/chat/completions"));
  assert.equal(!!requestedBody.stream,provider==="OpenRouter");
  const output=chunks.join("");assert.match(output,new RegExp('"provider":"'+provider+'"'));assert.match(output,/"type":"delta"/);assert.match(output,/"type":"done"/);assert.equal(res.ended,true);
 });
}

test("streamed Groq daily quota switches once to a real Gemini stream without duplicate Groq requests",async(t)=>{
 const names=Object.keys(process.env).filter(k=>/^(GROQ|GEMINI|OPENROUTER)_API_KEY(?:_\d+)?$/.test(k)),saved=Object.fromEntries(names.map(k=>[k,process.env[k]]));
 for(const k of names)delete process.env[k];process.env.GROQ_API_KEY="test-groq-stream-quota";process.env.GEMINI_API_KEY="test-gemini-stream-fallback";
 t.after(()=>{for(const k of Object.keys(process.env).filter(k=>/^(GROQ|GEMINI|OPENROUTER)_API_KEY(?:_\d+)?$/.test(k)))delete process.env[k];Object.assign(process.env,saved);});
 const calls=[];
 t.mock.method(globalThis,"fetch",async(url)=>{
  const target=String(url);calls.push(target);
  if(target.includes("api.groq.com"))return new Response(JSON.stringify({error:{code:"rate_limit_exceeded",message:"Rate limit reached for requests per day (RPD). Please try again in 14m24s."}}),{status:429,headers:{"retry-after":"864"}});
  return new Response("data: "+JSON.stringify({candidates:[{content:{parts:[{text:"رد Gemini بعد نفاد Groq"}]}}]})+"\n\n",{status:200,headers:{"content-type":"text/event-stream"}});
 });
 const chunks=[];const res={code:0,headers:{},destroyed:false,setHeader(k,v){this.headers[k.toLowerCase()]=v;},status(n){this.code=n;return this;},write(v){chunks.push(v);return true;},end(){this.ended=true;},on(){},removeListener(){},json(v){this.body=v;return this;}};
 await handler({method:"POST",headers:{},body:{stream:true,message:"اختبر تبديل المزود"}},res);
 assert.equal(res.code,200);assert.equal(calls.length,2);assert.match(calls[0],/api.groq.com/);assert.match(calls[1],/streamGenerateContent/);
 const output=chunks.join("");assert.match(output,/"provider":"Gemini"/);assert.match(output,/"text":"رد Gemini بعد نفاد Groq"/);assert.match(output,/"type":"done"/);
});


test("root chat routes by the original user prompt, not catalog words injected in memory context", async (t) => {
  const names = Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\\d+)?$/.test(k));
  const saved = Object.fromEntries(names.map(k => [k, process.env[k]]));
  for (const k of names) delete process.env[k];
  process.env.GROQ_API_KEY = "test-groq";
  t.after(() => {
    for (const k of Object.keys(process.env).filter(k => /^(GROQ|GEMINI|OPENAI)_API_KEY(?:_\\d+)?$/.test(k))) delete process.env[k];
    Object.assign(process.env, saved);
  });
  let sent = null;
  t.mock.method(globalThis, "fetch", async (url, options = {}) => {
    assert.ok(String(url).includes("api.groq.com"));
    sent = JSON.parse(options.body);
    return new Response(JSON.stringify({ choices: [{ message: { content: "حماية البيانات تمنع الوصول غير المصرح به." } }] }), { status: 200 });
  });
  const original = "اشرح أهمية حماية البيانات الشخصية باختصار.";
  const enriched = original + "\\n\\nسياق الذاكرة: فهرس كتب JokerLearning المحمّل من ملفات المشروع.";
  const res = { code: 0, body: null, headers: {}, setHeader(k,v){this.headers[k.toLowerCase()]=v;}, status(n){this.code=n;return this;}, json(v){this.body=v;return this;} };
  await handler({ method: "POST", headers: {}, body: { messages: [{ role: "user", content: enriched }], user_prompt: original } }, res);
  assert.equal(res.code, 200, JSON.stringify(res.body));
  assert.equal(res.body.provider, "Groq");
  assert.ok(sent.messages.at(-1).content.includes("فهرس كتب JokerLearning"));
});

test("root chat rejects an original user prompt that is not the prefix of the latest message", async () => {
  const res = { code: 0, body: null, setHeader(){}, status(n){this.code=n;return this;}, json(v){this.body=v;return this;} };
  await handler({ method: "POST", headers: {}, body: { messages: [{ role: "user", content: "كتاب 166" }], user_prompt: "سؤال عادي" } }, res);
  assert.equal(res.code, 400);
});
