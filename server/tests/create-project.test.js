import test from "node:test";
import assert from "node:assert/strict";
import handler from "../../api/create-project.js";
function response(){return {code:200,headers:{},payload:null,setHeader(k,v){this.headers[k.toLowerCase()]=v;},status(n){this.code=n;return this;},json(v){this.payload=v;return this;}};}
async function call(body,method="POST"){const res=response();await handler({method,body},res);return res;}
test("creator endpoint rejects wrong method and invalid prompts",async()=>{
 assert.equal((await call({}, "GET")).code,405);
 assert.equal((await call({prompt:" " })).code,400);
 assert.equal((await call({prompt:"x".repeat(30001)})).code,400);
});
test("creator endpoint never fabricates a result without a Groq key",async t=>{
 const old=process.env.GROQ_API_KEY;delete process.env.GROQ_API_KEY;
 t.after(()=>{if(old===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=old;});
 const r=await call({prompt:"Build a calculator"});
 assert.equal(r.code,503);assert.equal(r.payload.ok,false);
});
test("creator endpoint returns the generated HTML using a larger output budget",async t=>{
 const old=process.env.GROQ_API_KEY,oldFetch=globalThis.fetch;process.env.GROQ_API_KEY="test-only";
 t.after(()=>{if(old===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=old;globalThis.fetch=oldFetch;});
 globalThis.fetch=async(url,options)=>{
  const sent=JSON.parse(options.body);
  assert.equal(sent.max_tokens,12000);
  assert.equal(sent.messages[0].role,"system");
  assert.match(sent.messages[0].content,/complete, self-contained HTML/i);
  return {ok:true,status:200,headers:{get:()=>null},json:async()=>({choices:[{message:{content:"<!doctype html><html><head></head><body><button>ابدأ</button></body></html>"}}]})};
 };
 const r=await call({prompt:"Create a working website"});
 assert.equal(r.code,200);assert.equal(r.payload.ok,true);assert.match(r.payload.reply,/<!doctype html>/i);
});
test("creator endpoint reports provider throttling without inventing output",async t=>{
 const old=process.env.GROQ_API_KEY,oldFetch=globalThis.fetch;process.env.GROQ_API_KEY="test-only";
 t.after(()=>{if(old===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=old;globalThis.fetch=oldFetch;});
 globalThis.fetch=async()=>({ok:false,status:429,headers:{get:()=> "23"},json:async()=>({})});
 const r=await call({prompt:"Build an app"});
 assert.equal(r.code,429);assert.equal(r.payload.retryAfter,23);
});
