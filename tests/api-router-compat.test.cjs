"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const owner=require("../api/owner.js"),media=require("../api/media.js"),discovery=require("../api/discovery.js");
const config=JSON.parse(fs.readFileSync(path.join(__dirname,"../vercel.json"),"utf8"));
function response(){return{statusCode:200,headers:{},body:null,setHeader(k,v){this.headers[k]=v;},status(n){this.statusCode=n;return this;},json(v){this.body=v;return this;},send(v){this.body=v;return this;}};}
async function call(handler,action,method="POST",body={},headers={}){const res=response();await handler({method,body,headers,query:{action},url:"/api/route?action="+encodeURIComponent(action)},res);return res;}
test("all legacy endpoints retain explicit rewrite mappings",()=>{const routes=new Map(config.rewrites.map(x=>[x.source,x.destination]));for(const [p,d] of Object.entries({"/api/dev-task":"/api/owner?action=dev-task","/api/evolution":"/api/owner?action=evolution","/api/mimo-status":"/api/owner?action=mimo-status","/api/self-development":"/api/owner?action=self-development","/api/status":"/api/owner?action=status","/api/cartoon-tts":"/api/media?action=cartoon-tts","/api/runway":"/api/media?action=runway","/api/discovery-search":"/api/discovery?action=search"}))assert.equal(routes.get(p),d);});
test("unauthenticated requests are rejected by every protected owner route",async()=>{for(const action of ["status","mimo-status","dev-task","self-development","evolution"]){const body=action==="self-development"?{action:"propose",task:"test"}:action==="evolution"?{action:"invent",task:"test"}:action==="dev-task"?{task:"test",files:[{path:"index.html",content:"x"}]}:{};const r=await call(owner,action,"POST",body,{});assert.ok(r.statusCode>=400,action+" must reject unauthenticated requests");}});
test("guest sessions are denied by owner-only self-development and evolution",async t=>{
 const names=["SUPABASE_URL","SUPABASE_ANON_KEY","JOKER_OWNER_USER_ID"],old=Object.fromEntries(names.map(k=>[k,process.env[k]]));
 process.env.SUPABASE_URL="https://joker-test.supabase.co";process.env.SUPABASE_ANON_KEY="anon";process.env.JOKER_OWNER_USER_ID="owner-id";
 t.after(()=>names.forEach(k=>old[k]===undefined?delete process.env[k]:process.env[k]=old[k]));
 const fetcher=async()=>({ok:true,status:200,json:async()=>({id:"guest-id",email:"guest@example.test",email_confirmed_at:"2026-12-31T00:00:00Z"})});
 const selfModule=require("../lib/api-handlers/self-development.js"),evolutionModule=require("../lib/api-handlers/evolution.js");
 const selfHandler=selfModule.createHandler({fetch:fetcher}),evolutionHandler=evolutionModule.createHandler({fetch:fetcher});
 const self=await call(selfHandler,"propose","POST",{action:"propose",task:"x",accessToken:"guest"});
 assert.equal(self.statusCode,403);assert.equal(self.body.code,"OWNER_ONLY");
 const evolution=await call(evolutionHandler,"invent","POST",{action:"invent",task:"x",accessToken:"guest"});
 assert.equal(evolution.statusCode,403);assert.equal(evolution.body.code,"OWNER_ONLY");
});
test("Runway remains explicitly disabled and never activates paid generation",async()=>{const r=await call(media,"runway","GET");assert.equal(r.statusCode,503);assert.equal(r.body.disabled,true);assert.equal(r.body.configured,false);assert.match(r.body.error,/مدفوع متوقف/);});
test("TTS and discovery preserve POST-only behavior",async()=>{assert.equal((await call(media,"cartoon-tts","GET")).statusCode,405);assert.equal((await call(discovery,"search","GET")).statusCode,405);});
test("chat and health remain independent and footer displays only the real deployment SHA or local-dev",()=>{const chat=fs.readFileSync(path.join(__dirname,"../api/chat.js"),"utf8"),health=fs.readFileSync(path.join(__dirname,"../api/health.js"),"utf8"),home=fs.readFileSync(path.join(__dirname,"../home.html"),"utf8");assert.match(chat,/\.\.\/lib\/book-section\.js/);assert.match(health,/VERCEL_GIT_COMMIT_SHA \|\| "local-dev"/);assert.match(home,/data-testid="commit-sha"/);assert.match(home,/d\.commitSha\|\|"local-dev"/);});
