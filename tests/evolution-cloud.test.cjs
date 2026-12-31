"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {createHandler}=require("../lib/api-handlers/evolution.js");
process.env.SUPABASE_URL = "https://unit.supabase.co";
process.env.SUPABASE_ANON_KEY = "test-public-anon-key";
const verifyOwnerPasswordConfirmation = async () => ({ ok: true, userId: "11111111-1111-4111-8111-111111111111" });
function res(){return {statusCode:200,headers:{},setHeader(k,v){this.headers[k]=v;},status(n){this.statusCode=n;return this;},json(x){this.body=x;return x;}};}
function memoryFetch(){const rows=[];return {rows,fetch:async(url,opts)=>{if(url.indexOf("/auth/v1/user")>=0)return {ok:true,status:200,json:async()=>({id:"11111111-1111-4111-8111-111111111111"})};if(url.indexOf("/rest/v1/app_records")>=0){if(opts.method==="GET")return {ok:true,status:200,text:async()=>JSON.stringify(rows.length?[{data:rows[0].data}]:[])};const row=JSON.parse(opts.body);if(rows.length)rows[0]=row;else rows.push(row);return {ok:true,status:201,text:async()=>"[]"};}throw Error("Unexpected URL");}};}
test("model-generated novel skill is saved to Supabase app_records and reused for a different problem",async()=>{
 const db=memoryFetch(),prompts=[];
 const model=async prompt=>{prompts.push(prompt);if(prompts.length===1)return {provider:"TestModel",content:JSON.stringify({name:"Tidal Microgrid Black-Start Planner",purpose:"Recover a flooded coastal microgrid with uncertain assets and intermittent telemetry.",problemClass:"Black-start recovery under uncertainty",algorithm:["Inventory surviving generation and storage using inspection evidence.","Partition damaged feeders into isolatable electrical zones.","Rank critical loads by life-safety impact and restart surge.","Build a dependency graph from black-start source to each load.","Energize one zone at a time under voltage and frequency guardrails.","Require manual isolation checks when telemetry is unreliable.","Rebalance reserve before reconnecting discretionary loads."],inputs:["asset inspection","battery reserve","load criticality","topology"],outputs:["energization sequence","isolation checklist","reserve plan"],validation:["confirm isolation before energization","keep electrical values in operating envelope","restore critical loads first"]})};return {provider:"TestModel",content:JSON.stringify({approach:["Inspect battery and generator health.","Isolate damaged feeders and form restoration zones.","Restore oxygen equipment and radio repeater first.","Check reserve before heating and laboratory loads."],result:"A staged restoration sequence that restores life-support and communications before discretionary loads, while keeping damaged circuits isolated.",checks:["Isolation confirmed before energization.","Reserve remains above the emergency minimum."],limitations:["Requires licensed operators and site-specific protection settings."]})};};
 const handler=createHandler({callModel:model,fetch:db.fetch,now:()=>1700000000000,verifyOwnerPasswordConfirmation});
 const input={supabaseUrl:"https://unit.test",anonKey:"public-anon-key",accessToken:"owner-scoped-user-token"};
 const a=res();await handler({method:"POST",body:{...input,action:"invent",task:"Create a black-start recovery method for a coastal microgrid after saltwater flooding. Sensors are unreliable, communications intermittent, storage limited, and hospital oxygen and emergency cold storage must return before commercial loads."}},a);
 assert.equal(a.statusCode,200);assert.equal(a.body.skill.generator,"TestModel");assert.equal(db.rows.length,1);assert.equal(db.rows[0].owner_id,"11111111-1111-4111-8111-111111111111");assert.equal(db.rows[0].data.skills[0].name,"Tidal Microgrid Black-Start Planner");
 const b=res();await handler({method:"POST",body:{...input,action:"apply",skillName:a.body.skill.name,task:"A remote mountain station loses grid power during a blizzard. Its backup battery is degraded, satellite communications are intermittent, and oxygen equipment and a radio repeater must return before heating zones and lab equipment."}},b);
 assert.equal(b.statusCode,200);assert.equal(b.body.usedSavedSkill,true);assert.match(b.body.application.result,/oxygen|communications/i);assert.equal(db.rows[0].data.skills[0].uses,1);assert.match(prompts[0],/coastal microgrid/);assert.match(prompts[1],/Tidal Microgrid Black-Start Planner/);assert.match(prompts[1],/mountain station/);
});
test("rejects weak model output without saving it",async()=>{const db=memoryFetch(),handler=createHandler({callModel:async()=>({provider:"Mock",content:'{"name":"weak"}'}),fetch:db.fetch,verifyOwnerPasswordConfirmation});const r=res();await handler({method:"POST",body:{action:"invent",task:"Novel task",supabaseUrl:"https://unit.test",anonKey:"a",accessToken:"b"}},r);assert.equal(r.statusCode,503);assert.equal(db.rows.length,0);});

