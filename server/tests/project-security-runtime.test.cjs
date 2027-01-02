"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const chat=require("../../api/chat.js"),health=require("../../api/health.js");
function invoke(handler,req){const headers={},res={statusCode:200,body:null,setHeader(k,v){headers[k]=v;return this;},status(n){this.statusCode=n;return this;},json(v){this.body=v;return this;}};return Promise.resolve(handler(req,res)).then(()=>({headers,status:res.statusCode,body:res.body}));}
test("chat API does not grant wildcard CORS to an untrusted origin",async()=>{
 const result=await invoke(chat,{method:"POST",url:"/api/chat",headers:{origin:"https://attacker.invalid"},body:{messages:[{role:"user",content:"انت مين"}]}});
 assert.equal(result.status,200);assert.equal(result.headers["Access-Control-Allow-Origin"],undefined);
 assert.equal(result.headers["access-control-allow-origin"],undefined);
});
test("health API exposes configuration counts but no credential material",async()=>{
 const old={VERCEL_GIT_COMMIT_SHA:process.env.VERCEL_GIT_COMMIT_SHA,GROQ_API_KEY:process.env.GROQ_API_KEY};
 process.env.VERCEL_GIT_COMMIT_SHA="abcdef1234567890abcdef1234567890abcdef12";
 process.env.GROQ_API_KEY="gsk_TEST_SECRET_DO_NOT_RETURN_abcdefghijklmnopqrstuvwxyz";
 try{
  const result=await invoke(health,{method:"GET"});
  const json=JSON.stringify(result.body);
  assert.equal(result.status,200);assert.equal(result.headers["Cache-Control"],"no-store");
  assert.equal(result.body.keyCounts.groq.configured>=1,true);
  assert.equal(json.includes("gsk_TEST_SECRET_DO_NOT_RETURN_abcdefghijklmnopqrstuvwxyz"),false);
  assert.equal(json.includes("GROQ_API_KEY"),false);
 }finally{if(old.VERCEL_GIT_COMMIT_SHA===undefined)delete process.env.VERCEL_GIT_COMMIT_SHA;else process.env.VERCEL_GIT_COMMIT_SHA=old.VERCEL_GIT_COMMIT_SHA;if(old.GROQ_API_KEY===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=old.GROQ_API_KEY;}
});
