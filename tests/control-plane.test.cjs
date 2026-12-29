"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const handler = require("../lib/joker-control-plane.js");
const migration = fs.readFileSync(path.join(__dirname, "../supabase/joker-core-control-plane-migration.sql"), "utf8");
const statusSource = fs.readFileSync(path.join(__dirname, "../api/status.js"), "utf8");

function response() {
  return { headers:{}, statusCode:200, body:null,
    setHeader(k,v){this.headers[k]=v;return this;},
    status(n){this.statusCode=n;return this;},
    json(value){this.body=value;return this;}
  };
}
function request(method="GET", body=null, authorization="Bearer test-owner-session") {
  return { method, body, headers:{ authorization, "x-joker-request-id":"core-test-0001" } };
}
function setupEnv() {
  process.env.SUPABASE_URL = "https://joker-test.supabase.co";
  process.env.SUPABASE_ANON_KEY = "test-publishable-key";
  process.env.JOKER_OWNER_USER_ID = "owner-user-uuid";
}
function authResponse(userId="owner-user-uuid", anonymous=false) {
  return { ok:true, status:200, json:async()=>({
    id:userId, email:"owner@example.test", email_confirmed_at:"2026-01-01T00:00:00Z", is_anonymous:anonymous
  })};
}
function jsonResponse(data, status=200) {
  return { ok:status>=200&&status<300, status, text:async()=>JSON.stringify(data) };
}

test("control-plane rejects unauthenticated reads before database access", async()=>{
  setupEnv(); const old=global.fetch; let calls=0; global.fetch=async()=>{calls++;throw Error("unexpected");};
  try { const res=response(); await handler(request("GET",null,""),res); assert.equal(res.statusCode,401); assert.equal(calls,0); }
  finally { global.fetch=old; }
});

test("control-plane rejects anonymous and non-owner sessions", async()=>{
  setupEnv(); const old=global.fetch;
  try {
    global.fetch=async()=>authResponse("owner-user-uuid",true);
    const anon=response(); await handler(request(),anon); assert.equal(anon.statusCode,403); assert.equal(anon.body.code,"OWNER_ONLY");
    global.fetch=async()=>authResponse("another-user",false);
    const other=response(); await handler(request(),other); assert.equal(other.statusCode,403); assert.equal(other.body.code,"OWNER_ONLY");
  } finally { global.fetch=old; }
});

test("owner GET initializes and reads the single canonical control-plane record", async()=>{
  setupEnv(); const old=global.fetch; const calls=[];
  global.fetch=async(url,options)=>{calls.push({url:String(url),method:options.method,headers:options.headers});
    if(String(url).endsWith("/auth/v1/user")) return authResponse();
    return jsonResponse([{owner_id:"owner-user-uuid",revision:0,state:{issues:[],providerInventory:[],runtime:{activeChatFile:"api/chat.js"}},updated_at:"2026-12-29T00:00:00Z"}]);
  };
  try {
    const res=response(); await handler(request(),res);
    assert.equal(res.statusCode,200); assert.equal(res.body.owner,true); assert.equal(res.body.revision,0);
    assert.equal(res.body.state.runtime.activeChatFile,"api/chat.js");
    assert.equal(res.body.requestId,"core-test-0001"); assert.equal(res.headers["X-Joker-Request-Id"],"core-test-0001");
    assert.equal(calls.length,2); assert.match(calls[1].url,/rpc\/joker_control_plane_init$/);
    assert.equal(calls[1].headers.Authorization,"Bearer test-owner-session");
  } finally { global.fetch=old; }
});

test("owner POST appends a safe issue using optimistic revision control", async()=>{
  setupEnv(); const old=global.fetch; const calls=[];
  global.fetch=async(url,options)=>{calls.push({url:String(url),body:options.body});
    if(String(url).endsWith("/auth/v1/user")) return authResponse();
    return jsonResponse([{revision:1,state:{issues:[{id:"CORE-001",status:"in_progress"}]},updated_at:"2026-12-29T00:00:00Z"}]);
  };
  try {
    const res=response(); await handler(request("POST",{expectedRevision:0,section:"issues",record:{id:"CORE-001",status:"in_progress",responsible:"Joker"} }),res);
    assert.equal(res.statusCode,200); assert.equal(res.body.revision,1);
    const payload=JSON.parse(calls[1].body); assert.equal(payload.p_expected_revision,0); assert.equal(payload.p_section,"issues");
    assert.equal(payload.p_item.id,"CORE-001");
  } finally { global.fetch=old; }
});

test("invalid records cannot write key values, arbitrary secret fields, or self-assigned agents",()=>{
  assert.throws(()=>handler.validateRecord("providerInventory",{provider:"Groq",envName:"GROQ_API_KEY_1",usageStatus:"active",duplicateNameStatus:"unique",duplicateValueStatus:"unconfirmed",value:"gsk_abcdefghijklmnopqrstuvwxyz"}),/Unsupported record field/);
  assert.throws(()=>handler.validateRecord("providerObservations",{provider:"Gemini",envName:"GEMINI_API_KEY_1",status:"healthy",token:"secret"}),/Unsupported record field/);
  assert.throws(()=>handler.validateRecord("agentAssignments",{agent:"Mimo",assignedBy:"Mimo",status:"queued"}),/Only Joker can assign/);
  assert.throws(()=>handler.validateRecord("providerObservations",{provider:"Groq",envName:"GROQ_API_KEY_1",status:"healthy",lastErrorCode:"Bearer abcdefghijklmnop"}),/prohibited secret/);
});

test("provider inventory enforces explicit unknown value-duplicate status",()=>{
  const row=handler.validateRecord("providerInventory",{provider:"OpenRouter",envName:"OPENROUTER_API_KEY_12",project:"joker-ai-app",target:"preview",usageStatus:"unknown",duplicateNameStatus:"duplicate",duplicateValueStatus:"unconfirmed"});
  assert.equal(row.duplicateValueStatus,"unconfirmed");
  assert.throws(()=>handler.validateRecord("providerInventory",{provider:"OpenRouter",envName:"OPENROUTER_API_KEY_12",usageStatus:"active",duplicateNameStatus:"duplicate",duplicateValueStatus:"yes"}),/duplicate-value status/);
});

test("SQL migration protects owner rows and rejects secret-bearing records",()=>{
  assert.match(migration,/enable row level security/i);
  assert.match(migration,/auth\.uid\(\)/);
  assert.match(migration,/auth\.jwt\(\)->>'is_anonymous'/);
  assert.match(migration,/security invoker/i);
  assert.match(migration,/revoke all on table public\.joker_control_plane from anon, authenticated/i);
  assert.match(migration,/grant select, insert, update on table public\.joker_control_plane to authenticated/i);
  assert.match(migration,/REVISION_CONFLICT/);
  assert.match(migration,/SECRET_MATERIAL_REJECTED/);
  assert.doesNotMatch(migration,/service_role|security definer/i);
});
test("the control plane reuses the existing status route instead of adding a serverless function",()=>{
  assert.match(statusSource,/require\("\.\.\/lib\/joker-control-plane\.js"\)/);
  assert.match(statusSource,/controlPlaneHandler\(req, res\)/);
  assert.equal(fs.existsSync(path.join(__dirname,"../api/control-plane.js")),false);
});