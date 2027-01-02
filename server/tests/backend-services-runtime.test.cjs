"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),http=require("node:http");
const health=require("../../api/health.js"),chat=require("../../api/chat.js"),owner=require("../../api/owner.js");
const {verifyOwner}=require("../../lib/owner-auth.js");
function env(values,fn){const old={};for(const [k,v] of Object.entries(values)){old[k]=process.env[k];if(v===null)delete process.env[k];else process.env[k]=v;}return Promise.resolve().then(fn).finally(()=>{for(const [k,v] of Object.entries(old)){if(v===undefined)delete process.env[k];else process.env[k]=v;}});}
function makeServer(){
 const routes={"/api/health":health,"/api/chat":chat,"/api/owner":owner};
 const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,"http://127.0.0.1");req.query=Object.fromEntries(url.searchParams.entries());
  let raw="";for await(const chunk of req)raw+=chunk;
  if(raw){try{req.body=JSON.parse(raw);}catch{res.statusCode=400;res.setHeader("Content-Type","application/json");return res.end(JSON.stringify({ok:false,code:"INVALID_JSON"}));}}
  res.status=function(code){res.statusCode=code;return res;};
  res.json=function(value){res.setHeader("Content-Type","application/json; charset=utf-8");res.end(JSON.stringify(value));return res;};
  const handler=routes[url.pathname];if(!handler){res.statusCode=404;return res.end();}
  try{await handler(req,res);}catch(error){res.statusCode=500;res.end(JSON.stringify({ok:false,code:"TEST_HARNESS_ERROR",message:error.message}));}
 });
 return new Promise(resolve=>server.listen(0,"127.0.0.1",()=>resolve(server)));
}
test("backend runtime handles real HTTP health, request, response, validation, and latency paths",async()=>{
 await env({VERCEL_GIT_COMMIT_SHA:"abcdef1234567890abcdef1234567890abcdef12",VERCEL_GIT_COMMIT_REF:"feature/joker-full-upgrade",VERCEL_ENV:"preview",GROQ_API_KEY:null,GEMINI_API_KEY:null,OPENROUTER_API_KEY:null},async()=>{
  const server=await makeServer(),base="http://127.0.0.1:"+server.address().port;
  try{
   const start=performance.now(),healthResponse=await fetch(base+"/api/health"),healthBody=await healthResponse.json(),elapsed=performance.now()-start;
   assert.equal(healthResponse.status,200);assert.equal(healthResponse.headers.get("cache-control"),"no-store");
   assert.equal(healthBody.commitSha,"abcdef1234567890abcdef1234567890abcdef12");assert.equal(healthBody.branch,"feature/joker-full-upgrade");
   assert.ok(elapsed<1000,"local health endpoint should respond within 1s");
   const chatResponse=await fetch(base+"/api/chat",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({messages:[{role:"user",content:"انت مين"}]})});
   const chatBody=await chatResponse.json();assert.equal(chatResponse.status,200);assert.equal(chatBody.provider,"Joker Identity");assert.match(chatBody.reply,/أنا جوكر/);
   const invalid=await fetch(base+"/api/chat",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({messages:[]})});
   assert.equal(invalid.status,400);
   const method=await fetch(base+"/api/chat");assert.equal(method.status,405);
   const badJson=await fetch(base+"/api/chat",{method:"POST",headers:{"content-type":"application/json"},body:"{"});assert.equal(badJson.status,400);
   const ownerDenied=await fetch(base+"/api/owner?action=status",{method:"POST"});assert.equal(ownerDenied.status,401);
  }finally{await new Promise(resolve=>server.close(resolve));}
 });
});
test("owner session authentication accepts only the configured confirmed owner identity",async()=>{
 await env({SUPABASE_URL:"https://example-project.supabase.co",SUPABASE_ANON_KEY:"public-anon-test-key",JOKER_OWNER_USER_ID:"owner-uuid"},async()=>{
  let request=null;
  const valid=await verifyOwner("owner-token",async(url,options)=>{request={url,options};return{ok:true,json:async()=>({id:"owner-uuid",email:"owner@example.test",email_confirmed_at:"2026-01-01T00:00:00Z",is_anonymous:false})};});
  assert.equal(valid.ok,true);assert.equal(valid.userId,"owner-uuid");assert.equal(request.options.headers.Authorization,"Bearer owner-token");
  const anonymous=await verifyOwner("guest-token",async()=>({ok:true,json:async()=>({id:"owner-uuid",email:"",is_anonymous:true})}));
  assert.equal(anonymous.ok,false);assert.equal(anonymous.status,403);assert.equal(anonymous.code,"OWNER_ONLY");
  const other=await verifyOwner("other-token",async()=>({ok:true,json:async()=>({id:"different-user",email:"other@example.test",email_confirmed_at:"2026-01-01T00:00:00Z"})}));
  assert.equal(other.ok,false);assert.equal(other.status,403);
 });
});
test("owner auth fails closed when Supabase server configuration is missing",async()=>{
 await env({SUPABASE_URL:null,SUPABASE_ANON_KEY:null,JOKER_OWNER_USER_ID:null},async()=>{
  const result=await verifyOwner("token",async()=>{throw Error("must not fetch");});
  assert.equal(result.ok,false);assert.equal(result.status,503);assert.equal(result.code,"OWNER_AUTH_NOT_CONFIGURED");
 });
});
