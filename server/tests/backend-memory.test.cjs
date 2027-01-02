"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {create}=require("../../lib/joker-backend-memory.js");

test("backend memory stores and restores JSON-safe values without shared mutable references",()=>{
 const memory=create(),value={health:{ok:true},providers:["groq"]};
 memory.set("health",value);value.health.ok=false;
 const restored=memory.get("health");assert.equal(restored.health.ok,true);
 restored.providers.push("mutated");assert.deepEqual(memory.get("health").providers,["groq"]);
});

test("backend memory expires entries using its configured TTL",()=>{
 let time=1000;const memory=create({ttlMs:50,now:()=>time});
 memory.set("short",{ok:true});time=1049;assert.equal(memory.get("short").ok,true);
 time=1050;assert.equal(memory.get("short"),undefined);assert.equal(memory.stats().size,0);
});

test("backend memory enforces LRU capacity and refreshes recency on read",()=>{
 const memory=create({maxEntries:2});memory.set("a",1);memory.set("b",2);
 assert.equal(memory.get("a"),1);memory.set("c",3);
 assert.equal(memory.get("a"),1);assert.equal(memory.get("b"),undefined);assert.equal(memory.stats().size,2);
});

test("backend memory rejects secrets, unsafe values, oversized payloads, and invalid TTLs",()=>{
 const memory=create();
 assert.throws(()=>memory.set("credential",{api_key:"gsk_abcdefghijklmnopqrstuvwxyz123456"}),/Secret-like/);
 assert.throws(()=>memory.set("safe","sk-abcdefghijklmnopqrstuvwxyz123456"),/Secret-like/);
 assert.throws(()=>memory.set("bad",{fn(){}}),/JSON-safe/);
 assert.throws(()=>memory.set("huge","x".repeat(40*1024)),/size limit/);
 assert.throws(()=>memory.set("ttl",1,0),/TTL/);
 assert.throws(()=>memory.set("api_key=secret",1),/Secret-like/);
});
