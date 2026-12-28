"use strict";
const nodeTest=require("node:test"),assert=require("node:assert/strict");
const handler=require("./mimo-status.js");
const keyNames=["GROQ_API_KEY",...Array.from({length:12},(_,i)=>"GROQ_API_KEY_"+(i+1)),...Array.from({length:15},(_,i)=>"GEMINI_API_KEY_"+(i+1)),...Array.from({length:4},(_,i)=>"OPENROUTER_API_KEY_"+(i+1))];
const envNames=[...keyNames,"SUPABASE_URL","SUPABASE_ANON_KEY","JOKER_OWNER_USER_ID"];
function prepare(t,ownerId="owner-uuid"){
 const previous=Object.fromEntries(envNames.map(k=>[k,process.env[k]]));
 envNames.forEach(k=>delete process.env[k]);
 process.env.SUPABASE_URL="https://joker-integration-test.supabase.co";
 process.env.SUPABASE_ANON_KEY="test-anon-key";
 process.env.JOKER_OWNER_USER_ID=ownerId;
 const keyToStatus=new Map();
 keyNames.forEach((name,i)=>{const value="simulated-secret-"+i;process.env[name]=value;keyToStatus.set(value,[200,401,429,503][Math.floor(i/8)]);});
 const calls={auth:0,providers:0};
 t.mock.method(globalThis,"fetch",async(url,options={})=>{
  if(String(url).endsWith("/auth/v1/user")){
   calls.auth++;
   return {ok:true,status:200,json:async()=>({id:ownerId,email:"owner@example.test",email_confirmed_at:"2026-01-01T00:00:00Z"})};
  }
  calls.providers++;
  const headers=options.headers||{};
  const value=String(headers.Authorization||"").replace(/^Bearer /,"")||headers["x-goog-api-key"];
  const status=keyToStatus.get(value);
  assert.notEqual(status,undefined,"scanner must probe a configured key");
  return {ok:status>=200&&status<300,status,json:async()=>status===401?{error:{code:"invalid_api_key",message:"credential rejected"}}:{error:{message:"simulated provider response"}}};
 });
 t.after(()=>envNames.forEach(k=>previous[k]===undefined?delete process.env[k]:process.env[k]=previous[k]));
 return calls;
}
function response(){return{statusCode:200,headers:{},body:null,setHeader(k,v){this.headers[k]=v;},status(n){this.statusCode=n;return this;},json(v){this.body=v;return this;}};}
nodeTest.test("owner Mimo-to-Joker API bridge performs a real scan of all 32 configured slots and returns only classified counts and variable names",async t=>{
 const calls=prepare(t),res=response();
 await handler({method:"POST",headers:{authorization:"Bearer owner-session-token"}},res);
 assert.equal(res.statusCode,200);assert.equal(calls.auth,1);assert.equal(calls.providers,32);
 const {report,jokerReply,source,conversation}=res.body;
 assert.equal(source,"mimo_to_joker_internal");assert.equal(conversation.from,"mimo");assert.equal(conversation.to,"joker");assert.equal(conversation.authenticatedOwner,true);
 assert.equal(report.total.slots,32);assert.equal(report.total.configured,32);assert.equal(report.total.missing,0);
 assert.equal(report.total.responsive,8);assert.equal(report.total.invalid_or_revoked,8);assert.equal(report.total.temporary_limit,8);assert.equal(report.total.other_error,8);
 assert.equal(report.failedKeys.length,24);assert.ok(report.checkedAt);assert.match(jokerReply,/ميمو سألت جوكر داخليًا/);
 assert.match(jokerReply,/مستجيب لواجهة المزود 8/);assert.match(jokerReply,/اعتماد باطل\/ملغي 8/);assert.match(jokerReply,/حد مؤقت\/حصة 8/);assert.match(jokerReply,/أخطاء أخرى 8/);
 assert.match(jokerReply,/GROQ_API_KEY_8/);assert.match(jokerReply,/Gemini metadata لا يثبت التوليد أو الرصيد/);
 const serialized=JSON.stringify(res.body);assert.equal(serialized.includes("simulated-secret-"),false);assert.equal(serialized.includes("owner-session-token"),false);assert.equal(serialized.includes("simulated provider response"),false);
});
nodeTest.test("Mimo-to-Joker API bridge denies a non-owner session before probing any provider",async t=>{
 const calls=prepare(t,"expected-owner");
 t.mock.method(globalThis,"fetch",async url=>{calls.auth++;return{ok:true,status:200,json:async()=>({id:"different-user",email:"guest@example.test",email_confirmed_at:"2026-01-01T00:00:00Z"})};});
 const res=response();await handler({method:"POST",headers:{authorization:"Bearer guest-session-token"}},res);
 assert.equal(res.statusCode,403);assert.equal(res.body.code,"OWNER_ONLY");assert.equal(calls.providers,0);
});
