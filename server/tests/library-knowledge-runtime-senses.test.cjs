"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {execute}=require("../../lib/joker-library-runtime.js");
const {executeSpecialist}=require("../../lib/joker-specialist-executors.js");

test("executes ten knowledge-library senses through real local CRUD, search, retrieval and persistence",()=>{
 const result=execute("ابحث في المكتبة عن Groq",[],{operations:[
  {type:"add",value:{title:"Groq setup",content:"Groq is the primary inference provider for this project.",sourceUrl:"https://example.test/docs"}},
  {type:"add",value:{title:"Mobile security",content:"Validate requests and protect private user data."}},
  {type:"search",query:"Groq primary inference"},
  {type:"get",id:"$first"},
  {type:"list"},
  {type:"context",query:"ابحث في المكتبة عن Groq setup"},
  {type:"summary"}
 ]});
 assert.equal(result.agentId,"library-knowledge");
 assert.equal(result.senses.length,10);
 assert.ok(result.senses.every(s=>s.executed));
 assert.equal(result.evidence.executed,10);
 assert.equal(result.artifacts.summary.total,2);
 assert.equal(result.artifacts.summary.withUrl,1);
 assert.equal(result.artifacts.summary.unverified,2);
 assert.equal(result.artifacts.memoryRestored,true);
 assert.equal(result.artifacts.secretRejected,true);
 assert.equal(result.artifacts.urlSafe,true);
 assert.ok(result.artifacts.operations[2][0].score>0);
 assert.equal(result.artifacts.operations[3].title,"Groq setup");
 assert.match(result.artifacts.operations[5],/غير متحققة خارجيًا/);
 assert.equal(result.artifacts.operations[6].verified,0);
});

test("keeps external verification explicitly unverified and rejects unsafe URLs and secrets",()=>{
 const result=execute("privacy and source verification",[],{operations:[
  {type:"add",value:{title:"Safe note",content:"Safe local content."}},
  {type:"summary"}
 ]});
 assert.equal(result.artifacts.summary.verified,0);
 assert.equal(result.artifacts.summary.unverified,1);
 assert.throws(()=>execute("bad URL",[],{operations:[{type:"add",value:{title:"Bad",content:"Safe",sourceUrl:"http://example.test"}}]}),/HTTPS/);
 assert.throws(()=>execute("secret",[],{operations:[{type:"add",value:{title:"Secrets",content:"GROQ_API_KEY=sk-abcdefghijklmnopqrstuvwxyz123456"}}]}),/أسرارًا/);
});

test("specialist executor routes to the real local knowledge library",()=>{
 const result=executeSpecialist("library-knowledge","ابحث في المكتبة",{
  operations:[{type:"add",value:{title:"Reference",content:"A local source for retrieval."}}]
 });
 assert.equal(result.agentId,"library-knowledge");
 assert.equal(result.senses.length,10);
 assert.equal(result.artifacts.summary.total,1);
});

test("rejects invalid operation types and operation floods",()=>{
 assert.throws(()=>execute("library",[],{operations:[{type:"exec"}]}),/Unsupported/);
 assert.throws(()=>execute("library",[],{operations:Array(101).fill({type:"list"})}),/limit/);
});
