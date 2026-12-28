"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const handler=require("./status.js");
const keyNames=["GROQ_API_KEY",...Array.from({length:12},(_,i)=>"GROQ_API_KEY_"+(i+1)),...Array.from({length:15},(_,i)=>"GEMINI_API_KEY_"+(i+1)),...Array.from({length:4},(_,i)=>"OPENROUTER_API_KEY_"+(i+1))];
const authNames=["SUPABASE_URL","SUPABASE_ANON_KEY","JOKER_OWNER_USER_ID"],allNames=[...keyNames,...authNames];
function saveAndSet(t,values){const saved=Object.fromEntries(allNames.map(k=>[k,process.env[k]]));for(const k of allNames)delete process.env[k];Object.assign(process.env,values);t.after(()=>{for(const k of allNames){if(saved[k]===undefined)delete process.env[k];else process.env[k]=saved[k];}});}
function response(){return{statusCode:200,body:null,headers:{},setHeader(k,v){this.headers[k]=v;},status(n){this.statusCode=n;return this;},json(v){this.body=v;return this;}};}
test("GET reports all 32 provider slots without probing or exposing key values",async t=>{
 saveAndSet(t,Object.fromEntries(keyNames.map(k=>[k,"test-only-"+k])));
 const res=response();await handler({method:"GET",headers:{}},res);
 assert.equal(res.statusCode,200);
 assert.deepEqual(res.body.total,{slots:32,configured:32,working:null,failed:null,unchecked:32,missing:0});
 assert.deepEqual(res.body.providers.groq,{slots:13,configured:13,working:null,failed:null,unchecked:13,missing:0});
 assert.deepEqual(res.body.providers.gemini,{slots:15,configured:15,working:null,failed:null,unchecked:15,missing:0});
 assert.deepEqual(res.body.providers.openrouter,{slots:4,configured:4,working:null,failed:null,unchecked:4,missing:0});
 assert.equal(JSON.stringify(res.body).includes("test-only-"),false);
});
test("owner POST probes all configured keys and returns only aggregate counts",async t=>{
 const values=Object.fromEntries(keyNames.map(k=>[k,"test-only-"+k]));
 Object.assign(values,{SUPABASE_URL:"https://joker-test.supabase.co",SUPABASE_ANON_KEY:"test-anon",JOKER_OWNER_USER_ID:"owner-uuid"});
 saveAndSet(t,values);const probes=[];
 t.mock.method(globalThis,"fetch",async(url,options={})=>{
  const endpoint=String(url);
  if(endpoint.endsWith("/auth/v1/user"))return{ok:true,json:async()=>({id:"owner-uuid",email:"owner@example.test",email_confirmed_at:"confirmed"})};
  probes.push({endpoint,headers:options.headers||{}});
  return{ok:!endpoint.includes("generativelanguage.googleapis.com")};
 });
 const res=response();await handler({method:"POST",headers:{authorization:"Bearer owner-session-token"}},res);
 assert.equal(res.statusCode,200);assert.equal(probes.length,32);
 assert.equal(probes.filter(x=>x.endpoint.includes("api.groq.com")).length,13);
 assert.equal(probes.filter(x=>x.endpoint.includes("generativelanguage.googleapis.com")).length,15);
 assert.equal(probes.filter(x=>x.endpoint.includes("openrouter.ai")).length,4);
 assert.equal(res.body.providers.groq.working,13);assert.equal(res.body.providers.groq.failed,0);
 assert.equal(res.body.providers.gemini.working,0);assert.equal(res.body.providers.gemini.failed,15);
 assert.equal(res.body.providers.openrouter.working,4);assert.equal(res.body.providers.openrouter.failed,0);
 assert.deepEqual(res.body.total,{slots:32,configured:32,working:17,failed:15,unchecked:0,missing:0});
 assert.equal(JSON.stringify(res.body).includes("test-only-"),false);
});