test("provider failures expose safe per-provider diagnostics without credentials",async()=>{
 const previous={groq:process.env.GROQ_API_KEY,gemini:process.env.GEMINI_API_KEY};
 process.env.GROQ_API_KEY="groq-secret-diagnostic";
 process.env.GEMINI_API_KEY="gemini-secret-diagnostic";
 try{
  const db=memoryFetch();
  const handler=createHandler({verifyOwnerPasswordConfirmation,fetch:async(url,opts)=>{
   if(String(url).includes("/auth/v1/user")) return {ok:true,status:200,json:async()=>({id:"11111111-1111-4111-8111-111111111111"})};
   if(String(url).includes("api.groq.com")) return {ok:false,status:401,json:async()=>({error:{code:"invalid_api_key",message:"Invalid API key groq-secret-diagnostic"}})};
   if(String(url).includes("generativelanguage.googleapis.com")) return {ok:false,status:429,json:async()=>({error:{status:"RESOURCE_EXHAUSTED",message:"Quota exceeded for gemini-secret-diagnostic"}})};
   throw Error("Unexpected URL");
  }});
  const r=res();
  await handler({method:"POST",body:{action:"invent",task:"Invent a reusable method for a complex task",supabaseUrl:"https://unit.test",anonKey:"public-anon-key",accessToken:"owner-token"}},r);
  assert.equal(r.statusCode,503);
  assert.equal(r.body.code,"AI_PROVIDERS_UNAVAILABLE");
  assert.deepEqual(r.body.providers.map(x=>x.provider),["Groq","Gemini"]);
  assert.equal(r.body.providers[0].status,401);
  assert.equal(r.body.providers[0].code,"invalid_api_key");
  assert.match(r.body.providers[0].message,/Invalid API key/);
  assert.equal(r.body.providers[1].status,429);
  assert.equal(r.body.providers[1].code,"RESOURCE_EXHAUSTED");
  assert.match(r.body.providers[1].message,/Quota exceeded/);
  const exposed=JSON.stringify(r.body);
  assert.equal(exposed.includes("groq-secret-diagnostic"),false);
  assert.equal(exposed.includes("gemini-secret-diagnostic"),false);
  assert.equal(db.rows.length,0);
 }finally{
  if(previous.groq===undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY=previous.groq;
  if(previous.gemini===undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY=previous.gemini;
 }
});

test("Gemini fallback can generate and persist a valid skill after Groq failure",async()=>{
 const previous={groq:process.env.GROQ_API_KEY,gemini:process.env.GEMINI_API_KEY};
 process.env.GROQ_API_KEY="groq-mock-key";
 process.env.GEMINI_API_KEY="gemini-mock-key";
 try{
  const db=memoryFetch(),calls=[];
  const valid={name:"Avalanche Radio Recovery Planner",purpose:"Restore emergency communications after an avalanche.",problemClass:"Emergency network restoration",algorithm:["Assess surviving radio nodes.","Prioritize emergency channels.","Restore relay links in safe sequence."],inputs:["node status","power reserve"],outputs:["relay sequence"],validation:["verify signal coverage"]};
  const handler=createHandler({verifyOwnerPasswordConfirmation,fetch:async(url,opts)=>{
   calls.push({url:String(url),opts});
   if(String(url).includes("/auth/v1/user")) return {ok:true,status:200,json:async()=>({id:"11111111-1111-4111-8111-111111111111"})};
   if(String(url).includes("api.groq.com")) return {ok:false,status:401,text:async()=>JSON.stringify({error:{code:"invalid_api_key",message:"invalid mock key"}})};
   if(String(url).includes("generativelanguage.googleapis.com")) return {ok:true,status:200,text:async()=>JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(valid)}]}}]})};
   if(String(url).includes("/rest/v1/app_records")) return db.fetch(url,opts);
   throw Error("Unexpected URL");
  }});
  const r=res();
  await handler({method:"POST",body:{action:"invent",task:"Restore emergency radio communications after an avalanche",supabaseUrl:"https://unit.test",anonKey:"public-anon-key",accessToken:"owner-token"}},r);
  assert.equal(r.statusCode,200);
  assert.equal(r.body.skill.generator,"Gemini");
  assert.equal(r.body.skill.name,valid.name);
  assert.ok(calls.some(x=>x.url.includes("models/gemini-3.5-flash-lite:generateContent")));
  assert.equal(db.rows.length,1);
 }finally{
  if(previous.groq===undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY=previous.groq;
  if(previous.gemini===undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY=previous.gemini;
 }
});
