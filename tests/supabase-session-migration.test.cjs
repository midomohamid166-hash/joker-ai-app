"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const source=fs.readFileSync("supabase/client.js","utf8");
const url="https://rkhyfpbmqjtoplomsmgt.supabase.co";
const key="sb_publishable_KOw0kGrKDuzS95EB9vllBg__Xl5ODxA";
const sessionKey="joker.supabase.session.v1",cfgKey="joker.supabase.config.v1";
function setup(entries){
 const values=new Map(Object.entries(entries).map(([k,v])=>[k,JSON.stringify(v)]));
 const localStorage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k)};
 let started=false;
 const location={origin:"https://preview.example",assign:u=>{started=u==="https://accounts.example/oauth";}};
 const window={location,addEventListener(){},supabase:{createClient(){return {auth:{getSession:async()=>({data:{session:null}}),signInWithOAuth:async()=>({data:{url:"https://accounts.example/oauth"}})}}}}};
 vm.runInNewContext(source,{window,location,localStorage,URLSearchParams,Date,atob,fetch:async()=>{throw Error("unexpected network")}});
 return {values,api:window.JokerSupabase,started:()=>started};
}
test("old production session and cart cleared; new Google login can start",async()=>{
 const x=setup({[cfgKey]:{url:"https://old.supabase.co",anonKey:"old"},[sessionKey]:{access_token:"old-production-session"}, "joker.store.cart.v1":[1]});
 assert.equal(x.values.has(sessionKey),false);
 assert.equal(x.values.has("joker.store.cart.v1"),false);
 const result=await x.api.execute("googleAuth");
 assert.equal(result.redirecting,true);assert.equal(x.started(),true);
});
test("current session is preserved",()=>{
 const x=setup({[cfgKey]:{url,anonKey:key},[sessionKey]:{access_token:"current",user:{id:"current"}}});
 assert.equal(JSON.parse(x.values.get(sessionKey)).access_token,"current");
});
test("current issuer without marker is preserved",()=>{
 const token="x."+Buffer.from(JSON.stringify({iss:url+"/auth/v1"})).toString("base64url")+".x";
 const x=setup({[sessionKey]:{access_token:token}});
 assert.equal(JSON.parse(x.values.get(sessionKey)).access_token,token);
});
