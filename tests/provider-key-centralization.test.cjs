"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const manager=require("../lib/provider-keys.js");
const callers=["api/chat.js","api/health.js","api/status.js","api/dev-task.js","api/evolution.js","server/api/chat.js","server/api/agent/task.js"];
test("provider credentials are read only by the central server module",()=>{
 const pattern=/process\.env\s*(?:\[\s*(?:"?(?:GROQ|GEMINI|OPENROUTER)_API_KEY|name)\s*\]|\.\s*(?:GROQ|GEMINI|OPENROUTER)_API_KEY)/;
 for(const file of callers){const s=fs.readFileSync(path.join(__dirname,"..",file),"utf8");assert.doesNotMatch(s,pattern,file+" direct read");assert.match(s,/provider-keys\.(?:js|cjs)/,file+" central module missing");}
 assert.match(fs.readFileSync(path.join(__dirname,"..","server","lib","provider-keys.cjs"),"utf8"),/process\.env\[name\]/);
});
test("central module preserves base-first and numbered key order",()=>{
 const names=["GROQ_API_KEY","GROQ_API_KEY_1","GROQ_API_KEY_2","GEMINI_API_KEY_1","OPENROUTER_API_KEY_1"],old=Object.fromEntries(names.map(n=>[n,process.env[n]]));
 try{process.env.GROQ_API_KEY="base";process.env.GROQ_API_KEY_1="one";process.env.GROQ_API_KEY_2=" ";process.env.GEMINI_API_KEY_1="gem";process.env.OPENROUTER_API_KEY_1="or";
 assert.deepEqual(manager.getProviderKeys("GROQ_API_KEY",2,true),["base","one"]);
 assert.deepEqual(manager.getNamedProviderKeys("GROQ_API_KEY",2,true).map(x=>x.name),["GROQ_API_KEY","GROQ_API_KEY_1"]);
 assert.deepEqual(manager.getProviderKeys("GEMINI_API_KEY",1),["gem"]);assert.deepEqual(manager.getProviderKeys("OPENROUTER_API_KEY",1),["or"]);
 assert.throws(()=>manager.getProviderKeys("UNSUPPORTED_KEY",1),/Unsupported/);
 }finally{for(const [n,v] of Object.entries(old)){if(v===undefined)delete process.env[n];else process.env[n]=v;}}
});
test("Vercel project roots keep the app and standalone server API directories intact",()=>{
 const ignore=fs.readFileSync(path.join(__dirname,"..",".vercelignore"),"utf8");
 const activeRules=ignore.split(/\r?\n/).map(line=>line.trim()).filter(line=>line&&!line.startsWith("#"));
 assert.deepEqual(activeRules,[]);
 assert.ok(fs.existsSync(path.join(__dirname,"..","api","chat.js")));
 assert.ok(fs.existsSync(path.join(__dirname,"..","server","api","chat.js")));
 assert.ok(fs.existsSync(path.join(__dirname,"..","server","lib","provider-keys.cjs")));
});

test("central reader discovers every numbered name and deduplicates identical values",()=>{
 const prefix="GROQ_API_KEY", old=Object.fromEntries(Object.keys(process.env).filter(k=>k===prefix||k.startsWith(prefix+"_")).map(k=>[k,process.env[k]]));
 try {
  for(const k of Object.keys(process.env))if(k===prefix||k.startsWith(prefix+"_"))delete process.env[k];
  process.env.GROQ_API_KEY="base-value";
  process.env.GROQ_API_KEY_1="one-value";
  process.env.GROQ_API_KEY_2="one-value";
  process.env.GROQ_API_KEY_31="thirty-one";
  process.env.GROQ_API_KEY_42="forty-two";
  process.env.GROQ_API_KEY_100="one-hundred";
  const inventory=manager.getProviderKeyInventory(prefix,true);
  assert.deepEqual(inventory.map(x=>x.name),[prefix,"GROQ_API_KEY_1","GROQ_API_KEY_2","GROQ_API_KEY_31","GROQ_API_KEY_42","GROQ_API_KEY_100"]);
  assert.equal(inventory.find(x=>x.name==="GROQ_API_KEY_2").duplicateOf,"GROQ_API_KEY_1");
  assert.deepEqual(manager.getDuplicateProviderKeyGroups(prefix,true),[["GROQ_API_KEY_1","GROQ_API_KEY_2"]]);
  for(const file of ["api/chat.js","api/health.js","api/dev-task.js","api/evolution.js","server/api/chat.js","server/api/agent/task.js"]){const source=fs.readFileSync(path.join(__dirname,"..",file),"utf8");assert.doesNotMatch(source,/getProviderKeys\([^\n]*,\s*(?:4|8|12|15|30),/);}
  assert.deepEqual(manager.getNamedProviderKeys(prefix,1,true).map(x=>x.name),[prefix,"GROQ_API_KEY_1","GROQ_API_KEY_31","GROQ_API_KEY_42","GROQ_API_KEY_100"]);
  assert.equal(manager.getProviderKeys(prefix,1,true).length,5);
 } finally {
  for(const k of Object.keys(process.env))if(k===prefix||k.startsWith(prefix+"_"))delete process.env[k];
  for(const [k,v] of Object.entries(old))process.env[k]=v;
 }
});
