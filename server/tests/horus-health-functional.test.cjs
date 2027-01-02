"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const handler=require("../../api/health.js");
function call(method){
 const headers={},res={code:200,body:null,setHeader(k,v){headers[k]=v;return this;},status(n){this.code=n;return this;},json(v){this.body=v;return this;}};
 handler({method},res);return {headers,...res};
}
function withEnv(values,fn){const old={};for(const [k,v] of Object.entries(values)){old[k]=process.env[k];if(v===null)delete process.env[k];else process.env[k]=v;}try{return fn();}finally{for(const [k,v] of Object.entries(old)){if(v===undefined)delete process.env[k];else process.env[k]=v;}}}
test("Horus health endpoint reports exact preview identity and provider counts without exposing credentials",()=>{
 withEnv({VERCEL_GIT_COMMIT_SHA:"abcdef1234567890abcdef1234567890abcdef12",VERCEL_GIT_COMMIT_REF:"feature/joker-full-upgrade",VERCEL_ENV:"preview",GROQ_API_KEY:"gsk_TEST_SECRET_VALUE_NOT_FOR_OUTPUT",GROQ_API_KEY_1:null,GEMINI_API_KEY:null,GEMINI_API_KEY_1:null,OPENROUTER_API_KEY:null,OPENROUTER_API_KEY_1:null},()=>{
  const r=call("GET");assert.equal(r.code,200);assert.equal(r.headers["Cache-Control"],"no-store");
  assert.equal(r.body.ok,true);assert.equal(r.body.commitSha,"abcdef1234567890abcdef1234567890abcdef12");
  assert.equal(r.body.branch,"feature/joker-full-upgrade");assert.equal(r.body.deployment.environment,"preview");
  assert.equal(r.body.deployment.developmentPreview,true);assert.equal(r.body.provider,"Groq");
  assert.equal(r.body.keyCounts.groq.configured,1);assert.equal(r.body.keyCounts.total.configured,1);
  assert.equal(JSON.stringify(r.body).includes("gsk_TEST_SECRET_VALUE_NOT_FOR_OUTPUT"),false);
  assert.equal(JSON.stringify(r.body).includes("GROQ_API_KEY"),false);
 });
});
test("Horus health endpoint rejects methods other than GET",()=>{
 const r=call("POST");assert.equal(r.code,405);assert.equal(r.headers.Allow,"GET");assert.equal(r.body.ok,false);
});
